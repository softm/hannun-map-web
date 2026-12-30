"""Serve only the built site, at its published base path. No SPA fallback."""
from contextlib import contextmanager
from html.parser import HTMLParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import quote, unquote, urljoin, urlsplit
import gzip
import json
import mimetypes
import re

SITES = {
    'dolbomhannun':'https://dolbomhannun.kr/',
    'evchargingstation':'https://ev.softm.net/',
    'hydrogenstation':'https://softm.github.io/hydrogenstation/',
    'juyuhannun':'https://juyuhannun.softm.net/',
    'bunyanghannun':'https://softm.github.io/bunyanghannun/',
    'huyanghannun':'https://huyanghannun.softm.net/',
}


def require(ok, message):
    if not ok:
        raise AssertionError(message)


class Document(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.page, self.base, self.refs = page, page, []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'base' and a.get('href'):
            self.base = urljoin(self.page, a['href'])
        if tag == 'link' and a.get('rel') in ('stylesheet','icon','apple-touch-icon','manifest','modulepreload'):
            self.refs.append((False, a.get('href')))
        if tag in ('script','img','source','iframe') and a.get('src'):
            self.refs.append((tag == 'iframe', a['src']))
        if tag == 'html' and a.get('data-entity'):
            self.refs.append((False, a['data-entity']))
        if tag in ('a','area') and 'href' in a:
            self.refs.append(('download' not in a, a['href']))
        if tag == 'form' and a.get('action'):
            self.refs.append((True, a['action']))


class Site:
    def __init__(self, name, root):
        self.name, self.root = name, root.resolve()
        self.public = SITES[name]
        self.prefix = urlsplit(self.public).path
        self.local = self.public
        self.errors, self.previous = [], False

    def file(self, path):
        decoded = unquote(path)
        require(decoded.startswith(self.prefix), f'outside base path: {path}')
        dest = (self.root/decoded[len(self.prefix):]).resolve()
        if dest.is_dir():
            dest = (dest/'index.html').resolve()
        require(dest.is_relative_to(self.root) and dest.is_file() and dest.stat().st_size, f'404 or empty: {path}')
        return dest

    def check(self, url, navigation=True):
        ref = urlsplit(url)
        if ref.scheme not in ('http','https'):
            require(ref.scheme in ('tel','mailto','sms','data','blob','geo','intent','nmap','kakaomap'), f'invalid link {url}')
            return
        if ref.netloc not in {urlsplit(self.public).netloc, urlsplit(self.local).netloc}:
            return
        if ref.netloc == "softm.github.io" and ref.path.startswith(("/shared/", "/cheongyakhannun/")):
            return
        if navigation and not re.search(r'\.(?:pdf|zip|json|gz|png|webp|jpe?g|csv|xlsx|apk)$', ref.path, re.I):
            require(unquote(ref.path).startswith(self.prefix+'new/'), f'old route: {url}')
        require('..' not in unquote(ref.path).split('/'), f'escaped scope: {url}')
        self.file(ref.path)

    def scan(self):
        home = self.file(self.prefix).read_text()
        require('data-entity=' not in home and 'new/app.mjs' not in home, 'default home replaced')
        expected = ['new/','new/privacy.html','sw.js','manifest.webmanifest']
        if self.name != 'huyanghannun':
            expected += ['new/data-status.html']
        if self.name not in ('dolbomhannun','hydrogenstation'):
            expected += ['new/guide/', 'new/region/']
        if self.name in ('bunyanghannun','juyuhannun'):
            expected += ['new/delete-account.html']
        if self.name == 'juyuhannun':
            expected += ['new/download.html','new/energy.html']
            for path in ('highway','stations','nationwide/latest','nationwide/search'):
                obj = self.file(self.prefix+'data/'+path+'.json.gz')
                json.loads(gzip.decompress(obj.read_bytes()))
        if self.name == 'bunyanghannun':
            expected += ['data/notices.json']
        if self.name == 'hydrogenstation':
            expected += ['data/manifest.json']
        if self.name == 'dolbomhannun':
            expected += ['new/'+n+'.html' for n in ('care-account','care-saved','care-cost','care-analysis','care-mypage','service-guide')]
        for name in expected:
            self.file(self.prefix+name)
        manifest = json.loads(self.file(self.prefix+'manifest.webmanifest').read_text())
        for icon in manifest.get('icons', []):
            self.check(urljoin(self.public, icon['src']), False)
        documents = list((self.root/'new').rglob('*.html'))
        total = 0
        for path in documents:
            page = urljoin(self.public, quote(path.relative_to(self.root).as_posix()))
            doc = Document(page)
            doc.feed(path.read_text())
            for nav, value in doc.refs:
                try:
                    self.check(urljoin(doc.base, value or ''), nav)
                except AssertionError as exc:
                    raise AssertionError(f'{page} -> {value}: {exc}') from exc
                total += 1
        print(f'{self.name}: checked {len(documents)} /new/ documents, {total} references', flush=True)

    @contextmanager
    def serve(self):
        site = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *args):
                pass

            def do_GET(self):
                path = urlsplit(self.path).path
                if path == site.prefix+'new/__probe__':
                    content, mime = b'<link rel="icon" href="data:,">', 'text/html'
                else:
                    try:
                        file = site.file(path)
                    except AssertionError as exc:
                        site.errors.append(str(exc))
                        self.send_error(404)
                        return
                    content = file.read_bytes()
                    mime = mimetypes.guess_type(file.name)[0] or 'application/octet-stream'
                    if file.suffix in ('.mjs','.js'):
                        mime = 'text/javascript'
                    if file == site.root/'sw.js' and site.previous:
                        content = old_worker(content)
                self.send_response(200)
                self.send_header('Cache-Control','no-store')
                self.send_header('Content-Type',mime)
                self.send_header('Content-Length',str(len(content)))
                self.end_headers()
                try:
                    self.wfile.write(content)
                except (BrokenPipeError, ConnectionResetError):
                    pass

        with ThreadingHTTPServer(('127.0.0.1',0), Handler) as server:
            self.local = f'http://127.0.0.1:{server.server_port}{self.prefix}'
            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                yield
            finally:
                server.shutdown()
                thread.join()


CACHE = re.compile(rb"""const CACHE(?:_NAME)?\s*=\s*['"]([^'"]+)""")


def old_worker(body):
    # Keep the actual install, scope and cache cleanup rules. Change the old cache ID only.
    match = CACHE.search(body)
    require(match, 'unknown worker cache declaration')
    return body[:match.end(1)]+b'-previous-ci'+body[match.end(1):]


def cache_name(site):
    cache = CACHE.search((site.root/'sw.js').read_bytes())[1].decode()
    if site.name == 'dolbomhannun':
        cache += re.search(r'HOMECARE_MEMBER_REVISION="([^"]+)', (site.root/'member-shell.js').read_text())[1]
    return cache
