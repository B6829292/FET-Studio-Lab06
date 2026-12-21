"""Exercise the Lab 06 launcher without opening a browser or a public tunnel."""
from contextlib import redirect_stderr, redirect_stdout
from http.client import HTTPConnection
from io import StringIO
from pathlib import Path
from subprocess import CompletedProcess
from threading import Thread
import unittest
from unittest.mock import patch
from urllib.parse import urlsplit

import app


WEB = Path(__file__).resolve().parents[1] / "lab06"


def request(port, path="/", method="GET"):
    connection = HTTPConnection("127.0.0.1", port, timeout=4)
    try:
        connection.request(method, path)
        response = connection.getresponse()
        return response.status, response.headers, response.read()
    finally:
        connection.close()


class Website(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        site = app.StudioServer(0)
        cls.addClassCleanup(site.server_close)
        thread = Thread(target=site.serve_forever, daemon=True)
        thread.start()
        cls.addClassCleanup(thread.join)
        cls.addClassCleanup(site.shutdown)
        cls.host, cls.port = site.server_address

    def test_loopback_and_offline_assets_are_identical(self):
        self.assertEqual(self.host, "127.0.0.1")
        types = {".html": "text/html", ".css": "text/css", ".js": "text/javascript",
                 ".png": "image/png", ".svg": "image/svg+xml"}
        for file in WEB.iterdir():
            if file.suffix not in types or file.name.startswith("."):
                continue
            with self.subTest(file=file.name):
                status, headers, data = request(self.port, "/" + file.name + "?v=1")
                self.assertEqual(status, 200)
                self.assertEqual(headers.get_content_type(), types[file.suffix])
                self.assertEqual(data, file.read_bytes())
        self.assertEqual(request(self.port)[2], (WEB / "index.html").read_bytes())

    def test_preview_head_has_length_and_no_body(self):
        status, headers, data = request(self.port, "/", "HEAD")
        self.assertEqual((status, data), (200, b""))
        self.assertEqual(int(headers["Content-Length"]), (WEB / "index.html").stat().st_size)

    def test_only_the_web_files_are_available(self):
        for path in ("/README.md", "/docs/", "/app.py", "/.git/config", "/.env",
                     "/tests/", "/../README.md", "/%2e%2e/README.md", "/other.js"):
            with self.subTest(path=path):
                self.assertEqual(request(self.port, path)[0], 404)
        self.assertGreaterEqual(request(self.port, "/", "POST")[0], 400)


class Launcher(unittest.TestCase):
    def test_default_is_local_only(self):
        with patch("app.StudioServer") as server, patch("app.subprocess.run") as run, \
                patch("app.webbrowser.open") as browser, redirect_stdout(StringIO()):
            self.assertEqual(app.main([]), 0)
            server.assert_called_once_with(5000)
            server.return_value.serve_forever.assert_called_once()
            run.assert_not_called()
            browser.assert_not_called()

    def test_busy_port_does_not_expose_the_existing_service(self):
        with app.StudioServer(0) as other, patch("app.subprocess.run") as run, \
                patch("app.shutil.which", return_value="ngrok"), redirect_stderr(StringIO()) as err:
            port = str(other.server_port)
            self.assertNotEqual(app.main(["--port", port, "--ngrok"]), 0)
            self.assertIn(port, err.getvalue())
            run.assert_not_called()

    def test_ngrok_points_to_the_live_site_then_releases_the_port(self):
        def fake_agent(command, **kwargs):
            self.assertEqual(command[:2], ["ngrok", "http"])
            target = urlsplit(command[2])
            self.assertEqual(target.hostname, "127.0.0.1")
            self.assertEqual(request(target.port)[2], (WEB / "index.html").read_bytes())
            return CompletedProcess(command, 0)

        with patch("app.shutil.which", return_value="ngrok"), \
                patch("app.subprocess.run", side_effect=fake_agent) as run, \
                patch("app.webbrowser.open") as browser, redirect_stdout(StringIO()):
            self.assertEqual(app.main(["--port", "0", "--open", "--ngrok"]), 0)
            run.assert_called_once()
            port = urlsplit(run.call_args.args[0][2]).port
            browser.assert_called_once_with(f"http://localhost:{port}/")
            with self.assertRaises(OSError):
                request(port)

    def test_agent_failure_is_reported(self):
        with patch("app.shutil.which", return_value="ngrok"), \
                patch("app.subprocess.run", return_value=CompletedProcess([], 1)), \
                redirect_stdout(StringIO()):
            self.assertEqual(app.main(["--port", "0", "--ngrok"]), 1)

    def test_missing_ngrok_keeps_the_launcher_private(self):
        with patch("app.shutil.which", return_value=None), patch("app.subprocess.run") as run, \
                redirect_stderr(StringIO()) as err:
            self.assertNotEqual(app.main(["--ngrok"]), 0)
            self.assertIn("ngrok", err.getvalue())
            run.assert_not_called()
