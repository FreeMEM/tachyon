# QuickJS en AmigaOS 3.x

*[English](quickjs_amiga.en.md) | Castellano*

Medido el 2026-10-15 en FS-UAE (A1200, Kickstart 3.1, 8 MB de Fast). Primeras pruebas de una sesión de
investigación previa; los scripts están ahora en `tools/`.

## Por qué QuickJS

| Motor | JavaScript | Licencia | Para nosotros |
|---|---|---|---|
| QuickJS (Bellard) | ES2023+ (su web dice ES2025) | MIT | El elegido. Funciona en big-endian. |
| quickjs-ng | ES2023+ | MIT | Alternativa; su soporte big-endian se quitó una vez y se repuso. |
| XS (Moddable) | casi todo el estándar | LGPL3 | Plan B: muy poca RAM, opción big-endian. |
| Duktape | ES5.1 | MIT | El de NetSurf 68k. Parado desde 2022. Se queda corto. |
| V8, SpiderMonkey, JSC | todo | varias | Sin versión para 68k y enormes. |

## Cambios para AmigaOS

En `third_party/quickjs/quickjs.c` (segundo commit del repo, para ver el diff):

1. `malloc_usable_size`: libnix no lo tiene. Cada bloque lleva delante una cabecera de 8 bytes con su tamaño
   (`amiga_malloc`, `amiga_free`, `amiga_realloc`), así que `malloc_size` y con él `JS_SetMemoryLimit` cuentan la
   memoria de verdad (devolver 0, como la rama de Emscripten de antes, no contaba nada).
2. `tm_gmtoff`: libnix no lo tiene; se usa el camino de Windows (`gmtime`/`localtime`).
3. Sin `CONFIG_ATOMICS`: `Atomics` necesita hilos.
4. Perfil por muestras, solo si se compila con `-DJS_PERFIL` (tarea 37a3): `JS_PerfilMuestra(rt)` apunta la
   función de arriba de la pila (de bytecode o nativa) y las de debajo; lib/js.dash la llama 50 veces por segundo
   desde una interrupción VBlank, y `JS_PerfilVolcar(ctx, n)` escribe las que más pesan (propio y total,
   fichero:línea:columna del principio de la función). Uso:
   `tools/build_qjs.sh lib -DJS_PERFIL` y `DASH_CFLAGS=-DJS_PERFIL tools/medir_visor.py ...` (dashweb lo escribe
   al acabar los scripts de la página; también los segundos según las veces que se repite cada
   función, y lo que es interpretar, propiedades y memoria: docs/JIT_PLAN.md, J0b); luego `tools/build_qjs.sh lib` para volver a la normal. Sin la macro, el
   código ni se compila.

5. `JS_SetInterruptCatchable(rt, 1)` (tarea 42e): el "interrupted" siguiente del manejador de interrupción se puede
   coger, así que corren los catch y los finally del script cortado (sin el cambio, QuickJS lo marca como imposible
   de coger y se salta los finally: la librería de señales de Preact en xataka.com se quedaba con un computed a
   medias y luego cada clic daba "Cycle detected"). lib/js.dash lo usa en el primer corte de los 30 s; si el script
   sigue 5 s más, el corte ya no se puede coger.
6. `find_var` con un índice por nombre (tarea 38c7): buscaba cada variable mirando todas las de su función, y al
   resolver un nombre se busca en su función y en todas las de alrededor. Un script minificado mete miles de
   variables en una sola función: el principal de YouTube (10,8 MB) tardaba 138 s en compilarse en el 68040 emulado,
   el 56 % en `find_var` (gprof en el PC). Con 32 variables o más, la función lleva una tabla hash (`vars_htab`,
   direccionamiento abierto; ninguna variable se quita, así que las de un nombre están todas en el tramo que empieza
   en su hash). Compilarlo: 66 s (en el PC, de 1,03 a 0,49 s); el bytecode sale idéntico. Medido con
   `tests/bench/js_grande.dash`.
7. `isnan`, `isinf` e `isfinite` por los bits del double (`amiga/math.h`, tarea 38c3): la FPU emulada de FS-UAE
   compara mal los infinitos (`fcmp` de Infinity con Infinity da "no ordenados": `inf == inf` es falso e `isnan(inf)`
   verdadero, también con `__builtin_isnan`; GCC genera bien `fcmp` y `fseq`). QuickJS tomaba Infinity por 0 al
   pasarlo a entero (`JS_ToInt32Sat`): fallaban `[].flat(Infinity)` (el reproductor de YouTube se quedaba sin sus
   métodos), `slice(0, Infinity)`, `substring`, `at`, `fill`, `charAt`, `copyWithin` e `isNaN(Infinity)`. Las
   comparaciones directas (`Infinity === Infinity`) siguen siendo de la FPU: en el emulador, falsas.

`third_party/quickjs/amiga/fenv.h` está vacío: el de libnix no compila y QuickJS no usa nada de él.
`third_party/quickjs/amiga/qjsamiga.c` es un lanzador de pruebas: ejecuta los `.js` dados y mide tiempo
(EClock de `timer.device`) y memoria. Pide 256 KB de pila.

8. `JS_NAN_DOUBLE` (`cutils.h`, tarea 41c): el gcc de m68k-amigaos escribe una constante NaN (`NAN`,
   `__builtin_nan`) como `fmove.s #0x7f800000`, que es Infinity; `new Date(NaN).getTime()` daba Infinity. Los NaN que
   QuickJS pone en tiempo de ejecución salen ahora de un double `volatile` en memoria. Las tablas de datos con `NAN`
   salen bien. Pendiente: `setMilliseconds(NaN)` deja la fecha en 1970.

9. `js_deq` (`quickjs.c`, tarea 41d): por lo mismo del 7, `Infinity === Infinity` era falso en el emulador; las
   igualdades y `<=`/`>=` de dos double miran los bits cuando son infinitos. testharness.js de WPT distingue 0 de -0
   con `1/x === 1/y`, y todas sus comparaciones con 0 fallaban ("expected 0 but got 0").

10. `js_amiga_forma_compartida` (`quickjs.c`, tarea 66, diagnóstico): antes del `assert` de `add_property` (una forma
    compartida sin tabla: un contador de referencias roto), cuenta por `js_amiga_decir` (si alguien lo pone; Tachyon
    con TRAZA=fichero) la clase del objeto, la propiedad que se añade y las funciones de JavaScript de la pila, con su
    fichero y línea.

11. `js_amiga_cuenta_negativa` (`quickjs.h`, `quickjs.c`, tarea 66, diagnóstico): `JS_FreeValue` y `JS_FreeValueRT`
    miran si la cuenta queda por debajo de 0 (un valor liberado más veces de las que se tomó). Entonces no lo liberan
    otra vez y lo cuentan por `js_amiga_decir` con la pila de JavaScript (las tres primeras veces).

12. La pila de una excepción pendiente (`quickjs.c`, la etiqueta `exception:` del intérprete y `js_parse_error_v`,
    tarea 66): `build_backtrace(ctx, rt->current_exception, ...)` se llamaba sin referencia propia. Si dentro salta
    otra excepción (sin memoria, por ejemplo), `JS_Throw` suelta la que había y `build_backtrace` seguía escribiendo
    'stack' en un Error ya liberado: el `assert(js_rc(p->shape)->ref_count == 1)` de `add_property` que cerraba
    Tachyon en YouTube. Ahora con `JS_DupValue` y `JS_FreeValue` alrededor; si pasa, lo cuenta por `js_amiga_decir`.
    Ya estaba avisado y arreglado arriba: bellard/quickjs #533 (cerrado el 2026-11-02; el arreglo hace el Dup dentro
    de `build_backtrace`). Al pasar a una versión posterior de QuickJS, este cambio sobra.
    Diagnóstico de la misma tarea: `js_amiga_liberados` (los últimos Error que libera `free_object`, con la pila de JS)
    y el volcado de bytes en `js_amiga_forma_compartida`.
13. `f64_a_i64` (`quickjs.c`, tarea 76): `get_date_fields` y `set_date_fields` pasaban el valor de tiempo de
    `double` a `int64_t` con el `__fixdfdi` de libgcc que lleva el runtime de dashc, y en el 68k sale 2^32 de más
    cuando el bit 31 del resultado está a 1: `new Date(1709164800000)` era el 18 de abril de 2024 y no el 29 de
    febrero, y cerca de la mitad de los días salían con 49 días de más (al convertir `Date.now()` a texto, por
    ejemplo). `f64_a_i64` lo convierte en trozos de 16 bits. El fallo es del runtime (avisado a Dash el 2026-11-18);
    cualquier otro `(int64_t)double` del C enlazado con dashc lo tiene.
14. `JS_SetModuleAskFunc` (`quickjs.h`, `quickjs.c`; 2026-12-26): antes de cargar el primer módulo de los que importa otro,
    QuickJS dice el nombre de todos los que faltan (`js_module_ask`), y también al llamar a `import()`. Así se piden a la vez
    (`jsdom_modulo_pedir`, lib/jsdom.dash); el cargador sigue siendo el de siempre, de uno en uno, y espera al suyo. Sin la
    función puesta, nada cambia. `JS_IsModuleLoaded` (2026-12-27) dice si uno ya está, para no pedirlo otra vez cuando
    la página lo nombra en un `<link rel=modulepreload>`.
15. Compilar más deprisa (`js_salto.h`, `quickjs.c`; 2026-12-27). El bytecode que sale es el mismo, byte a byte.
    - Para saber si un `(` empieza una flecha, el analizador leía hasta su `)` y volvía atrás, y con paréntesis unos dentro
      de otros repasaba lo mismo muchas veces. `js_pz_buscar` recorre el texto una vez, guarda dónde cierra cada uno y qué
      lleva dentro, y si algo no está claro lo deja al de antes.
    - `get_line_col_cached` guarda marcas cada 512 bytes en vez de contar desde la última posición.
    - Los enteros cortos se leen sin pasar por `js_atof`.
16. Funciones que se compilan en su primera llamada (`js_perezosa.h`; 2026-12-27), con `JS_SetLazyFunctions(rt, bytes)` en los
    scripts de ese tamaño o más (0, apagado, es lo que hay si nadie lo pide; Tachyon pide 4096). De una función larga se leen
    los parámetros, se salta el cuerpo y se guardan su texto y las variables de fuera que nombra; al llamarla se compila y
    ocupa su sitio. Diferencia que se nota: un error de sintaxis dentro de una función sale al llamarla y no al leer el script.
    - Van enteras las de menos de 200 bytes, las que se llaman al momento, y las que llevan `eval`, un `with` alrededor,
      `super` o nombres privados de fuera, o letras que el buscador no entiende.
    - `TACHYON_JS_ENTERO` (variable de entorno) lo apaga, para comparar.
17. Expresiones regulares (`libregexp.c`, `libregexp-opcode.h`, `quickjs.c`; 2026-12-27). Un test propio comparó el motor
    nuevo con el de antes con 2,8 millones de expresiones al azar (13,7 millones de aciertos): dicen lo mismo.
    - Al compilar se mira por qué puede empezar lo que casa: un texto fijo, un carácter de una tabla de bits o el principio
      del texto. Con eso, `exec` salta hasta el primer sitio posible en vez de probar en cada posición (`/^x/` en 5 KB: 190
      veces menos en el Amiga).
    - Las clases (`\w`, `[a-z-]`) de un texto de 8 bits van con una tabla de bits, y un bucle de una clase (`\s+`) avanza de
      una vez, sin apuntar una vuelta atrás por carácter. Las perezosas (`.*?;`) buscan antes lo que sigue.
    - La pila de vueltas atrás es fija para lo corriente y las capturas van en la pila de C: ejecutar una no pide memoria.
    - `new RegExp` con un texto y banderas ya vistos sale de una caché de 32.
    - `test`, `exec`, `match`, `replace`, `search` y `split` hacen su bucle en C, sin crear los resultados intermedios, mientras
      nadie haya tocado `RegExp.prototype` ni la expresión (`js_re_normal`). Si se ha tocado, el camino de la norma.
18. Textos (`quickjs.c`; 2026-12-27):
    - los de un carácter Latin-1 están hechos (`rt->una_letra`): `s[i]`, `charAt`, `split('')` y recorrer un texto no crean nada;
    - `s += x` crece en su sitio, con un cuarto de más, si nadie más tiene el texto; las plantillas miden y copian una vez;
    - lo mismo si `s` es una variable de una función de fuera, una global, un campo (`o.s += x`) o un elemento (`a[i] += x`):
      `js_suma_en` mira si la instrucción de después guarda la suma donde estaba el texto. DuckDuckGo acumula así 1,5 MB en una
      variable de fuera, en trozos pequeños: su carga en Linux, de 6,05 a 0,76 s de CPU. Lo guarda `test_js_crece`;
    - `indexOf`, `includes`, `split` y `replace` con un texto buscan por sus dos primeras letras (`string_indexof`);
    - `toLowerCase` y `toUpperCase` no copian si no hay nada que cambiar; `replace`, tampoco;
    - `JSON.stringify` copia de una vez los trozos sin nada que escapar, y `JSON.parse` añade las propiedades sin buscarlas;
    - comparar textos (`js_string_eq`) mira antes la primera y la última letra, y dos nombres distintos ya guardados (átomos) no se
      comparan letra a letra; `===` y `== null` entre textos, objetos y `undefined` no copian los valores ni pasan por la comparación
      general. De un 10 a un 15 % menos en bucles que comparan;
    - llamar a una función de C no pasa por `JS_CallInternal`, y los métodos y `length` de un texto se leen sin salir del
      intérprete.

    Se mide con `tests/bench/textos.js`. Lo guarda `test_js_regex` y `test_js_textos`.
19. El texto de un script, una vez (`JSTexto`; 2026-12-27). Cada función guardaba una copia de su trozo para `toString()` y
    para compilarse al llamarla, y las de dentro, otra. Ahora todas apuntan al mismo texto, con su cuenta de referencias.
    - Al escribir lo compilado, el texto va aparte: `JS_WRITE_OBJ_NO_TEXT` no lo pone y quien lo lee lo da
      (`JS_ReadObjectText`). Los 57 scripts de cinco páginas ocupan 2,3 MB y no 16,3.
    - `JS_WriteCompiled` escribe también las funciones perezosas que ya se han compilado. `JS_LazyCompiled` dice cuántos bytes
      van. `BC_VERSION` es 7.
    - La caché de disco (`src_c/tachyon.c`, `_jsc_*`) guarda así: un fichero por script (`xxxxxxxx.bc`, la suma de su texto; 512
      ficheros y 32 MB de tope), cuando el JavaScript lleva 2 s sin compilar nada o al irse la página. Si después la página
      compila bastante más, se vuelve a guardar. Lo guarda `test_js_cache`.
20. Contextos para los marcos y copia entre contextos (2026-12-27).
    - `JS_NewContextShared(ctx)`: un contexto con su propio objeto global, que hereda del de `ctx`, y su `eval`; `Object`, `Array` y
      los prototipos son los mismos. Un `<iframe>` ejecuta ahí sus scripts, y sus `var` y funciones se quedan en su ventana. Antes
      iban dentro de `new Function` con un `with` y un Proxy: sin caché y sin funciones perezosas.
      Un Worker, igual (2026-12-31), con otro prototipo en su global para que no vea la ventana.
    - `JS_CloneCompiled(ctx, from, obj, func)`: lo compilado en un contexto, para otro del mismo motor. Un script que cargan la
      página, dos marcos y un Worker se compila una vez.
    - Lo guarda `test_jsdom_marco_contexto`.
21. `JS_AbandonRuntime` (2026-12-27): para quien tiene toda la memoria del motor en su pool. Desde la primera llamada no se suelta
    ningún valor; la segunda llama a los finalizadores de las clases de fuera y ya se puede borrar el pool. Con `_JS_GUARDAS` o
    `JS_PERFIL` se suelta como siempre.
22. Parejas del intérprete y atajos de listas (2026-12-27). Cada instrucción del bytecode acaba en un salto a una dirección
    calculada, y el JIT del Amiga (UAE, Emu68) no puede seguir a través de él. Las parejas y tríos que más se repiten se hacen de
    una vez, mirando la instrucción siguiente; el bytecode es el mismo (`PON_BOOL`, `SALTA8`):
    - una comparación y el `if` que la usa; `x == "texto"` sin poner el literal en la pila; `a && b` y `a || b` sin copiar el
      valor; los `case` de un `switch`; `x | 0` y `x >>> 0` con un entero;
    - los saltos hacia delante ya no cuentan para preguntar si hay que parar (`JS_INTERRUPT_COUNTER_INIT`, de 10000 a 4000);
    - leer y añadir en una lista normal (`map`, `filter`, `Array.from`, `forEach`) no pasa por `JS_DefineProperty`;
    - los objetos crecen de 2 en 4, 8 y 16 propiedades, con menos copias. Lo guarda `test_js_parejas`.
23. Sin instrucciones de campos de bits (`-mnobitfield` en `tools/emu68_cf.sh`; 2026-12-27). El JIT de UAE no traduce `bfextu`,
    `bfins` y las demás: las interpreta de una en una. Eran los sitios donde más tiempo pasaba QuickJS.
24. La memoria llena (2026-12-27). `JS_ThrowOutOfMemory` tiene 16 KB de más para hacer su error (salía `null`), y una orden corta
    de `js_evaluar`, 64 KB (`JS_GetMemoryLimit`): sin ellos, con el tope pasado, no cabía ni la orden que vaciaba la memoria.
    Lo guarda `test_js`.
25. Objetos y listas nuevos (`quickjs.c`; 2026-12-28):
    - un objeto que se hace añadiendo sus campos (`{a, b, c}`, `this.x = ...`) copiaba la forma vacía, la crecía y la tiraba, y el siguiente
      igual empezaba de cero (bbc.com, 258.000 al cargar). Desde la segunda vez, el paso de una forma a otra se recuerda (`js_paso_guardar`,
      256 pasos, que se sueltan al pasar el recolector). Lo guarda `test_js_formas`;
    - una lista que crece con `push` pide sitio para 4, 8 y 16, y no para 1, 2, 3, 4, 6, 9 y 13.
26. El texto de los scripts, apretado (`js_texto.h`, `JS_PackSources`; 2026-12-28). El texto de un script se queda mientras viva alguna
    función suya, para compilar las perezosas y para `toString()`: en github.com, 7 MB que casi no se vuelven a leer.
    `JS_PackSources(rt, bytes)` los aprieta, los más grandes primero, hasta soltar esos bytes. Van en bloques de 32 KB con el formato de los de
    LZ4, cada uno por su cuenta: para leer una función se abren solo los suyos. `debug.source` sigue contando desde la dirección que
    tenía el texto, que ya no se puede leer: quien lo lee mira antes si está apretado (`js_texto_copia`). El navegador solo lo pide
    cuando falta memoria. Lo guarda `test_js_apretar`.
27. `JS_SetGCMargin(rt, bytes)` (2026-12-28). Entre dos recogidas de basura el motor crece la mitad de lo que lleva: con 30 MB, 15 más. Con este
    tope, como mucho esos bytes. El navegador lo cambia sobre la marcha: un cuarto de la memoria libre, y nunca menos de 512 KB.
28. `compute_stack_size` (`quickjs.c`; 2026-12-28). Al acabar cada función se calcula cuánta pila necesita, y para eso había una tabla con 6
    bytes por cada byte de sus instrucciones. Un script de YouTube es una sola función con 1,4 MB de instrucciones: 8,5 MB de golpe, y un Amiga
    con 128 MB se quedaba ahí sin memoria después de haberlo compilado todo. Ahora solo se apunta lo que hace falta donde empieza un tramo (los
    destinos de los saltos y los `catch`): 0,6 MB para ese script. Las funciones de hasta 768 bytes no piden memoria.
29. `js_fd_pack` y `js_fd_unpack` (`quickjs.c`; 2026-12-28). Una función ya leída espera a que acabe la que la rodea, que es la que sabe de qué
    variables habla, y mientras tanto guardaba su `JSFunctionDef` entera: 640 bytes en Linux y casi todo ceros y -1. Ese script de YouTube tiene
    22.500 esperando a la vez. Ahora esperan apretadas (dos bits por casilla y las que no son ni 0 ni -1) y se abren una a una al compilarlas.
    No van en los bloques de 4 KB de `js_malloc`: allí dejaban huecos entre lo que se queda para siempre. El pico de memoria al compilar ese
    script en el Amiga pasa, con el punto anterior, de 33.416 a 26.748 KB, y el del reproductor (`base.js`, 1,2 MB), de 6.556 a 5.036.

## Problemas encontrados

- Las matemáticas de doble precisión de la ROM (`mathieeedoubbas`, las que usa `-lm` de libnix) dan
  resultados erróneos: `0.1 + 0.2` salía `0.3`, y el `sort` y el JSON salían distintos. Con el `fp-bit` de
  GCC (el de `runtime/softfloat` de Dash) o con FPU salen bien. `Math.sin` y `Math.pow` aún fallan en el
  último dígito: haría falta una libm en C (fdlibm, la de V8).
- `build_qjs.sh` usa las opciones de GCC de Dash: el optimizador de bebbo con sus pasadas `e` y `r` dio
  código erróneo en Dash.

## Tamaño y velocidad

Ejecutable: unos 820-860 KB. El motor recién creado usa 160 KB de RAM; unos 290 KB tras los benchmarks.

A1200 (68020 a 14 MHz, velocidad real), en milisegundos:

| Prueba | 68000 + fp-bit | 68020 + FPU 68882 | PC (referencia) |
|---|---|---|---|
| Crear el motor | 331 | 320 | – |
| `fib(20)` | 4.286 | 3.876 | 0,4 |
| Bucle de enteros 100k | 10.644 | 9.516 | 0,9 |
| Decimales 20k | 12.421 | 2.753 | 0,2 |
| `Math.sin` 5k | 9.644 | 1.447 | 0,2 |
| 5.000 objetos | 7.724 | 7.187 | 0,6 |
| Ordenar 5.000 números | 20.809 | 16.026 | 1,2 |
| JSON de 11 KB (×6) | 9.099 | 7.543 | 0,6 |
| Map de 5.000 claves | 11.505 | 10.317 | 0,8 |
| Compilar 57 KB de JS | 22.859 | 21.157 | 2,0 |

Con modelos de A1200 con tarjeta Blizzard (en segundos): compilar jQuery 29,2 (020/14), 17,8 (030/50),
8,9 (040/40 y 060/50). El 040 y el 060 dan exactamente lo mismo: FS-UAE no simula bien su velocidad, así
que para 040/060 hace falta medir en hardware real (o PiStorm).

## Como librería (tarea 15)

`tools/build_qjs.sh lib` deja `build/qjs-lib/libqjs.a` (QuickJS, fdlibm de `third_party/fdlibm` y el fp-bit
de Dash) y `quickjs.h` al lado. `lib/js.dash` lo enlaza con `@link` y pide 256 KB de pila con `@stack`.
`Math.*` da ya los dígitos de fdlibm en un PC (`Math.exp(1)` = 2.7182818284590455, como fdlibm; V8 da
2.718281828459045). Ejecutable mínimo con el motor: 889 KB. Crear el motor: 429 ms en el A1200, 7 ms en el
objetivo (68040 + JIT); `fib(20)`: 5,95 s y 59 ms.

Al terminar un programa Dash que usaba QuickJS se colgaba: Dash dejaba `DOSBase` (la variable de libnix) a
NULL y la limpieza de stdio de libnix la usaba después (arreglado en Dash, D25).

## Expresiones regulares con `v`

`get_class_atom` (libregexp.c) también lee los caracteres sueltos de fuera de los corchetes, y allí aplicaba lo que `v`
solo prohíbe dentro: `/` y `|` o dos signos seguidos. `new RegExp("http://a.es", "v")` daba SyntaxError. Ahora mira
`inclass`.
30. `for await` (`quickjs.c`; 2026-12-31), como AsyncIteratorClose:
    - al acabar solo no dejaba el iterador en `undefined` (`js_iterator_get_value_done`), como hace `js_for_of_next`, y
      `OP_iterator_close` llamaba a su `return()` aunque el bucle hubiera llegado al final;
    - al salir con `break`, `return` o un `continue` de fuera se espera a lo que da `return()` (`emit_iterator_close` y `emit_return`,
      con `is_async_iterator` en `BlockEnv`). Antes solo se esperaba en los generadores async, y ahí también con un `for...of`
      corriente, que no lo hace.
    - Queda sin esperar la salida por una excepción.
31. `JS_TextLength` (`quickjs.c`; 2026-12-31): cuántos caracteres tiene una cadena, sin copiarla. `setAttribute` lo compara con lo que
    copió para saber si había un carácter nulo.
32. `RegExp.$1` a `$9`, `lastMatch`, `lastParen`, `leftContext`, `rightContext`, `input` y sus nombres cortos (`quickjs.c`; 2026-12-31).
    Están fuera de la norma, pero los tienen todos los navegadores y los guiones de hace veinte años los usan sin mirar
    (`if (/MSIE (\d+)/.test(ua)) v = RegExp.$1`). `js_re_apunta` guarda en el contexto el texto y dónde empieza y acaba cada captura; el texto
    de cada una se hace al pedirlo. Las coincidencias del preludio no cuentan (`js_re_de_pagina`, por el nombre del fichero, "dashweb"):
    entre el `test()` de la página y su `$1`, el navegador usa expresiones por dentro. Se mira una vez por llamada, no en cada
    coincidencia: `match` y `replace` con la `g` tardan lo mismo que antes.
33. Funciones que se leen en su primera llamada (`quickjs.c`, `quickjs.h`, `js_perezosa.h`; 2026-12-31). Con `JS_WRITE_OBJ_DEFERRED`, cada función
    de dentro, si pasa de 48 bytes, va con su largo delante; con `JS_READ_OBJ_DEFERRED` se salta y queda un hueco (`diferida`, con su sitio
    en el búfer) que `js_diferida_leer` llena al llamarla, también sus nombres. El búfer tiene que durar lo que el motor, y solo puede haber
    uno por motor. Lo usa el preludio (`tools/preludio_bc.c`, `js_preludio`). `BC_VERSION` pasa a 8.
34. `JS_HoldGC` (`quickjs.c`; 2026-12-31): para el recolector de ciclos y, al soltarlo, pone su umbral según lo que haya. Mientras corre el
    preludio casi nada de lo que se crea sobra, y se recorría entero varias veces.
35. `js_desc_llana` (`quickjs.c`; 2026-12-31): la descripción de `Object.defineProperty`, si es un objeto corriente sin accesores y nadie ha
    puesto `value`, `get`... en `Object.prototype`, se lee de una pasada por sus propiedades en vez de con doce búsquedas.
36. Funciones que nacen hechas (`quickjs.c`, `js_funcion_nueva` y `funcion_shape` en `JSContext`; 2026-12-31): el objeto de una función
    corriente se crea ya con `length`, `name` y `prototype` en su sitio, con una forma guardada por contexto, en vez de añadirlas una a una.
    Crear 300.000 funciones, de 32 a 23 ms.
37. `JS_DefineLazyProperty(ctx, objeto, nombre, f, flags)` (`quickjs.c`, `quickjs.h`; 2026-12-31): una propiedad que vale lo que devuelva
    `f(nombre)`, llamada la primera vez que se lee, se pide su descripción o se nombra en un guion; `in` y `hasOwnProperty` no la llaman, y se
    puede pisar o borrar antes. Mientras corre `f`, vale `undefined`. Va por el mismo camino que las `AUTOINIT` de QuickJS (`JS_AUTOINIT_ID_LLAMAR`).
    El preludio la usa como `perezosa(objeto, nombre, f)`; con un cuarto argumento cierto, la propiedad sale al recorrer el objeto.
38. `JS_CopyOwnProperties(ctx, destino, origen, salta, opaco)` (`quickjs.c`, `quickjs.h`; 2026-12-31): copia las propiedades propias con sus
    descripciones, menos las que diga `salta(ctx, opaco, prop, texto, largo)`. Con ella reparte el preludio lo de `Node.prototype` entre los demás
    prototipos (`__dashweb_repartir`), que era un bucle de `getOwnPropertyDescriptor` y `defineProperty`.
39. `JS_BACKTRACE_LEVELS` (`quickjs.c`; 2027-01-02): el `stack` de un error lleva 30 niveles como mucho (Chrome, 10). Con todos, una función
    que se llama a sí misma sin fin y atrapa sus errores escribía miles de líneas en cada uno: gigas de memoria, y el corte de los 30 s, que
    mira el reloj cada 4000 llamadas, tardaba minutos en llegar.

## Textos sin pasar por UTF-8

QuickJS guarda un texto con un byte por letra si cabe en Latin-1, que es lo que usa el navegador. `JS_ToLatin1` da ese texto
sin copiarlo (NULL si lleva alguna letra de fuera o no es un texto: entonces, `JS_ToCString`) y `JS_NewStringLatin1` crea
uno. `Array.join` calcula antes el largo total y pide la memoria una vez.

## Siguiente

- Memoria del motor en los pools de exec (como Dash) en vez del `malloc` de libnix.
- Variante con FPU de `libqjs.a` para los programas compilados con `--fpu`.
- `fib(20)` tarda más enlazado en Dash (5,95 s) que en el lanzador de pruebas (4,3 s): mirar por qué.
- Por qué cada instrucción del intérprete cuesta ~125 ciclos en el 020 (valores de 64 bits, caché de 256 bytes).
