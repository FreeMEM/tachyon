#!/usr/bin/env python3
"""Las pruebas de JavaScript de Web Platform Tests (testharness.js) de una carpeta, en el emulador (tarea 41d).

    tools/wpt_js.py dom/nodes [máximo] [--desde N] [--guardar] [--maquina rtg]

WPT va en ~/.cache/dashweb/wpt (como tools/wpt.py; esta pide además resources/ y la carpeta: git -C
~/.cache/dashweb/wpt sparse-checkout add resources common dom/nodes). Se sirve por HTTP con un
resources/testharnessreport.js propio, que al acabar deja el resultado en __dashweb_wpt; tools/wpt_testharness.dash
carga cada página con su JavaScript y lo escribe. Solo las .html que cargan testharness.js (las .any.js y .window.js,
que wptserve envuelve en una página, no; las .sub.html, que necesitan sus sustituciones, tampoco).

Las .any.js y .window.js van en la página que les haría wptserve (x.any.html con testharness.js, sus META script= y
el .js; las de global= sin window, no).

Escribe cada fichero (subpruebas que pasan / total, y el estado del harness) y el total como wpt.fyi: subpruebas que
pasan / subpruebas. Con --guardar, docs/wpt/js_<carpeta>.txt con el resumen y las subpruebas que fallan.

Con --nativo, sin emulador: el corredor se compila para Linux x86-64 con Dash 3 ($DASH3, por defecto el worktree
el main de Dash, o su worktree dash3; ./dash --linux) y corre aquí mismo, sin ventana (SDL_VIDEO_DRIVER=offscreen), con un puerto
libre y su propia lista: se pueden lanzar varios a la vez. --exe reusa un corredor ya compilado. Con --guardar va a
docs/wpt/linux/. El producto es el Amiga: lo de aquí es para iterar, y cada tanda se confirma en el emulador.
"""
import argparse
import http.server
import os
import re
import subprocess
import sys
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Dash está en ~/Projects/dash; en las máquinas que aún lo tienen con su nombre de antes, en ~/Projects/FreeMEMLang
_DASH_DIRS = [Path.home() / "Projects" / d for d in ("dash", "FreeMEMLang")]
DASH = Path(os.environ.get("DASH", next((d for d in _DASH_DIRS if (d / "dash").exists()), _DASH_DIRS[0])))
WPT = Path(os.environ.get("WPT", Path.home() / ".cache" / "dashweb" / "wpt"))
PUERTO = 40881
PUERTO2 = 0          # (el segundo puerto de wptserve, {{ports[http][1]}}: otro servidor igual)
HOST = "127.0.0.1"   # (en nativo, localhost: www1.localhost es otro origen y resuelve aquí mismo)


def _sustituir(texto, camino, cabeceras):
    """Las sustituciones de wptserve en un fichero .sub. ({{host}}, {{domains[www1]}}, {{ports[http][0]}},
    {{location[...]}}, {{GET[...]}}, {{headers[...]}}, {{uuid()}}): get-host-info.sub.js y los de su clase, con los
    orígenes de otros subdominios de localhost"""
    import urllib.parse
    import uuid
    ruta, _, consulta = camino.partition("?")
    get = dict(urllib.parse.parse_qsl(consulta, keep_blank_values=True))
    anfitrion = (cabeceras or {}).get("Host") or f"{HOST}:{PUERTO}"
    nombre_h, _, puerto_h = anfitrion.partition(":")
    lugar = {"scheme": "http", "host": anfitrion, "hostname": nombre_h, "port": puerto_h or "80",
             "path": ruta, "pathname": ruta, "query": "?" + consulta if consulta else "",
             "server": f"http://{anfitrion}", "href": f"http://{anfitrion}{camino}"}
    def dominio(sub):
        return f"{sub}.{HOST}" if sub else HOST
    def uno(m):
        e = m.group(1).strip()
        if e == "host":
            return HOST
        x = re.fullmatch(r"domains\[([^\]]*)\]", e)
        if x:
            return dominio(x.group(1))
        x = re.fullmatch(r"hosts\[([^\]]*)\]\[([^\]]*)\]", e)
        if x:
            return dominio(x.group(2)) if not x.group(1) else ("127.0.0.1" if not x.group(2) else m.group(0))
        x = re.fullmatch(r"ports\[(\w+)\]\[(\d+)\]", e)
        if x:
            return str(PUERTO2 if x.group(2) == "1" else PUERTO)
        x = re.fullmatch(r"location\[(\w+)\]", e)
        if x and x.group(1) in lugar:
            return lugar[x.group(1)]
        x = re.fullmatch(r"GET\[([^\]]*)\]", e)
        if x:
            return get.get(x.group(1), "")
        x = re.fullmatch(r"headers\[([^\]]*)\]", e)
        if x:
            return next((v for k, v in (cabeceras or {}).items() if k.lower() == x.group(1).lower()), "")
        if e == "uuid()":
            return str(uuid.uuid4())
        return m.group(0)
    return re.sub(r"\{\{(.*?)\}\}", uno, texto)
# Dash 3 (./dash --linux): ya está en el main de Dash; donde siga aparte, en su worktree dash3
DASH3 = Path(os.environ.get("DASH3", DASH / ".worktrees" / "dash3" if (DASH / ".worktrees" / "dash3" / "dash").exists() else DASH))
sys.path.insert(0, str(DASH / "tools"))
sys.path.insert(0, str(ROOT / "tools"))
from emu_run import run_programs          # noqa: E402
from medir_visor import MAQUINAS          # noqa: E402

# (el emulador es lento, 5 veces el tiempo de espera, como hace wptrunner con las plataformas lentas; en Linux, 2: con
# varios trozos a la vez)
# (el informe: cada subprueba y el total del fichero, en __dashweb_wpt; sin la tabla de resultados en la página)
INFORME = r"""
setup({output: false, timeout_multiplier: MULTIPLICADOR});
// (la ruta al cargar: las de pushstate cambian location antes de acabar)
var __wpt_ruta = String(location.pathname).replace(/^\//, '') + String(location.search);
add_completion_callback(function (tests, status) {
    var ruta = __wpt_ruta;
    var est = ['PASS', 'FAIL', 'TIMEOUT', 'NOTRUN', 'PRECONDITION_FAILED'];
    var harness = ['OK', 'ERROR', 'TIMEOUT', 'PRECONDITION_FAILED'];
    var pasan = 0, l = [];
    // (en una línea y sin caracteres de control: un nulo en el nombre de una subprueba cortaba el informe entero, que
    // pasa por textos de C; url-origin, a-element)
    function una(t) { return String(t === undefined || t === null ? '' : t).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').slice(0, 400); }
    // (las que fallan, al final, junto al total: si el informe es largo y se corta por delante, se ven igual)
    tests.slice().sort(function (a, b) { return (b.status === 0) - (a.status === 0); }).forEach(function (t) {
        if (t.status === 0) pasan++;
        l.push('WPT SUB ' + (est[t.status] || t.status) + ' ' + ruta + ' | ' + una(t.name) + (t.status ? ' | ' + una(t.message) : ''));
    });
    l.push('WPT FILE ' + ruta + ' ' + pasan + '/' + tests.length + ' ' + (harness[status.status] || status.status) +
           (status.status ? ' ' + una(status.message) : ''));
    window.__dashweb_wpt = l.join('\n');
});
"""


# (resources/testdriver-vendor.js, vacío en WPT: cada navegador pone el suyo. El ratón, por el mismo camino que el de
# verdad: __dashweb_raton y __dashweb_despachar; lo que no está, falla al momento en vez de esperar a una persona)
NATIVO = False       # (lo pone main con --nativo)
VENDOR = r"""
(function () {
    var T = window.test_driver_internal, debajo = null, px = 0, py = 0;
    T.in_automation = true;
    function espera() { return new Promise(function (r) { setTimeout(r, 0); }); }
    function mover(x, y) {
        var n = document.elementFromPoint(x, y);
        __dashweb_raton(n, debajo, x, y);
        debajo = n; px = x; py = y;
        return n;
    }
    T.click = function (el, c) {
        return espera().then(function () {
            mover(Math.floor(c.x), Math.floor(c.y));
            __dashweb_despachar(el, 'click');
        }).then(espera);
    };
    // Las teclas, por el camino de las de verdad (campo:tecla, campo:escrito, campo:entrar); mover el cursor por el texto
    // y Tab los lleva el programa, no el JavaScript: aquí fallan
    var CRUDAS = {'\uE00C': 69, '\uE006': 68, '\uE007': 68, '\n': 68, '\uE003': 65, '\uE00D': 64, ' ': 64};
    function tecla(k) {
        var a = document.activeElement || document.body, c = CRUDAS[k] || 0, l = c && c != 64 ? '' : k == '\uE00D' ? ' ' : k;
        if (/[\uE000-\uF8FF]/.test(k) && !c) throw new Error('send_keys: tecla ' + k.charCodeAt(0).toString(16) + ' no implementada');
        var sigue = __dashweb_despachar(a, 'campo:tecla:' + (c || 32) + ':0:' + l), escribe = a.localName == 'textarea' || (a.localName == 'input' && !/^(checkbox|radio|button|submit|reset|image|file|range|color)$/.test(a.type));
        if (sigue !== false) {
            if (c == 68 && a.localName == 'input' && escribe) __dashweb_despachar(a, 'campo:entrar');
            else if ((c == 68 || c == 64) && /^(button|summary|a)$/.test(a.localName) || (c == 64 && a.localName == 'input' && !escribe)) a.click();
            else if (escribe && !a.readOnly && c != 69) {
                a.value = c == 65 ? a.value.slice(0, -1) : a.value + (c == 68 ? '\n' : l);
                __dashweb_despachar(a, 'campo:escrito:' + (c == 65 ? 'deleteContentBackward:' : 'insertText:' + l));
            }
        }
        __dashweb_despachar(document.activeElement || document.body, 'campo:suelta:' + (c || 32) + ':0:' + l);
    }
    T.send_keys = function (el, teclas) {
        return espera().then(function () {
            if (el !== document.activeElement && el.focus) el.focus();
            Array.from(teclas).forEach(tecla);
        }).then(espera);
    };
    T.action_sequence = function (fuentes) {
        var n = 0, abajo = null, p = Promise.resolve();
        fuentes.forEach(function (f) { n = Math.max(n, f.actions.length); });
        function una(f, a) {
            if (a.type == 'pause') return a.duration ? new Promise(function (r) { setTimeout(r, a.duration); }) : undefined;
            if (f.type == 'key') { if (a.type == 'keyDown') tecla(a.value); return; }
            if (f.type != 'pointer') throw new Error('action_sequence: ' + f.type + ' no implementado');
            if (a.type == 'pointerMove') {
                var x = a.x, y = a.y, o = a.origin;
                if (o == 'pointer') { x += px; y += py; } else if (o && o.getBoundingClientRect) {
                    var r = o.getBoundingClientRect();
                    x += r.left + r.width / 2; y += r.top + r.height / 2;
                }
                mover(Math.floor(x), Math.floor(y));
            } else if (a.type == 'pointerDown') {
                if (a.button) throw new Error('action_sequence: botón ' + a.button + ' no implementado');
                abajo = debajo;
            } else if (a.type == 'pointerUp') {
                if (abajo && abajo === debajo) __dashweb_despachar(abajo, 'click');
                abajo = null;
            }
        }
        for (var i = 0; i < n; i++) (function (i) {
            p = p.then(function () { return Promise.all(fuentes.map(function (f) { return f.actions[i] && una(f, f.actions[i]); })); }).then(espera);
        })(i);
        return p;
    };
})();
"""


class _Almacen:
    """El stash de wptserve: lo que un manejador guarda para otra petición (take lo saca y lo borra)."""
    def __init__(self):
        import threading
        self.d, self.cerrojo = {}, threading.Lock()

    def put(self, clave, valor, path=None):
        with self.cerrojo:
            self.d[(path, clave)] = valor

    def take(self, clave, path=None):
        with self.cerrojo:
            return self.d.pop((path, clave), None)


_ALMACEN = _Almacen()


def _manejador(camino, metodo="GET", cabeceras=None, cuerpo=b""):
    """Un .py de wptserve (def main(request, response)) de la copia de WPT, con lo que usan los de las carpetas pasadas:
    request.method, GET, POST, headers, body, url; response.headers.set/append, status, content y writer; y lo que
    devuelve main (texto, (cabeceras, cuerpo) o (estado, cabeceras, cuerpo)). None si no es uno."""
    import types
    import urllib.parse
    ruta, _, consulta = camino.partition("?")
    f = WPT / urllib.parse.unquote(ruta).lstrip("/")
    if f.suffix != ".py" or not f.is_file():
        return None
    def b(x):
        return x.encode("latin-1") if isinstance(x, str) else x
    def t(x):
        return x.decode("latin-1") if isinstance(x, bytes) else str(x)
    utiles = types.ModuleType("wptserve.utils")
    utiles.isomorphic_decode = lambda x: x.decode("latin-1") if isinstance(x, bytes) else x
    utiles.isomorphic_encode = lambda x: x.encode("latin-1") if isinstance(x, str) else x
    wptserve = types.ModuleType("wptserve")
    wptserve.utils = utiles
    sys.modules.setdefault("wptserve", wptserve)
    sys.modules.setdefault("wptserve.utils", utiles)
    # (tools.wpt.utils.load_source: los auth*/auth.py cargan el manejador de al lado)
    def cargar_fuente(nombre, ruta):
        import importlib.util
        e = importlib.util.spec_from_file_location(nombre or "wpt_fuente", ruta)
        m = importlib.util.module_from_spec(e)
        e.loader.exec_module(m)
        return m
    for nom in ("tools", "tools.wpt", "tools.wpt.utils"):
        sys.modules.setdefault(nom, types.ModuleType(nom))
    sys.modules["tools.wpt.utils"].load_source = cargar_fuente

    class Tabla:
        def __init__(self, pares):
            self.d = {}
            for k, v in pares:
                self.d.setdefault(t(k).lower() if self.minus else t(k), []).append(v if hasattr(v, "filename") else b(v))
        minus = False
        def first(self, k, defecto=None):
            k = t(k).lower() if self.minus else t(k)
            return self.d[k][0] if k in self.d else defecto
        def get(self, k, defecto=None):
            return self.first(k, defecto)
        def get_list(self, k):
            return self.d.get(t(k).lower() if self.minus else t(k), [])
        def __contains__(self, k):
            return (t(k).lower() if self.minus else t(k)) in self.d
        def __getitem__(self, k):
            v = self.first(k)
            if v is None:
                raise KeyError(k)
            return v
        def keys(self):
            return [b(k) for k in self.d]
        def items(self):
            return [(b(k), v[0]) for k, v in self.d.items()]
        def __iter__(self):
            return iter(self.keys())

    class TablaPost(Tabla):
        # (como MultiDict de wptserve: items() con la lista de valores de cada clave)
        def items(self):
            return [(b(k), v) for k, v in self.d.items()]

    class Fichero:
        # (una parte de multipart/form-data con filename, como la de cgi.FieldStorage que da wptserve)
        def __init__(self, nombre, tipo, datos):
            import io
            self.filename, self.value, self.file = nombre, datos, io.BytesIO(datos)
            self.headers = {"Content-Type": tipo}

    class Cabeceras(dict):
        # (como RequestHeaders de wptserve: un dict de listas por nombre en minúsculas, así dict(request.headers) da
        # las listas; [k], get y first, el primer valor)
        def __init__(self, pares):
            dict.__init__(self)
            for k, v in pares:
                dict.setdefault(self, b(k).lower(), []).append(b(v))
        def first(self, k, defecto=None):
            k = b(k).lower()
            return dict.__getitem__(self, k)[0] if dict.__contains__(self, k) else defecto
        def get(self, k, defecto=None):
            return self.first(k, defecto)
        def get_list(self, k):
            return dict.get(self, b(k).lower(), [])
        def __contains__(self, k):
            return dict.__contains__(self, b(k).lower())
        def __getitem__(self, k):
            v = self.first(k)
            if v is None:
                raise KeyError(k)
            return v
        def items(self):
            return [(k, v[0]) for k, v in dict.items(self)]

    cab = Cabeceras(list((cabeceras or {}).items()))

    def _autorizacion(c):
        # (request.auth de wptserve: usuario y contraseña de Authorization: Basic, o None)
        import base64
        a = t(c.first("authorization", b""))
        u = p = None
        if a[:6].lower() == "basic ":
            try:
                u, _, p = base64.b64decode(a[6:].strip()).partition(b":")
            except Exception:
                pass
        return types.SimpleNamespace(username=u, password=p)
    tipo = t(cab.first("content-type", b""))
    post = urllib.parse.parse_qsl(cuerpo.decode("latin-1"), keep_blank_values=True) if "urlencoded" in tipo else []
    if "multipart/form-data" in tipo:
        # (como wptserve: cada parte con su name; el valor tal cual, sin el CRLF del final)
        import re as _re
        m = _re.search(r'boundary="?([^";]+)"?', tipo)
        for parte in (cuerpo.split(b"--" + m.group(1).encode("latin-1"))[1:] if m else []):
            if parte.startswith(b"--") or b"\r\n\r\n" not in parte:
                continue
            cab_p, valor = parte.split(b"\r\n\r\n", 1)
            nombre = _re.search(rb'\bname="([^"]*)"', cab_p)
            valor = valor[:-2] if valor.endswith(b"\r\n") else valor
            fichero = _re.search(rb'filename="([^"]*)"', cab_p)
            if fichero:
                ct = _re.search(rb'(?i)content-type:[ \t]*([^\r\n]*)', cab_p)
                valor = Fichero(fichero.group(1).decode("latin-1"), ct.group(1).decode("latin-1") if ct else None, valor)
            if nombre:
                post.append((nombre.group(1).decode("latin-1"), valor))

    class Respuesta(list):
        def set(self, k, v):
            k = t(k)
            self[:] = [(a, c) for a, c in self if a.lower() != k.lower()]
            self.append((k, t(v)))
        def append_header(self, k, v):
            self.append((t(k), t(v)))
        def append(self, k, v=None):
            # (headers.append(nombre, valor) de wptserve; con un solo argumento, el de la lista)
            list.append(self, k if v is None else (t(k), t(v)))
        def get(self, k, defecto=None):
            for a, c in self:
                if a.lower() == t(k).lower():
                    return b(c)
            return defecto
        def __contains__(self, k):
            return any(a.lower() == t(k).lower() for a, c in self) if isinstance(k, (str, bytes)) else list.__contains__(self, k)

    salida = {"escrito": None}

    class Escritor:
        def __init__(self, r):
            self.r = r
            self.partes = []
        def write_status(self, code, message=None):
            self.r.status = code
        def write_header(self, k, v):
            self.r.headers.append((t(k), t(v)))
        def end_headers(self):
            pass
        def write_content(self, x):
            self.partes.append(b(x))
        def write(self, x):
            self.partes.append(b(x))
        def flush(self):
            pass

    u = urllib.parse.urlsplit("http://%s:%d%s" % (HOST, PUERTO, camino))
    peticion = types.SimpleNamespace(method=metodo, GET=Tabla(urllib.parse.parse_qsl(consulta, keep_blank_values=True, encoding="latin-1")),
                                     POST=TablaPost(post), headers=cab, body=cuerpo, url=u.geturl(), url_parts=u,
                                     request_path=camino,
                                     raw_headers=types.SimpleNamespace(raw_items=lambda: list((cabeceras or {}).items())),
                                     cookies={}, server=types.SimpleNamespace(stash=_ALMACEN), auth=_autorizacion(cab))
    # (content empieza como en wptserve: una lista; "content += ..." la alarga)
    respuesta = types.SimpleNamespace(headers=Respuesta(), status=200, content=[], add_required_headers=True)
    respuesta.writer = Escritor(respuesta)
    respuesta.write_status_headers = lambda: None

    def poner_galleta(nombre, valor, path="/", domain=None, max_age=None, expires=None, secure=False, httponly=False, **_):
        s = f"{t(nombre)}={t(valor)}; Path={t(path)}"
        for k, v in (("Domain", domain), ("Max-Age", max_age), ("Expires", expires)):
            s += f"; {k}={t(v) if isinstance(v, bytes) else v}" if v is not None else ""
        respuesta.headers.append(("Set-Cookie", s + ("; Secure" if secure else "") + ("; HttpOnly" if httponly else "")))
    respuesta.set_cookie = poner_galleta
    respuesta.delete_cookie = lambda nombre, path="/", domain=None: poner_galleta(nombre, "", path, domain, 0)
    salida["escrito"] = respuesta.writer
    espacio = {"__name__": "wpt_manejador", "__file__": str(f)}
    try:
        exec(compile(f.read_text(encoding="utf-8"), str(f), "exec"), espacio)
        r = espacio["main"](peticion, respuesta)
    except Exception as e:
        return 500, [("Content-Type", "text/plain")], ("manejador: %s" % e).encode(), None
    estado, extra = respuesta.status, []
    if isinstance(r, tuple):
        if len(r) == 3:
            estado, extra, r = r
        else:
            extra, r = r
    for k, v in extra:
        respuesta.headers.append((t(k), t(v)))
    razon = None
    if isinstance(estado, tuple):
        estado, razon = estado[0], t(estado[1]) if len(estado) > 1 else None
    if r is None and not respuesta.add_required_headers:
        # (el manejador escribe la respuesta HTTP entera con writer, línea de estado incluida: tal cual)
        return None, [], b"".join(respuesta.writer.partes), None
    if r is None:
        # (lo que escribe con writer va sin Content-Length, como en wptserve: se acaba al cerrar)
        if respuesta.content in (None, []) and respuesta.writer.partes:
            respuesta.headers.append(("Connection", "close"))
        r = respuesta.content if respuesta.content not in (None, []) else b"".join(respuesta.writer.partes)
    if isinstance(r, list):
        r = b"".join(b(x) for x in r)
    if not any(k.lower() == "content-type" for k, _ in respuesta.headers):
        respuesta.headers.append(("Content-Type", "text/html"))
    cuerpo_r = r.encode("utf-8") if isinstance(r, str) else (r or b"")
    return int(estado), list(respuesta.headers), cuerpo_r, razon


def pruebas(carpeta):
    r = []
    for f in sorted((WPT / carpeta).iterdir()):
        # las .any.js y .window.js, en la página que les haría wptserve (x.any.html, x.window.html; una por variante)
        if f.name.endswith((".any.js", ".window.js")) and ".sub." not in f.name:
            meta = _meta(f)
            globales = ",".join(meta.get("global", ["window"])) if f.name.endswith(".any.js") else "window"
            if "window" not in globales.split(",") and f.name.endswith(".any.js") and meta.get("global"):
                continue
            pagina = str(f.relative_to(WPT))[:-3] + ".html"
            for v in meta.get("variant", [""]):
                r.append(pagina + v)
            continue
        if f.suffix not in (".html", ".htm") or ".sub." in f.name or "-ref" in f.stem:
            continue
        try:
            t = f.read_text(errors="replace")
        except OSError:
            continue
        if "testharness.js" in t:
            # (con <meta name=variant content="?...">, una vez por variante, como wptserve; los espacios como %20 para
            # que el nombre en el informe sea una sola palabra)
            variantes = re.findall(r'<meta\s+name=["\']?variant["\']?\s+content=["\']([^"\']*)["\']', t, re.I)
            for v in variantes or [""]:
                r.append(str(f.relative_to(WPT)) + v.replace(" ", "%20"))
    return r


def _meta(f):
    """Las líneas // META: clave=valor del principio de un .any.js o .window.js"""
    m = {}
    for l in f.read_text(errors="replace").splitlines():
        x = re.match(r"\s*//\s*META:\s*(\w+)=(.*)$", l)
        if x:
            m.setdefault(x.group(1), []).append(x.group(2).strip())
        elif l.strip() and not l.strip().startswith("//"):
            break
    return m


def _envoltorio(ruta):
    """La página de un .any.js o .window.js (ruta: /url/x.any.html), como la hace wptserve; None si no es una"""
    if not ruta.endswith((".any.html", ".window.html")):
        return None
    js = WPT / (ruta.lstrip("/")[:-5] + ".js")
    if not js.is_file():
        return None
    meta = _meta(js)
    partes = ["<!doctype html>", "<meta charset=utf-8>", f"<title>{(meta.get('title') or [js.name])[0]}</title>",
              "<script>self.GLOBAL = {isWindow: function () { return true; }, isWorker: function () { return false; },"
              " isShadowRealm: function () { return false; }};</script>",
              '<script src="/resources/testharness.js"></script>', '<script src="/resources/testharnessreport.js"></script>']
    for sc in meta.get("script", []):
        partes.append(f'<script src="{sc}"></script>')
    partes.append('<div id=log></div>')
    partes.append(f'<script src="/{js.relative_to(WPT)}"></script>')
    return "\n".join(partes).encode()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("carpeta")
    ap.add_argument("maximo", nargs="?", type=int, default=40)
    ap.add_argument("--desde", type=int, default=0)
    ap.add_argument("--guardar", action="store_true")
    ap.add_argument("--salida", action="store_true", help="también lo demás que escribe el emulador (para ver un cuelgue)")
    ap.add_argument("--maquina", default="rtg", choices=sorted(MAQUINAS))
    ap.add_argument("--fallos", help="el total, los ficheros y las subpruebas que fallan, a este fichero (con --solo también)")
    ap.add_argument("--nativo", action="store_true", help="en Linux x86-64 (Dash 3), sin emulador")
    ap.add_argument("--exe", help="con --nativo: el corredor ya compilado")
    ap.add_argument("--solo", help="solo las pruebas cuyo nombre contiene este texto")
    ap.add_argument("--trozos", type=int, default=8, help="con --nativo: cuántos corredores a la vez (8)")
    a = ap.parse_args()
    global PUERTO
    todas = pruebas(a.carpeta)
    if a.solo:
        todas = [p for p in todas if a.solo in Path(p).name]
    lote = todas[a.desde:a.desde + a.maximo]
    print(f"{len(todas)} pruebas de testharness en {a.carpeta}; estas: {len(lote)}", flush=True)
    global NATIVO
    NATIVO = a.nativo
    # (en nativo, la carpeta en --trozos listas que corren a la vez, cada una con su corredor)
    trozos = max(1, min(a.trozos, len(lote))) if a.nativo else 1
    listas = []
    for t in range(trozos):
        nombre = f"dashweb-lista-js-{os.getpid()}-{t}.txt" if a.nativo else "dashweb-lista-js.txt"
        (WPT / nombre).write_text("".join(p + "\n" for p in lote[t::trozos]))
        listas.append(nombre)
    lista = listas[0]

    class Servidor(http.server.SimpleHTTPRequestHandler):
        # (los tipos de wptserve: .xml es application/xml; el de Python, por /etc/mime.types, decía text/xml)
        extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".xml": "application/xml"}

        def __init__(self, *x, **k):
            super().__init__(*x, directory=str(WPT), **k)

        def log_message(self, *x):
            pass

        def _metodo(self, metodo):
            n = int(self.headers.get("Content-Length") or 0)
            cuerpo = self.rfile.read(n) if n else b""
            py = _manejador(self.path, metodo, dict(self.headers.items()), cuerpo)
            if py is None:
                if metodo == "HEAD":
                    return super().do_HEAD()
                self.send_response(405)
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            estado, cabeceras, salida, razon = py
            if estado is None:
                self.close_connection = True
                self.wfile.write(salida)
                return
            self.send_response(estado, razon)
            for k, v in cabeceras:
                self.send_header(k, v)
            if ("Connection", "close") in cabeceras:
                self.close_connection = True
            elif not any(k.lower() in ("content-length", "transfer-encoding") for k, _ in cabeceras):
                self.send_header("Content-Length", str(len(salida)))
            self.end_headers()
            if metodo != "HEAD":
                self.wfile.write(salida)

        def __getattr__(self, nombre):
            # (cualquier otro método, como los inventados de los tests de xhr: al manejador .py)
            if nombre.startswith("do_"):
                return lambda: self._metodo(nombre[3:])
            raise AttributeError(nombre)

        def do_POST(self):
            self._metodo("POST")

        def do_PUT(self):
            self._metodo("PUT")

        def do_DELETE(self):
            self._metodo("DELETE")

        def do_OPTIONS(self):
            self._metodo("OPTIONS")

        def do_HEAD(self):
            self._metodo("HEAD")

        def do_GET(self):
            # (wptserve sirve el analizador de WebIDL de idlharness con este otro nombre)
            if self.path == "/resources/WebIDLParser.js":
                self.path = "/resources/webidl2/lib/webidl2.js"
            propio = {"/resources/testharnessreport.js": INFORME.replace("MULTIPLICADOR", "2" if NATIVO else "5"), "/resources/testdriver-vendor.js": VENDOR}
            if self.path.split("?")[0] in propio:
                cuerpo = propio[self.path.split("?")[0]].encode()
                self.send_response(200)
                self.send_header("Content-Type", "text/javascript")
                self.send_header("Content-Length", str(len(cuerpo)))
                self.end_headers()
                self.wfile.write(cuerpo)
                return
            py = _manejador(self.path, "GET", dict(self.headers.items()))
            if py is not None:
                estado, cabeceras, cuerpo, razon = py
                if estado is None:
                    self.close_connection = True
                    self.wfile.write(cuerpo)
                    return
                self.send_response(estado, razon)
                for k, v in cabeceras:
                    self.send_header(k, v)
                if ("Connection", "close") in cabeceras:
                    self.close_connection = True
                elif not any(k.lower() in ("content-length", "transfer-encoding") for k, _ in cabeceras):
                    self.send_header("Content-Length", str(len(cuerpo)))
                self.end_headers()
                self.wfile.write(cuerpo)
                return
            # (un .sub. con las sustituciones de wptserve: get-host-info.sub.js...)
            ruta = self.translate_path(self.path.split("?")[0])
            if ".sub." in os.path.basename(ruta) and os.path.isfile(ruta) and not ruta.endswith(".py"):
                with open(ruta, "rb") as f:
                    cuerpo = _sustituir(f.read().decode("utf-8", "replace"), self.path, dict(self.headers.items())).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", self.guess_type(ruta) + ("; charset=utf-8" if ruta.endswith((".js", ".html", ".htm")) else ""))
                self.send_header("Content-Length", str(len(cuerpo)))
                self.end_headers()
                self.wfile.write(cuerpo)
                return
            # (un .asis es la respuesta HTTP entera tal cual, línea de estado y cabeceras incluidas, como en wptserve)
            ruta = self.translate_path(self.path.split("?")[0])
            if ruta.endswith(".asis") and os.path.isfile(ruta):
                self.close_connection = True
                with open(ruta, "rb") as f:
                    self.wfile.write(f.read())
                return
            env = _envoltorio(self.path.split("?")[0])
            if env is not None:
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(env)))
                self.end_headers()
                self.wfile.write(env)
                return
            super().do_GET()
    global PUERTO2, HOST
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0 if a.nativo else PUERTO), Servidor)
    PUERTO = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    srv2 = http.server.ThreadingHTTPServer(("127.0.0.1", 0 if a.nativo else PUERTO + 1), Servidor)
    PUERTO2 = srv2.server_address[1]
    threading.Thread(target=srv2.serve_forever, daemon=True).start()
    if a.nativo:
        HOST = "localhost"
    exe = Path(a.exe) if a.exe else Path("/tmp") / f"wpt_testharness_{os.getpid()}"
    try:
        if a.nativo:
            if not a.exe:
                r = subprocess.run([str(DASH3 / "dash"), "--linux", str(ROOT / "tools" / "wpt_testharness.dash"),
                                    "-o", str(exe)], cwd=ROOT, capture_output=True, text=True)
                if r.returncode != 0:
                    sys.exit(r.stdout + r.stderr)
            procs = [subprocess.Popen([str(exe), f"http://{HOST}:{PUERTO}/", l], cwd=ROOT, stdout=subprocess.PIPE,
                                      stderr=subprocess.STDOUT, env=dict(os.environ, SDL_VIDEO_DRIVER="offscreen"))
                     for l in listas]
            salidas = []
            for pr in procs:
                try:
                    o, _ = pr.communicate(timeout=120 + 70 * len(lote) // trozos)
                    o = o.decode("latin-1")
                    if pr.returncode != 0:
                        o += f"\n(el corredor acabó con {pr.returncode})"
                except subprocess.TimeoutExpired:
                    pr.kill()
                    o = pr.communicate()[0].decode("latin-1") + "\n(timeout)"
                salidas.append(o)
            # (en el orden de la carpeta: cada fichero con sus subpruebas, que van delante de su WPT FILE)
            bloques = {}
            for o in salidas:
                actual = []
                for l in o.replace("\r", "").splitlines():
                    actual.append(l)
                    m = re.match(r"WPT FILE (\S+) ", l)
                    if m:
                        bloques[m.group(1)] = actual
                        actual = []
            orden = list(lote) + sorted(k for k in bloques if k not in set(lote))
            salida = "\n".join(l for p in orden for l in bloques.get(p, []))
            if all("WPT FIN" in o for o in salidas):
                salida += "\nWPT FIN"
            else:
                salida += "\n" + "\n".join(o[-800:] for o in salidas if "WPT FIN" not in o)
        else:
            r = subprocess.run([str(DASH / "dash"), "--fpu", str(ROOT / "tools" / "wpt_testharness.dash"), "-o",
                                str(exe)], cwd=ROOT, capture_output=True, text=True)
            if r.returncode != 0:
                sys.exit(r.stdout + r.stderr)
            salida = run_programs([str(exe)], timeout=120 + 70 * len(lote),
                                  kickstart=os.environ.get("DASH_KICKSTART_32"),
                                  extra_config="bsdsocket_library = 1\n" + MAQUINAS[a.maquina],
                                  system=os.path.expanduser("~/.cache/dash-emu/sys32rtg38"),
                                  args=[f"http://127.0.0.1:{PUERTO}/ {lista}"])[0].output or ""
    finally:
        srv.shutdown()
        srv2.shutdown()
        if exe.exists() and not a.exe:
            exe.unlink()
        if a.nativo:
            for l in listas:
                (WPT / l).unlink(missing_ok=True)
    if a.salida:
        print(salida[-4000:])
    lineas = [l for l in salida.replace("\r", "").splitlines() if l.startswith("WPT ")]
    ficheros = [l for l in lineas if l.startswith("WPT FILE ")]
    pasan = total = 0
    for l in ficheros:
        m = re.match(r"WPT FILE \S+ (\d+)/(\d+)", l)
        if m:
            pasan += int(m.group(1))
            total += int(m.group(2))
    hechos = len(ficheros)
    resumen = f"WPT TOTAL {a.carpeta}: {pasan}/{total} subpruebas en {hechos} de {len(lote)} ficheros"
    print("\n".join(ficheros))
    print(resumen)
    if not any(l == "WPT FIN" for l in lineas):
        print("aviso: no acabó (timeout del emulador o se colgó)" + ("\n" + salida[-1500:] if a.nativo else ""))
    fallan = [l for l in lineas if l.startswith("WPT SUB ") and not l.startswith("WPT SUB PASS ")]
    if a.fallos:
        Path(a.fallos).write_text(resumen + "\n\n" + "\n".join(ficheros) + "\n\n" + "\n".join(fallan) + "\n")
    if a.guardar:
        dest = ROOT / "docs" / "wpt" / ("linux" if a.nativo else "") / ("js_" + a.carpeta.replace("/", "_") + ".txt")
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(resumen + "\n\n" + "\n".join(ficheros) + "\n\n" + "\n".join(fallan) + "\n")
        print("guardado en", dest)


if __name__ == "__main__":
    main()
