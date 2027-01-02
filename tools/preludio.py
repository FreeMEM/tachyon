#!/usr/bin/env python3
"""lib/jsdom_preludio.js -> build/preludio/preludio_bc_{be,le}.h: el preludio ya compilado a bytecode de QuickJS, para
src_c/preludio.c (lo llaman tools/build_pegamento.sh y tools/build_anfitrion.sh).

    python3 tools/preludio.py be        # el del Amiga (sin líneas ni nombres de fichero en sus errores: ocupa menos)
    python3 tools/preludio.py le        # el de Linux y Windows
    python3 tools/preludio.py be-br     # el de PowerPC: el del Amiga, con Brotli (build/preludio/preludio_bc_be_br.h)
    python3 tools/preludio.py texto     # solo mira que se pueda (ASCII) y escribe build/preludio/preludio.js

Se hace en el PC con su propio QuickJS (cc, o CC_PC): el Amiga ni lo compila (varios MB un momento y segundos la primera
vez) ni lleva su texto. Solo se rehace si cambia el JS, QuickJS o esto."""

import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FUENTE = ROOT / "lib" / "jsdom_preludio.js"
SAL = ROOT / "build" / "preludio"
Q = ROOT / "third_party" / "quickjs"


def constantes(t: str) -> str:
    """var X = __constante(function () { ... return tabla; }); -> var X = {"a":1,...}: lo que no cambia de una página a otra se calcula
    aquí, y no cada vez que se abre una. Dentro solo se puede usar el JavaScript de
    siempre y las tablas de más arriba"""
    hechas = SAL / "constantes.json"
    saber = json.loads(hechas.read_text(encoding="utf-8")) if hechas.exists() else {}
    usadas = {}
    antes = {}

    def una(m):
        cuerpo = "\n".join(l.strip() for l in m.group(2).splitlines() if l.strip() and not l.strip().startswith("//"))
        # (las de más arriba que nombre, también)
        cuerpo = "".join(f"var {n} = {v};\n" for n, v in antes.items() if re.search(rf"\b{n}\b", cuerpo)) + cuerpo
        k = hashlib.sha256(cuerpo.encode()).hexdigest()
        if k not in saber:
            f = SAL / f"constante.{os.getpid()}.js"
            f.write_text("JSON.stringify((function () {'use strict';\n" + cuerpo + "\n})())", encoding="utf-8")
            r = subprocess.run([str(compilador("le")), "-e", str(f)], capture_output=True, text=True)
            f.unlink()
            if r.returncode != 0:
                sys.exit(f"lib/jsdom_preludio.js: no sale {m.group(1).strip()}: {r.stderr.strip()}")
            saber[k] = json.dumps(json.loads(r.stdout), separators=(",", ":"))
        usadas[k] = antes[m.group(1).split()[1]] = saber[k]
        return m.group(1) + saber[k] + ";\n"

    t = re.sub(r"^(    var \w+ = )__constante\(function \(\) \{\n(.*?)^    \}\);\n", una, t, flags=re.M | re.S)
    if "__constante(" in re.sub(r"^ *//.*$", "", t, flags=re.M):
        sys.exit("lib/jsdom_preludio.js: un __constante mal escrito (var X = __constante(function () { ... }); a 4 espacios)")
    if usadas:
        hechas.write_text(json.dumps(usadas), encoding="utf-8")
    return t


def texto() -> str:
    # (todo el preludio es una sola función: con dos de arriba del mismo nombre, la última pisa a la otra sin avisar)
    vistas = set()
    for n in re.findall(r"^    function ([\w$]+)", FUENTE.read_text(encoding="utf-8"), re.M):
        if n in vistas:
            sys.exit(f"lib/jsdom_preludio.js: la función {n} está dos veces")
        vistas.add(n)
    lineas = []
    for l in constantes(FUENTE.read_text(encoding="utf-8")).splitlines():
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


def comprimido(h: Path, orden: str) -> Path:
    """El mismo bytecode, con Brotli (src_c/preludio.c, PRELUDIO_BR)"""
    c = SAL / f"preludio_bc_{orden}_br.h"
    if not viejo(c, h, Path(__file__)):
        return c
    if not shutil.which("brotli"):
        sys.exit("tools/preludio.py: hace falta la orden brotli (paquete brotli)")
    t = h.read_bytes()
    t = t[t.index(b"PRELUDIO_BC["):]
    b = bytes(int(x, 8) for x in re.findall(rb"\\([0-7]{3})", t[t.index(b"=") + 1:]))
    # (ventana de 256 KB: con la de 4 MB son 12 KB menos de fichero y 2 MB más de memoria al abrirlo)
    d = subprocess.run(["brotli", "-q", "11", "-w", "18", "-c"], input=b, stdout=subprocess.PIPE, check=True).stdout
    lin = ['"' + "".join(f"\\{x:03o}" for x in d[i:i + 32]) + '"' for i in range(0, len(d), 32)]
    nuevo = c.with_suffix(f".{os.getpid()}")
    nuevo.write_text(f"/* Generado por tools/preludio.py: no editar */\n#define PRELUDIO_BC_LARGO {len(b)}UL\n#define PRELUDIO_BR_LARGO {len(d)}UL\n"
                     f"static const unsigned char PRELUDIO_BR[PRELUDIO_BR_LARGO + 1] =\n" + "\n".join(lin) + ";\n")
    nuevo.replace(c)
    return c


def main():
    orden = sys.argv[1] if len(sys.argv) > 1 else ""
    br = orden.endswith("-br")
    orden = orden.removesuffix("-br")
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
    if br:
        h = comprimido(h, orden)
    print(h.relative_to(ROOT), h.stat().st_size // 4, "bytes")


if __name__ == "__main__":
    main()
