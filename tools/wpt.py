#!/usr/bin/env python3
"""Las pruebas de pintado (reftests) de Web Platform Tests de una carpeta, en el emulador (tarea 41b).

    tools/wpt.py css/CSS2/normal-flow [máximo] [--desde N]

WPT va en ~/.cache/dashweb/wpt (fuera de git; bajarlo con un clon parcial:
    git clone --depth 1 --filter=blob:none --sparse https://github.com/web-platform-tests/wpt.git ~/.cache/dashweb/wpt
    git -C ~/.cache/dashweb/wpt sparse-checkout set css/CSS2/normal-flow css/support css/CSS2/support fonts
). Se sirve por HTTP, se apuntan las pruebas con <link rel="match"> (las que esperan a JavaScript, reftest-wait,
fuera) y tools/wpt_reftest.dash las pinta en la máquina rtg y compara sus píxeles con los de la referencia. Escribe
cada resultado y el total; con --guardar, también docs/wpt/<carpeta>.txt (pasan / total y las que fallan).

Con --nativo, sin emulador: como en tools/wpt_js.py (Linux x86-64 con Dash 3, sin ventana, puerto libre; --exe reusa
el corredor compilado; --guardar a docs/wpt/linux/). Para iterar: cada tanda se confirma luego en el emulador.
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
PUERTO = 40880
# Dash 3 (./dash --linux): ya está en el main de Dash; donde siga aparte, en su worktree dash3
DASH3 = Path(os.environ.get("DASH3", DASH / ".worktrees" / "dash3" if (DASH / ".worktrees" / "dash3" / "dash").exists() else DASH))
sys.path.insert(0, str(DASH / "tools"))
sys.path.insert(0, str(ROOT / "tools"))
from emu_run import run_programs          # noqa: E402
from medir_visor import MAQUINAS          # noqa: E402

MATCH = re.compile(r'<link[^>]+rel=["\']?match["\']?[^>]*>', re.I)
HREF = re.compile(r'href=["\']([^"\']+)["\']', re.I)


def pares(carpeta):
    r = []
    for f in sorted((WPT / carpeta).iterdir()):
        if f.suffix not in (".html", ".htm", ".xht", ".xhtml") or "-ref" in f.stem or f.stem.endswith("ref"):
            continue
        try:
            t = f.read_text(errors="replace")
        except OSError:
            continue
        if "reftest-wait" in t:
            continue
        # (con varias rel=match, basta con una: "if there are any match references, at least one must match", WPT
        # reftests; las tablas anónimas 115-122 aceptan dos formas)
        refs = []
        for m in MATCH.finditer(t):
            h = HREF.search(m.group(0))
            if h:
                ref = (f.parent / h.group(1)).resolve()
                if ref.is_file():
                    refs.append(str(ref.relative_to(WPT.resolve())))
        if refs:
            r.append((str(f.relative_to(WPT)), refs))
    return r


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("carpeta")
    ap.add_argument("maximo", nargs="?", type=int, default=50)
    ap.add_argument("--desde", type=int, default=0)
    ap.add_argument("--guardar", action="store_true")
    ap.add_argument("--nativo", action="store_true", help="en Linux x86-64 (Dash 3), sin emulador")
    ap.add_argument("--exe", help="con --nativo: el corredor ya compilado")
    ap.add_argument("--todas", action="store_true", help="con --volcar: también las que pasan")
    ap.add_argument("--traza", action="store_true", help="con --volcar: los dibujos de la maqueta de cada página")
    ap.add_argument("--volcar", help="carpeta donde dejar en PNG cada prueba que falla y su referencia")
    ap.add_argument("--solo", help="solo las pruebas cuyo nombre contiene este texto")
    a = ap.parse_args()
    todos = pares(a.carpeta)
    if a.solo:
        todos = [(p, r) for p, r in todos if a.solo in Path(p).name]
    pruebas = todos[a.desde:a.desde + a.maximo]
    print(f"{len(todos)} pruebas en {a.carpeta}; estas: {len(pruebas)}", flush=True)
    # cada prueba con cada una de sus referencias (el corredor ve pares; luego se juntan por prueba)
    lote = [(p, r) for p, refs in pruebas for r in refs]
    lista = f"dashweb-lista-{os.getpid()}.txt" if a.nativo else "dashweb-lista.txt"
    (WPT / lista).write_text("".join(f"{p} {r}\n" for p, r in lote))

    class Silencio(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *x, **k):
            super().__init__(*x, directory=str(WPT), **k)

        def log_message(self, *x):
            pass

        def guess_type(self, path):
            # (los .xht como HTML: dashweb los lee igual)
            return "text/html" if str(path).endswith((".xht", ".xhtml")) else super().guess_type(path)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0 if a.nativo else PUERTO), Silencio)
    puerto = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    exe = Path(a.exe) if a.exe else Path("/tmp") / f"wpt_reftest_{os.getpid()}"
    try:
        if a.nativo:
            if not a.exe:
                r = subprocess.run([str(DASH3 / "dash"), "--linux", str(ROOT / "tools" / "wpt_reftest.dash"), "-o",
                                    str(exe)], cwd=ROOT, capture_output=True, text=True)
                if r.returncode != 0:
                    sys.exit(r.stdout + r.stderr)
            try:
                volcado = [str(Path(a.volcar).resolve())] + (["todas"] if a.todas else []) + (["traza"] if a.traza else []) if a.volcar else []
                if a.volcar:
                    Path(a.volcar).mkdir(parents=True, exist_ok=True)
                r = subprocess.run([str(exe), f"http://127.0.0.1:{puerto}/", lista] + volcado, cwd=ROOT, capture_output=True,
                                   timeout=60 + 25 * len(lote), env=dict(os.environ, SDL_VIDEO_DRIVER="offscreen"))
                salida = (r.stdout + r.stderr).decode("latin-1")
                if r.returncode != 0:
                    salida += f"\n(el corredor acabó con {r.returncode})"
            except subprocess.TimeoutExpired as e:
                salida = ((e.stdout or b"") + (e.stderr or b"")).decode("latin-1") + "\n(timeout)"
        else:
            r = subprocess.run([str(DASH / "dash"), "--fpu", str(ROOT / "tools" / "wpt_reftest.dash"), "-o", str(exe)],
                               cwd=DASH, capture_output=True, text=True)
            if r.returncode != 0:
                sys.exit(r.stdout + r.stderr)
            if a.volcar:
                Path(a.volcar).mkdir(parents=True, exist_ok=True)
            salida = run_programs([str(exe)], timeout=60 + 25 * len(lote) + (120 * len(lote) if a.volcar else 0),
                                  cd=str(Path(a.volcar).resolve()) if a.volcar else None,
                                  kickstart=os.environ.get("DASH_KICKSTART_32"),
                                  extra_config="bsdsocket_library = 1\n" + MAQUINAS["rtg"],
                                  system=os.path.expanduser("~/.cache/dash-emu/sys32rtg38"),
                                  args=[f"http://127.0.0.1:{puerto}/ {lista}" + (" Proyecto:" if a.volcar else "") + (" todas" if a.todas else "") + (" traza" if a.traza else "")]
                                  )[0].output or ""
    finally:
        srv.shutdown()
        if exe.exists() and not a.exe:
            exe.unlink()
        if a.nativo:
            (WPT / lista).unlink(missing_ok=True)
    lineas = [l for l in salida.splitlines() if l.startswith("WPT ")]
    if a.traza:
        print("\n".join(l for l in lineas if l.startswith("WPT DIBUJO")))
    lineas = [l for l in lineas if not l.startswith("WPT DIBUJO")]
    if len(lote) > len(pruebas):
        # una prueba con varias referencias pasa si pasa con alguna
        res = {}
        orden = []
        for l in lineas:
            partes = l.split()
            if len(partes) >= 3 and partes[1] in ("PASS", "FAIL"):
                if partes[2] not in res:
                    orden.append(partes[2])
                    res[partes[2]] = l
                elif partes[1] == "PASS":
                    res[partes[2]] = l
        pasan = sum(1 for k in orden if res[k].split()[1] == "PASS")
        lineas = [res[k] for k in orden] + [f"WPT TOTAL {pasan}/{len(orden)}"]
    if a.volcar:
        # (los PPM del corredor, a PNG con el nombre de la prueba: <nombre>.png, la prueba arriba y la referencia debajo)
        for i, (p, _) in enumerate(lote, 1):
            pp, pr = Path(a.volcar) / f"{i}_prueba.ppm", Path(a.volcar) / f"{i}_ref.ppm"
            if pp.exists() and pr.exists():
                subprocess.run(["magick", str(pp), str(pr), "-append", str(Path(a.volcar) / (Path(p).stem + ".png"))])
                pp.unlink()
                pr.unlink()
    if a.nativo and not any(l.startswith("WPT TOTAL") for l in lineas):
        print("aviso: no acabó\n" + salida[-1500:])
    print("\n".join(lineas))
    if a.guardar:
        dest = ROOT / "docs" / "wpt" / ("linux" if a.nativo else "") / (a.carpeta.replace("/", "_") + ".txt")
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text("\n".join(lineas) + "\n")
        print("guardado en", dest)


if __name__ == "__main__":
    main()
