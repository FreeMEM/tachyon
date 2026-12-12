#!/usr/bin/env python3
"""lib/jsdom_preludio.js -> lib/jsdom_preludio.dash (una función Dash que da el texto del JS).

    python3 tools/preludio.py           # escribe lib/jsdom_preludio.dash
    python3 tools/preludio.py --check   # falla si no está al día (tests/run.py lo mira)

El JS se escribe como JS; Dash lo lleva como una cadena (sin comentarios ni sangría de línea)."""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FUENTE = ROOT / "lib" / "jsdom_preludio.js"
DESTINO = ROOT / "lib" / "jsdom_preludio.dash"


def cadena_dash(s: str) -> str:
    s = s.replace("\\", "\\\\").replace('"', '\\"').replace("#{", "#\" + \"{")
    return '"' + s + '\\n"'


def texto_js() -> str:
    """El texto del preludio tal como lo compila Tachyon (sin comentarios ni sangría; tools/preludio_bc.py)"""
    lineas = []
    for l in FUENTE.read_text(encoding="utf-8").splitlines():
        l = l.strip()
        if not l or l.startswith("//"):
            continue
        # (solo ASCII, lo de fuera con \u: así el C lo compila sin pasarlo a UTF-8, sin otra copia de 230 KB en un A1200)
        if any(ord(c) > 127 for c in l):
            sys.exit(f"lib/jsdom_preludio.js: carácter que no es ASCII fuera de un comentario (escríbelo con \\u): {l[:80]}")
        lineas.append(l)
    return "\n".join(lineas) + "\n"


def generar() -> str:
    texto = texto_js()
    # (una sola constante, no sumas: el texto va en el ejecutable y llega a QuickJS tal cual, sin pedir memoria. Con
    # las 111 sumas de 4 KB, en el A1200 de 10 MB de los tests, una suma que no encontraba sitio dejaba el texto como
    # estaba, sin avisar, y QuickJS daba un SyntaxError en una línea correcta (test_maqueta_sola_flex); además cada
    # suma movía hasta 440 KB y troceaba la memoria del motor)
    texto = cadena_dash(texto[:-1]).replace(chr(10), chr(92) + "n")
    return ("# Generado por tools/preludio.py desde lib/jsdom_preludio.js: no editar a mano.\n\n"
            "const JSDOM_PRELUDIO = " + texto + "\n")


def main():
    texto = generar()
    if "--check" in sys.argv:
        if not DESTINO.exists() or DESTINO.read_text(encoding="utf-8") != texto:
            sys.exit("lib/jsdom_preludio.dash no está al día: python3 tools/preludio.py")
        return
    DESTINO.write_text(texto, encoding="utf-8")
    print(f"{DESTINO.relative_to(ROOT)}: {texto.count(chr(10))} líneas")


if __name__ == "__main__":
    main()
