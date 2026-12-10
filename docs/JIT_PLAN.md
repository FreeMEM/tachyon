# JavaScript más rápido en el Amiga: medir, afinar QuickJS y un JIT para 68k

Lo pidió el usuario el 2026-12-10: medir dónde se va el tiempo y traducir a código de 68k el JavaScript que más se
repite mientras corre (un JIT). Amelinium lleva uno desde su 1.9.4. Para el usuario, con el JIT se podría pensar en
dejar la alfa (la meta de la 1.0 está en `docs/META_1.0.md`; si el JIT entra en ella, se apunta allí).

Rama `jit` (worktree `.worktrees/jit`), sacada de `fusion-dev`. Nada se fusiona sin su prueba y la batería.

## Lo que ya se sabe

- En un A1200 (68020 a 14 MHz) `fib(20)` tarda 3,9 s; en un PC, 0,4 ms. Cada instrucción del intérprete cuesta unos
  125 ciclos (`docs/quickjs_amiga.md`): en un 68k de 32 bits los valores de QuickJS son de 64 bits (NaN-boxing) y la
  caché de instrucciones del 020 es de 256 bytes.
- En Linux, buena parte del tiempo de las páginas grandes no es JavaScript: maquetar otra vez, imágenes y pintar
  (bucle R4 de Dash, `docs/RAPIDO_LOOP.md` de FreeMEMLang).
- Velox (navegador en ensamblador, sin JavaScript) es rápido sobre todo por ideas que valen en cualquier lenguaje:
  filtro de Bloom de antepasados para descartar reglas de CSS, valores de CSS convertidos al leer la hoja, tabla de
  anchos de letra, imágenes decodificadas ya a su tamaño, repintar solo las franjas que cambian.

## Fases

### J0. Medir (primero, siempre)

- J0a. Reparto por página en el Amiga emulado como CoffinOS (68040 con JIT de FS-UAE, `--machine coffin`): cuánto es
  JavaScript (compilar, ejecutar, temporizadores, eventos), estilo, maquetar, imágenes y pintar, con la traza de
  Tachyon (`TRAZA=`). Webs de `docs/META_1.0.md`: YouTube, GitHub, amigaworld, EAB, Wikipedia, pouet, Aminet.
- J0b. Dentro de QuickJS: cuánto es compilar, interpretar, funciones de la biblioteca (cadenas, expresiones
  regulares, JSON), el DOM de Tachyon (llamadas a Dash) y el recolector. Contadores en QuickJS tras una opción de
  compilación, que salgan en la traza.
- J0c. Banco fijo de JavaScript para comparar cada cambio: los de `docs/quickjs_amiga.md` y trozos reales (el de
  YouTube, jQuery, el de GitHub).

Resultado: una tabla por web y la decisión de qué fase viene después. Si el JavaScript no es lo que más pesa, se
empieza por lo que pese (estilo, maqueta, pintado) con las ideas de Velox.

### J1. QuickJS afinado para el 68k

- Lo más repetido del intérprete en ensamblador o en C pensado para el 68k (el bucle de despacho, comparar y sumar
  enteros, leer y escribir propiedades).
- Valores de 32 bits en vez de 64 (sin NaN-boxing; los decimales en caja), si las medidas dicen que compensa.
- Cachés en línea: recordar dónde se encontró cada propiedad la última vez (la "forma" del objeto) y no buscarla.
- Menos trabajo del recolector en las páginas grandes.

### J2. JIT básico para 68k

- Traducir a 68k, sin optimizar, las funciones que se llaman muchas veces: cada instrucción de QuickJS, un trozo de
  código fijo (JIT de plantillas). Las instrucciones raras siguen llamando al intérprete.
- Memoria para el código con `AllocVec` y vaciar las cachés (`CacheClearU`) tras escribirlo: el 040 y el 060 lo
  necesitan, y el JIT de FS-UAE también.
- Sin 68020 no hay JIT (el 68000 sigue con el intérprete). Una opción para apagarlo.
- Fuera del Amiga (Linux, Windows) no hay JIT de 68k: allí sigue el intérprete.

### J3. JIT con tipos

- Suposiciones sobre los tipos (este valor siempre es entero) con vuelta al intérprete si fallan. Solo si J2 no basta.

## Pruebas

- Las de QuickJS (`third_party/quickjs/tests`) y test262 en lo que ya pasa, con el JIT encendido y apagado: el mismo
  resultado.
- La batería de Tachyon en el Amiga con JIT de FS-UAE (`TACHYON_EMU_CONFIG`) y en Linux.
- El banco de J0c antes y después de cada cambio, en el Amiga emulado.

## Bitácora

- 2026-12-10: plan escrito. Empieza J0a.
- 2026-12-10, J0a (primera pasada): Coffin emulado (68040 con el JIT de FS-UAE a toda velocidad; las cifras valen para
  comparar entre sí, no son las de un 040 de verdad), Tachyon de fusion-dev 3f03fb8, traza de los primeros ~30 s.
  - El preludio de JavaScript de Tachyon se compila en cada página: 2,7-3,0 s en todas las que tienen scripts
    (amigaworld, morph.zone, pouet, Wikipedia, GitHub, YouTube).
  - Compilar los scripts grandes es casi todo su tiempo: el reproductor de YouTube (1,8 MB), 15,2 s, de ellos 14,7 de
    compilar; el core de GitHub (448 KB), 15,1 s.
  - Maquetar: Aminet 6,6 s (6.948 bloques) y otra vez 6,2 s cuando llegan 3 imágenes; amigaworld 2,9 s y 1,9 s;
    pouet 3,0 y 1,9; Wikipedia 2,5.
  - Imágenes diminutas con "decodificada en 2,5-3,1 s (1280x1024)": un PNG de 4x4 en pouet, máscaras de 1x1 y 20x20 en
    Wikipedia. Sin mirar: puede que el tiempo sea de espera (se decodifican aparte y acaban justo tras la maqueta) y
    que 1280x1024 sea la pantalla, no la imagen. Hay que comprobarlo antes de darlo por fallo.
  - Ejecutar JavaScript no destaca en lo medido: J0b (contadores dentro de QuickJS) dirá cuánto es.
  - Orden propuesto: (1) el preludio compilado una vez (bytecode de QuickJS al compilar Tachyon), (2) mirar las
    imágenes diminutas, (3) caché en disco del bytecode de cada script (la segunda visita no compila), (4) maquetar menos al
    llegar imágenes y las ideas de Velox (filtro de antepasados para el CSS, valores convertidos al leer la hoja,
    tabla de anchos de letra, decodificar ya en pequeño, repintar solo franjas, páginas maquetadas en disco, trabajo
    por trozos), (5) J0b y, si ejecutar pesa, J1-J2.
