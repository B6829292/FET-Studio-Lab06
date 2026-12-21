"""Launch the offline FET Studio files on localhost, optionally through ngrok."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import subprocess
import sys
from threading import Thread
import webbrowser


WEB = Path(__file__).resolve().parent / "lab06"
HOST = "127.0.0.1"
# Only these assets are ever served, including when the tunnel is public.
ASSETS = {
    "index.html": "text/html; charset=utf-8",
    "studio.css": "text/css; charset=utf-8",
    "mark.svg": "image/svg+xml",
    "snowman.png": "image/png",
    **{name + ".js": "text/javascript; charset=utf-8"
       for name in ("model", "units", "art", "graphics", "winter", "studio", "music")},
}


class StudioServer(ThreadingHTTPServer):
    # On Windows, address reuse can let a second app take over the same port.
    allow_reuse_address = sys.platform != "win32"

    def __init__(self, port):
        self.assets = {"/" + name: (kind, (WEB / name).read_bytes())
                       for name, kind in ASSETS.items()}
        self.assets["/"] = self.assets["/index.html"]
        super().__init__((HOST, port), StudioHandler)


class StudioHandler(BaseHTTPRequestHandler):
    def do_HEAD(self):
        self._serve(send_body=False)

    def do_GET(self):
        self._serve(send_body=True)

    def _serve(self, *, send_body):
        asset = self.server.assets.get(self.path.partition("?")[0])
        if asset is None:
            self.send_error(404)
            return
        kind, data = asset
        self.send_response(200)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if send_body:
            self.wfile.write(data)

    def log_message(self, format, *args):
        # Leave the console free for the server URL and ngrok's status.
        pass


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=5000, help="Local port (default 5000)")
    parser.add_argument("--open", action="store_true", help="Open the local page in your browser")
    parser.add_argument("--ngrok", action="store_true", help="Also share this site publicly via ngrok")
    args = parser.parse_args(argv)
    if not 0 <= args.port <= 65535:
        parser.error("Choose a port from 1 to 65535, or 0 for a free port.")
    agent = shutil.which("ngrok") if args.ngrok else None
    if args.ngrok and not agent:
        print("Install ngrok and configure your account first, or omit --ngrok.", file=sys.stderr)
        return 1

    try:
        server = StudioServer(args.port)
    except FileNotFoundError as exc:
        print(f"Missing web asset: {exc.filename}. Keep the lab06 folder with app.py.", file=sys.stderr)
        return 1
    except OSError as exc:
        print(f"Cannot start FET Studio on port {args.port}: {exc}", file=sys.stderr)
        print("Close the previous server or choose another port with --port 5001.", file=sys.stderr)
        return 1

    with server:
        url = f"http://localhost:{server.server_port}/"
        print(f"FET Studio - Lab 06   {url}   (Ctrl+C to stop)", flush=True)
        try:
            if args.open:
                webbrowser.open(url)
            if not agent:
                server.serve_forever()
            else:
                # Start sharing only after we have bound our own loopback socket.
                print("Public sharing enabled. Copy the HTTPS forwarding URL from ngrok.", flush=True)
                thread = Thread(target=server.serve_forever, daemon=True)
                thread.start()
                try:
                    target = f"http://{HOST}:{server.server_port}"
                    return subprocess.run([agent, "http", target]).returncode
                except OSError as exc:
                    print(f"Cannot start ngrok: {exc}", file=sys.stderr)
                    return 1
                finally:
                    server.shutdown()
                    thread.join()
        except KeyboardInterrupt:
            print("\nFET Studio stopped.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
