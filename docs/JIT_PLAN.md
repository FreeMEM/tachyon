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
- 2026-12-10, J0a corregido: el JIT de FS-UAE traduce el código del 68k la primera vez que lo ve, así que la primera
  página de cada arranque sale inflada (el preludio, 2,9 s en la primera y 0,3 en la segunda; maquetar morph.zone, 2,1
  y 0,6). Y cada prueba arranca con un disco limpio: PROGDIR:Tachyon.bc no está y el preludio se compila (en el uso
  normal se guarda y no). Medida buena: cada web cargada dos veces en el mismo arranque (`JS=location.href=...`,
  `JSEN=60000`), contando solo la segunda. Suma de lo que dice la traza en los ~80-170 s siguientes, en segundos:

  | Web | Preludio | Compilar scripts | Ejecutar scripts | Estilo | Maquetar | Maquetar otra vez (imágenes) | Cambios del JS (estilo + maqueta) | Pintar |
  |---|---|---|---|---|---|---|---|---|
  | YouTube (vídeo) | 0,5 | 40,8 | 3,5 | 12,2 | 0 | 2,7 | 25,5 | 2,9 |
  | GitHub (repositorio) | 0,9 | 66,8 (módulos: compilar y ejecutar juntos) | | | | | | 0,5 |
  | Wikipedia | 0,5 | 0,5 | 1,8 | 7,0 | 2,4 | | 15,9 | 7,9 |
  | amigaworld | 0,5 | | | | 2,3 | 8,0 | | 0,1 |
  | morph.zone | 0,5 | | | | 0,9 | 4,3 | | 0,9 |
  | pouet | 0,5 | 1,1 | 0,2 | | 3,1 | 5,5 | 0 | 0,2 |

  Conclusión: ejecutar JavaScript pesa poco (3,5 s en YouTube); lo que pesa es **compilarlo** (QuickJS analizando
  1-2 MB de scripts: 41 s en YouTube, ~67 en GitHub), **rehacer estilo y maqueta** tras los cambios del JS (25 s en
  YouTube, 16 en Wikipedia) y **maquetar otra vez** cuando llegan imágenes (4-8 s). Un JIT acelera ejecutar, no
  compilar: hoy ganaría poco. Orden nuevo:
  1. Caché en disco del bytecode de cada script (por dirección y suma del texto): la segunda visita no compila.
  2. El analizador de QuickJS más rápido en el 68k (perfilarlo: J0b empieza por ahí) y compilar las funciones solo
     cuando se llaman la primera vez (como V8: la mayoría de las de YouTube nunca se llaman).
  3. Rehacer estilo y maqueta solo de lo que cambia tras el JS, y no rehacer la página entera al llegar una imagen
     cuyo hueco ya se conocía.
  4. Ideas de Velox que faltan (repaso del código del 2026-12-10): valores de CSS ya convertidos al leer la hoja
     (hoy son texto y las longitudes se analizan cada vez); tabla de anchos por letra (hoy `font_text_width` por
     palabra, con caché por nodo); PNG y GIF decodificados ya en pequeño (JPEG, WebP y SVG ya lo hacen); repintar solo
     lo que cambia también al desplazar y al llegar imágenes (hoy, la ventana entera); páginas ya maquetadas para
     atrás y adelante; el trabajo por trozos para que la ventana responda. Ya hechos: índice de reglas por
     etiqueta/id/clase y filtro exacto de antepasados.
  5. JIT (J2) cuando ejecutar sea lo que más pese.
  - Lo de "decodificada en 2,5 s (1280x1024)" no es un fallo: 1280x1024 es el tope pedido, no el tamaño, y el tiempo
    es espera (el decodificador va en otro proceso con prioridad -1 y solo se le pregunta una vez por vuelta).
- 2026-12-10, paso 1 hecho: caché en disco de los scripts compilados (`src_c/tachyon.c`, `_jsc_*`; PROGDIR:Tachyon.js/,
  48 huecos; dirección entera, largo y suma del texto; scripts de 16 KB o más con dirección http; apagable con
  la variable de entorno TACHYON_SIN_CACHE_JS). Prueba `tests/test_js_cache.dash`. En Coffin, segunda visita al
  vídeo de YouTube: el reproductor (1,8 MB) de 20,4 s a 1,3 s y ytmweb (1,6 MB) de 16,3 s a 3,0 s; compilar en total,
  de 40,8 s a 1,5 s (lo que queda es el script de la propia página, que cambia en cada visita).
- 2026-12-10: los módulos también (los de `<script type="module">` y los de import), y 256 huecos con un tope de
  32 MB (TACHYON_CACHE_JS_MB; al pasarse, fuera los más viejos): con 48 huecos GitHub, con ~50 scripts grandes, pisaba
  la mitad en cada visita. GitHub en Linux: 42 ficheros, 15 MB; la segunda visita sale igual (captura idéntica).
  En Coffin, segunda visita a GitHub: el módulo core (448 KB, con lo que importa) de 14,1 s a 7,8 s y code-view de 23,9 s
  a 14,3 s. Lo que queda ya no es compilar: ejecutar (React arrancando) y leer el bytecode; J0b lo partirá.
