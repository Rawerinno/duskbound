import http.client
import json
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch
from http.server import ThreadingHTTPServer
import launch

class LauncherTests(unittest.TestCase):
    def setUp(self):
        self.token = "a" * 32
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), launch.handler_for(launch.ROOT, self.token))
        self.port = self.server.server_address[1]
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(2)

    def request(self, path, method="GET", headers=None):
        with_connection = http.client.HTTPConnection("127.0.0.1", self.port, timeout=3)
        try:
            with_connection.request(method, path, headers=headers or {})
            response = with_connection.getresponse()
            return response.status, response.read(), dict(response.getheaders())
        finally:
            with_connection.close()

    def test_assets_and_health(self):
        for path, (name, mime) in launch.ASSETS.items():
            status, body, headers = self.request(path)
            self.assertEqual(status, 200)
            self.assertEqual(body, launch.ROOT.joinpath(name).read_bytes())
            self.assertEqual(headers["Content-Type"], mime)
            self.assertIn("no-store", headers["Cache-Control"])
        status, body, _ = self.request("/api/launcher-health")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body), {"app": launch.APP, "token": self.token, "version": launch.VERSION})

    def test_security_and_head(self):
        self.assertEqual(self.request("/README.md")[0], 404)
        self.assertEqual(self.request("/../launch.py")[0], 404)
        self.assertEqual(self.request("/%2e%2e/launch.py")[0], 404)
        self.assertEqual(self.request("/", headers={"Host": "example.com"})[0], 403)
        self.assertEqual(self.request("/", headers={"Origin": "https://example.com"})[0], 403)
        self.assertEqual(self.request("/", method="POST")[0], 405)
        status, body, _ = self.request("/art.js", method="HEAD")
        self.assertEqual(status, 200)
        self.assertEqual(body, b"")

    def test_opens_default_browser_unless_disabled(self):
        with patch.object(launch.webbrowser, "open_new_tab", return_value=True) as open_tab:
            launch.open_page("http://127.0.0.1:8769")
            open_tab.assert_called_once_with("http://127.0.0.1:8769")
            launch.open_page("http://127.0.0.1:8769", True)
            self.assertEqual(open_tab.call_count, 1)

    def test_verified_existing_instance(self):
        with tempfile.TemporaryDirectory() as name:
            path = Path(name) / "launcher.json"
            path.write_text(json.dumps({"port": self.port, "token": self.token}))
            self.assertEqual(launch.active_url(path, self.port), (f"http://127.0.0.1:{self.port}", launch.VERSION))
            self.assertIsNone(launch.active_url(path, self.port + 1))
            path.write_text(json.dumps({"port": self.port, "token": "b" * 32}))
            self.assertIsNone(launch.active_url(path, self.port))

if __name__ == "__main__":
    unittest.main()
