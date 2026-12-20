#!/usr/bin/env python3
"""Tachyon frente a Chrome, Firefox y Safari en las mismas pruebas de WPT (idea de gettab.dev, que lo hace así).

    tools/wpt_comparar.py [--amiga] [--guardar] [--lista N]

Lee lo que dejaron tools/wpt.py y tools/wpt_js.py en docs/wpt/linux (o en docs/wpt con --amiga) y, para cada una de
esas pruebas, lo que sacaron los tres navegadores en wpt.fyi en la tanda "aligned" (los tres con la misma versión de
WPT) más cercana a la de la copia de ~/.cache/dashweb/wpt. Los resúmenes de wpt.fyi (13 MB cada uno) se guardan en
~/.cache/dashweb/wptfyi; se bajan solos la primera vez.

Cuenta solo las pruebas que están en los dos lados, y cada prueba (fichero) vale 1: la parte de sus subpruebas que
pasan, como la vista por defecto de wpt.fyi. Sumar subpruebas sueltas no vale: una sola prueba de dom/ranges tiene
1840 y se comería el resto. Una prueba que en Tachyon no llega a dar subpruebas (cuelgue, error) cuenta 0.

Saca, por carpeta, cuánto pasa cada uno, y la lista de lo que más rinde: las pruebas que los tres pasan enteras y
Tachyon no, de las que más pierden a las que menos. Con --guardar, en docs/wpt/comparacion.md (o comparacion_amiga.md).
"""
import argparse
import datetime
import json
import re
import subprocess
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WPT = Path.home() / ".cache" / "dashweb" / "wpt"
CACHE = Path.home() / ".cache" / "dashweb" / "wptfyi"
NAVEGADORES = ("chrome", "firefox", "safari")
API = "https://wpt.fyi/api/runs?label=stable&label=master&aligned&" + "&".join(f"product={n}" for n in NAVEGADORES)


def _json(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return json.load(r)


def tandas():
    """Los resúmenes de los tres navegadores en la tanda alineada más cercana (desde) a la copia de WPT."""
    fecha = subprocess.run(["git", "-C", str(WPT), "log", "-1", "--format=%cI"], capture_output=True, text=True,
                           check=True).stdout.strip()
    desde = datetime.datetime.fromisoformat(fecha).astimezone(datetime.timezone.utc)
    CACHE.mkdir(parents=True, exist_ok=True)
    guardado = CACHE / "runs.json"
    runs = None
    if guardado.exists():
        runs = json.loads(guardado.read_text())
        if runs.get("desde") != desde.isoformat():
            runs = None
    if runs is None:
        hasta = desde + datetime.timedelta(days=4)
        q = f"&from={desde.strftime('%Y-%m-%dT%H:%M:%SZ')}&to={hasta.strftime('%Y-%m-%dT%H:%M:%SZ')}&max-count=10"
        todas = _json(API + q)
        # la más antigua que tenga los tres (la API da de más nueva a más antigua)
        por_sha = {}
        for r in todas:
            por_sha.setdefault(r["full_revision_hash"], {})[r["browser_name"]] = r
        completas = [v for v in por_sha.values() if all(n in v for n in NAVEGADORES)]
        if not completas:
            raise SystemExit(f"wpt.fyi no tiene una tanda alineada de los tres entre {desde} y {hasta}")
        elegida = min(completas, key=lambda v: v["chrome"]["created_at"])
        runs = {"desde": desde.isoformat(), "runs": elegida}
        guardado.write_text(json.dumps(runs, indent=1))
    r = {}
    for n in NAVEGADORES:
        run = runs["runs"][n]
        f = CACHE / run["results_url"].rsplit("/", 1)[1]
        if not f.exists():
            print(f"bajando {f.name}")
            urllib.request.urlretrieve(run["results_url"], f)
        r[n] = (run["browser_version"], run["full_revision_hash"][:10], json.loads(f.read_bytes()))
    return r


FICHERO = re.compile(r"^WPT FILE (\S+) (\d+)/(\d+) (\S+)")
PINTADO = re.compile(r"^WPT (PASS|FAIL) (\S+)")


def nuestros(carpeta):
    """{grupo: {prueba: (pasan, total, de_pintado)}} de los docs/wpt/*.txt"""
    r = {}
    for f in sorted(carpeta.glob("*.txt")):
        grupo = f.stem.removeprefix("js_").removeprefix("css_").replace("_", "/")
        pruebas = {}
        for linea in f.read_text().splitlines():
            m = FICHERO.match(linea)
            if m:
                pruebas["/" + m.group(1)] = (int(m.group(2)), int(m.group(3)), False)
                continue
            m = PINTADO.match(linea)
            if m:
                pruebas["/" + m.group(2)] = (1 if m.group(1) == "PASS" else 0, 1, True)
        if pruebas:
            r[grupo] = pruebas
    return r


def de_ellos(resumen, prueba, pintado):
    """(pasan, total) de un navegador en una prueba, o None si no la tiene"""
    v = resumen.get(prueba)
    if v is None:
        return None
    if pintado:
        return (1 if v["s"] == "P" else 0, 1)
    # (sin subpruebas: cuenta lo que dio el arnés)
    p, t = v["c"]
    if t == 0:
        return (1 if v["s"] in ("O", "P") else 0, 1)
    return (p, t)


def pct(p, t):
    return f"{100 * p / t:.1f} %" if t else "-"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--amiga", action="store_true", help="los resultados del emulador (docs/wpt), no los de Linux")
    ap.add_argument("--guardar", action="store_true")
    ap.add_argument("--lista", type=int, default=40, help="cuántas pruebas en la lista de lo que más rinde")
    a = ap.parse_args()

    ellos = tandas()
    carpeta = ROOT / "docs" / "wpt" / ("" if a.amiga else "linux")
    mios = nuestros(carpeta)
    nombres = {"chrome": "Chrome", "firefox": "Firefox", "safari": "Safari"}

    out = []
    out.append(f"# Tachyon frente a Chrome, Firefox y Safari en WPT ({'Amiga' if a.amiga else 'Linux'})")
    out.append("")
    vers = ", ".join(f"{nombres[n]} {ellos[n][0]}" for n in NAVEGADORES)
    out.append(f"Tachyon: `docs/wpt/{'' if a.amiga else 'linux/'}`. Los otros: wpt.fyi, tanda alineada "
               f"{ellos['chrome'][1]} ({vers}). Solo las pruebas que están en los dos lados; cada prueba vale 1 (la "
               "parte de sus subpruebas que pasan), como en wpt.fyi. Lo hace `tools/wpt_comparar.py`.")
    out.append("")
    out.append("| Carpeta | Pruebas | Tachyon | " + " | ".join(nombres[n] for n in NAVEGADORES) + " |")
    out.append("|---|---:|---:|" + "---:|" * len(NAVEGADORES))
    suma = {k: [0.0, 0] for k in ("tachyon",) + NAVEGADORES}
    rinde = []          # (pierde, faltan, grupo, prueba, nuestro)
    solo_nuestro = 0
    for grupo, pruebas in mios.items():
        fila = {k: [0.0, 0] for k in ("tachyon",) + NAVEGADORES}
        for prueba, (p, t, pintado) in pruebas.items():
            res = {k: de_ellos(ellos[k][2], prueba, pintado) for k in NAVEGADORES}
            if any(v is None for v in res.values()):
                continue
            res["tachyon"] = (p, t) if t else (0, 1)
            for k, (q, u) in res.items():
                fila[k][0] += q / u
                fila[k][1] += 1
            enteras = all(res[k][0] == res[k][1] for k in NAVEGADORES)
            p, t = res["tachyon"]
            if enteras and p < t:
                rinde.append((1 - p / t, t - p, grupo, prueba, f"{p}/{t}"))
            if p == t and not enteras:
                solo_nuestro += 1
        for k in fila:
            suma[k][0] += fila[k][0]
            suma[k][1] += fila[k][1]
        out.append(f"| {grupo} | {fila['tachyon'][1]} | "
                   + " | ".join(pct(*fila[k]) for k in ("tachyon",) + NAVEGADORES) + " |")
    out.append("| **Todo** | | " + " | ".join(f"**{pct(*suma[k])}**" for k in ("tachyon",) + NAVEGADORES) + " |")
    out.append("")
    out.append(f"Pruebas que Tachyon pasa enteras y alguno de los tres no: {solo_nuestro}.")
    out.append("")
    rinde.sort(key=lambda x: (-x[0], -x[1], x[2], x[3]))
    out.append(f"## Lo que más rinde: los tres la pasan entera y Tachyon no ({len(rinde)} pruebas, "
               f"{sum(x[0] for x in rinde):.0f} pruebas enteras de pérdida)")
    out.append("")
    out.append("| Pierde | Carpeta | Prueba | Tachyon |")
    out.append("|---:|---|---|---:|")
    for pierde, _, grupo, prueba, nuestro in rinde[:a.lista]:
        out.append(f"| {pierde:.2f} | {grupo} | `{prueba}` | {nuestro} |")
    texto = "\n".join(out) + "\n"
    print(texto)
    if a.guardar:
        f = ROOT / "docs" / "wpt" / ("comparacion_amiga.md" if a.amiga else "comparacion.md")
        f.write_text(texto)
        print(f"guardado en {f.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
