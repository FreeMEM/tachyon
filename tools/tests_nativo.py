#!/usr/bin/env python3
"""Los tests de tests/ (test_*.dash) compilados para Linux x86-64 (dash --linux, Dash 3) y ejecutados aquí, sin el
emulador: en segundos lo que en FS-UAE son horas (test_maqueta_correr: 0,07 s frente a 528 s). Sirve para ver
regresiones antes de la batería del Amiga, que es la que manda (el producto es el Amiga).

Uso: tools/tests_nativo.py [FILTRO...] [-j N] [-v] [--dash RUTA] [--guardar]

Compara la salida con las líneas "# expect-out:" (sin la de memcheck, que solo da el Amiga). Arranca los servidores de
"# emu-server:" como run.py. Los que piden algo del Amiga ("# emu-needs:", "# emu-config:" o "# solo-amiga") se
saltan. Lo que falla aquí puede ser propio de Linux: se mira en el Amiga antes de darlo por roto.

Los ejecutables van a ~/.cache/tachyon/tests_nativo_* (no a /tmp, que va en RAM: cada pasada son ~700 MB) y se borran
al acabar; con --guardar se quedan y se dice dónde."""
import argparse
import os
import shutil
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Dash 3 (./dash --linux): el main de ~/Projects/dash; donde siga aparte, el worktree dash3 de ~/Projects/FreeMEMLang
DASH_DEF = next((d for d in (Path.home() / "Projects/dash/dash", Path.home() / "Projects/FreeMEMLang/.worktrees/dash3/dash")
                 if d.exists()), Path.home() / "Projects/dash/dash")


def directives(src: Path, key: str):
    tag = f"# {key}:"
    return [l.split(tag, 1)[1].strip() for l in src.read_text().splitlines() if l.strip().startswith(tag)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("filtros", nargs="*")
    ap.add_argument("-j", type=int, default=os.cpu_count() or 4)
    ap.add_argument("-v", action="store_true")
    ap.add_argument("--dash", default=os.environ.get("DASH_NATIVO", str(DASH_DEF)))
    ap.add_argument("--timeout", type=float, default=120)
    ap.add_argument("--guardar", action="store_true", help="no borrar los ejecutables al acabar")
    args = ap.parse_args()
    t0 = time.time()
    tests = sorted((ROOT / "tests").glob("test_*.dash"))
    if args.filtros:
        tests = [t for t in tests if any(f in t.stem for f in args.filtros)]
    cache = Path.home() / ".cache" / "tachyon"
    cache.mkdir(parents=True, exist_ok=True)
    salida = Path(tempfile.mkdtemp(prefix="tests_nativo_", dir=cache))
    try:
        return _correr(args, t0, tests, salida)
    finally:
        if args.guardar:
            print(f"ejecutables en {salida}")
        else:
            shutil.rmtree(salida, ignore_errors=True)


def _correr(args, t0, tests, salida):
    resultados = {}
    pendientes = []
    for t in tests:
        texto = t.read_text()
        esperado = [e for e in directives(t, "expect-out") if not e.startswith("memcheck:")]
        if not esperado:
            continue
        if directives(t, "emu-needs") or directives(t, "emu-config") or "# solo-amiga" in texto:
            resultados[t.stem] = ("SALTA", "pide algo del Amiga")
            continue
        pendientes.append((t, esperado))

    def compilar(par):
        t, _ = par
        exe = salida / t.stem
        r = subprocess.run([args.dash, "--linux", str(t), "-o", str(exe)], capture_output=True, text=True, cwd=ROOT)
        return r.returncode == 0 and exe.exists(), (r.stdout + r.stderr)[-600:]

    with ThreadPoolExecutor(args.j) as ex:
        compilados = list(ex.map(compilar, pendientes))
    # servidores: todos a la vez (cada test usa su puerto)
    servidores = []
    for (t, _), (ok, _) in zip(pendientes, compilados):
        if ok:
            for d in directives(t, "emu-server"):
                servidores.append(subprocess.Popen([sys.executable, str(ROOT / "tests" / "servers" / d.split()[0])] + d.split()[1:],
                                                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, cwd=ROOT / "tests"))
    if servidores:
        time.sleep(1)

    def ejecutar(par_c):
        (t, esperado), (ok, msg) = par_c
        if not ok:
            return t.stem, ("FAIL", "no compila\n" + msg)
        env = dict(os.environ, SDL_VIDEO_DRIVER="offscreen")
        try:
            r = subprocess.run([str(salida / t.stem)], capture_output=True, text=True, timeout=args.timeout, cwd=ROOT / "tests",
                               env=env, errors="replace")
        except subprocess.TimeoutExpired:
            return t.stem, ("FAIL", "TIMEOUT")
        got = [g for g in r.stdout.replace("\r", "").splitlines() if not g.startswith("memcheck:")]
        if got == esperado and r.returncode == 0:
            return t.stem, ("PASS", "")
        diff = [f"  línea {i + 1}: esperaba {e!r}, sale {g!r}"
                for i, (e, g) in enumerate(zip(esperado + [None] * len(got), got + [None] * len(esperado)))
                if e != g and not (e is None and g is None)]
        return t.stem, ("FAIL", f"RC={r.returncode}\n" + "\n".join(diff[:8]) + ("\n" + r.stderr[-400:] if args.v else ""))

    try:
        with ThreadPoolExecutor(args.j) as ex:
            for nombre, res in ex.map(ejecutar, zip(pendientes, compilados)):
                resultados[nombre] = res
    finally:
        for s in servidores:
            s.kill()
            s.wait()
    n_pass = n_fail = 0
    for nombre in sorted(resultados):
        estado, msg = resultados[nombre]
        n_pass += estado == "PASS"
        n_fail += estado == "FAIL"
        if estado != "PASS" or args.v:
            primera, _, resto = msg.partition("\n")
            print(f"{estado}  {nombre}: {primera}")
            if estado == "FAIL" and resto:
                print("\n".join("      " + l for l in resto.splitlines()))
    print(f"\n{n_pass}/{n_pass + n_fail} pasan en Linux ({len(resultados) - n_pass - n_fail} saltados; {time.time() - t0:.0f} s)")
    return 1 if n_fail else 0


if __name__ == "__main__":
    sys.exit(main())
