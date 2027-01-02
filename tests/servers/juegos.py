#!/usr/bin/env python3
"""Page, style sheets and scripts in several character sets, with and without saying which (test_juego_de_recursos).
Usage: juegos.py PORT"""
import sys
sys.path.pop(0)          # (http.py, in this folder, is not the module)
import http.server

L, U = "iso-8859-1", "utf-8"
PAGINA = """<!DOCTYPE html><html><head><meta charset="{j}">
<link rel=stylesheet href=/callada.css><link rel=stylesheet href=/dicha.css><link rel=stylesheet href=/cabecera.css>
<link rel=stylesheet href=/marca.css><link rel=stylesheet charset=utf-8 href=/etiqueta.css>
<script>var r = {{}};</script><script src=/callado.js></script><script src=/etiqueta.js charset=utf-8></script>
<script src=/cabecera.js></script></head><body><p id=a>x<p id=b>x<p id=c>x<p id=d>x<p id=e>x<p id=f>x<p id=g>x
<script>var s = document.createElement('script'); s.src = '/luego.js'; document.body.appendChild(s);
s = document.createElement('link'); s.rel = 'stylesheet'; s.href = '/luego.css'; document.head.appendChild(s);
function t(i) {{ return getComputedStyle(document.getElementById(i), '::before').content; }}
function todo() {{ return escape(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(t).join('') + r.callado + r.etiqueta + r.cabecera + r.luego); }}
</script></body></html>"""


def hoja(i, texto, juego, antes=""):
    return (antes + '#%s:before { content: "%s" }\n' % (i, texto)).encode(juego)


FICHEROS = {
    "/latin.html": ("text/html", PAGINA.format(j=L).encode(L)),
    "/utf.html": ("text/html", PAGINA.format(j=U).encode(U)),
    "/callada.css": ("text/css", hoja("a", "é»", L)),
    "/dicha.css": ("text/css", hoja("b", "é»", U, '@charset "utf-8";@import "importada.css";\n')),
    "/importada.css": ("text/css", hoja("f", "ñ", U)),
    "/cabecera.css": ("text/css; charset=utf-8", hoja("c", "é»", U)),
    "/marca.css": ("text/css; charset=iso-8859-1", b"\xef\xbb\xbf" + hoja("d", "é»", U)),
    "/etiqueta.css": ("text/css", hoja("e", "é»", U)),
    "/luego.css": ("text/css", hoja("g", "ü", L)),
    "/callado.js": ("text/javascript", "r.callado = 'España';".encode(L)),
    "/etiqueta.js": ("text/javascript", "r.etiqueta = 'España';".encode(U)),
    "/cabecera.js": ("text/javascript; charset=windows-1251", "r.cabecera = 'Да';".encode("cp1251")),
    "/luego.js": ("text/javascript", "r.luego = 'é';".encode(L)),
}


class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        tipo, cuerpo = FICHEROS.get(self.path, ("text/plain", b""))
        self.send_response(200 if self.path in FICHEROS else 404)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def log_message(self, *a):
        pass


http.server.ThreadingHTTPServer(("0.0.0.0", int(sys.argv[1])), H).serve_forever()
