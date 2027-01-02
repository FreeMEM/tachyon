#!/usr/bin/env python3
"""El navegador entero (Linux, sin pantalla): lo que se borra no vuelve, y la ventana privada no deja nada en el disco.

Una página con sesión (pone una cookie y se puede guardar en la caché) y otra detrás. Se borran las cookies, el
historial o la caché escribiendo la dirección tachyon: que lo hace, y se vuelve atrás hasta la primera: ninguna de las dos
sale viva (lib/viva.dash), y al borrar cookies o caché la de la sesión se pide otra vez y sin su cookie. Sin borrar
nada, atrás sí la trae viva: así se sabe que la prueba mira lo que dice. Y con el programa en una carpeta de solo lectura,
lo suyo va a ENVARC:Tachyon/ y sigue ahí al volver a abrirlo (lib/datos.dash).

Y la barra de la dirección: su menú del botón derecho copia, corta y pega, "pegar e ir" va a lo copiado, y una ruta del
disco escrita ahí se abre. Y lo que no cabe en un texto de Dash (16 MB), de la red o del JavaScript, no lo cierra.

Uso: tests/test_navegador_datos.py [TROZO DEL NOMBRE...]. Lo pasa también tools/tests_nativo.py. Compila src/dashweb.dash con
$DASH_NATIVO. Los clics van por tiempo (DASH_EVENTS): si la máquina va cargada y no llegan, se repite más despacio."""
import hashlib
import http.server
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DASH = os.environ.get("DASH_NATIVO") or str(Path.home() / "Projects/dash/dash")
# (sin los iconos del paquete al lado, los botones llevan su nombre: el de atrás y la barra de la dirección, ahí)
ATRAS, DIRECCION, PAGINA = "70,68", "690,68", "300,300"
# (las opciones del menú de la barra, abierto en DIRECCION)
CORTAR, COPIAR, PEGAR, PEGAR_IR, TODO = "726,92", "726,136", "726,180", "726,225", "726,269"


# Textos de más de 16 MB, que no caben en uno de Dash: sueltos, sumando varios que sí caben, y al escribirlos como HTML
TEXTOS = """<body><div id=d></div><script>var D=document,d=D.getElementById('d'),g='a'.repeat(1.7e7),z='\\u4e2d'.repeat(6e6),b='b'.repeat(9e6);
D.title=g;d.textContent=g;d.textContent=z;d.innerHTML='<b>'+g+'</b>';d.setAttribute('x',g);d.setAttribute('y',z);d.className=z;
d.textContent='';D.title=b;d.append(b,b);d.textContent.length;d.innerHTML.length;d.textContent='<'.repeat(6e6);d.innerHTML.length;d.textContent='';
fetch('/grande-largo').then(r=>r.text()).catch(x=>'').then(()=>{new Image().src='/vivo'})</script>"""


class Servidor(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def do_GET(self):
        self.server.pedidas.append((self.path, self.headers.get("Cookie") or ""))
        if self.path.startswith("/grande"):
            # (18 MB: con su largo, a trozos o hasta que se cierra)
            trozo = b"/* grande */\n" * 80659
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            if self.path == "/grande-largo":
                self.send_header("Content-Length", str(len(trozo) * 18))
            elif self.path == "/grande-trozos":
                self.send_header("Transfer-Encoding", "chunked")
            else:
                self.close_connection = True
            self.end_headers()
            try:
                for _ in range(18):
                    self.wfile.write(b"%x\r\n%s\r\n" % (len(trozo), trozo) if self.path == "/grande-trozos" else trozo)
                if self.path == "/grande-trozos":
                    self.wfile.write(b"0\r\n\r\n")
            except OSError:
                pass
            return
        if self.path == "/textos":
            self.responde(TEXTOS)
            return
        bien = self.path in ("/uno", "/dos")
        cuerpo = (f"<!DOCTYPE html><title>{self.path}</title><body style='margin:0'><a href='/dos' style='display:block;"
                  f"height:900px'>{self.path}</a><script>var a=1</script>").encode() if bien else b""
        self.send_response(200 if bien else 404)
        self.send_header("Content-Type", "text/html")
        self.send_header("Content-Length", str(len(cuerpo)))
        if self.path == "/uno":
            self.send_header("Set-Cookie", "sesion=abierta; Path=/; Max-Age=86400")
        if bien:
            self.send_header("Cache-Control", "max-age=3600")
        self.end_headers()
        self.wfile.write(cuerpo)

    def responde(self, texto):
        self.send_response(200)
        self.send_header("Content-Type", "text/html")
        self.send_header("Content-Length", str(len(texto)))
        self.end_headers()
        self.wfile.write(texto.encode())

    def log_message(self, *a):
        pass


def huella(cajon):
    return {str(f.relative_to(cajon)): hashlib.sha1(f.read_bytes()).hexdigest() for f in sorted(cajon.rglob("*")) if f.is_file()}


def corre(exe, raiz, url, pasos, paso_ms, *args):
    """Abre url y hace un paso cada paso_ms: un clic ("x,y"), el menú de la barra ("menu x,y": la opción de ahí), Return o una
    dirección. La traza"""
    ev, t = [], paso_ms
    for p in pasos:
        if re.fullmatch(r"\d+,\d+", p):
            ev.append(f"click@{t}:{p}")
        elif p.startswith("menu "):
            ev += [f"rclick@{t}:{DIRECCION}", f"click@{t + 400}:{p[5:]}"]
            t += 400
        elif p == "\n":
            ev.append(f"key@{t}:\n")
        elif p.startswith("marca "):
            # (lo que hay en la barra entre esas dos: se arrastra de una a otra)
            x0, x1 = p[6:].split("-")
            y = DIRECCION.split(",")[1]
            ev += [f"down@{t}:{x0},{y}", f"move@{t + 100}:{x1},{y}", f"up@{t + 200}:{x1},{y}"]
        else:
            # (la barra de la dirección: al final, borrarla entera, y la nueva con su intro)
            ev += [f"click@{t}:{DIRECCION}", f"raw@{t + 100}:107"] + [f"raw@{t + 120 + i * 5}:14" for i in range(60)]
            ev += [f"text@{t + 600}:{p}", f"key@{t + 700 + 20 * len(p)}:\n"]
            t += 700 + 20 * len(p)
        t += paso_ms
    ev.append(f"close@{t}")
    env = dict(os.environ, DASH_EVENTS=",".join(ev), SDL_VIDEO_DRIVER="offscreen", SDL_AUDIO_DRIVER="dummy", HOME=str(raiz))
    env.pop("WAYLAND_DISPLAY", None)
    r = subprocess.run([str(exe), url, "TRAZA", *args], cwd=exe.parent, env=env, capture_output=True, text=True,
                       errors="replace", timeout=t / 1000 + 60)
    return r.stdout


def monta(raiz, compilado, nombre):
    d = raiz / nombre
    d.mkdir()
    # (un enlace: copiarlo mientras otro hilo lanza el suyo da "Text file busy")
    os.link(compilado, d / "tachyon")
    (d / "Tachyon.prefs").write_text("avisar_versiones=no\n")
    return d / "tachyon"


def main():
    raiz = Path(tempfile.mkdtemp(prefix="navegador_", dir=os.environ.get("TMPDIR") or None))
    fallos, hechas, filtros = [], [], sys.argv[1:]
    def mira(nombre, prueba, *cosas):
        """prueba(servidor, paso_ms, intento) -> lo que falla ("": nada), con un servidor suyo. Con más tiempo si no
        sale: la máquina puede ir cargada"""
        if filtros and not any(f in nombre for f in filtros):
            return
        mal = ""
        hechas.append(nombre)
        sv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Servidor)
        sv.pedidas = []
        threading.Thread(target=sv.serve_forever, daemon=True).start()
        for k, ms in enumerate((1000, 4000)):
            mal = prueba(sv, ms, f"{nombre}{k}", *cosas)
            if not mal:
                break
        sv.shutdown()
        print(("PASS  " if not mal else "FAIL  ") + nombre + (": " + mal if mal else ""), flush=True)
        if mal:
            fallos.append(nombre)

    def sin_borrar(sv, ms, d):
        sv.pedidas.clear()
        t = corre(monta(raiz, compilado, d), raiz, f"http://127.0.0.1:{sv.server_port}/uno", [PAGINA, ATRAS], ms)
        n = [p for p, _ in sv.pedidas if p in ("/uno", "/dos")]
        if n != ["/uno", "/dos"]:
            return f"pedidas {n}"
        return "" if "la página guardada, otra vez" in t else "atrás no la trajo viva"

    def borrar(sv, ms, d, direccion, otra_vez, sin_cookie=False):
        sv.pedidas.clear()
        # (antes, la misma página sin borrar: desde una de la web no se deja ir a una dirección tachyon: que hace algo)
        t = corre(monta(raiz, compilado, d), raiz, f"http://127.0.0.1:{sv.server_port}/uno",
                  [PAGINA, direccion.partition("?")[0], direccion, ATRAS, ATRAS, ATRAS], ms)
        n = [(p, c) for p, c in sv.pedidas if p in ("/uno", "/dos")]
        if [p for p, _ in n[:2]] != ["/uno", "/dos"] or "se guarda para volver" not in t:
            return f"no llegó a guardarse: {n}"
        if "la página guardada, otra vez" in t:
            return "una página de antes de borrar volvió viva"
        if [p for p, _ in n[2:]] != otra_vez:
            return f"tras borrar se piden {n[2:]}, y no {otra_vez}"
        if sin_cookie and any(c for _, c in n[2:]):
            return f"va con la cookie borrada: {n[2:]}"
        return ""

    def privada(sv, ms, d):
        exe = monta(raiz, compilado, d)
        cajon = exe.parent / "Tachyon.cache"
        corre(exe, raiz, f"http://127.0.0.1:{sv.server_port}/uno", [PAGINA], ms, "PRIVADA")
        if cajon.exists():
            return "ha creado Tachyon.cache"
        corre(exe, raiz, f"http://127.0.0.1:{sv.server_port}/uno", [PAGINA], ms)
        antes = huella(cajon) if cajon.exists() else {}
        if len(antes) < 2:
            return "la ventana normal no guardó nada"
        sv.pedidas.clear()
        corre(exe, raiz, f"http://127.0.0.1:{sv.server_port}/uno", [PAGINA], ms, "PRIVADA")
        if [p for p, _ in sv.pedidas if p in ("/uno", "/dos")] != ["/uno", "/dos"]:
            return f"ha leído la caché del disco, o no llegó: {sv.pedidas}"
        return "" if huella(cajon) == antes else "ha cambiado Tachyon.cache"

    def solo_lectura(sv, ms, d):
        exe = monta(raiz, compilado, d)
        casa = raiz / (d + "_casa")
        casa.mkdir()
        suyo = casa / ".config/dash/ENVARC/Tachyon"
        url = f"http://127.0.0.1:{sv.server_port}/uno"
        exe.parent.chmod(0o555)
        try:
            corre(exe, casa, url, [PAGINA, "tachyon:sitios"], ms)
            if [f.name for f in exe.parent.iterdir() if f.name not in ("tachyon", "Tachyon.prefs")]:
                return "ha escrito junto al programa"
            if not suyo.is_dir():
                return "no ha hecho su cajón en ENVARC:"
            if "avisar_versiones=no" not in (suyo / "Tachyon.prefs").read_text(errors="replace"):
                return "no trajo las preferencias que ya había"
            if suyo.stat().st_mode & 0o77 or any(f.stat().st_mode & 0o77 for f in suyo.iterdir()):
                return "lo suyo lo pueden leer los demás"
            if "127.0.0.1" not in (suyo / "Tachyon.historial").read_text(errors="replace"):
                return "no guardó el historial"
            sv.pedidas.clear()
            corre(exe, casa, url.replace("uno", "dos"), [PAGINA], ms)
            if ("/dos", "sesion=abierta") not in sv.pedidas:
                return f"al volver a abrirlo no lleva su cookie: {sv.pedidas}"
        finally:
            exe.parent.chmod(0o755)
        return ""

    def barra(sv, ms, d, pasos, veces):
        # (una que no está: sin caché, cada visita es una petición)
        sv.pedidas.clear()
        corre(monta(raiz, compilado, d), raiz, f"http://127.0.0.1:{sv.server_port}/otra", pasos, ms)
        n = [p for p, _ in sv.pedidas if p == "/otra"]
        return "" if len(n) == veces else f"pedida {len(n)} veces, y no {veces}"

    def marcado(sv, ms, d):
        # (una dirección larga, marcada desde el principio y hasta una de las "a": con el candado, la barra va de 583 a 797)
        sv.pedidas.clear()
        larga = "/otra" + "a" * 20
        corre(monta(raiz, compilado, d), raiz, f"http://127.0.0.1:{sv.server_port}{larga}",
              ["marca 586-775", "menu " + COPIAR, "tachyon:ayuda", "menu " + PEGAR_IR], ms)
        n = [p for p, _ in sv.pedidas if p.startswith("/o")]
        return "" if len(n) == 2 and n[0] == larga and len(n[1]) < len(larga) else f"pedidas {n}"

    def enorme(sv, ms, d, direccion):
        # (no se ve, pero el navegador sigue: antes acababa con "un texto de más de 16 MB")
        sv.pedidas.clear()
        corre(monta(raiz, compilado, d), raiz, f"http://127.0.0.1:{sv.server_port}{direccion}", [PAGINA, "http://127.0.0.1:%d/uno" % sv.server_port], ms)
        n = [p for p, _ in sv.pedidas]
        return "" if "/uno" in n and (direccion != "/textos" or "/vivo" in n) else f"pedidas {n}"

    def ruta(sv, ms, d):
        sv.pedidas.clear()
        exe = monta(raiz, compilado, d)
        (exe.parent / "local.html").write_text(f"<img src='http://127.0.0.1:{sv.server_port}/foto'>")
        corre(exe, raiz, f"http://127.0.0.1:{sv.server_port}/otra", [str(exe.parent / "local.html")], ms)
        return "" if "/foto" in [p for p, _ in sv.pedidas] else "no se abrió"

    try:
        compilado = raiz / "compilado"
        if os.environ.get("TACHYON_LINUX"):       # (uno ya compilado)
            shutil.copy(os.environ["TACHYON_LINUX"], compilado)
        r = None if compilado.exists() else subprocess.run([DASH, "--linux", str(ROOT / "src/dashweb.dash"), "-o", str(compilado)], capture_output=True, text=True, cwd=ROOT)
        if not compilado.exists():
            print("FAIL  no compila\n" + (r.stdout + r.stderr)[-600:])
            return 1
        with ThreadPoolExecutor(6) as ex:
            casos = [ex.submit(mira, *caso) for caso in [
                ("sin borrar nada, atrás la trae viva", sin_borrar),
                ("borrar cookies", borrar, "tachyon:borrar?hacer=1&cookies=1", ["/dos", "/uno"], True),
                ("borrar las cookies de un sitio", borrar, "tachyon:cookies?borrar=127.0.0.1", ["/dos", "/uno"], True),
                ("borrar la caché", borrar, "tachyon:borrar?hacer=1&scripts=1", ["/dos", "/uno"]),
                ("borrar el historial", borrar, "tachyon:borrar?hacer=1&historial=1", []),
                ("la ventana privada no toca la caché del disco", privada),
                ("donde no se puede escribir, en ENVARC:", solo_lectura),
                ("el menú de la barra: copiar, y pegar e ir", barra, ["menu " + COPIAR, "tachyon:ayuda", "menu " + PEGAR_IR], 2),
                ("el menú de la barra: cortar la deja vacía", barra, ["menu " + CORTAR, "\n"], 1),
                ("el menú de la barra: cortar, pegar y Return", barra, ["menu " + CORTAR, "menu " + PEGAR, "\n"], 2),
                ("el menú de la barra: marcar todo, y pegar encima", barra, ["menu " + COPIAR, "menu " + TODO, "menu " + PEGAR, "\n"], 2),
                ("el menú de la barra: copiar solo lo marcado", marcado),
                ("una ruta del disco en la barra", ruta),
                ("una página de 18 MB", enorme, "/grande-largo"),
                ("una página de 18 MB a trozos", enorme, "/grande-trozos"),
                ("una página de 18 MB hasta el cierre", enorme, "/grande"),
                ("textos de JavaScript que no caben", enorme, "/textos"),
            ]]
            for c in casos:
                c.result()          # (lo que se haya roto en la prueba misma)
    finally:
        shutil.rmtree(raiz, ignore_errors=True)
    print(f"{len(hechas) - len(fallos)}/{len(hechas)}")
    return 1 if fallos else 0


if __name__ == "__main__":
    sys.exit(main())
