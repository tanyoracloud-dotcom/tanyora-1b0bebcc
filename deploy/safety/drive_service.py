"""VPS storage-protocol adapter: unchanged website/APKs, private Drive + legacy R2."""
import base64
import hashlib
import hmac
import io
import json
import os
import re
import shutil
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import quote, unquote, urlsplit, parse_qs
import requests
from werkzeug.formparser import parse_form_data
import drive_provider as drive
from policy import restriction
from service import db

MAX_UPLOAD = 10 * 1024**3
UPLOAD_LOCK = threading.Lock()
STREAM_CHUNK = 256 * 1024
MEDIA_CACHE_DIR = os.environ.get('MEDIA_CACHE_DIR', '/var/cache/tanyora-media')
MEDIA_CACHE_MAX_BYTES = int(os.environ.get('MEDIA_CACHE_MAX_BYTES', str(2 * 1024**3)))
MEDIA_CACHE_MAX_FILE = int(os.environ.get('MEDIA_CACHE_MAX_FILE', str(120 * 1024**2)))
MEDIA_CACHE_MIN_FREE = int(os.environ.get('MEDIA_CACHE_MIN_FREE', str(5 * 1024**3)))
WARM_LOCK = threading.Lock()
WARM_INFLIGHT = set()
WARM_SEMAPHORE = threading.Semaphore(2)


def cache_path(storage_path):
    return os.path.join(MEDIA_CACHE_DIR, hashlib.sha256(storage_path.encode()).hexdigest())


def evict_cache(storage_path):
    try:
        os.unlink(cache_path(storage_path))
    except OSError:
        pass


def prune_cache():
    try:
        entries = []
        total = 0
        for entry in os.scandir(MEDIA_CACHE_DIR):
            if not entry.is_file() or entry.name.endswith('.part'):
                continue
            st = entry.stat()
            total += st.st_size
            entries.append((st.st_mtime, st.st_size, entry.path))
        if total <= MEDIA_CACHE_MAX_BYTES:
            return
        entries.sort()
        for _, size, full in entries:
            if total <= MEDIA_CACHE_MAX_BYTES:
                break
            try:
                os.unlink(full)
                total -= size
            except OSError:
                pass
    except OSError:
        pass


def store_cache_from_file(storage_path, source_file, size):
    if size <= 0 or size > MEDIA_CACHE_MAX_FILE:
        return
    try:
        os.makedirs(MEDIA_CACHE_DIR, exist_ok=True)
        if shutil.disk_usage(MEDIA_CACHE_DIR).free < size + MEDIA_CACHE_MIN_FREE:
            return
        dest = cache_path(storage_path)
        part = dest + '.' + str(threading.get_ident()) + '.part'
        source_file.seek(0)
        with open(part, 'wb') as out:
            shutil.copyfileobj(source_file, out, STREAM_CHUNK)
        os.replace(part, dest)
        prune_cache()
    except OSError:
        pass


def warm_cache_async(storage_path, drive_id, size):
    if size <= 0 or size > MEDIA_CACHE_MAX_FILE:
        return
    with WARM_LOCK:
        if storage_path in WARM_INFLIGHT:
            return
        WARM_INFLIGHT.add(storage_path)

    def worker():
        part = None
        acquired = False
        try:
            acquired = WARM_SEMAPHORE.acquire(blocking=False)
            if not acquired:
                return
            dest = cache_path(storage_path)
            if os.path.isfile(dest) and os.path.getsize(dest) == size:
                return
            os.makedirs(MEDIA_CACHE_DIR, exist_ok=True)
            if shutil.disk_usage(MEDIA_CACHE_DIR).free < size + MEDIA_CACHE_MIN_FREE:
                return
            part = dest + '.' + str(threading.get_ident()) + '.part'
            resp = drive.download(drive_id)
            written = 0
            try:
                with open(part, 'wb') as out:
                    for block in resp.iter_content(STREAM_CHUNK):
                        if block:
                            out.write(block)
                            written += len(block)
            finally:
                resp.close()
            if written == size:
                os.replace(part, dest)
                part = None
                prune_cache()
        except Exception:
            pass
        finally:
            if part:
                try:
                    os.unlink(part)
                except OSError:
                    pass
            if acquired:
                WARM_SEMAPHORE.release()
            with WARM_LOCK:
                WARM_INFLIGHT.discard(storage_path)

    threading.Thread(target=worker, daemon=True).start()


def parse_byte_range(header, size):
    if not header:
        return None
    match = re.fullmatch(r'bytes=(\d*)-(\d*)', header.strip())
    if not match:
        raise ValueError('Unsupported byte range')
    start_s, end_s = match.groups()
    if not start_s and not end_s:
        raise ValueError('Unsupported byte range')
    if start_s:
        start = int(start_s)
        end = int(end_s) if end_s else size - 1
    else:
        suffix = int(end_s)
        if suffix <= 0:
            raise ValueError('Unsupported byte range')
        start = max(0, size - suffix)
        end = size - 1
    if start >= size or end < start:
        return (-1, -1)
    return (start, min(end, size - 1))


def signed_url_path(path, seconds):
    # @supabase/storage-js wraps signedURL in encodeURI(); pre-encoding spaces/@ causes %2520/%2540 403s.
    return '/object/sign/files/' + path + '?token=' + sign(path, seconds)


def resolve_path(path, token=None):
    row = lookup(path)
    if row:
        return path, row
    if '%' in path:
        decoded = unquote(path)
        if decoded != path:
            row = lookup(decoded)
            if row and (token is None or valid_signature(token, decoded)):
                return decoded, row
    return path, None


def authenticated_user(token):
    if not token:
        raise PermissionError('Sign in to upload or manage files')
    key = os.environ['SERVICE_ROLE_KEY']
    response = requests.get('http://127.0.0.1:8000/auth/v1/user',
        headers={'apikey': key, 'Authorization': 'Bearer ' + token}, timeout=(10, 20))
    if response.status_code != 200:
        response.close()
        raise PermissionError('Session expired; sign in again')
    user = response.json().get('id')
    response.close()
    if not user or not re.fullmatch(r'[0-9a-f-]{36}', user):
        raise PermissionError('Invalid account')
    with db() as conn, conn.cursor() as cur:
        cur.execute('SELECT NOT blocked FROM public.profiles WHERE id=%s', (user,))
        row = cur.fetchone()
        if not row or not row[0]:
            raise PermissionError('Account unavailable')
    return user


def lookup(path):
    with db() as conn, conn.cursor() as cur:
        cur.execute('SELECT drive_id,size,mime,owner_id,deleted_at FROM public.drive_objects WHERE storage_path=%s', (path,))
        return cur.fetchone()


def permitted(path, token=None):
    with db() as conn, conn.cursor() as cur:
        cur.execute('SELECT EXISTS (SELECT 1 FROM public.files WHERE storage_path=%s AND public.file_is_shareable(id))', (path,))
        if cur.fetchone()[0]:
            return True
        if token:
            user = authenticated_user(token)
            cur.execute("SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=%s AND role='admin') AND EXISTS (SELECT 1 FROM public.files WHERE storage_path=%s AND scan_status='clean' AND moderation_status<>'blocked')", (user, path))
            return cur.fetchone()[0]
    return False


def encoded(value):
    return base64.urlsafe_b64encode(json.dumps(value, separators=(',', ':')).encode()).rstrip(b'=')


def sign(path, seconds):
    payload = encoded({'url': 'files/' + path, 'exp': int(time.time()) + seconds})
    prefix = encoded({'alg': 'HS256', 'typ': 'JWT'}) + b'.' + payload
    digest = hmac.new(os.environ['JWT_SECRET'].encode(), prefix, hashlib.sha256).digest()
    return (prefix + b'.' + base64.urlsafe_b64encode(digest).rstrip(b'=')).decode()


def valid_signature(token, path):
    try:
        head, body, signature = token.split('.')
        expected = base64.urlsafe_b64encode(hmac.new(os.environ['JWT_SECRET'].encode(), (head + '.' + body).encode(), hashlib.sha256).digest()).rstrip(b'=').decode()
        data = json.loads(base64.urlsafe_b64decode(body + '=' * (-len(body) % 4)))
        return hmac.compare_digest(signature, expected) and data.get('url') == 'files/' + path and data.get('exp', 0) > time.time()
    except (ValueError, TypeError, KeyError):
        return False


class LimitedReader:
    def __init__(self, source, size):
        self.source, self.remaining = source, size

    def read(self, size=-1):
        if self.remaining <= 0:
            return b''
        block = self.source.read(min(self.remaining, 65536 if size < 0 else size))
        if not block:
            raise ValueError('Upload interrupted')
        self.remaining -= len(block)
        return block

    def readline(self, size=-1):
        block = self.source.readline(min(self.remaining, 65536 if size < 0 else size))
        self.remaining -= len(block)
        return block


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *args):
        pass

    def json(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def body(self):
        length = int(self.headers.get('Content-Length', '0'))
        if not 0 < length <= 65536:
            raise ValueError('Invalid request body')
        return json.loads(self.rfile.read(length))

    def token(self):
        return self.headers.get('Authorization', '').removeprefix('Bearer ').strip()

    def send_stream(self, response):
        self.send_response(response.status_code)
        for key in ('Content-Type', 'Content-Length', 'Content-Range', 'Accept-Ranges'):
            if key in response.headers:
                self.send_header(key, response.headers[key])
        if 'Accept-Ranges' not in response.headers and response.status_code in (200, 206):
            self.send_header('Accept-Ranges', 'bytes')
        if 'Content-Length' not in response.headers:
            self.send_header('Connection', 'close')
            self.close_connection = True
        self.send_header('Cache-Control', 'private, no-store')
        self.end_headers()
        try:
            if self.command != 'HEAD':
                for block in response.iter_content(STREAM_CHUNK):
                    self.wfile.write(block)
        finally:
            response.close()

    def send_head_meta(self, mime, size):
        self.send_response(200)
        self.send_header('Content-Type', mime or 'application/octet-stream')
        self.send_header('Content-Length', str(size))
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Cache-Control', 'private, no-store')
        self.end_headers()

    def send_cached(self, full_path, mime, size, byte_range):
        bounds = parse_byte_range(byte_range, size)
        if bounds == (-1, -1):
            self.send_response(416)
            self.send_header('Content-Range', 'bytes */%s' % size)
            self.send_header('Content-Length', '0')
            self.end_headers()
            return
        if bounds is None:
            start, end = 0, size - 1
            status = 200
        else:
            start, end = bounds
            status = 206
        length = end - start + 1
        self.send_response(status)
        self.send_header('Content-Type', mime or 'application/octet-stream')
        self.send_header('Content-Length', str(length))
        self.send_header('Accept-Ranges', 'bytes')
        if status == 206:
            self.send_header('Content-Range', 'bytes %s-%s/%s' % (start, end, size))
        self.send_header('Cache-Control', 'private, no-store')
        self.end_headers()
        try:
            os.utime(full_path, None)
        except OSError:
            pass
        if self.command == 'HEAD':
            return
        with open(full_path, 'rb') as f:
            f.seek(start)
            remaining = length
            while remaining > 0:
                block = f.read(min(STREAM_CHUNK, remaining))
                if not block:
                    break
                self.wfile.write(block)
                remaining -= len(block)

    def legacy(self):
        # Existing R2 objects and other buckets retain the original API and safety guard.
        length = int(self.headers.get('Content-Length', '0'))
        h = {k: v for k, v in self.headers.items() if k.lower() in ('authorization', 'apikey', 'content-type', 'range', 'x-upsert')}
        h['Accept-Encoding'] = 'identity'
        if length:
            h['Content-Length'] = str(length)
        response = requests.request(self.command, 'http://127.0.0.1:8000' + self.path,
            headers=h, data=LimitedReader(self.rfile, length) if length else None, stream=True, timeout=(10, 180))
        self.send_stream(response)

    def upload(self, path):
        user = authenticated_user(self.token())
        if path.split('/')[0] != user or '..' in path.split('/') or '\\' in path or '\x00' in path:
            raise PermissionError('Upload must belong to your account')
        length = int(self.headers.get('Content-Length', '0'))
        if length <= 0 or length > MAX_UPLOAD + 1024 * 1024:
            raise ValueError('Upload limit is 10 GiB per file')
        if lookup(path):
            raise ValueError('File already exists; choose a new upload path')
        if not UPLOAD_LOCK.acquire(blocking=False):
            self.json(503, {'message': 'Another upload is running. Please retry shortly.'})
            return
        try:
            if shutil.disk_usage(tempfile.gettempdir()).free < length + 2 * 1024**3:
                self.json(507, {'message': 'Temporary upload capacity unavailable; retry later'})
                return
            with tempfile.TemporaryFile() as target:
                reader = LimitedReader(self.rfile, length)
                content_type = self.headers.get('Content-Type', 'application/octet-stream')
                mime = content_type.split(';')[0]
                if content_type.startswith('multipart/form-data'):
                    def factory(*args, **kwargs):
                        return tempfile.TemporaryFile()
                    _, _, files = parse_form_data({'wsgi.input': reader, 'CONTENT_LENGTH': str(length),
                        'CONTENT_TYPE': content_type, 'REQUEST_METHOD': 'POST'}, stream_factory=factory,
                        max_form_memory_size=65536, max_content_length=MAX_UPLOAD + 1024*1024, max_form_parts=8, silent=False)
                    try:
                        if len(files) != 1:
                            raise ValueError('Choose one file per upload')
                        uploaded = next(iter(files.values()))
                        mime = uploaded.mimetype or 'application/octet-stream'
                        shutil.copyfileobj(uploaded.stream, target, 65536)
                    finally:
                        for item in files.values():
                            item.close()
                else:
                    while reader.remaining:
                        target.write(reader.read(65536))
                size = target.tell()
                issue = restriction(path, size, MAX_UPLOAD)
                if issue:
                    raise ValueError(issue)
                target.seek(0)
                file_id = drive.upload(target, path.rsplit('/', 1)[-1], mime, size)
                try:
                    with db() as conn, conn.cursor() as cur:
                        cur.execute('INSERT INTO public.drive_objects(storage_path,owner_id,drive_id,size,mime) VALUES (%s,%s,%s,%s,%s)', (path, user, file_id, size, mime))
                except Exception:
                    drive.delete(file_id)
                    raise
                store_cache_from_file(path, target, size)
                self.json(200, {'Key': 'files/' + path, 'Id': path})
        finally:
            UPLOAD_LOCK.release()

    def route(self):
        uri = urlsplit(self.path)
        if uri.path == '/health':
            return self.json(200, {'ok': True})
        raw = unquote(uri.path)
        if self.command == 'DELETE' and raw == '/storage/v1/object/files':
            privileged = hmac.compare_digest(self.token(), os.environ['SERVICE_ROLE_KEY'])
            user = None if privileged else authenticated_user(self.token())
            if user:
                with db() as conn, conn.cursor() as cur:
                    cur.execute("SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=%s AND role='admin')", (user,))
                    privileged = cur.fetchone()[0]
            prefixes = self.body().get('prefixes')
            if not isinstance(prefixes, list) or not 0 < len(prefixes) <= 100 or not all(isinstance(p, str) and re.fullmatch(r'[0-9a-f-]{36}', p.split('/')[0]) and (privileged or p.split('/')[0] == user) for p in prefixes):
                raise PermissionError('Delete only your own original files')
            removed, legacy = [], []
            for path in prefixes:
                row = lookup(path)
                if not row:
                    legacy.append(path)
                    continue
                if str(row[3]) != path.split('/')[0] or (not privileged and str(row[3]) != user):
                    raise PermissionError('Not your file')
                # Tombstone before provider deletion: fail closed even when Drive is down.
                with db() as conn, conn.cursor() as cur:
                    cur.execute('UPDATE public.drive_objects SET deleted_at=now() WHERE storage_path=%s AND owner_id=%s', (path, user))
                evict_cache(path)
                removed.append({'name': path})
            if legacy:
                response = requests.delete('http://127.0.0.1:8000/storage/v1/object/files',
                    headers={'Authorization': 'Bearer ' + self.token(), 'apikey': self.headers.get('apikey', '')}, json={'prefixes': legacy}, timeout=(10, 90))
                if not response.ok:
                    return self.send_stream(response)
                removed.extend(response.json())
                response.close()
            return self.json(200, removed)
        match = re.fullmatch(r'/storage/v1/object/(sign/|authenticated/|public/)?files/(.+)', raw)
        if not match:
            return self.legacy()
        mode, path = match.groups()
        sig_token = parse_qs(uri.query).get('token', [''])[0] if mode == 'sign/' else None
        path, row = resolve_path(path, sig_token)
        if self.command == 'POST' and mode is None:
            return self.upload(path)
        if not row:
            # Apply the same fail-closed guard to R2 delivery forwarded by this adapter.
            if self.command in ('GET', 'HEAD') and not permitted(path, self.token()):
                raise PermissionError('This file is unavailable')
            return self.legacy()
        if row[4] is not None:
            evict_cache(path)
            raise PermissionError('File deleted')
        if self.command == 'POST' and mode == 'sign/':
            if not permitted(path, self.token()):
                raise PermissionError('Safety check or link expiry prevents sharing')
            seconds = self.body().get('expiresIn', 3600)
            if not isinstance(seconds, int) or not 1 <= seconds <= 10800:
                raise ValueError('Link duration must be between 1 and 10800 seconds')
            signed = signed_url_path(path, seconds)
            return self.json(200, {'signedURL': signed})
        if self.command in ('GET', 'HEAD'):
            if mode == 'sign/' and not valid_signature(sig_token or '', path):
                raise PermissionError('Link expired or invalid')
            if mode != 'sign/' and not self.token():
                raise PermissionError('Use a signed link')
            if self.token() and hmac.compare_digest(self.token(), os.environ['SERVICE_ROLE_KEY']):
                # Authorized internal scanner/recovery operations still cannot read tombstones.
                cached = cache_path(path)
                if os.path.isfile(cached) and os.path.getsize(cached) == row[1]:
                    return self.send_cached(cached, row[2], row[1], self.headers.get('Range'))
                return self.send_stream(drive.download(row[0], self.headers.get('Range')))
            if not permitted(path, self.token()):
                evict_cache(path)
                raise PermissionError('This file is unavailable')
            if self.command == 'HEAD':
                return self.send_head_meta(row[2], row[1])
            cached = cache_path(path)
            if os.path.isfile(cached) and os.path.getsize(cached) == row[1]:
                return self.send_cached(cached, row[2], row[1], self.headers.get('Range'))
            warm_cache_async(path, row[0], row[1])
            response = drive.download(row[0], self.headers.get('Range'))
            return self.send_stream(response)
        raise ValueError('Unsupported storage operation')

    def handle_request(self):
        try:
            self.route()
        except PermissionError as error:
            self.json(403, {'message': str(error)})
        except (ValueError, json.JSONDecodeError) as error:
            self.json(400, {'message': str(error)})
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception:
            self.json(503, {'message': 'Storage unavailable. Please retry; no safety checks were bypassed.'})

    do_GET = do_POST = do_DELETE = do_PUT = do_HEAD = handle_request


def cleanup():
    while True:
        try:
            with db() as conn, conn.cursor() as cur:
                cur.execute("SELECT storage_path,drive_id FROM public.drive_objects d WHERE purged_at IS NULL AND (deleted_at IS NOT NULL OR (created_at<now()-interval '24 hours' AND NOT EXISTS (SELECT 1 FROM public.files f WHERE f.storage_path=d.storage_path))) LIMIT 20")
                rows = cur.fetchall()
            for path, file_id in rows:
                evict_cache(path)
                drive.delete(file_id)
                with db() as conn, conn.cursor() as cur:
                    # Keep tombstones for deleted paths to avoid fallback to another provider.
                    cur.execute('UPDATE public.drive_objects SET deleted_at=coalesce(deleted_at,now()),purged_at=now() WHERE storage_path=%s', (path,))
        except Exception:
            pass
        time.sleep(300)


if __name__ == '__main__':
    threading.Thread(target=cleanup, daemon=True).start()
    ThreadingHTTPServer(('127.0.0.1', 3200), Handler).serve_forever()