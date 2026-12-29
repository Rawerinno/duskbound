"""One-click Duskbound browser launcher; all game files are bundled in the EXE."""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import secrets
import sys
import threading
import time
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

VERSION = "0.14.0"
APP = "duskbound"
DEFAULT_PORT = 8769
ROOT = Path(__file__).resolve().parent
ASSETS = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/index.html": ("index.html", "text/html; charset=utf-8"),
    "/style.css": ("style.css", "text/css; charset=utf-8"),
    "/art.js": ("art.js", "application/javascript; charset=utf-8"),
    "/cards-art.js": ("cards-art.js", "application/javascript; charset=utf-8"),
    "/act-sprites-a.js": ("act-sprites-a.js", "application/javascript; charset=utf-8"),
    "/act-sprites-b.js": ("act-sprites-b.js", "application/javascript; charset=utf-8"),
    "/campaign-art.js": ("campaign-art.js", "application/javascript; charset=utf-8"),
    "/elite-art.js": ("elite-art.js", "application/javascript; charset=utf-8"),
    "/sprites.js": ("sprites.js", "application/javascript; charset=utf-8"),
    "/world-art.js": ("world-art.js", "application/javascript; charset=utf-8"),
    "/sound-bank.js": ("sound-bank.js", "application/javascript; charset=utf-8"),
    "/sound.js": ("sound.js", "application/javascript; charset=utf-8"),
    "/potion-art.js": ("potion-art.js", "application/javascript; charset=utf-8"),
    "/relic-expansion-art.js": ("relic-expansion-art.js", "application/javascript; charset=utf-8"),
    "/relic-vault-a.js": ("relic-vault-a.js", "application/javascript; charset=utf-8"),
    "/relic-vault-b.js": ("relic-vault-b.js", "application/javascript; charset=utf-8"),
    "/invasion-art.js": ("invasion-art.js", "application/javascript; charset=utf-8"),
    "/menagerie-a.js": ("menagerie-a.js", "application/javascript; charset=utf-8"),
    "/menagerie-b.js": ("menagerie-b.js", "application/javascript; charset=utf-8"),
    "/menagerie-c.js": ("menagerie-c.js", "application/javascript; charset=utf-8"),
    "/nightfall-a.js": ("nightfall-a.js", "application/javascript; charset=utf-8"),
    "/nightfall-b.js": ("nightfall-b.js", "application/javascript; charset=utf-8"),
    "/rift-art.js": ("rift-art.js", "application/javascript; charset=utf-8"),
    "/rift-sound.js": ("rift-sound.js", "application/javascript; charset=utf-8"),
    "/game.js": ("game.js", "application/javascript; charset=utf-8"),
    "/app.js": ("app.js", "application/javascript; charset=utf-8"),
}

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())

def data_dir():
    if os.name == "nt":
        return Path(os.environ.get("LOCALAPPDATA") or Path.home() / "AppData" / "Local") / "Duskbound"
    return Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local" / "share") / APP

def acquire_lock(path):
    stream = path.open("a+b")
    try:
        if os.name == "nt":
            import msvcrt
            stream.seek(0, os.SEEK_END)
            if stream.tell() == 0:
                stream.write(b"0")
                stream.flush()
            stream.seek(0)
            msvcrt.locking(stream.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(stream.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        return stream
    except OSError:
        stream.close()
        return None

def handler_for(root, token):
    # Preload only explicit game assets. Never expose the user's filesystem.
    assets = {url: (root.joinpath(name).read_bytes(), mime) for url, (name, mime) in ASSETS.items()}
    health = json.dumps({"app": APP, "token": token, "version": VERSION}).encode()
    class Handler(BaseHTTPRequestHandler):
        server_version = "Duskbound"
        def log_message(self, *_):
            pass
        def respond(self, code, body, mime, head=False):
            self.send_response(code)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("X-Frame-Options", "DENY")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
            self.end_headers()
            if not head:
                try:
                    self.wfile.write(body)
                except (BrokenPipeError, ConnectionResetError):
                    pass
        def serve(self, head=False):
            port = self.server.server_address[1]
            hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}
            if port == 80:
                hosts |= {"127.0.0.1", "localhost"}
            host = self.headers.get_all("Host") or []
            origins = self.headers.get_all("Origin") or []
            if len(host) != 1 or host[0] not in hosts or len(origins) > 1 or (origins and origins[0] not in {"http://" + h for h in hosts}):
                return self.respond(403, b"Local access only.", "text/plain", head)
            if self.path == "/api/launcher-health":
                return self.respond(200, health, "application/json", head)
            if self.path not in assets:
                return self.respond(404, b"Not found.", "text/plain", head)
            body, mime = assets[self.path]
            return self.respond(200, body, mime, head)
        def do_GET(self):
            self.serve()
        def do_HEAD(self):
            self.serve(True)
        def do_POST(self):
            self.respond(405, b"Read-only game server.", "text/plain")
    return Handler

def active_url(path, expected_port):
    try:
        info = json.loads(path.read_text(encoding="utf-8"))
        port, token = info["port"], info["token"]
        if type(port) is not int or not 1 <= port <= 65535 or (expected_port and port != expected_port):
            return None
        if not isinstance(token, str) or len(token) != 32:
            return None
        url = f"http://127.0.0.1:{port}"
        with OPENER.open(url + "/api/launcher-health", timeout=1) as response:
            result = json.loads(response.read(4096))
        if result.get("app") == APP and result.get("token") == token:
            return url, result.get("version")
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        pass
    return None

def open_page(url, no_browser=False):
    if no_browser:
        return
    try:
        if webbrowser.open_new_tab(url):
            return
    except Exception:
        pass
    print("Open this address in your browser: " + url, flush=True)

def launch(args):
    directory = args.data_dir
    directory.mkdir(parents=True, exist_ok=True)
    metadata = directory / "launcher.json"
    lock = acquire_lock(directory / "launcher.lock")
    if lock is None:
        for _ in range(24):
            existing = active_url(metadata, args.port)
            if existing:
                url, version = existing
                if version != VERSION:
                    print(f"Duskbound {version} is already running. Close its launcher first to use {VERSION}.", flush=True)
                else:
                    print("Duskbound is already running: " + url, flush=True)
                open_page(url, args.no_browser)
                return 0
            time.sleep(.25)
        raise OSError("Another Duskbound launcher is starting or busy. Close it and retry.")
    server = None
    try:
        token = secrets.token_hex(16)
        try:
            server = ThreadingHTTPServer(("127.0.0.1", args.port), handler_for(ROOT, token))
        except OSError as exc:
            raise OSError(f"Cannot use local port {args.port}. Close the program using it and retry. A fixed address keeps your browser saves available.") from exc
        port = server.server_address[1]
        url = f"http://127.0.0.1:{port}"
        tmp = directory / "launcher.tmp"
        tmp.write_text(json.dumps({"port": port, "token": token, "version": VERSION}), encoding="utf-8")
        tmp.replace(metadata)
        print(f"DUSKBOUND · CITADEL OF EMBERS v{VERSION}", flush=True)
        print(url, flush=True)
        print("Your browser will open automatically. Keep this window open while playing.", flush=True)
        print("Close this window or press Ctrl+C to stop the local launcher.", flush=True)
        threading.Thread(target=open_page, args=(url, args.no_browser), daemon=True).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
        return 0
    finally:
        if server:
            server.server_close()
        try:
            metadata.unlink(missing_ok=True)
        except OSError:
            pass
        lock.close()

def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="Local port; use 0 for tests.")
    parser.add_argument("--data-dir", type=Path, default=data_dir())
    parser.add_argument("--no-browser", action="store_true", help="Do not launch a browser (for tests).")
    args = parser.parse_args(argv)
    if not 0 <= args.port <= 65535:
        parser.error("Port must be from 0 to 65535.")
    try:
        return launch(args)
    except (OSError, ValueError) as exc:
        print(f"Startup failed: {exc}", file=sys.stderr, flush=True)
        if getattr(sys, "frozen", False) and not args.no_browser and sys.stdin and sys.stdin.isatty():
            try:
                input("Press Enter to close.")
            except (EOFError, KeyboardInterrupt):
                pass
        return 1

if __name__ == "__main__":
    raise SystemExit(main())
