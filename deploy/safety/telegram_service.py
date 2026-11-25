"""VPS-only Telegram transport. Secrets and private identities never enter web bundles."""
import hashlib
import hmac
import json
import os
import re
import tempfile
import threading
import time
import uuid
import html
from contextlib import contextmanager, closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
import requests
from requests.adapters import HTTPAdapter
import drive_provider as drive
from service import db as open_db

@contextmanager
def db():
    # psycopg2's transaction context commits but does not close a connection.
    with closing(open_db()) as conn:
        with conn:
            yield conn

BOTS = {
    'profile': 'TELEGRAM_PROFILE_BOT_TOKEN',
    'upload': 'TELEGRAM_VIDEO_UPLOADER_BOT_TOKEN',
    'oc': 'TELEGRAM_OC_LINK_BOT_TOKEN',
    'terabox': 'TELEGRAM_TERABOX_BOT_TOKEN',
}
MAX_TELEGRAM_BYTES = 20 * 1024 * 1024
MAX_TERABOX_BYTES = 100 * 1024 * 1024
XAPIVERSE_TERABOX_URL = 'https://xapiverse.com/api/terabox'
TERABOX_HOSTS = (
    'terabox.com', '1024terabox.com', 'teraboxapp.com', 'teraboxlink.com',
    'terasharelink.com', 'terasharefile.com', '1024tera.com', 'terabox.app',
    'freeterabox.com', 'mirrobox.com', 'nephobox.com', 'momerybox.com',
    'tibibox.com', 'dubox.com', '4funbox.com',
    'teraboxshare.com', 'teraboxurl.com', 'terabox.fun', 'terabox.club', '1024terabox.app',
)
VIDEO_MIMES = {
    '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime',
    '.mkv': 'video/x-matroska', '.webm': 'video/webm', '.avi': 'video/x-msvideo',
}
WAKE = threading.Event()
HTTP = threading.local()
STATUS_LOCK = threading.Lock()
STATUS = {}  # (bot, update_id) -> Telegram status message id for live upload progress
LINK = re.compile(r'https://tanyora\.com/s/[A-Za-z0-9_-]+')
COMMAND_WORKERS = max(2, min(8, int(os.environ.get('TELEGRAM_COMMAND_WORKERS', '4'))))
MEDIA_WORKERS = max(2, min(8, int(os.environ.get('TELEGRAM_MEDIA_WORKERS', '6'))))

def http_session():
    if not hasattr(HTTP, 'session'):
        session = requests.Session()
        adapter = HTTPAdapter(pool_connections=16, pool_maxsize=32)
        session.mount('https://', adapter)
        HTTP.session = session
    return HTTP.session

def bar(fraction):
    filled = max(0, min(12, round(fraction * 12)))
    return '▰' * filled + '▱' * (12 - filled)

def clock(seconds):
    seconds = max(0, int(seconds))
    return '%ds' % seconds if seconds < 60 else '%dm %02ds' % divmod(seconds, 60)

def progress_card(stage, done, total, started):
    steps = [('download', 'Downloading video'), ('cloud', 'Uploading to secure cloud'), ('scan', 'Safety scan'), ('link', 'Generating share link')]
    index = [k for k, _ in steps].index(stage)
    lines = ['<b>TANYORA · VIDEO PROCESSING</b>', '']
    for i, (_, label) in enumerate(steps):
        lines.append(('✅ ' if i < index else '⏳ ' if i == index else '▫️ ') + label)
    elapsed = max(time.monotonic() - started, 0.001)
    if total:
        fraction = done / total
        speed = done / elapsed
        eta = (total - done) / speed if speed > 0 else 0
        lines += ['', '<code>%s</code>  <b>%d%%</b>' % (bar(fraction), fraction * 100),
                  '%.1f / %.1f MB · %.1f MB/s' % (done / 1024**2, total / 1024**2, speed / 1024**2),
                  'Time left  <b>~%s</b>' % clock(eta)]
    else:
        lines += ['', 'Elapsed  <b>%s</b>' % clock(elapsed)]
    lines += ['', '<i>Keep this chat open — your link appears here automatically.</i>']
    return '\n'.join(lines)

def link_keyboard(text):
    match = LINK.search(text or '')
    rows = []
    if match:
        url = match.group(0)
        rows.append([{'text': '🔗 Open link', 'url': url}, {'text': '📋 Copy link', 'copy_text': {'text': url}}])
        rows.append([{'text': '📤 Share', 'url': 'https://t.me/share/url?url=' + url}])
    rows.append([{'text': '📊 Dashboard', 'url': 'https://app.tanyora.com/dashboard'}, {'text': '🤖 Bot Info', 'url': 'https://app.tanyora.com/bot-info'}])
    return {'inline_keyboard': rows}

def code_links(text):
    return LINK.sub(lambda m: '<code>' + m.group(0) + '</code>', text)

class Progress:
    def __init__(self, bot, chat_id, key):
        self.bot, self.chat_id, self.key, self.last, self.started = bot, chat_id, key, 0, time.monotonic()
    def __call__(self, stage, done=0, total=0, force=False):
        now = time.monotonic()
        if not force and now - self.last < 2.0:
            return
        self.last = now
        text = progress_card(stage, done, total, self.started)
        try:
            with STATUS_LOCK:
                entry = STATUS.get(self.key)
            if entry:
                api(self.bot, 'editMessageText', {'chat_id': self.chat_id, 'message_id': entry[0], 'text': text, 'parse_mode': 'HTML'})
            else:
                msg_id = api(self.bot, 'sendMessage', {'chat_id': self.chat_id, 'text': text, 'parse_mode': 'HTML'})['message_id']
                with STATUS_LOCK:
                    STATUS[self.key] = (msg_id, now)
        except Exception:
            pass  # progress is cosmetic; never fail the upload over it

class CountingReader:
    def __init__(self, source, callback, total):
        self.source, self.callback, self.total, self.done = source, callback, total, 0
    def read(self, n=-1):
        block = self.source.read(n)
        self.done += len(block)
        self.callback('cloud', self.done, self.total)
        return block

def token(bot):
    return os.environ[BOTS[bot]]

def webhook_secret(bot):
    return hashlib.sha256(('tanyora-telegram-webhook:' + token(bot)).encode()).hexdigest()

def api(bot, method, data):
    session = http_session()
    url = 'https://api.telegram.org/bot' + token(bot) + '/' + method
    for attempt in range(2):
        response = session.post(url, json=data, timeout=(5, 30))
        try:
            body = response.json()
            if response.status_code == 429 and attempt == 0:
                retry_after = min(10, int((body.get('parameters') or {}).get('retry_after', 2)))
                time.sleep(max(1, retry_after))
                continue
            if not response.ok or not body.get('ok'):
                raise RuntimeError('Telegram request failed (HTTP %s)' % response.status_code)
            return body.get('result')
        finally:
            response.close()
    raise RuntimeError('Telegram request failed after retry')

def private_message(update):
    message = update.get('message') or {}
    chat, sender = message.get('chat') or {}, message.get('from') or {}
    if chat.get('type') != 'private' or not isinstance(sender.get('id'), int) or chat.get('id') != sender['id'] or sender.get('is_bot'):
        return None
    return message

def message_link_text(message):
    parts = []
    for key in ('text', 'caption'):
        val = message.get(key)
        if isinstance(val, str) and val.strip():
            parts.append(val.strip())
    for key in ('entities', 'caption_entities'):
        for entity in (message.get(key) or []):
            if isinstance(entity, dict) and isinstance(entity.get('url'), str):
                parts.append(entity['url'].strip())
    keyboard = (message.get('reply_markup') or {}).get('inline_keyboard') or []
    for row in keyboard:
        if isinstance(row, list):
            for btn in row:
                if isinstance(btn, dict) and isinstance(btn.get('url'), str):
                    parts.append(btn['url'].strip())
    return '\n'.join(parts)

def source_slug(value):
    for candidate in re.findall(r'https://[^\s<>"\']+', value or ''):
        cleaned = candidate.rstrip('.,);!]}>"\'')
        try:
            url = urlsplit(cleaned)
        except ValueError:
            continue
        if url.scheme != 'https' or url.hostname not in ('tanyora.com', 'www.tanyora.com', 'app.tanyora.com') or url.username or url.password:
            continue
        match = re.fullmatch(r'/s/([A-Za-z0-9_-]{1,100})/?', url.path)
        if match:
            return match.group(1)
    return None

def terabox_url(value):
    for candidate in re.findall(r'https://[^\s<>"\']+', value or ''):
        cleaned = candidate.rstrip('.,);!]}>"\'')
        try:
            url = urlsplit(cleaned)
        except ValueError:
            continue
        host = (url.hostname or '').lower()
        if url.scheme != 'https' or url.username or url.password or not url.path or url.path == '/':
            continue
        if any(host == h or host.endswith('.' + h) for h in TERABOX_HOSTS):
            return cleaned
    return None

def resolve_terabox(tb_url):
    key = os.environ.get('XAPIVERSE_TERABOX_KEY', '').strip()
    if not key:
        return None, 'TeraBox converter is temporarily unavailable. Please try again later.'
    response = http_session().post(
        XAPIVERSE_TERABOX_URL,
        headers={'Content-Type': 'application/json', 'xAPIverse-Key': key},
        json={'url': tb_url},
        timeout=(10, 45),
    )
    try:
        if not response.ok:
            return None, 'Could not fetch this TeraBox link right now. Please verify the link and try again.'
        data = response.json()
    except ValueError:
        return None, 'TeraBox service returned an unexpected response. Please try again shortly.'
    finally:
        response.close()
    items = [i for i in (data.get('list') or []) if isinstance(i, dict) and str(i.get('is_dir', '0')) != '1' and i.get('normal_dlink')]
    if data.get('status') != 'success' or not items:
        return None, 'No downloadable video was found at this TeraBox link.'
    item = next((i for i in items if i.get('type') == 'video'), items[0])
    raw_name = os.path.basename(item.get('name') or item.get('file_path') or 'terabox-video.mp4')[:180]
    ext_match = re.search(r'\.(mp4|mov|mkv|webm|avi|m4v)$', raw_name, re.I)
    if not ext_match:
        if item.get('type') == 'video':
            raw_name = (raw_name[:175] or 'terabox-video') + '.mp4'
            ext = '.mp4'
        else:
            return None, 'Only supported video files (MP4, MOV, MKV, WEBM, AVI or M4V) can be converted here.'
    else:
        ext = '.' + ext_match.group(1).lower()
    size = int(item.get('size') or 0)
    if size > MAX_TERABOX_BYTES:
        return None, 'This TeraBox video exceeds the 100 MB safety-scan limit. Send a video up to 100 MB.'
    dlink = str(item.get('normal_dlink') or '').strip()
    if urlsplit(dlink).scheme != 'https':
        return None, 'TeraBox did not provide a secure download link for this file.'
    return {'name': raw_name, 'size': size, 'dlink': dlink, 'mime': VIDEO_MIMES.get(ext, 'video/mp4')}, None

def import_terabox(bot, update_id, owner, telegram_id, tb_url, progress=None):
    progress = progress or (lambda *a, **k: None)
    with db() as conn, conn.cursor() as cur:
        cur.execute('SELECT file_id FROM public.telegram_inbox WHERE bot=%s AND update_id=%s', (bot, update_id))
        saved = cur.fetchone()
        if saved and saved[0]:
            return saved[0], None
    meta, error = resolve_terabox(tb_url)
    if error:
        return None, error
    name, expected_size, dlink, mime = meta['name'], meta['size'], meta['dlink'], meta['mime']
    path = str(owner) + '/terabox-' + str(uuid.uuid4()) + '-' + name
    with tempfile.TemporaryFile() as temporary:
        with http_session().get(dlink, headers={'Accept-Encoding': 'identity'}, stream=True, timeout=(15, 180), allow_redirects=True) as response:
            if not response.ok:
                return None, 'Could not download the video from TeraBox. Please try again.'
            header_size = int(response.headers.get('Content-Length') or 0) if (response.headers.get('Content-Length') or '').isdigit() else 0
            declared = header_size or expected_size
            if declared > MAX_TERABOX_BYTES:
                return None, 'This TeraBox video exceeds the 100 MB safety-scan limit. Send a video up to 100 MB.'
            if declared:
                progress('download', 0, declared, force=True)
            total = 0
            for chunk in response.iter_content(262144):
                if not chunk:
                    continue
                total += len(chunk)
                if total > MAX_TERABOX_BYTES:
                    return None, 'This TeraBox video exceeds the 100 MB safety-scan limit. Send a video up to 100 MB.'
                temporary.write(chunk)
                progress('download', total, declared or total)
        if total <= 0:
            return None, 'TeraBox returned an empty file. Please try another link.'
        temporary.seek(0)
        progress('cloud', 0, total, force=True)
        drive_id = drive.upload(CountingReader(temporary, progress, total), name, mime, total)
        progress('scan', force=True)
    try:
        with db() as conn, conn.cursor() as cur:
            if str(connected(cur, telegram_id)) != str(owner):
                raise PermissionError('Account disconnected')
            cur.execute('INSERT INTO public.drive_objects(storage_path,drive_id,owner_id,size,mime) VALUES(%s,%s,%s,%s,%s)', (path, drive_id, owner, total, mime))
            cur.execute("INSERT INTO public.files(owner_id,name,file_type,mime,size,storage_path,source) VALUES(%s,%s,'video',%s,%s,%s,'original') RETURNING id", (owner, name, mime, total, path))
            fid = cur.fetchone()[0]
            cur.execute('UPDATE public.telegram_inbox SET file_id=%s WHERE bot=%s AND update_id=%s', (fid, bot, update_id))
        return fid, None
    except Exception:
        drive.delete(drive_id)
        raise

def connected(cur, telegram_id):
    cur.execute('SELECT p.id FROM public.telegram_accounts t JOIN public.profiles p ON p.id=t.user_id WHERE t.telegram_id=%s AND NOT p.blocked', (telegram_id,))
    row = cur.fetchone()
    return row[0] if row else None

def blocked_reason(cur, telegram_id):
    cur.execute('SELECT p.blocked, p.block_reason FROM public.telegram_accounts t JOIN public.profiles p ON p.id=t.user_id WHERE t.telegram_id=%s', (telegram_id,))
    row = cur.fetchone()
    if not row or not row[0]:
        return None
    return (row[1] or '').strip() or 'Violation of Tanyora Terms of Service.'

def pair(cur, telegram_id, code):
    stable = bool(re.fullmatch(r'[A-Za-z]{15}', code))
    if not stable and not re.fullmatch(r'[a-f0-9]{32}', code):
        return False
    if stable:
        cur.execute('SELECT k.user_id FROM public.telegram_api_keys k JOIN public.profiles p ON p.id=k.user_id WHERE api_key=%s AND NOT p.blocked', (code,))
    else:
        cur.execute('DELETE FROM public.telegram_pairing tp USING public.profiles p WHERE tp.user_id=p.id AND NOT p.blocked AND tp.code_hash=%s AND tp.expires_at>now() RETURNING tp.user_id', (hashlib.sha256(code.encode()).hexdigest(),))
    row = cur.fetchone()
    if not row:
        return False
    cur.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,3199))', (str(row[0]),))
    cur.execute('SELECT telegram_id FROM public.telegram_accounts WHERE user_id=%s', (row[0],))
    existing = cur.fetchone()
    if existing and existing[0] != telegram_id:
        return False
    cur.execute('DELETE FROM public.telegram_accounts WHERE user_id=%s OR telegram_id=%s', (row[0], telegram_id))
    cur.execute('INSERT INTO public.telegram_accounts(telegram_id,user_id) VALUES(%s,%s)', (telegram_id, row[0]))
    return True

def profile(cur, owner):
    cur.execute('SELECT display_name,balance,referral_earnings,coalesce(referral_random_code,referral_code) FROM public.profiles WHERE id=%s', (owner,))
    name, balance, commission, code = cur.fetchone()
    cur.execute('SELECT count(*),coalesce(sum(size),0),coalesce(sum(views),0) FROM public.files WHERE owner_id=%s', (owner,))
    files, size, raw_views = cur.fetchone()
    cur.execute('SELECT coalesce((SELECT earning_percent FROM public.payout_settings WHERE id),100)')
    percent = cur.fetchone()[0]
    cur.execute('SELECT count(*) FROM public.profiles WHERE referred_by=%s', (owner,))
    referrals = cur.fetchone()[0]
    return ('<b>TANYORA · ACCOUNT OVERVIEW</b>\n%s\n\n<b>Library</b>\nFiles  <b>%s</b>\nStorage  <b>%.1f MB</b>\nCounted views  <b>%s</b>\n\n<b>Referrals &amp; earnings</b>\nReferrals  <b>%s</b>\nCommission  <b>$%.4f</b>\nBalance  <b>$%.4f</b>\n\n<b>Your referral link</b>\nhttps://tanyora.com/r/%s\n\n10%% referral commission · No signup bonus' % (html.escape(name or 'Your account'), files, size / 1024**2, int(raw_views * percent / 100), referrals, commission, balance, html.escape(code)))

def convert(cur, owner, slug):
    cur.execute('SELECT id,owner_id,name,file_type,mime,size,storage_path FROM public.files WHERE slug=%s AND public.file_is_shareable(id) FOR UPDATE', (slug,))
    row = cur.fetchone()
    if not row:
        return 'This link is unavailable, expired or awaiting safety checks.'
    fid, original, name, kind, mime, size, path = row
    if str(original) == str(owner):
        return '<b>ℹ️ YOUR OWN FILE</b>\n\nThis file already belongs to your account.\n\nhttps://tanyora.com/s/' + slug
    cur.execute("SELECT slug FROM public.files WHERE owner_id=%s AND parent_file_id=%s AND source='converted' LIMIT 1", (owner, fid))
    existing = cur.fetchone()
    if existing:
        return '<b>🔁 ALREADY CONVERTED</b>\n\nThis link is already in your My Files.\n\n<b>Your share link</b>\nhttps://tanyora.com/s/' + existing[0]
    cur.execute("INSERT INTO public.files(owner_id,name,file_type,mime,size,storage_path,source,parent_file_id) VALUES(%s,%s,%s,%s,%s,%s,'converted',%s) RETURNING slug", (owner, name, kind, mime, size, path, fid))
    return '<b>✅ LINK CONVERTED</b>\n\nAdded to your My Files. You earn 95% of its counted views; the original owner receives 5%.\n\n<b>Your new share link</b>\nhttps://tanyora.com/s/' + cur.fetchone()[0]

def upload(bot, update_id, owner, media, progress=None):
    progress = progress or (lambda *a, **k: None)
    size = media.get('file_size', 0)
    if not isinstance(size, int) or not 0 < size <= MAX_TELEGRAM_BYTES:
        return None, 'Telegram uploads support videos up to 20 MB here. Use the Tanyora app or website for larger files.'
    mime = media.get('mime_type', 'video/mp4')
    name = os.path.basename(media.get('file_name', 'telegram-video.mp4'))[:180]
    if not mime.startswith('video/') or not re.search(r'\.(mp4|mov|mkv|webm|avi|m4v)$', name, re.I):
        return None, 'Send a supported video file (MP4, MOV, MKV, WEBM, AVI or M4V).'
    with db() as conn, conn.cursor() as cur:
        cur.execute('SELECT file_id FROM public.telegram_inbox WHERE bot=%s AND update_id=%s', (bot, update_id))
        saved = cur.fetchone()
        if saved and saved[0]:
            return saved[0], None
    remote = api(bot, 'getFile', {'file_id': media['file_id']})
    remote_path = remote.get('file_path', '')
    if not re.fullmatch(r'[A-Za-z0-9_./-]+', remote_path) or '..' in remote_path.split('/'):
        raise RuntimeError('Invalid Telegram file path')
    path = str(owner) + '/telegram-' + str(uuid.uuid4()) + '-' + name
    with tempfile.TemporaryFile() as temporary:
        with http_session().get('https://api.telegram.org/file/bot' + token(bot) + '/' + remote_path, stream=True, timeout=(10, 90)) as response:
            if not response.ok:
                raise RuntimeError('Telegram download unavailable')
            total = 0
            for chunk in response.iter_content(65536):
                total += len(chunk)
                if total > size or total > MAX_TELEGRAM_BYTES:
                    raise RuntimeError('Invalid video size')
                temporary.write(chunk)
                progress('download', total, size)
        if total != size:
            raise RuntimeError('Incomplete video download')
        temporary.seek(0)
        progress('cloud', 0, size, force=True)
        drive_id = drive.upload(CountingReader(temporary, progress, size), name, mime, size)
        progress('scan', force=True)
    try:
        with db() as conn, conn.cursor() as cur:
            if str(connected(cur, media['_telegram_id'])) != str(owner):
                raise PermissionError('Account disconnected')
            cur.execute('INSERT INTO public.drive_objects(storage_path,drive_id,owner_id,size,mime) VALUES(%s,%s,%s,%s,%s)', (path, drive_id, owner, size, mime))
            cur.execute("INSERT INTO public.files(owner_id,name,file_type,mime,size,storage_path,source) VALUES(%s,%s,'video',%s,%s,%s,'original') RETURNING id", (owner, name, mime, size, path))
            fid = cur.fetchone()[0]
            cur.execute('UPDATE public.telegram_inbox SET file_id=%s WHERE bot=%s AND update_id=%s', (fid, bot, update_id))
        return fid, None
    except Exception:
        drive.delete(drive_id)
        raise

def process(bot, update_id, payload, saved_file, progress=None):
    message = private_message(payload)
    if not message:
        return None, True
    telegram_id = message['from']['id']
    text = (message.get('text') or message.get('caption') or '').strip()
    link_text = message_link_text(message)
    command, _, argument = text.partition(' ')
    command = command.split('@')[0].lower()
    with db() as conn, conn.cursor() as cur:
        if command == '/api':
            return ('<b>ACCOUNT CONNECTED</b>\n\nYour account is ready across all official Tanyora bots.\n\n/profile — Account overview\nVideo Uploader — Send your video\nOC Converter — Send a Tanyora link\nTeraBox Converter — Send a TeraBox link' if pair(cur, telegram_id, argument.strip()) else '<b>Connection unavailable</b>\nCheck your private API key in Bot Info. A key already connected to another Telegram account cannot be reassigned here.'), True
        if command in ('/start', '/help'):
            if bot == 'terabox':
                return (
                    '<b>TANYORA · TERABOX CONVERTER</b>\n\n'
                    'Convert TeraBox video links into Tanyora share links saved directly to your My Files.\n\n'
                    '<b>How to use</b>\n'
                    '1. Copy your permanent key from <b>Bot Info</b> and send:\n'
                    '<code>/api &lt;your key&gt;</code>\n'
                    '2. Paste any HTTPS TeraBox video link here:\n'
                    '<code>https://1024terabox.com/s/...</code>\n'
                    '<code>https://terasharefile.com/s/...</code>\n'
                    '3. Your video is downloaded, uploaded to secure cloud, safety-scanned, and returned with your Tanyora share link.\n\n'
                    '<b>Supported</b>\n'
                    'MP4, MOV, MKV, WEBM, AVI, M4V · Up to 100 MB\n\n'
                    '/profile — Account overview\n'
                    '/help — Usage instructions'
                ), True
            detail = {
                'profile': 'Account, library, counted views and referral earnings.',
                'upload': 'Send a video up to 20 MB. Your share link arrives after safety checks.',
                'oc': 'Send a Tanyora share link to add its converted copy to your library.',
            }[bot]
            title = {'profile': 'PROFILE', 'upload': 'VIDEO UPLOADER', 'oc': 'OC CONVERTER'}[bot]
            return '<b>TANYORA · ' + title + '</b>\n\n' + detail + '\n\n<b>Account connection</b>\nCopy your permanent key from Bot Info and send:\n<code>/api &lt;your key&gt;</code>\n\n/profile — Account overview\n/help — Bot commands', True
        owner = connected(cur, telegram_id)
        if not owner:
            reason = blocked_reason(cur, telegram_id)
            if reason is not None:
                return '<b>🚫 ACCOUNT BLOCKED</b>\n\nYour Tanyora account has been suspended.\n\n<b>Reason</b>\n' + html.escape(reason), True
            return '<b>🔐 ACCOUNT NOT CONNECTED</b>\n\nCopy your permanent key from Bot Info and send:\n<code>/api &lt;your key&gt;</code>', True
        if bot == 'profile' or command == '/profile':
            return profile(cur, owner), True
        if bot == 'oc':
            slug = source_slug(argument if command == '/convert' else link_text)
            return (convert(cur, owner, slug) if slug else 'Send an HTTPS Tanyora share link: https://tanyora.com/s/…'), True
    if bot == 'terabox':
        tb_url = terabox_url(link_text)
        if not tb_url and not saved_file:
            return (
                '<b>🔗 SEND A TERABOX LINK</b>\n\n'
                'Paste any valid HTTPS TeraBox video link (up to 100 MB), for example:\n'
                '<code>https://1024terabox.com/s/...</code>\n'
                '<code>https://terasharefile.com/s/...</code>\n\n'
                'Send /help for full instructions.'
            ), True
        fid, error = (saved_file, None) if saved_file else import_terabox(bot, update_id, owner, telegram_id, tb_url, progress)
        if error:
            return error, True
        with db() as conn, conn.cursor() as cur:
            cur.execute('SELECT slug,scan_status,public.file_is_shareable(id),name,size FROM public.files WHERE id=%s AND owner_id=%s', (fid, owner))
            row = cur.fetchone()
        if not row:
            return 'File no longer available.', True
        slug, scan, ready, fname, fsize = row
        if ready:
            size_mb = (fsize or 0) / 1024**2
            return (
                '<b>✅ TERABOX LINK CONVERTED</b>\n\n'
                '<b>File</b>  %s (%.1f MB)\n'
                'Saved to My Files on the app and website.\n\n'
                '<b>Your Tanyora share link</b>\n'
                'https://tanyora.com/s/%s\n\n'
                'Tap the link to copy it, or use the buttons below.'
            ) % (html.escape(fname or 'video.mp4'), size_mb, slug), True
        if scan in ('pending', 'scanning'):
            if progress:
                progress('scan')
            return None, False
        return 'Video is in My Files, but sharing is blocked by safety checks. Check your website file status.', True
    if bot == 'upload':
        media = message.get('video') or message.get('document')
        if not media:
            return 'Send a video to upload it to your Tanyora account (up to 20 MB).', True
        media = {**media, '_telegram_id': telegram_id}
        fid, error = (saved_file, None) if saved_file else upload(bot, update_id, owner, media, progress)
        if error:
            return error, True
        with db() as conn, conn.cursor() as cur:
            cur.execute('SELECT slug,scan_status,public.file_is_shareable(id) FROM public.files WHERE id=%s AND owner_id=%s', (fid, owner))
            row = cur.fetchone()
        if not row:
            return 'File no longer available.', True
        slug, scan, ready = row
        if ready:
            return '<b>✅ VIDEO READY</b>\n\nSaved to My Files on the app and website.\n\n<b>Your share link</b>\nhttps://tanyora.com/s/' + slug + '\n\nTap the link to copy it, or use the buttons below.', True
        if scan in ('pending', 'scanning'):
            if progress:
                progress('scan')
            return None, False
        return 'Upload is in My Files, but sharing is blocked by safety checks. Check your website file status.', True
    return 'Use /help for available commands.', True

def worker(lane='commands'):
    while True:
        try:
            with db() as lease, lease.cursor() as cur:
                media_filter = (
                    "((bot='upload' AND (payload->'message' ? 'video' OR payload->'message' ? 'document')) "
                    "OR (bot='terabox' AND ("
                    "coalesce(payload->'message'->>'text','') ~ 'https://' "
                    "OR coalesce(payload->'message'->>'caption','') ~ 'https://' "
                    "OR coalesce((payload->'message'->'entities')::text,'') ~ 'https://' "
                    "OR coalesce((payload->'message'->'caption_entities')::text,'') ~ 'https://' "
                    "OR coalesce((payload->'message'->'reply_markup')::text,'') ~ 'https://')))"
                )
                condition = media_filter if lane == 'media' else 'NOT (' + media_filter + ')'
                cur.execute("SELECT bot,update_id,payload,file_id,result FROM public.telegram_inbox WHERE state='pending' AND attempts<5 AND (attempts=0 AND file_id IS NULL OR updated_at<now()-interval '1 second') AND ("+condition+") ORDER BY updated_at LIMIT 8")
                candidates = cur.fetchall()
                row = None
                for candidate in candidates:
                    cur.execute('SELECT pg_try_advisory_lock(hashtextextended(%s,3199003))', (candidate[0]+':'+str(candidate[1]),))
                    if cur.fetchone()[0]:
                        cur.execute("SELECT state FROM public.telegram_inbox WHERE bot=%s AND update_id=%s", candidate[:2])
                        if cur.fetchone()[0] == 'pending':
                            row = candidate
                            break
                if not row:
                    WAKE.wait(0.25); WAKE.clear()
                    continue
                bot, update_id, payload, fid, result = row
                try:
                    if result is None:
                        message = private_message(payload)
                        progress = Progress(bot, message['chat']['id'], (bot, update_id)) if lane == 'media' and message else None
                        with STATUS_LOCK:
                            has_status = (bot, update_id) in STATUS
                        if progress and not has_status:
                            progress('download', 0, 0, force=True)
                        result, done = process(bot, update_id, payload, fid, progress)
                        if not done:
                            cur.execute('UPDATE public.telegram_inbox SET updated_at=now() WHERE bot=%s AND update_id=%s', (bot, update_id)); lease.commit(); continue
                        cur.execute('UPDATE public.telegram_inbox SET result=%s WHERE bot=%s AND update_id=%s', (result, bot, update_id)); lease.commit()
                    message = private_message(payload)
                    if result and message:
                        body = {'chat_id': message['chat']['id'], 'text': code_links(result), 'parse_mode': 'HTML', 'link_preview_options': {'is_disabled': True}, 'reply_markup': link_keyboard(result)}
                        with STATUS_LOCK:
                            entry = STATUS.pop((bot, update_id), None)
                        status = entry[0] if entry else None
                        try:
                            if not status:
                                raise LookupError
                            api(bot, 'editMessageText', {**body, 'message_id': status})
                        except Exception:
                            api(bot, 'sendMessage', body)
                        if bot == 'upload' and LINK.search(result) and (message.get('video') or message.get('document')):
                            try:  # link is ready: remove the original video from the chat
                                api(bot, 'deleteMessage', {'chat_id': message['chat']['id'], 'message_id': message['message_id']})
                            except Exception:
                                pass
                    cur.execute("UPDATE public.telegram_inbox SET state='done',payload='{}',updated_at=now() WHERE bot=%s AND update_id=%s", (bot, update_id))
                except Exception:
                    # No provider URLs, message text, identities or credentials in logs.
                    cur.execute('UPDATE public.telegram_inbox SET attempts=attempts+1,updated_at=now() WHERE bot=%s AND update_id=%s', (bot, update_id))
                lease.commit()
        except Exception:
            time.sleep(5)

def maintenance():
    while True:
        time.sleep(1800)
        try:
            cutoff = time.monotonic() - 3600
            with STATUS_LOCK:
                stale = [k for k, v in STATUS.items() if v[1] < cutoff]
                for k in stale:
                    STATUS.pop(k, None)
            with db() as conn, conn.cursor() as cur:
                cur.execute("DELETE FROM public.telegram_inbox WHERE state='done' AND updated_at < now() - interval '7 days'")
        except Exception:
            pass

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        self.send_response(200 if self.path == '/health' else 404); self.end_headers()

    def do_POST(self):
        bot = self.path.removeprefix('/api/public/telegram/').strip('/')
        if bot not in BOTS or not hmac.compare_digest(self.headers.get('X-Telegram-Bot-Api-Secret-Token', ''), webhook_secret(bot)):
            self.send_response(401); self.end_headers(); return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 65536:
                raise ValueError('Invalid body')
            payload = json.loads(self.rfile.read(length))
            update_id = payload.get('update_id')
            if not isinstance(update_id, int):
                raise ValueError('Invalid update')
            with db() as conn, conn.cursor() as cur:
                cur.execute('INSERT INTO public.telegram_inbox(bot,update_id,payload) VALUES(%s,%s,%s) ON CONFLICT DO NOTHING', (bot, update_id, json.dumps(payload)))
            WAKE.set()
            self.send_response(200); self.end_headers()
        except (ValueError, TypeError):
            self.send_response(400); self.end_headers()
        except Exception:
            self.send_response(503); self.end_headers()

if __name__ == '__main__':
    for _ in range(COMMAND_WORKERS):
        threading.Thread(target=worker, args=('commands',), daemon=True).start()
    for _ in range(MEDIA_WORKERS):
        threading.Thread(target=worker, args=('media',), daemon=True).start()
    threading.Thread(target=maintenance, daemon=True).start()
    ThreadingHTTPServer(('127.0.0.1', 3201), Handler).serve_forever()