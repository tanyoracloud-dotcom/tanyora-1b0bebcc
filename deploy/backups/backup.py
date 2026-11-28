"""Private VPS transport for existing DB archives and changed GitHub source.

Does not create database dumps or change the running website/app.
"""
import datetime as dt
import fcntl
import gzip
import hashlib
import os
from pathlib import Path, PurePosixPath
import re
import tempfile
from urllib.parse import urlsplit
import zipfile

import requests

SERVICE = 'tanyora-backups'
DB_KEEP_DAYS = 5
CHUNK = 8 * 1024 * 1024
MAX_SOURCE_BYTES = 512 * 1024 * 1024
EXCLUDED_PARTS = {'.git', '.jj', 'node_modules', '.output', 'dist', 'build',
                  '.expo', '.gradle', '.wrangler', '.tanstack', '.nitro',
                  '__pycache__', '.lovable', '.oj-cache'}


def safe_source(name):
    path = PurePosixPath(name)
    if path.is_absolute() or '..' in path.parts:
        return False
    if any(part in EXCLUDED_PARTS for part in path.parts):
        return False
    leaf = path.name.lower()
    if leaf in {'.env', '.dev.vars', 'credentials.json', 'service-account.json',
                'id_rsa', 'id_ed25519', 'local.properties'}:
        return False
    if (leaf.startswith('.env') or leaf.endswith('.env')) and not leaf.endswith(('.example', '.sample')):
        return False
    return not leaf.endswith(('.jks', '.keystore', '.p12', '.pfx', '.pem', '.key',
                              '.apk', '.aab', '.log', '.pyc', '.tsbuildinfo'))


def recent_database_archives(directory, today):
    found = []
    for file in Path(directory).glob('db-*.sql.gz'):
        match = re.fullmatch(r'db-(\d{4}-\d{2}-\d{2})\.sql\.gz', file.name)
        if not match or file.is_symlink() or not file.is_file():
            continue
        day = dt.date.fromisoformat(match.group(1))
        if day <= today:
            found.append((day, file))
    return sorted(found, reverse=True)[:DB_KEEP_DAYS]


def obsolete_database(items):
    newest = sorted(items, key=lambda item: (item['appProperties']['day'],
                                            item.get('createdTime', '')), reverse=True)
    keep, days = set(), set()
    for item in newest:
        day = item['appProperties']['day']
        if day not in days and len(days) < DB_KEEP_DAYS:
            keep.add(item['id'])
            days.add(day)
    return [item for item in items if item['id'] not in keep]


def digest(file):
    h = hashlib.md5(usedforsecurity=False)
    with open(file, 'rb') as stream:
        for block in iter(lambda: stream.read(CHUNK), b''):
            h.update(block)
    return h.hexdigest()


class Gateway:
    def __init__(self, connector):
        self.base = 'https://connector-gateway.lovable.dev/' + connector
        self.headers = {
            'Authorization': 'Bearer ' + os.environ['LOVABLE_API_KEY'],
            'X-Connection-Api-Key': os.environ[connector.upper() + '_API_KEY'],
        }
        self.session = requests.Session()

    def request(self, method, path, **kwargs):
        response = self.session.request(method, self.base + path,
                                        headers=self.headers, timeout=(15, 180), **kwargs)
        if not response.ok:
            # Provider failures are retained server-side, never sent to the app.
            print('Provider failure:', response.status_code, response.text[:2000], flush=True)
            response.raise_for_status()
        return response


class Drive(Gateway):
    def __init__(self):
        super().__init__('google_drive')

    def items(self, folder, kind):
        if not re.fullmatch(r'[A-Za-z0-9_-]+', folder):
            raise ValueError('Invalid backup folder')
        query = ("'%s' in parents and trashed = false and "
                 "appProperties has { key='service' and value='%s' } and "
                 "appProperties has { key='kind' and value='%s' } and "
                 "appProperties has { key='verified' and value='true' }") % (folder, SERVICE, kind)
        result, token = [], None
        while True:
            params = {'q': query, 'fields': 'files(id,name,size,md5Checksum,createdTime,appProperties),nextPageToken',
                      'pageSize': 1000}
            if token:
                params['pageToken'] = token
            data = self.request('GET', '/drive/v3/files', params=params).json()
            result.extend(data.get('files', []))
            token = data.get('nextPageToken')
            if not token:
                return result

    def trash(self, item):
        self.request('PATCH', '/drive/v3/files/' + item['id'], json={'trashed': True}).close()

    def upload(self, file, folder, kind, day, revision=''):
        size = Path(file).stat().st_size
        if size <= 0:
            raise ValueError('Empty backup')
        props = {'service': SERVICE, 'kind': kind, 'day': day,
                 'revision': revision, 'verified': 'false'}
        response = self.request('POST', '/upload/drive/v3/files',
                                params={'uploadType': 'resumable', 'fields': 'id,size,md5Checksum'},
                                json={'name': Path(file).name, 'parents': [folder], 'appProperties': props})
        location = urlsplit(response.headers.get('Location', ''))
        response.close()
        if (location.scheme != 'https' or location.hostname not in
                ('www.googleapis.com', 'content.googleapis.com') or
                location.path != '/upload/drive/v3/files'):
            raise ValueError('Unexpected Drive upload session')
        url = self.base + location.path + '?' + location.query
        offset, item = 0, None
        with open(file, 'rb') as source:
            while offset < size:
                block = source.read(CHUNK)
                end = offset + len(block) - 1
                headers = {**self.headers, 'Content-Type': 'application/octet-stream',
                           'Content-Range': 'bytes %d-%d/%d' % (offset, end, size)}
                response = self.session.put(url, headers=headers, data=block, timeout=(15, 180))
                if response.status_code == 308:
                    if response.headers.get('Range') != 'bytes=0-%d' % end or end + 1 == size:
                        raise ValueError('Incomplete Drive backup upload')
                elif response.ok:
                    item = response.json()
                    if end + 1 != size:
                        raise ValueError('Premature Drive upload completion')
                else:
                    print('Drive upload failure:', response.status_code, response.text[:2000], flush=True)
                    response.raise_for_status()
                response.close()
                offset = end + 1
        if not item:
            raise ValueError('Missing uploaded backup')
        verified = self.request('GET', '/drive/v3/files/' + item['id'],
                                params={'fields': 'id,size,md5Checksum'}).json()
        if int(verified.get('size', -1)) != size or verified.get('md5Checksum') != digest(file):
            raise ValueError('Uploaded backup checksum mismatch; old backups retained')
        props['verified'] = 'true'
        self.request('PATCH', '/drive/v3/files/' + item['id'], json={'appProperties': props}).close()
        return {**verified, 'appProperties': props}


def backup_database(drive, folder, directory, today):
    archives = recent_database_archives(directory, today)
    if not archives or archives[0][0] != today:
        raise ValueError('Today database archive missing; existing Drive backups retained')
    existing = drive.items(folder, 'database')
    for day, file in reversed(archives):
        before = file.stat()
        # Check gzip integrity without reading/logging private database content.
        with gzip.open(file, 'rb') as stream:
            for _ in iter(lambda: stream.read(CHUNK), b''):
                pass
        if before.st_size != file.stat().st_size or before.st_mtime_ns != file.stat().st_mtime_ns:
            raise ValueError('Database archive still changing')
        checksum = digest(file)
        if any(i['appProperties']['day'] == day.isoformat() and i.get('md5Checksum') == checksum
               for i in existing):
            continue
        drive.upload(file, folder, 'database', day.isoformat())
    # This happens only after all selected uploads have been verified.
    items = drive.items(folder, 'database')
    for item in obsolete_database(items):
        drive.trash(item)
    print('Database backup verified; newest five daily snapshots retained', flush=True)


def filtered_archive(input_file, output_file):
    total = 0
    with zipfile.ZipFile(input_file) as source, zipfile.ZipFile(output_file, 'w', zipfile.ZIP_DEFLATED) as target:
        for member in source.infolist():
            parts = PurePosixPath(member.filename).parts
            if len(parts) < 2 or member.is_dir():
                continue
            name = '/'.join(parts[1:])
            if not safe_source(name):
                continue
            # Do not extract/retain links that could point to private files.
            if (member.external_attr >> 16) & 0o170000 == 0o120000:
                continue
            total += member.file_size
            if total > MAX_SOURCE_BYTES:
                raise ValueError('Source archive exceeds safe size limit')
            info = zipfile.ZipInfo(name, member.date_time)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = member.external_attr
            target.writestr(info, source.read(member))
    with zipfile.ZipFile(output_file) as archive:
        names = archive.namelist()
        if not any(n.startswith('src/') for n in names) or not any(n.startswith('mobile/') for n in names):
            raise ValueError('Website or Android source missing from backup')


def backup_code(drive, folder, repository, today):
    if not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+', repository):
        raise ValueError('Invalid GitHub repository')
    github = Gateway('github')
    meta = github.request('GET', '/repos/' + repository).json()
    branch = meta['default_branch']
    from urllib.parse import quote
    commit = github.request('GET', '/repos/' + repository + '/commits/' + quote(branch, safe='')).json()['sha']
    if not re.fullmatch(r'[a-f0-9]{40}', commit):
        raise ValueError('Invalid GitHub revision')
    existing = drive.items(folder, 'code')
    if any(i['appProperties'].get('revision') == commit for i in existing):
        print('Code unchanged; no new source backup needed', flush=True)
        return
    with tempfile.TemporaryDirectory() as temporary:
        raw = Path(temporary) / 'github.zip'
        output = Path(temporary) / ('tanyora-code-%s-%s.zip' % (today, commit[:12]))
        with github.request('GET', '/repos/' + repository + '/zipball/' + commit, stream=True) as response:
            total = 0
            with raw.open('wb') as stream:
                for block in response.iter_content(CHUNK):
                    total += len(block)
                    if total > MAX_SOURCE_BYTES:
                        raise ValueError('GitHub download exceeds safe size limit')
                    stream.write(block)
        filtered_archive(raw, output)
        uploaded = drive.upload(output, folder, 'code', today.isoformat(), commit)
        # Keep the newest source archive, but only after verifying replacement.
        for item in existing:
            if item['id'] != uploaded['id']:
                drive.trash(item)
    print('Latest website and Android source backup verified', flush=True)


def main():
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('kind', choices=['database', 'code'])
    args = parser.parse_args()
    os.umask(0o077)
    state = Path(os.environ.get('BACKUP_STATE_DIR', '/var/lib/tanyora-backup'))
    state.mkdir(parents=True, exist_ok=True)
    with (state / (args.kind + '.lock')).open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return
        today = dt.datetime.now(dt.timezone.utc).date()
        drive = Drive()
        if args.kind == 'database':
            backup_database(drive, os.environ['BACKUP_DB_FOLDER'],
                            os.environ.get('BACKUP_DB_DIR', '/root/backups'), today)
        else:
            backup_code(drive, os.environ['BACKUP_CODE_FOLDER'], os.environ['BACKUP_GITHUB_REPO'], today)


if __name__ == '__main__':
    main()