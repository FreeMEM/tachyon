#!/usr/bin/env python3
"""build/Tachyon.bc: el preludio del JavaScript ya compilado, para el paquete (PROGDIR:Tachyon.bc). Sin él, un Amiga
con poca memoria compilaba el preludio en cada página, porque no le cabía guardar el bytecode (en un A1200 de 10 MB,
JS_WriteObject pide 609 KB seguidos y el mayor bloque era de 500 KB). Lo encargó jefe-dash.

Compila con el cc del PC el QuickJS de third_party/quickjs y tools/preludio_bc.c (en build/preludio-bc/) y escribe la
cabecera con la huella de tools/huella_qjs.py. Tachyon solo lo lee si casan el texto del preludio y la huella; si no,
o si falla al leerlo, lo compila como antes.

    python3 tools/preludio_bc.py            # build/Tachyon.bc
"""
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import huella_qjs  # noqa: E402
import preludio  # noqa: E402

Q = ROOT / "third_party" / "quickjs"
B = ROOT / "build" / "preludio-bc"
FUENTES = ["quickjs.c", "libregexp.c", "libunicode.c", "cutils.c", "dtoa.c"]


def herramienta() -> Path:
    exe = B / "preludio_bc"
    ryu = ROOT / "third_party" / "ryu"
    deps = [Q / f for f in FUENTES] + [ROOT / "tools" / "preludio_bc.c", Q / "quickjs.h", ryu / "d2d.c"]
    if exe.exists() and all(exe.stat().st_mtime >= d.stat().st_mtime for d in deps):
        return exe
    B.mkdir(parents=True, exist_ok=True)
    cc = os.environ.get("CC_PC", "cc")
    version = re.search(r'CONFIG_VERSION=\\"([^"\\]+)\\"', (ROOT / "tools" / "build_qjs.sh").read_text()).group(1)
    cmd = [cc, "-O1", "-w", "-D_GNU_SOURCE", f'-DCONFIG_VERSION="{version}"', f"-I{Q}", "-o", str(exe),
           str(ROOT / "tools" / "preludio_bc.c")] + [str(Q / f) for f in FUENTES] + [f"-I{ryu}", str(ryu / "d2d.c"),
           "-lm", "-lpthread"]
    subprocess.run(cmd, check=True)
    return exe


def main():
    js = B / "preludio.js"
    B.mkdir(parents=True, exist_ok=True)
    js.write_text(preludio.texto_js(), encoding="ascii")
    salida = ROOT / "build" / "Tachyon.bc"
    subprocess.run([str(herramienta()), str(js), str(salida), "0x%08x" % huella_qjs.huella()], check=True)


if __name__ == "__main__":
    main()
