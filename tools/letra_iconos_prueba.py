#!/usr/bin/env python3
"""Hace tests/pages/IconosLiga.ttf: una letra mínima con ligaduras (GSUB 4), como Material Icons. Las letras a-z y _ van vacías,
"menu" es un cuadrado de 1 em y "perm_identity" medio cuadrado. Ningún icono está en su cmap. Y tests/pages/IconosPriv.ttf, con
los mismos dibujos en la zona privada (U+E001 y U+F140, este de medio em de ancho), como Font Awesome. Son de este proyecto."""
import struct, sys

LETRAS = "_abcdefghijklmnopqrstuvwxyz"
ICONOS = [("menu", (0, 0, 1000, 1000)), ("perm_identity", (0, 0, 500, 1000))]


def u16(*v):
    return struct.pack(">%dH" % len(v), *[x & 0xFFFF for x in v])


def cuadro(x0, y0, x1, y1):
    d = struct.pack(">hhhhh", 1, x0, y0, x1, y1) + u16(3, 0) + bytes([1] * 4)
    d += struct.pack(">4h", x0, 0, x1 - x0, 0) + struct.pack(">4h", y0, y1 - y0, 0, y0 - y1)
    return d + b"\0" * (-len(d) % 4)


def main(salida, privados=False):
    n = 1 + len(LETRAS) + len(ICONOS)
    gid = {c: 1 + i for i, c in enumerate(LETRAS)}
    glifos = [b""] * (1 + len(LETRAS)) + [cuadro(*c) for _, c in ICONOS]
    loca, glyf = [0], b""
    for g in glifos:
        glyf += g
        loca.append(len(glyf))
    hmtx = u16(0, 0) * (1 + len(LETRAS)) + b"".join(u16(c[2] if privados else 1000, 0) for _, c in ICONOS)
    # cmap de formato 4: "_" y a-z, y el tramo final
    fin, ini, de = [95, 122, 0xFFFF], [95, 97, 0xFFFF], [gid["_"] - 95, gid["a"] - 97, 1]
    sub = u16(4, 40, 0, 6, 4, 1, 2) + u16(*fin) + u16(0) + u16(*ini) + u16(*de) + u16(0, 0, 0)
    if privados:
        fin = ini = [0xE001, 0xF140, 0xFFFF]
        de = [1 + len(LETRAS) - 0xE001, 2 + len(LETRAS) - 0xF140, 1]
        sub = u16(4, 40, 0, 6, 4, 1, 2) + u16(*fin) + u16(0) + u16(*ini) + u16(*de) + u16(0, 0, 0)
    cmap = u16(0, 1, 3, 1) + struct.pack(">I", 12) + sub
    # GSUB: una LigatureSubst con un LigatureSet por primera letra
    sets = []
    for i, (palabra, _) in enumerate(ICONOS):
        lig = u16(1 + len(LETRAS) + i, len(palabra)) + u16(*[gid[c] for c in palabra[1:]])
        sets.append((gid[palabra[0]], u16(1, 4) + lig))
    sets.sort()
    cabeza = 6 + 2 * len(sets)
    cober = u16(1, len(sets)) + u16(*[g for g, _ in sets])
    donde, o = [], cabeza + len(cober)
    for _, s in sets:
        donde.append(o)
        o += len(s)
    st = u16(1, cabeza, len(sets)) + u16(*donde) + cober + b"".join(s for _, s in sets)
    lookup = u16(4, 0, 1, 8) + st
    lista = u16(1, 4) + lookup
    guiones = u16(1) + b"DFLT" + u16(8, 4, 0) + u16(0, 0xFFFF, 1, 0)
    rasgos = u16(1) + b"liga" + u16(8) + u16(0, 1, 0)
    gsub = u16(1, 0, 10, 10 + len(guiones), 10 + len(guiones) + len(rasgos)) + guiones + rasgos + lista
    head = struct.pack(">IIIIHHqqhhhhHHhhh", 0x10000, 0x10000, 0, 0x5F0F3CF5, 0, 1000, 0, 0, 0, 0, 1000, 1000, 0, 8, 2, 1, 0)
    hhea = struct.pack(">IhhhHhhhhhhhhhhhH", 0x10000, 1000, 0, 0, 1000, 0, 0, 1000, 1, 0, 0, 0, 0, 0, 0, 0, n)
    maxp = struct.pack(">IHHHHHHHHHHHHHH", 0x10000, n, 4, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)
    tablas = {"GSUB": gsub, "cmap": cmap, "glyf": glyf, "head": head, "hhea": hhea, "hmtx": hmtx,
              "loca": struct.pack(">%dI" % len(loca), *loca), "maxp": maxp}
    d, datos = struct.pack(">IHHHH", 0x10000, len(tablas), 128, 3, 0), b""
    for k in sorted(tablas):
        t = tablas[k]
        d += k.encode() + struct.pack(">III", 0, 12 + 16 * len(tablas) + len(datos), len(t))
        datos += t + b"\0" * (-len(t) % 4)
    open(salida, "wb").write(d + datos)


carpeta = sys.argv[1] if len(sys.argv) > 1 else "tests/pages"
main(carpeta + "/IconosLiga.ttf")
main(carpeta + "/IconosPriv.ttf", True)
