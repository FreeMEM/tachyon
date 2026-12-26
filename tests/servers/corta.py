# Un servidor que cierra a medias: corta.py PUERTO. /entera: 1000 bytes, y la conexión sigue abierta; /corta: dice 200000
# bytes, manda 60000 y, un momento después, cierra
import sys
import time

sys.path.pop(0)      # (aquí al lado hay un http.py)
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def do_GET(self):
        corta = self.path.startswith("/corta")
        self.send_response(200)
        self.send_header("Content-Type", "application/octet-stream")
        self.send_header("Content-Length", "200000" if corta else "1000")
        self.end_headers()
        self.wfile.write(b"0123456789" * (6000 if corta else 100))
        self.wfile.flush()
        if corta:
            time.sleep(1.5)
            self.close_connection = True

    def log_message(self, *a):
        pass


ThreadingHTTPServer(("0.0.0.0", int(sys.argv[1])), H).serve_forever()
