#!/usr/bin/env python3
# Serves the app for development, telling the browser not to keep any file. A reload then
# always runs the code as it is now. With python3 -m http.server, the browser can keep
# old modules across reloads.
# Usage: scripts/serve.py [port] [folder]
#   port:   default 8484
#   folder: default app, in this repository
import functools
import http.server
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


class NoStore(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def main():
    if any(a in ('-h', '--help') for a in sys.argv[1:]):
        print('Usage: scripts/serve.py [port] [folder]  (default 8484 and app)')
        return
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8484
    folder = pathlib.Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else ROOT / 'app'
    handler = functools.partial(NoStore, directory=str(folder))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', port), handler)
    print(f'Serving {folder} at http://localhost:{port}/ (Ctrl+C stops it)', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
