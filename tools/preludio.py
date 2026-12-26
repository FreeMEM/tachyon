#!/usr/bin/env python3
"""lib/jsdom_preludio.js -> build/preludio/preludio_bc_{be,le}.h: el preludio ya compilado a bytecode de QuickJS, para
src_c/preludio.c (lo llaman tools/build_pegamento.sh y tools/build_anfitrion.sh).

    python3 tools/preludio.py be        # el del Amiga (sin líneas ni nombres de fichero en sus errores: ocupa menos)
    python3 tools/preludio.py le        # el de Linux y Windows
    python3 tools/preludio.py texto     # solo mira que se pueda (ASCII) y escribe build/preludio/preludio.js

Se hace en el PC con su propio QuickJS (cc, o CC_PC): el Amiga ni lo compila (varios MB un momento y segundos la primera
vez) ni lleva su texto. Solo se rehace si cambia el JS, QuickJS o esto."""

import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FUENTE = ROOT / "lib" / "jsdom_preludio.js"
SAL = ROOT / "build" / "preludio"
Q = ROOT / "third_party" / "quickjs"


def texto() -> str:
    # (todo el preludio es una sola función: con dos de arriba del mismo nombre, la última pisa a la otra sin avisar)
    vistas = set()
    for n in re.findall(r"^    function ([\w$]+)", FUENTE.read_text(encoding="utf-8"), re.M):
        if n in vistas:
            sys.exit(f"lib/jsdom_preludio.js: la función {n} está dos veces")
        vistas.add(n)
    lineas = []
    for l in FUENTE.read_text(encoding="utf-8").splitlines():
        l = l.strip()
        if not l or l.startswith("//"):
            continue
        if any(ord(c) > 127 for c in l):
            sys.exit(f"lib/jsdom_preludio.js: carácter que no es ASCII fuera de un comentario (escríbelo con \\u): {l[:80]}")
        lineas.append(l)
    return "\n".join(lineas) + "\n"


def viejo(f: Path, *de) -> bool:
    return not f.exists() or f.stat().st_mtime < max(x.stat().st_mtime for x in de)


def compilador(orden: str) -> Path:
    """El programa que compila el preludio (tools/preludio_bc.c con QuickJS), hecho con el compilador de este PC"""
    cc = os.environ.get("CC_PC", "cc").split()
    cf = ["-O1", "-w", "-fwrapv", "-fno-strict-aliasing", "-D_GNU_SOURCE", '-DCONFIG_VERSION="2026-06-04"', f"-I{Q}"]
    cab = list(Q.glob("*.h"))
    obj, tareas = [], []
    for c in [Q / f"{n}.c" for n in ("quickjs", "libregexp", "libunicode", "cutils", "dtoa")] + \
            [ROOT / "third_party" / "ryu" / "d2d.c", ROOT / "tools" / "preludio_bc.c"]:
        be = c.name == "libregexp.c" and orden == "be"
        o = SAL / (c.stem + ("_be" if be else "") + ".o")
        obj.append(o)
        mas = ["-include", str(ROOT / "tools" / "preludio_be.h")] if be else []
        if viejo(o, c, ROOT / "tools" / "preludio_be.h", *cab):
            tareas.append((o, subprocess.Popen(cc + cf + [f"-I{ROOT / 'third_party' / 'ryu'}"] + mas + ["-c", str(c), "-o", str(o)])))
    for o, p in tareas:
        if p.wait() != 0:
            o.unlink(missing_ok=True)
            sys.exit("tools/preludio.py: no compila " + o.name)
    prog = SAL / f"preludio_bc_{orden}"
    if viejo(prog, *obj):
        subprocess.run(cc + ["-o", str(prog)] + [str(o) for o in obj] + ["-lm", "-lpthread"], check=True)
    return prog


def main():
    orden = sys.argv[1] if len(sys.argv) > 1 else ""
    if orden not in ("be", "le", "texto"):
        sys.exit(__doc__)
    SAL.mkdir(parents=True, exist_ok=True)
    js = SAL / "preludio.js"
    t = texto()
    if not js.exists() or js.read_text(encoding="utf-8") != t:
        js.write_text(t, encoding="utf-8")
    if orden == "texto":
        return
    prog = compilador(orden)
    h = SAL / f"preludio_bc_{orden}.h"
    if viejo(h, js, prog):
        nuevo = SAL / f"preludio_bc_{orden}.{os.getpid()}"
        r = subprocess.run([str(prog), str(js), str(nuevo)] + (["sin-lineas"] if orden == "be" else []))
        if r.returncode != 0:
            nuevo.unlink(missing_ok=True)
            sys.exit(1)
        nuevo.replace(h)
    print(h.relative_to(ROOT), h.stat().st_size // 4, "bytes")


if __name__ == "__main__":
    main()
