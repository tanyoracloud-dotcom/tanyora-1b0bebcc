"""VPS-only private Drive provider. Never return sessions or credentials to clients."""
import os
import re
from urllib.parse import urlsplit
import requests
from requests.adapters import HTTPAdapter

CHUNK_BYTES = 8 * 1024 * 1024
_SESSION = None


def http_session():
    global _SESSION
    if _SESSION is None:
        session = requests.Session()
        adapter = HTTPAdapter(pool_connections=32, pool_maxsize=64)
        session.mount('https://', adapter)
        session.mount('http://', adapter)
        _SESSION = session
    return _SESSION


def headers():
    return {
        'Authorization': 'Bearer ' + os.environ['LOVABLE_API_KEY'],
        'X-Connection-Api-Key': os.environ['GOOGLE_DRIVE_API_KEY'],
    }


def gateway(path):
    base = os.environ.get('CONNECTOR_GATEWAY_BASE_URL', 'https://connector-gateway.lovable.dev')
    return base.rstrip('/') + '/google_drive' + path


def check(response, statuses=(200, 201, 204)):
    if response.status_code not in statuses:
        # Provider response bodies may contain private session URLs; retain diagnostics
        # server-side without leaking sessions, file IDs or credentials to clients.
        response.close()
        raise RuntimeError('Google Drive request failed (HTTP %s)' % response.status_code)
    return response


def session_gateway(location):
    parsed = urlsplit(location)
    if parsed.scheme != 'https' or parsed.hostname not in ('www.googleapis.com', 'content.googleapis.com') or parsed.path != '/upload/drive/v3/files':
        raise ValueError('Unexpected Google upload session')
    return gateway(parsed.path + '?' + parsed.query)


def upload(source, name, mime, size):
    if size <= 0:
        raise ValueError('Empty files are not supported')
    response = check(requests.post(gateway('/upload/drive/v3/files?uploadType=resumable&fields=id,size'),
        headers={**headers(), 'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': str(size)},
        json={'name': name, 'appProperties': {'service': 'tanyora'}}, timeout=(10, 90)))
    session = session_gateway(response.headers.get('Location', ''))
    response.close()
    offset = 0
    while offset < size:
        block = source.read(min(CHUNK_BYTES, size - offset))
        if not block:
            raise ValueError('Incomplete upload')
        end = offset + len(block) - 1
        response = requests.put(session, headers={**headers(), 'Content-Type': mime,
            'Content-Range': 'bytes %s-%s/%s' % (offset, end, size)}, data=block, timeout=(10, 180))
        check(response, (200, 201, 308))
        if response.status_code == 308:
            accepted = response.headers.get('Range', '')
            response.close()
            if accepted != 'bytes=0-%s' % end or end + 1 == size:
                raise RuntimeError('Drive upload offset mismatch')
        else:
            result = response.json()
            response.close()
            if end + 1 != size or int(result.get('size', -1)) != size or not re.fullmatch(r'[A-Za-z0-9_-]+', result.get('id', '')):
                raise RuntimeError('Drive upload verification failed')
            return result['id']
        offset = end + 1
    raise RuntimeError('Drive upload was not completed')


def download(file_id, byte_range=None):
    if not re.fullmatch(r'[A-Za-z0-9_-]+', file_id):
        raise ValueError('Invalid stored Drive identity')
    if byte_range and not re.fullmatch(r'bytes=(?:\d+-\d*|-\d+)', byte_range):
        raise ValueError('Unsupported byte range')
    h = headers()
    h['Accept-Encoding'] = 'identity'
    if byte_range:
        h['Range'] = byte_range
    return check(http_session().get(gateway('/drive/v3/files/' + file_id + '?alt=media'),
        headers=h, stream=True, timeout=(10, 90)), (200, 206))


def delete(file_id):
    if not re.fullmatch(r'[A-Za-z0-9_-]+', file_id):
        raise ValueError('Invalid stored Drive identity')
    response = requests.delete(gateway('/drive/v3/files/' + file_id), headers=headers(), timeout=(10, 90))
    check(response, (204, 404))
    response.close()