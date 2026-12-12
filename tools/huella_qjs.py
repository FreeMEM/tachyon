#!/usr/bin/env python3
"""La huella de QuickJS para el bytecode del preludio (PROGDIR:Tachyon.bc): su versión (CONFIG_VERSION, la misma en
tools/build_qjs.sh y tools/build_anfitrion.sh), la del formato del bytecode (BC_VERSION) y sus tablas de instrucciones
y de nombres (quickjs-opcode.h, quickjs-atom.h). Si cambia algo de eso, el Tachyon.bc de antes ya no se lee y el
preludio se compila como siempre. La usan tools/build_pegamento.sh y tools/build_anfitrion.sh (-D_JS_BC_HUELLA) y
tools/preludio_bc.py, que escribe Tachyon.bc para el paquete (lo encargó jefe-dash).

    python3 tools/huella_qjs.py      # 0x1234abcd
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
Q = ROOT / "third_party" / "quickjs"


def huella() -> int:
    versiones = set()
    for s in ("build_qjs.sh", "build_anfitrion.sh"):
        versiones.update(re.findall(r'CONFIG_VERSION=\\"([^"\\]+)\\"', (ROOT / "tools" / s).read_text()))
    if len(versiones) != 1:
        sys.exit(f"tools/huella_qjs.py: CONFIG_VERSION distinto en build_qjs.sh y build_anfitrion.sh: {versiones}")
    bc = re.search(r"^#define BC_VERSION (\d+)", (Q / "quickjs.c").read_text(encoding="latin-1"), re.M)
    if not bc:
        sys.exit("tools/huella_qjs.py: no encuentro BC_VERSION en quickjs.c")
    datos = (versiones.pop() + " " + bc.group(1) + "\n").encode()
    for f in ("quickjs-opcode.h", "quickjs-atom.h"):
        datos += (Q / f).read_bytes()
    h = 5381
    for b in datos:
        h = (h * 33 + b) & 0xFFFFFFFF
    return h


if __name__ == "__main__":
    print("0x%08x" % huella())
