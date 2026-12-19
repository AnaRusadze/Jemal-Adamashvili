"""Local preview server with caching turned off, so edits show up on reload.
Run from the site folder:  python3 tools/serve.py   → http://localhost:5173
"""
import http.server, functools, os, sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(NoCache, directory=ROOT)).serve_forever()
