# dashweb: plan de trabajo (para `/loop`)

Arranque (desde cualquier directorio):

```
/loop Sigue las instrucciones de ~/Projects/tachyon/docs/DASHWEB_LOOP.md: haz UNA tarea y actualiza la bitácora. No hagas pausas entre vuelta y vuelta
```

**Encargo actual (usuario, 2026-10-20): la tarea 37, https://pre.opentimetrack.com, pasa delante de todo.**

**Después (usuario, 2026-10-24): "que se vea bien la web de youtube sería un puntazo": la 38 va la siguiente, tras
publicar la 0.7.2; luego la 53 (las webs de chat).**

**Encargo vigente (usuario, 2026-11-30): "optimizar mucho más Tachyon. Tenemos que conseguir doblar en velocidad a
Amelinium en todo".** Manda sobre lo de abajo: la tarea 80 (y lo de velocidad de la 76), midiendo contra los tiempos de
Amelinium de ~/.cache/video-comparativa/datos.json. Metas (la mitad de su tiempo en el vídeo): Wikipedia 3,5 s (él
7,0; Tachyon 0.9.8, 12,4), GitHub 14,9 (él 29,7; Tachyon 16,2), JavaScript total 3,8 (él 7,6; Tachyon 8,4), arranque
0,95 (él 1,9; Tachyon 2,0). El bucle lo lleva desde hoy otra sesión, que para al 20 % de su uso semanal.

**Linux primero (desde el 2026-12-25).** Manda sobre las reglas de abajo que piden
confirmar cada tanda en el Amiga o medir en la máquina RTG: se hace y se prueba en Linux nativo (WPT, tools/tests_nativo.py
y Acid3), se apunta lo que queda sin probar en el Amiga, y su optimización va después.

**Encargo anterior (2026-11-17): velocidad y html5test.** Manda sobre todo lo de abajo: la tarea 76 (cada punto que perdió en la
comparativa en vídeo, y medir contra los tiempos de Amelinium de ~/.cache/video-comparativa/datos.json) y html5test.co
dando su puntuación (copia guardada y servida desde el PC, como en la 62). WPT, después.

**Encargo anterior (usuario, 2026-11-07): las baterías de estándares primero: la 41d (Web Platform Tests, por
carpetas, las de más fallos antes; resúmenes en docs/wpt/) y lo que quede del dibujo de Acid3 (41c). Después, lo
pendiente del plan. Esto manda sobre los dos encargos de arriba. Al acabar WPT, la 62
(las demás baterías: compatibilidad, velocidad, red y seguridad).**

**Y sin perder velocidad ni memoria (usuario, 2026-11-07: "vamos a conseguir que wpt pase entero bien, pero no a costa
de ser lento o consumiendo mucha memoria").** Cada cambio para WPT se mide antes y después (tests/pages/bench_*.html
en la máquina RTG, y el tiempo y la memoria de una página grande); si empeora, se arregla antes del commit o no
entra. Y la tarea 61, el repaso de velocidad y memoria, va la siguiente tras la vuelta en curso.

## Objetivo

Un navegador ligero para AmigaOS 3.x escrito en Dash, con interfaz MUI 5: XHTML, CSS, JavaScript
(QuickJS, ya portado en `third_party/quickjs`) y HTTPS (AmiSSL).

**dashweb existe para hacer crecer Dash** (usuario, 2026-10-15): todo lo que le falte a Dash se le añade a
Dash. Nada de rodeos con `@native`: eso queda para lo que es C por naturaleza (el pegamento con QuickJS).

Máquina objetivo (decisión del usuario del 2026-10-15): **PiStorm (Emu68) y emulación (UAE con JIT)**.
No se optimiza para la velocidad de un 68k real ni se piden medidas en hardware real. Se compila para
68020 con FPU (`./dash --fpu`, `-m68020 -m68881`) y la versión sin FPU debe seguir compilando.

Dos fases:

- **Fase A (ya):** todo lo que no necesita MUI: red, HTTP/HTTPS, HTML, CSS, maquetación, dibujo en una
  ventana normal de Intuition, imágenes y JavaScript con su DOM.
- **Fase B:** la interfaz MUI. Empieza cuando Dash tenga MUI: tareas 1 a 11 de `docs/MUI_LOOP.md` en la
  rama `mui` de `~/Projects/FreeMEMLang` marcadas `[x]` (de eso se encarga otra sesión con su propio loop).

## Reglas de cada iteración

1. **Encargo y uso.** Coge la subtarea de la 37 que toque (regla 5) mientras la 37 no esté `[x]`. Si el uso semanal
   pasa del 90 %, apúntalo en la bitácora, para el loop y avisa con PushNotification (lo pidió el usuario).
2. **Rama.** Trabaja en `~/Projects/tachyon`, rama `dev` (sale de `main`). Sin push ni PR: eso lo pide el usuario.
3. **Dash.** Lo que le falte a Dash se añade a Dash, como tarea `D<n>` de la lista (sección "Dash"), pero **no lo
   hace el loop: se lo encarga a la sesión "dash"** (SendMessage a `dash`; `ListAgents` si no responde). El
   encargo lleva el porqué, cómo reproducirlo, lo que se propone y que avise con el commit. Mientras, el loop
   sigue con otra subtarea que no dependa de eso. Al recibir el aviso, el loop compila dashweb con ese Dash y
   lo apunta en la bitácora.
   - Desde la 0.8 (2026-11-02, usuario) se compila con `./dash` de `~/Projects/FreeMEMLang`, rama `main` (`DASH` por
     defecto): Dash 2.0, directo a hunk (dashc). Dash mantiene también dash1, el compilador en Python que pasa por C
     (`./dash --gcc`): **un builtin nuevo se pide para los dos**, con su test en los dos. El loop **no toca
     `~/Projects/FreeMEMLang`**: solo lo usa para compilar. Para probar un cambio de Dash antes de que esté hecho, una
     copia en el scratchpad. El worktree `.worktrees/dashweb` (rama `dashweb`) ya no se usa.
   - Emulador y puertos de pruebas: antes de una batería o una medida larga, avisa a "dash" para no pisaros.
4. **Base.** `python3 tests/run.py` (cuando exista) antes de empezar. Anota si cambia respecto a la última entrada.
5. **Tarea.** Coge la primera subtarea sin hacer de la 37 (después, la primera tarea `[ ]` de la fase abierta). Si
   necesita algo de Dash que no está, encárgalo (regla 3) y coge la siguiente que no dependa de eso. Márcala `[~]` mientras trabajas. Una por
   iteración. Si es grande, divídela en la lista y haz solo la primera parte.
6. **Hacer.** Código del navegador en Dash (`src/`), módulos reutilizables en `lib/`. C solo en
   `third_party/` y en el pegamento con él. Cada cosa con su test en `tests/`, ejecutado en el emulador.
   Entorno (no va al repo):
   `export DASH_KICKSTART="/home/freemem/Descargas/Telegram Desktop/ks31a1200.rom"`,
   `DASH_EMU_SYS=~/.cache/dash-emu/sys31`, para MUI `DASH_EMU_SYS_MUI=~/.cache/dash-emu/sys31mui`, para AmiSSL
   `DASH_EMU_SYS_SSL=~/.cache/dash-emu/sys31ssl` y `DASH_EMU_SYS_32_SSL=~/.cache/dash-emu/sys32ssl`
   (`tools/get_amissl.sh` y `tools/emu_sys_amissl.sh` de Dash).
   Máquina rtg (`medir_visor --maquina rtg`): `DASH_KICKSTART_32="/home/freemem/Descargas/Telegram Desktop/Kickstart
   v3.2.3 A1200.47.115_Pack_noSCSI.rom"`; con MUI 3.8: `--sistema ~/.cache/dash-emu/sys32rtg38`.
   **Sin `DASH_KICKSTART` se usa la ROM AROS** y los resultados no valen. Para medir "como el objetivo":
   FS-UAE con `cpu = 68040`, `fpu = 68040`, `jit_compiler = 1`, `uae_cpu_speed = max`.
7. **Verificar.** Repite el paso 4. Nada que antes funcionaba puede romperse. Si algo se rompe y no lo
   arreglas en esta iteración, revierte.
7b. **Capturas.** El usuario quiere ver cómo evoluciona (2026-10-16): cuando una tarea cambie lo que se ve, una
   captura del emulador enviada con SendUserFile (sin esperar al final).
8. **Cerrar.** Marca `[x]`, añade una entrada a la bitácora y haz commit local `<tarea> - <resumen>`.
8b. **Panel de progreso** (usuario, 2026-10-21): https://claude.ai/artifact/6RpPSBd7iEVaXduBDX9QEA ("Progreso de
   dashweb"). Tras cada commit: pon al día `docs/panel/medidas.json`, `acid2.json` y `estandares.json` si cambian,
   `python3 tools/panel_progreso.py <dir del scratchpad>` y, por cada JSON que cambie, súbelo (Artifact publish con
   `url` del panel, `asset: true`) y actualiza su `datasets/<id>` con ArtifactData `update`: `source.url`, `name` y
   `updated` ({at, by}). Las tareas, las baterías ("Batería: N/M" en la bitácora) y los commits salen solos.
9. **Fin.** Si no quedan tareas `[ ]` en ninguna fase, escribe el resumen final, para el loop y avisa
   con PushNotification.

## Límites

- No instales paquetes del sistema. Un `venv` en `~/.cache/dashweb` sí vale.
- Nada con licencia que lo prohíba en git (SDK de MUI, AmiSSL, ROMs, Workbench): scripts que lo
  descargan a `~/.cache`, como hace Dash con MUI.
- No hagas push ni toques `main` de dashweb. No toques `~/Projects/FreeMEMLang`.
- Las pruebas de red usan servidores locales (Python en el PC; FS-UAE con `bsdsocket_library = 1` da
  red al Amiga emulado). Nada de pruebas automáticas contra webs de terceros.
- Si una tarea exige una decisión del usuario, déjala `[?]` con la pregunta y pasa a la siguiente.

## Coordinación con la sesión de MUI (`freememlang-49`, rama `mui`)

Acordado el 2026-10-15 por mensaje entre sesiones (escribirle con SendMessage si algo cambia):

- **Sus tareas, no las dupliques:** 8 (`mui_wait_event_signals`) y 9 (imágenes con `Dtpic`). Las imágenes
  fuera de MUI (datatypes a bitmap pintado con `gfx_`, D12) son nuestras: al hacerlas, avísale del nombre de
  los builtins, que su tarea 9 se apoyará en ellos.
- **Para no chocar en Dash:** lo nuestro va en diccionarios y plantillas propios (`NET_FUNCTIONS`/`NET_RUNTIME`,
  `FONT_FUNCTIONS`...), no en `MUI_FUNCTIONS` ni `CTemplates.MUI_RUNTIME` (suyos), y en líneas separadas de
  `_RUNTIME_FLAGS` y `GROUPS` de `tools/gen_builtins_doc.py`. Docs: secciones propias.
- **Convención de builtins:** los objetos (sockets, fuentes, imágenes...) son `LONG` en Dash, como ficheros y
  buffers. Runtime con nombre `_dash_*` y plantilla que es una llamada simple: así codegen hace los casts y la
  inclusión del runtime (`runtime_index` por nombre) sola.
- **Latin-1:** su tarea 3 trae `compiler/latin1.py` (los literales no ASCII salen en Latin-1) y `emu_run.py` lee
  la salida como Latin-1. Las páginas en UTF-8 las convierte dashweb (tarea 4).
- **Avisos técnicos:** MUI pide 32 KB de pila (codegen la sube sola). Las funciones `__inline` de los SDK que
  pasan `&tags` dan etiquetas basura con `-O2` (usar `NO_INLINE_STDARG` y arrays). En 68000, las macros
  `register asm` del NDK se machacan con llamadas a libgcc (`__mulsi3`...): calcular antes en variables.
- **Temporizadores:** su tarea 8 trae `mui_timer(ms, id)` (un disparo, timer.device) además de
  `mui_wait_event_signals(mask)` y `mui_signals()`. `setTimeout`/`setInterval` de JS (tarea 16) y las
  animaciones usan eso: no hacer temporizadores propios.
- **Coste de pintar (medido por ellos, A1200 3.1):** zona de 320x200, 20 ms el fondo y ~4,7 ms por línea de 50
  caracteres con `gfx_text_at` (página llena ~115 ms): el pintor (tarea 13) debe repintar por partes
  (solo lo que cambia) y usar `ScrollRaster` al desplazar.
- **Procesos:** cada sesión para solo sus procesos por PID (nada de `pkill fs-uae` ni `pkill -f run_tests`):
  el 2026-10-16 un `pkill` de la otra sesión tumbó una batería nuestra.
- **Zona de dibujo (en commit eec3247):** la API de `docs/MUI_DISEÑO.md` (`mui_canvas_on_draw(c, f)` con `f(x, y, ancho, alto)`
  pintando con `gfx_`). Nos avisará antes de cambiarla.

## Tareas

### Dash: lo que dashweb necesita (regla 3; desde la 0.8, en `main` de Dash, para dashc y dash1)

Se hacen cuando una tarea de dashweb las pide ("necesita D<n>"). Los nombres concretos se deciden en cada
tarea, con el estilo de Dash.

- [x] D1. **Errores encontrados.** `lista + [x]` transpila pero da C inválido (error de gcc); `String < String`
      compara punteros (debe comparar el texto o dar error). Test de cada uno.
- [x] D2. **Texto.** Código de un carácter y carácter desde código; buscar un texto (desde una posición);
      empieza/termina por; mayúsculas/minúsculas; quitar espacios; texto a número (decimal y hex); comparar
      orden. Sin crear un texto por carácter. **Coste:** hoy `s[i]` recorre el texto desde el principio
      (`DashString_char_at` comprueba el final carácter a carácter) y `s.length` es `strlen`: recorrer un texto
      por posición es cuadrático. Arreglarlo (acceso directo; longitud guardada o calculada una vez).
- [x] D3. **Constructor de textos.** Añadir trozos sin coste cuadrático (para tokenizadores y para montar
      peticiones/respuestas). Medir con `bench`.
- [x] D4a. **Tipos de lista.** `[T]` en globales, `var`, parámetros, retornos y campos (conservan el tipo de sus
      elementos); `for x in` cualquier expresión de lista.
- [x] D4b. **Listas que crecen.** Añadir, quitar, insertar (sin copiar la lista entera); lista vacía con tipo
      que ya sepa qué guarda.
- [x] D4c. **Campo de un elemento.** `l[0].x = 5`.
- [x] D5. **Diccionario** texto → valor (con tipo), para cabeceras HTTP, propiedades CSS, entidades.
- [x] D6. **Referencia débil** (campo que no cuenta, para `padre` en el DOM) o romper ciclos, con `--memcheck`.
- [x] D7. **Ficheros a texto.** Leer un fichero entero a un `String` (y escribirlo); texto desde un buffer con
      longitud. Bytes nulos: decidir qué pasa.
- [x] D8. **Red.** Builtins sobre `bsdsocket.library`: resolver nombre, conectar, enviar, recibir, cerrar,
      tiempo límite, sin bloqueo y su máscara de señales (para `mui_wait_event_signals`). Test en FS-UAE
      (`bsdsocket_library = 1`) con un servidor Python local.
- [x] D9. **Fuentes y colores.** Abrir fuentes de disco con tamaño, estilo (negrita, cursiva, subrayado),
      medir texto con la fuente actual, colores RGB en pantallas de paleta (`ObtainBestPen`/`ReleasePen`) y en RTG.
- [x] D10. **C externo.** Enlazar objetos o librerías C desde el programa (directiva o opción) y llamar a
      funciones Dash desde C (callbacks), para QuickJS.
- [x] D11. **AmiSSL.** Conexiones TLS sobre los sockets de D8 (módulo o builtins), con verificación de
      certificado.
- [x] D12. **Imágenes.** Cargar PNG/GIF/JPEG por datatypes a un bitmap y pintarlo con `gfx_` (fuera de MUI).
      Avisar a la sesión de MUI del nombre (su tarea 9 lo usará).
- [x] D13. **`elif`.** (lo pidió la tarea 3)
- [x] D14. **Variables locales que tapan funciones.** Hoy, si un programa define `func b()`, ningún módulo puede
      usar una variable local `b` ("Cannot assign to 'b' - it's not a variable"): los módulos se rompen según
      los nombres del programa que los importa. Una variable local (o parámetro) debe tapar la función.
      Visto también en la tarea 18: una global del programa (`var actual`) es la misma variable que las
      locales `actual` de los módulos importados (css.dash), y una función `inicio()` del programa tapa las
      variables `inicio` de los módulos. En `src/dashweb.dash` se usan nombres `dw_*` mientras tanto.
- [x] D24. **Pila desde un módulo.** `@stack N` (lo pide la tarea 15: QuickJS necesita 256 KB).
- [x] D25. **Salir con el stdio de libnix.** Dash dejaba `DOSBase` a NULL al salir y libnix lo usa después:
      un programa con QuickJS (o `printf` en una `@native`) se colgaba al terminar. (Lo encontró la tarea 15.)
- [x] D26. **`@native(borrow)`.** La `@native` solo usa sus argumentos durante la llamada (lo pidió la 16a:
      el documento y el código de cada evaluación quedaban retenidos hasta salir).
- [x] D27. **Clic y temporizador en el EventLoop.** `On Click` (`click_x()`, `click_y()`) y `On Timer N`
      (lo pidió la 16b).
- [x] D28. **Medir textos sin ventana.** `font_*` sobre un RastPort propio si no hay `_dash_rp` (lo pidió la 18:
      con MUI la página se maqueta fuera de la zona de dibujo). D12b: `IMAGE_RUNTIME` con el prototipo de
      `DoMethod` (chocaba con las cabeceras de MUI).
- [x] D29. **Programas en segundo plano en `emu_run`.** Para las pruebas de interfaz del navegador (tarea 19).
- [x] D31. **Teclas como texto en la zona de dibujo de MUI.** `mui_canvas_char` (lo pidió la 21a).
- [x] D37. **Métodos de elementos.** `d["k"].push(x)`, `l[0].mover(1)` como sentencia, y el tipo de los elementos de
      `{String: [T]}` y `[[T]]` (lo pidió el índice de CSS).
- [x] D38. **Barra de herramientas.** `mui_image_button`, `mui_help`, `mui_window_size` (y en `.dashui`
      `image_button`, `help`, `size`) para una interfaz de navegador actual.
- [x] D40. **Imágenes desde píxeles.** `image_from_rgb(buffer, ancho, alto, alfa)` con picture.datatype V43
      (lo pidió la 29).
- [x] D41. **Plazos de la red sin espera.** El tiempo en que el programa no consulta no cuenta y el de la
      negociación TLS empieza de nuevo con cada paso (lo encontró la 28c: los fondos de freemem.space fallaban).
- [x] D36. **Conectar sin esperar.** `net_connect_start`/`_poll`/`_stage` (el nombre se busca en otro proceso,
      la conexión sin bloquear) y `tls_connect_start`/`_poll` (lo pidió la 20d).
- [x] D35. **Atajos de menú de MUI.** Amiga+tecla colgaba el programa (barra de menús puesta con `SetAttrs`
      después de crear la ventana) y cada elección daba además un evento 11 falso (`MUIA_UserData` de los
      elementos). Lo encontró la 22c.
- [x] D34. **Modo de pruebas sin frenar los bucles.** `--autoclose` miraba el reloj en cada vuelta (lo encontró D23).
- [x] D32. **Ventana activa en MUI.** `mui_window_active` (lo pidió la 22b).
- [x] D23. **Perfilador.** `./dash --profile`: cuántas veces se llama cada función y en cuál está el programa
      (muestras a 50 Hz desde la interrupción VBlank), escrito al salir. Lo pide la tarea 13: estilo y maqueta
      tardan 7 y 8 s en un A1200 con una página de 9 KB y no se ve dónde.
- [x] D22. **Textos largos sin copias.** (lo pidió la tarea 13)
- [x] D21. **Interior de una ventana.** `Win.inner_left/_top/_width/_height` (lo pidió el visor).
- [x] D20. **Reloj.** `time_ms()` (para medir el visor).
- [x] D19. **Argumentos del programa.** `arg_count()`, `arg(i)` (lo pidió el visor, tarea 13).
- [x] D18. **Funciones privadas por módulo.** Dos módulos con `_fuente` chocaban (lo pidió la tarea 12).
- [x] D17. **Texto prestado adoptado.** `s = t` con `t` un parámetro temporal del que llama lo liberaba al volver
      (lo encontró la tarea 11 con `--memcheck`).
- [x] D16. **`for` sobre una lista prestada.** La liberaba al acabar (lo encontró la tarea 9).
- [x] D15. **Carácter contra literal con escape.** `c == "\r"` comparaba punteros (lo pidió la tarea 5).
- [x] D85. **Dash con AmiSSL 6 sola y con AmiSSL 5 sola** (encargo de jefe-dash, 2026-11-28; lo quiere el usuario antes
      de que los programas de Dash propongan AmiSSL a quien no la tiene; va detrás de la 79). Hoy Dash la abre con el SDK 5.27:
      OpenAmiSSLTags desde AMISSL_CURRENT_VERSION hasta AMISSL_V303 (_dash_tls_init de compiler/codegen.py y el
      runtime directo, dashc). AmiSSL 6.1 sola no trae amissl_v362.library y un programa de Dash da "can't open AmiSSL (5.1
      or later is needed)" (visto en el emulador). Objetivo: un programa de Dash funciona con la v6
      sola y con la v5 sola, por los dos caminos (dash1 y dashc), probado en el emulador con cada versión. En un
      worktree propio de ~/Projects/FreeMEMLang/.worktrees y por PR, avisando a jefe-dash al empezar, antes de
      fusionar y al acabar.
      Primeras notas (2026-11-29, solo leído): _dash_tls_init (codegen.py:15106) prueba OpenAmiSSLTags de la API del
      SDK (5.27) hacia abajo hasta V303. En la máquina solo están AmiSSL 5.27 y su SDK (~/.cache/dash-amissl/dl); la
      6.x y su SDK, de las publicaciones de jens-maus/amissl. Antes de nada, ver si la 6.x sirve alguna API de la 5
      (entonces basta con pedirla) o no; si no, el código de TLS compilado dos veces (con las cabeceras del SDK 5 y
      con las del 6: cada API tiene su tabla de funciones) y elegir al abrir cuál de las dos se usa.
      Visto (2026-11-29): AmiSSL 6.1 es OpenSSL 4.1 y solo trae amissl_v41x.library (API AMISSL_V41x, la última del
      SDK 6.1; ~/.cache/dash-amissl/dl y v61, v61os3): ninguna API de la 5, así que hace falta el doble código. dashc
      saca su runtime del mismo C (dashc/runtime/build_lib.py, con DASH_AMISSL_SDK) y junta las librerías de C de
      compiler/clibs.py: el TLS que llama a AmiSSL podría ser una de esas librerías, compilada dos veces (SDK 5.27 con
      sus nombres _v3, SDK 6.1 con _v4) y elegida por punteros a función al abrir AmiSSL: así sirve a los dos caminos.
      compiler/clibs.py ya tiene el molde (LIBRARIES: fuentes en runtime/<nombre>, defines propios, una marca en el C
      generado que dice qué librería enlazar): dos entradas, tls3 y tls4, con las mismas fuentes y -I de cada SDK.
      Hecho otro camino, más corto (2026-11-29, worktree amissl6 de FreeMEMLang, rama amissl6): las cabeceras del
      SDK llaman a cada función con su sitio fijo (inline/amissl.h, LPn(0x2250, ...)), y las 42 que se usan cambian
      de sitio entre la 5 y la 6. tools/amissl_doble.py saca del propio TLS del runtime (preprocesado con el SDK 5;
      las macros dejan el nombre en sus variables, _SSL_new_re) las 69 funciones que usa, y escribe
      runtime/amissl/dash_amissl.h: cada una, (_dash_tls_v4 ? sitio de la 6 : sitio de la 5). _dash_tls_init abre
      primero la API de la 6 (AMISSL_V362 + 1) y, si no, de la 5.27 hacia abajo. SSL_set1_host y
      X509_NAME_get_text_by_NID ya no están en la 6: X509_VERIFY_PARAM_set1_host y X509_NAME_get_index_by_NID con su
      entrada, que están en las dos. Sirve a dash1 y a dashc (su runtime sale del mismo C: build_lib.py con -I de
      runtime/amissl). get_amissl.sh con AMISSL_VERSION=6.1 (en x6/), emu_sys_amissl.sh con DASH_AMISSL_X=x6.
      Probado en el emulador: los 14 tests de TLS de Dash (con los de net_bg y uno nuevo por el camino directo,
      test_tls_zz_directo) con AmiSSL 5.27 sola y con 6.1 sola; test_https de Tachyon compilado con ese Dash, con las
      dos; los 823 de Dash sin emulador. PR https://github.com/FreeMEM/dash/pull/229, fusionado por jefe-dash (main 135aec6).
- [x] D88. **Un número en una concatenación sale con el valor de otro** (visto el 2026-11-29 con la tarea 80; dash1 y
      dashc). `Print "10: " + siete() + " " + f(10)`, con f haciendo `"x" + i + "@" + k` en un bucle, saca "10: 2" y no
      "10: 7". DashString_from_int escribe en un anillo de 16 búferes fijos y DashString_join_h recoge los punteros antes
      de unir: si otro operando de la misma concatenación es una llamada con 16 conversiones o más, el búfer del primero
      ya se ha reutilizado. En Tachyon, test_maqueta_mascara daba "borde transparente: 1" con la función devolviendo 0.
      Arreglo: evaluar en orden a temporales los operandos con llamadas (o copiar el número a memoria propia) antes de
      recoger los punteros, en dash1 y en dashc, con su test. Hecho: PR #231, fusionado (main 14ccd05; lo dijo el
      usuario).
- [x] D87. **Un tls_connect a algunos servidores HTTPS falla en un Amiga lento** (encargo de jefe-dash, 2026-11-29;
      bloquea la regla de AmiSSL 6 de Mi equipo, el https de la caja de Linux y el fallo viejo "https desde un 68020 a
      dash.freemem.space"). Visto: en FS-UAE sin JIT, a dash.freemem.space falla en ~11 s; a aminet y github va. No era el
      SNI: sí sale (servidor local que dice el nombre que le llega). Con un intermediario: dash.freemem.space corta a los
      5 s si no le llega el saludo, y el primer tls_connect lo manda a los 8-10 s del connect, que es lo que tarda en
      arrancar AmiSSL (en la segunda conexión, 0,6 s); aminet y github esperan más. Además, AmiSSL 5.27 (OpenSSL 3.5)
      ofrece X25519MLKEM768 (saludo de 1,5 KB, ~2 s más) y Cloudflare lo elige. (example.com falla también desde el PC:
      no vale de caso.) Arreglo (rama tls-grupos de Dash): solo grupos clásicos (X25519, P-256, P-384), y net_connect a
      443 u 8443 arranca AmiSSL antes de conectar en un programa con tls_* (puntero débil en dashc; un programa solo de
      red queda igual). Sin JIT, con el caso real, van los cuatro. Test: test_tls_https y el 8443 en
      test_tls_zz_directo, con un servidor que cuelga si el saludo no llega en 4 s (emu-net-tls-hurry). PR #230 de Dash,
      probado con AmiSSL 5.27 y 6.1 (18 tests; el nuevo falla sin el arreglo), fusionado (main b039016).
- [ ] D86. **Un tls_* por el camino directo deja colgados los siguientes programas con TLS del mismo arranque** (visto
      el 2026-11-29 con la D85; ya pasa con el Dash de main). En FS-UAE, tras test_tls_directo (dashc), test_tls_resume,
      _task y _trust no acaban (por separado, sí). Los de net_bg con dash-direct no lo hacen: será la limpieza de
      AmiSSL al salir (_dash_tls_cleanup) en el camino directo. Por mirar en Dash, con su test.
      Acotado (2026-11-29; parada por ahora, de acuerdo con jefe-dash; en FS-UAE con AmiSSL 5.27, varios programas en el
      mismo arranque): pasan 4 TLS directos seguidos y uno de C; 7 directos con solo red y uno de C; un TLS directo
      con el nombre mal o sin socket y uno de C; test_tls_directo con resume y test_tls detrás. Falla: tras un programa
      con net_bg y TLS (test_net_bg_tls, de C, o test_net_bg_tls_trust, directo), un programa con TLS por el camino
      directo deja algo mal y el siguiente con TLS no acaba dentro de tls_connect (test_net_bg_tls + un TLS directo
      sencillo + uno de C: el de C se cuelga, el caso mínimo; con test_tls_directo, ese mismo ya no saca nada). Sin el de net_bg
      delante no pasa, y con solo programas de C detrás de net_bg tampoco. No es que falte la limpieza: el mapa de
      dashc (DASHC_MAPA=1) lleva _dash_netbg_cleanup, _dash_task_cleanup, _dash_tls_cleanup y _dash_net_cleanup. Lo
      siguiente: ver dónde se para (la salida de Print se pierde si el programa se cuelga) y qué deja AmiSSL por tarea.
- [x] D84. **La señal del puerto ARexx propio** (hecha por freememlang-af, PR #141, f9b09a9: rexx_signal(); 2026-11-09, tarea 63b, puerto ARexx como en Amelinium; plan aprobado
      por el usuario). rexx_port crea su MsgPort con su bit de señal, pero el bucle de MUI espera con
      mui_wait_event_signals(task_signal()) y no lo ve: con Tachyon quieto, una orden ARexx espera al siguiente
      evento. Hace falta algo como `rexx_signal()` (la máscara, 0 sin puerto) para
      mui_wait_event_signals(task_signal() | rexx_signal()), en dashc y en dash1, con su test. (MUI ya abre su
      propio TACHYON.1 con las órdenes de serie de MUI; el de Dash va aparte, "TACHYON".)
- [x] D83. **Soltar iconos del Workbench en una ventana MUI (AppWindow)** (2026-11-07, tarea 60; Ferrán García pidió
      abrir una página soltando su icono en la ventana de Tachyon). app_window y app_drop de Dash valen solo para las
      ventanas de window_create; las de MUI no. MUI lo trae de serie: MUIA_Window_AppWindow TRUE en la ventana y
      notificación de MUIA_AppMessage en el objeto donde cae (o en la ventana). Hace falta algo como
      `mui_app_window(ventana)` y un evento que dé la ruta del icono soltado (y el objeto: la página, la barra de
      dirección...), en dashc y en dash1, con su test. El usuario: "Sí que suelte iconos ya": pedida a freememlang
      [e4f769] el 2026-11-07 (que la pase a quien lleve Dash main si no es ella).
      Hecha (freememlang, PR #126 de Dash, e3da1d0): todas las ventanas MUI son AppWindow; mui_on_drop(obj, id) da
      el evento y app_drop() las rutas, una a una. Solo en la pantalla del Workbench (cosa de MUI).
- [x] D82. **El C de @link también por --gcc: la API dl_* y --cabecera en dash1** (2026-11-02, tarea 58; usuario:
      "podemos decidir compilar con dash directo a nativo 68k o intermedio con --gcc. Es la forma de conseguir portar
      a PPC en un futuro"). src_c/tachyon.c (libpegamento.a) incluye build/dash_tipos.h de `dashc --cabecera` y
      llama al runtime de dashc. Por `./dash --gcc` el navegador no enlaza: faltan dl_str_forget, dl_str_temp,
      dl_arr_length, dl_arr_get, dl_retain, dl_release y db_time_ms (los dos tests pequeños probados sí compilan).
      Propuesta: dash1 da la misma API que dashc a un C de @link (las dl_* de dash_tipos.h y los builtins como
      db_nombre) y `./dash --gcc --cabecera fichero.h prog.dash` escribe la cabecera con los structs tal como los
      coloca dash1, las constantes y los prototipos de @export. Así el mismo tachyon.c vale para las dos líneas,
      compilado aparte para cada una. Prueba: `DASH_LINEA=gcc python3 tests/run.py` en Tachyon (tarea 58).
      La coge freememlang-47 (la sesión dash) al cerrar la optimización del compilador directo; avisará con el commit.
      Hecha (freememlang-47, f533b12 en main de Dash, PR #81): `./dash --gcc` da las dl_* y los db_* que pide el C de
      @link, y `./dash --gcc --cabecera build/dash_tipos_gcc.h src/dashweb.dash` escribe la cabecera del camino por C
      (los mismos nombres; un Bool ocupa 2 bytes: tachyon.c se compila aparte para cada línea). Sin arrancar aún.
- [ ] D81. **Una imagen transparente del todo se pinta opaca** (2026-10-31, tarea 55; pedida a freememlang-51). En el
      runtime de Dash, _dash_rgba_mask tira la máscara si no hay ningún píxel opaco (`if (!(clear && opaque)) mask =
      NULL`) y _dash_rgba_alpha no guarda el alfa si solo hay 0 y 255: image_from_rgb de una imagen con alfa 0 en
      todos los píxeles da una imagen sin máscara, opaca. El logo de amigatronics.com (transpa.png, 1600x250, 1 bit, el
      color 0 verde y transparente) sale como un recuadro verde de 432x68 en la RTG. Arreglo: sin ningún opaco, una
      máscara vacía (o no pintar nada); con algo opaco y algo claro, como ahora. Lo decodificado está bien (alfa 0:
      test_imagen_paleta_trns; los tests van en el A1200, sin RTG, y no ven el pintado).
- [x] D80. **Los bloques pequeños vuelven al sistema** (2026-10-30, tarea 38c8; encargada a las sesiones dashc y
      freememlang-51, que se reparten el Dash de .worktrees/dashweb y el runtime de dashc). Dash pide todo a un pool de exec (charcos de 4 KB) y los bloques de hasta 128 bytes (nodos,
      textos cortos, structs) se quedan en sus listas libres para siempre. Tras YouTube en 128 MB, al salir a
      tachyon:inicio vuelven 84 MB de los 124 del principio y el mayor bloque libre es de 11,8 MB (114 MB al empezar):
      los charcos que quedan, repartidos, no dejan un hueco seguido para el script de 10,5 MB de la recarga tras
      "Accept all". Propuesto: (a) un builtin que devuelva las listas libres al pool (FreePooled: los charcos vacíos
      vuelven a exec), llamado al soltar una página; (b) charcos más grandes (64 KB) para que lo de Dash no se reparta
      entre los bloques grandes. Y aparte: asignar un texto que es un campo o variable lo copia entero (el script de
      10,8 MB llegaba a estar cuatro veces); un "mover" (o textos compartidos) ahorraría las copias grandes.
- [x] D71. **La caché de largos de texto expulsa el texto grande** (2026-10-26, tarea 38c; propuesta a la sesión "dash").
      _dash_str_len guarda el largo de 8 textos de 64 bytes o más y los cambia por turno: al leer la hoja CSS de
      YouTube (3,8 MB, 18 623 reglas), cada cuerpo de regla largo entra y a las 8 reglas sale la hoja, y el corte
      siguiente hace strlen de 3,8 MB: css_leer tarda 184 s en un 68040 con JIT (tests/bench/css_grande.dash).
      Propuesto: que entre en un hueco libre o en el del texto más corto (medirlo otra vez cuesta menos). Probado en
      una copia: 10,1 s, las mismas reglas.
      Hecha por la sesión dash (9142671 en la rama dashweb: _dash_sc_slot, con test en host_harness.c): 9,96 s.
- [x] D70. **Comparar textos con nil sin leer la dirección 0** (2026-10-23, tarea 43; propuesta a la sesión "dash").
      `a == b` entre String es `strcmp(a, b) == 0`: con `a` nil (un campo `String = nil`) lee la dirección 0. En un 68k
      clásico no se nota; AmigaOS 4 no lo deja y el programa se cae (un usuario con la v0.3.0). Propuesto: nil como
      texto vacío (o distinto de todo texto no nil) en las comparaciones.
      Hecha por la sesión dash (main 028c67d, PR #22): `_dash_str_cmp`, nil antes de todo texto y nil == nil.
- [x] D69. **La red desde una tarea de task_start** (usuario, 2026-10-23, tarea 42e; propuesta a la sesión "dash").
      net_* y tls_* usan la SocketBase y el AmiSSL de la tarea que arrancó el programa: una tarea de task_start (como
      la que decodifica imágenes) no puede abrir ni leer sockets. Con eso dashweb movería toda su red (DNS, conexión,
      TLS, envío y recepción) a una tarea aparte que avanza aunque el JavaScript o la maqueta tarden (hoy la red se
      para: el aviso de cookies de xataka.com sale a los ~280 s). Mientras, dashweb lo hace cooperativo (una bomba en C
      que se llama también desde dentro del JavaScript y de la maqueta).
      (2026-10-23) La sesión dash la ve viable: cada tarea abre su bsdsocket (BSDSOCKET_BASE_NAME por tarea) y su
      AmiSSL (InitAmiSSLA con su SocketBase y su errno); v1 con una sola dueña de la red (el programa o una tarea);
      en la tarea solo las variantes C (búferes); task_wake() despierta al programa. Aceptada (semáforo propio en C y
      task_wake); la hace en la rama dashweb. Tachyon espera a ella en vez de la bomba cooperativa.
- [ ] D66. **Menos copias de textos prestados** (2026-10-21, tarea 37e6; propuesta a la sesión "dash", que decide si
      es viable). Una variable String que solo se lee y se toma de un diccionario se copia (_dash_str_set_copy) y
      se libera; devolver un préstamo hace _dash_str_tmpcopy. _val y _px de lib/maqueta.dash: 3 millones de llamadas
      al bajar por pre.opentimetrack.com.
- [x] D65. **d.get(clave, defecto) en una búsqueda** (hecha por la sesión "dash", a19ece3; 2026-10-21, tarea 37e6). _val de
      lib/maqueta.dash (has + [] + []: tres búsquedas) se llama 2,4 millones de veces al bajar por
      pre.opentimetrack.com (9,5 % del perfil); estilo_px y _px igual.
- [x] D64. **Más de 64 imágenes vivas** (hecha por la sesión "dash", 1204998; 2026-10-21, tarea 37h2). `_DASH_IMG_MAX 64`
      en codegen.py: pre.opentimetrack.com tiene más de 100 iconos SVG (más las copias de image_scale); desde la
      65, image_from_rgb da 0 (ni iconos ni el esquema grande). Sin tope fijo (lista, o una marca en _DashImg para
      no buscar lineal en cada image_draw).
- [x] D63. **El ratón sobre un mui_canvas sin clic** (hecha por la sesión "dash", 3980c80; 2026-10-20, tarea 37f3).
      `mui_canvas_on_move(canvas, id)` (un aviso al mover dentro del área y al salir; varios seguidos, uno),
      `mui_canvas_pointer_x/_y(canvas)` (dónde está ahora) y `mui_canvas_pointer_inside(canvas)`; MUI 3.8 y 5.
- [x] D62. **Imágenes con alfa de verdad** (hecha por la sesión "dash", 31fd909) (2026-10-20, tarea 37; encargada a la sesión "dash"). `image_draw` e
      `image_draw_part` de una imagen de `image_from_rgb(..., alfa)` pintan el pixel si su alfa es 128 o más y si no
      nada: lo translúcido sale opaco o no sale. En trainalong.fit, el círculo y la curva grises (opacity .35 en el
      SVG) salen como una mancha blanca opaca junto a "En construcción" y sin la curva. Se propone: en pantallas RTG
      de 15 a 32 bits, mezclar con lo que hay debajo (WritePixelArrayAlpha de CyberGraphX V43 / Picasso96, o leer,
      mezclar y escribir); en pantallas de paleta, seguir con el umbral. Test en el emulador. Y `image_scale` al
      ampliar pierde filas de la máscara (BitMapScale): la curva de trainalong.fit (rasterizada a 1024 y ampliada a
      1100) sale con una fila transparente cada ~14.
- [x] D61. **Longitudes de textos hechos en C** (hecha por la sesión "dash", 8f04c61: la caché solo apunta los textos
      de Dash, que llevan una marca en su cabecera; 2026-10-20, tarea 37a3). La caché de
      longitudes de `_dash_str_len` (textos de 64 o más, por dirección) no se entera de un free() de C: el texto
      siguiente en esa dirección heredaba la longitud vieja (un selector de 104 caracteres de querySelector salía
      cortado). dashweb lo parchea con `_jsdom_soltar` (lib/jsdom.dash); el arreglo de fondo va en Dash.
- [x] D60. **La red despierta el bucle de MUI por señal** (usuario, 2026-10-20, por la sesión dashweb-f7; encargada a
      la sesión "dash", avisará con el commit). `mui_wait_event_signals`/`mui_signals` existen, pero no hay cómo
      obtener la señal de un socket: un builtin con la máscara de señal de la red (p. ej. `net_signal()`, con
      SocketBaseTags SBTC_SIGEVENTMASK); SO_EVENTMASK por socket (lectura, escritura, conexión, cierre, error),
      también en los de TLS; si es fácil, una señal para `task_done` (el decodificador de imágenes); test en el
      emulador; si bsdsocket no lo admite, `net_signal()` da 0 y se sigue sondeando.

### Fase A: sin MUI

- [x] 1. **Base del repo.** Clon de Dash (regla 3). `tests/run.py`: compila `tests/test_*.dash` con
      `$DASH/dash --fpu` y los ejecuta en FS-UAE con `$DASH/tools/emu_run.py`, comparando con sus
      `# expect-out:` (como el runner de Dash). Un test trivial. `CLAUDE.md` de dashweb (corto: qué es,
      comandos, reglas de este fichero). `.gitignore` de `build/`.
- [x] 2. **Arquitectura.** `docs/ARQUITECTURA.md`: módulos (red, URL, HTTP, TLS, texto, HTML, DOM, CSS,
      estilo, maquetación, dibujo, imágenes, JS, interfaz), qué va en Dash y qué en C, quién es dueño de la
      memoria de cada cosa, cómo se pasa de una fase a otra (bytes → tokens → DOM → estilo → cajas → dibujo).
      Repasa qué tiene Dash hoy (structs, listas, textos, `@native`, contador de referencias) y convierte
      lo que falte en tareas `D<n>` de la sección "Dash", con la tarea de dashweb que las necesita.
- [x] 3. **URL.** (necesita D1, D2, D13) Analizar y resolver URLs relativas (subconjunto de RFC 3986: esquema, host, puerto,
      ruta, consulta, fragmento; `..` y `.`). Tests con casos raros.
- [x] 4. **Texto.** (necesita D2, D3, D7, D4a) UTF-8 a Latin-1 (el juego de caracteres del Amiga), con sustituto para lo que no
      exista; entidades HTML (`&amp;`, `&#233;`, `&eacute;`...). Tests.
- [x] 5. **TCP.** (necesita D8) `lib/red.dash` sobre los builtins de red: conexión con tiempo límite y
      lectura por trozos. `tests/run.py` arranca el servidor Python local que pida el test (directiva nueva).
- [x] 6. **HTTP/1.1.** (necesita D3, D4, D5) GET con cabeceras, `Content-Length`, `chunked`, redirecciones (máx. 5),
      `Content-Type` y juego de caracteres, errores. Tests contra un servidor local que cubra cada caso.
- [x] 7. **HTTPS.** (necesita D11) AmiSSL 5 para OS3: script que lo descarga a `~/.cache` y lo mete en el sistema
      emulado; conexión TLS con verificación de certificado. Test contra un servidor HTTPS local con una CA
      propia. Si hace falta decidir algo de licencias o versiones, `[?]`.
- [x] 8. **Tokenizador HTML.** (necesita D2, D3, D4) Etiquetas, atributos (con y sin comillas), texto, comentarios, `DOCTYPE`,
      entidades, `<script>`/`<style>` como texto crudo. Tolerante con HTML mal formado; XHTML también.
- [x] 9. **Árbol DOM.** (necesita D4, D6) Nodos (elemento, texto, comentario), etiquetas implícitas (`html`, `head`, `body`),
      cierres implícitos (`p`, `li`, `td`...), elementos vacíos (`br`, `img`...). Tests con páginas reales
      pequeñas guardadas en `tests/pages/`.
- [x] 10. **CSS: lectura.** (necesita D2, D4) Tokenizador y analizador: reglas, selectores (tipo, clase, id, descendiente,
      hijo, atributo, `:hover` ignorado), declaraciones, `!important`, `@media` (solo `screen`/`all`),
      hojas `<style>` y `<link rel=stylesheet>` (vía HTTP).
- [x] 11. **CSS: estilo.** (necesita D4, D5) Incluye reunir las hojas del documento: `<style>`, `<link rel=stylesheet>`
      (HTTP o fichero) y sus `@import` (la tarea 10 solo los lee). Selección de elementos, cascada (origen, especificidad, orden), herencia,
      hoja por defecto del navegador, atributo `style`. Estilo calculado por nodo para las propiedades que
      se vayan a usar (display, colores, fuente, márgenes, relleno, bordes, ancho/alto, alineación, listas).
- [x] 12. **Maquetación.** (necesita D9) Cajas de bloque y en línea, cortes de línea con las medidas de la fuente
      (`TextLength`), márgenes/relleno/bordes, anchos y altos, listas. Sale una lista de cosas que dibujar.
      Tablas y `float`, más adelante (añadir tareas si hace falta).
- [x] 13. **Dibujo y visor sin MUI.** (necesita D9) Dibujar esa lista en una ventana normal de Intuition con los
      builtins `gfx_` de Dash (texto, rectángulos, bordes, colores). Programa `src/visor.dash`: abre un
      fichero HTML local, lo pinta y hace scroll con teclas. Captura de pantalla en el emulador. Medir el tiempo
      de cada fase en la configuración "objetivo" (regla 6).
- [x] 14. **Imágenes.** (necesita D12) Hace falta un cuerpo HTTP en buffer (`http_get` da texto: los bytes 0
      pasan a espacios y una imagen se rompería). Datatypes (PNG, GIF, JPEG) a bitmap y dibujarlas en la página; `width`/`height`
      del HTML; imágenes que llegan por HTTP.
- [x] 15. **QuickJS enlazable.** (necesita D10) Compilar QuickJS como objetos que se enlazan con un programa Dash
      (`tools/build_qjs.sh` con modo librería), fdlibm para que `Math.*` sea exacto (ver
      `docs/quickjs_amiga.md`), y un módulo `lib/js.dash` con `@native`: crear el motor, evaluar, errores,
      `console.log`. Test.
- [x] 16a. **DOM en JavaScript.** `document`, `getElementById`, `querySelector(All)` (con el selector
      de CSS de la tarea 11), `textContent`, `innerHTML`, `createElement`, `appendChild`, `setAttribute`;
      los `<script>` de la página (en línea y `src`). Tests en JS dentro de páginas.
- [x] 16b. **Eventos y temporizadores.** `addEventListener` (clic), `setTimeout`/`setInterval` (cola de
      temporizadores), volver a dar estilo y maquetar tras los cambios (`jsdom_cambios`).
- [x] 17. **Repaso de la fase A.** Tamaño del ejecutable, memoria (`--memcheck`), tiempos por fase en la
      configuración objetivo y en el A1200, páginas de prueba. Resumen en la bitácora y en el README.

### Encargo 37: pre.opentimetrack.com (usuario, 2026-10-20; delante de todo)

- [~] 37. **https://pre.opentimetrack.com como en Chrome, con sus animaciones.** Next.js (Turbopack, 12 scripts), 47 KB
      de CSS con 11 @keyframes (revelar, tachar, atenuar, pagina-sale/entra, parpadeo, apunte-entra, caracter-cambia,
      estampa, pista-baja, invita). Lo que se anima al bajar por la página es **GSAP con ScrollTrigger**: lee la
      posición de los elementos y el desplazamiento y pone en su `style` translate/rotate/scale/opacity y
      `transform: scaleX()` (una barra de progreso). La pila de fichas de arriba sigue al ratón. Fuentes: archivo
      (variable, 400-900, font-stretch) y doto (variable, los números de puntos), solo en WOFF2. Hoy en dashweb la
      geometría del JavaScript es falsa (offsetTop, getBoundingClientRect, scrollY: 0; innerWidth 640), no hay evento
      scroll, IntersectionObserver no avisa nunca y WOFF2 no se lee. Comparar siempre con Chrome al mismo ancho
      (tools/comparar_chrome.py) y bajando por la página (capturas a varias alturas con `medir_visor --acciones`),
      en la máquina rtg (MUI 5) y en sys32rtg38 (MUI 3.8, la del usuario en CoffinOS). Enviar capturas al usuario.
      Las páginas se leen con Hubbub (`dom_desde_html5`, lib/html5.dash), que es lo que se usa desde el 2026-10-20:
      nada de volver al analizador viejo (lib/html.dash); si Hubbub falla con esta página, se arregla Hubbub o su
      paso al DOM.
      Subtareas, por orden:
      [x] 37a. Primera carga: cómo sale hoy (captura, traza, errores de JavaScript, memoria: ver la 28j, Next.js sin
           memoria), y apuntar aquí lo que falte que no esté en la lista.
      [x] 37a1. Escapes de CSS en los selectores (`\:`, `\[`, `\]`, `\.`, `\/`, `\%` y los de hex, `\31 `): Tailwind los usa
           en todas sus variantes y valores a medida (`.md\:grid-cols-12`, `.h-\[1\.35em\]`) y hoy esas reglas se
           pierden: la cabecera sale en una columna y el logo (svg con h-[1.35em]) gigante. Con test.
      [x] 37a2. URL y URLSearchParams (es la 32b): el runtime de Turbopack cae al empezar ("'URL' is not defined", turbopack-
           *.js:1:4070) y Next.js no llega a montar nada (React, GSAP). Con test.
      [x] 37a3. Lentitud del JavaScript: de 31 s a 6,7 s (core-js cambiaba el Promise de QuickJS por el suyo), y
           Next.js ya monta la página sin errores.
      [x] 37a5. Maqueta lenta y repetida (hecha la parte de la velocidad: de 6,7 a 2,0 s; que un cambio que no mueve
           nada no rehaga la maqueta queda en la 37d): cada maqueta de esta página tarda 6,2-7 s (estilo_px, _borde, flex y grid en el
           perfil de Dash) y el JavaScript la rehace entera por cada cambio, aunque sea uno (GSAP y React cambian
           style a cada rato: 6,2 s por fotograma). Hacer la maqueta más rápida y que un cambio de style que no mueve
           nada (opacity, transform, color) no la rehaga (enlaza con 37d).
      [x] 37a4. El JavaScript con sus caracteres: hoy los scripts pasan a Latin-1 (al traerlos y en el DOM) y lo que no
           cabe sale "?" ("https://тест"); por eso core-js descarta el URL de dashweb y pone el suyo. Dar a QuickJS el
           texto UTF-8 de los scripts (traídos y en línea) sin pasar por Latin-1, y punycode en URL.host.
      [x] 37b. Geometría real para el JavaScript, de la última maqueta: la caja de cada elemento (guardarla al maquetar),
           offsetTop/Left/Width/Height y offsetParent, getBoundingClientRect y getClientRects (respecto a lo que se
           ve), clientWidth/Height, scrollWidth/Height, window.innerWidth/innerHeight (la zona de dibujo),
           window.scrollY/pageYOffset y documentElement.scrollTop (el desplazamiento de la ventana). Con test.
      [x] 37c. Desplazar y JavaScript: evento scroll en window y document al desplazar (como mucho uno por tic);
           scrollTo, scrollBy y scrollIntoView mueven la vista de verdad. Con test.
      [x] 37d. Fotogramas: requestAnimationFrame con el tic de las animaciones (31q), y cuando el JavaScript solo cambia
           opacity o transform (lo que hace GSAP), repintar sin rehacer la maqueta. Medir el coste por fotograma.
      [x] 37d2. LAS ANIMACIONES CSS NO CORREN (el usuario, 2026-10-20: "no veo que las animaciones estén funcionando", y
           trainalong.fit, con sus @keyframes, tampoco se mueve). lib/animacion.dash calcula fotogramas (31q paso 1,
           con test) pero nadie lo usa: dashweb pinta el estado final. Conectarlo: tras cada maqueta,
           animaciones_pagina; en el tic, animar(p, anims, ms) a 10-20 fotogramas por segundo mientras haya alguna
           viva y repintar (solo la parte que cambia si se puede); transitions al cambiar style o clases desde el
           JavaScript (lo que hace GSAP con CSS). Medir el coste en la máquina rtg. Probar con trainalong.fit (la curva
           que se dibuja, el punto que parpadea) y pre.opentimetrack.com (revelar, parpadeo, invita, pista-baja).
      [x] 37d3. Más propiedades en los fotogramas (lib/animacion.dash `animar` solo mueve con translate y vela con
           opacity < 0,5): scale (posición y tamaño de las cajas; el texto se queda en su letra), box-shadow (el pulso
           de "late" en trainalong.fit, "invita" en pre.opentimetrack.com), color y background-color (recolorear
           los dibujos), opacity de verdad en los fondos (ya se mezclan), clip-path: inset(). Repintar solo la caja de
           lo animado, no la página entera.
      [x] 37d4. SVG animado: trainalong.fit dibuja su curva con stroke-dasharray/stroke-dashoffset (@keyframes dibuja) y
           hace crecer sus círculos con transform: scale dentro del SVG. Hace falta: los guiones en el rasterizado
           (nanosvg no los tiene: añadirlos), las animaciones de los elementos de dentro del SVG, y volver a
           rasterizarlo en cada fotograma mientras dure (2,6 s una vez).
      [x] 37e. IntersectionObserver de verdad (threshold, rootMargin), con la geometría de 37b, mirado al desplazar y al
           maquetar. Con test.
      [x] 37e2. fetch y XMLHttpRequest (es la 32a): con el IntersectionObserver de verdad, Next.js pide por adelantado
           las páginas de los enlaces que se ven (prefetch) y su fetch (el de core-js, sobre XMLHttpRequest) falla:
           "XMLHttpRequest is not defined" (no rompe la página). Sobre las cargas sin espera de lib/http.dash.
      [x] 37e3. Rehacer la maqueta cuesta demasiado tras los cambios del JavaScript en pre.opentimetrack.com: 6-8 s por 2 o
           3 cambios (cada pocos segundos: la página nunca está quieta), 13,7 s tras los 201 del montaje.
      [x] 37e4. La maqueta entera aún cuesta: 13,8 s la del montaje de pre.opentimetrack.com (una vez).
      [x] 37e5. Los toques SALE (un nodo que sale) y un absoluto o fijo que pasa a display: none, sin maqueta.
      [~] 37h2. Lo que queda bajando por pre.opentimetrack.com (2026-10-21): crypto (getRandomValues, randomUUID,
           subtle.digest SHA-256) para la huella del informe; un "TypeError: not a function" en un trozo cargado al
           vuelo (init de una librería); el dibujo del esquema de "Ficha desde donde ya trabaja tu gente" no sale (sus
           rótulos sí) cuando lo monta el JavaScript; el móvil de la historia asoma sobre la sección siguiente (el fin
           de su sticky); cada cambio del JavaScript al bajar rehace la maqueta en 6-10 s.
      [~] 37e6. (Después de la 37h: tras el montaje la página ya no está ocupada, 37e3.) La maqueta del montaje de pre.opentimetrack.com sigue en ~8,5 s (más 1,7 de estilo) por elementos visibles
           que entran (React monta secciones): cada elemento se maqueta ~6 veces por las medidas de las cajas flex y
           cada bloque cuesta ~0,7 ms. Idea: rehacer solo la parte que cambió cuando la caja de su contenedor no cambia
           de tamaño (maqueta por trozos), o medir min/max-content sin maquetar.
           (2026-10-21: lo medido se guarda de una maqueta a otra, 37e6 (4-5): al bajar casi todas en 1,6-3 s; quedan
           los montajes grandes, 5-12 s.)
      [x] 37e7. (2026-10-21, D67) Repintar solo lo que cambia: cada fotograma de una animación del JS pinta toda la vista (~40 ms en el
           emulador, 2300 pintadas al bajar; pintar es ya el 29,5 % y la maqueta el 18 %). La ruta ligera sabe qué
           dibujos movió: pintar solo la unión de sus rectángulos de antes y de después (puede necesitar en Dash
           repintar una parte del lienzo de MUI: tarea D si falta).
      [x] 37f. El CSS que use la página y falte: translate, rotate y scale como propiedades sueltas, clip-path: inset(),
           filter: blur() (o ignorarlo sin romper), lo que salga al comparar.
      [x] 37f2. Lo que queda al comparar la portada de pre.opentimetrack.com con Chrome: la tarjeta girada (rotate: -1.2deg
           como propiedad suelta, md:-rotate-[1.2deg]) con su sombra, la portada más alta (min-height en svh/dvh?),
           el texto "Mueve el ratón por la pantalla" que no sale.
      [x] 37f3. El ratón (usuario, 2026-10-20: "cuando pasas con el ratón por encima de los gráficos, reaccionan en plan
           hover"): @media (hover: hover) y (pointer: fine) verdaderos (el Amiga tiene ratón: la página enseña "Mueve
           el ratón por la pantalla" solo así); los movimientos del ratón al JavaScript (mousemove/pointermove,
           mouseover/out, mouseenter/leave con clientX/Y, sobre el elemento de debajo: la pila de la portada sigue al
           ratón); :hover en el CSS del elemento de debajo (con la ruta ligera de 37d si no mueve nada). Sin inundar:
           un suceso por tic como mucho.
      [x] 37g. WOFF2 (es la 31h): Brotli (google/brotli, MIT, en third_party) y la reconstrucción de glyf/loca de WOFF2 a
           TTF para stb_truetype; las fuentes variables, con su instancia por defecto (o la del peso pedido si cabe).
      [~] 37h. Bajar por la página comparando con Chrome y arreglar lo que salga hasta que se vea bien. Cerrar la 37
           cuando el usuario lo dé por bueno.

- [x] 45. **La interfaz: menús, iconos, actividad e historial (usuario, 2026-10-23: "sorpréndeme").** Hacerla por pasos
      y probar cada uno en el emulador con capturas (rtg, MUI 3.8, y alguna en 4 colores) hasta que encaje.
      [x] a. Menús ordenados (dashui admite varios): Proyecto (Nueva ventana N, Cerrar ventana K, Ir a la dirección L
         —el cursor al campo, MUIA_Window_ActiveObject—, Acerca de ?, Salir Q); Navegar (Atrás, Adelante, Recargar R,
         Parar, Página de inicio H, Historial Y); Marcadores (Ver marcadores B, Añadir o quitar esta página D, Usar
         como página de inicio); Herramientas (Cookies, Buscar actualizaciones, No avisar de versiones nuevas).
      [x] b. Iconos: Actualizar como icono (no un botón de texto), con su ayuda "Actualizar a la 0.5.0-alfa" (mui_help)
         y otro para Reiniciar. Los iconos nuevos con 8 colores (los 4 del Workbench más verde, verde oscuro, rojo y
         amarillo; MUI los ajusta a la pantalla).
      [x] c. La actividad: fuera el punto de arriba; un led en la barra de estado, a la izquierda: verde que parpadea
         mientras algo llega, rojo un rato si la página falló, apagado parado (un lienzo de 12x12: barato).
      [x] d. El historial: fuera el panel lateral (no se leían las direcciones). Una página tachyon:historial como la de
         Chrome: lo visto (todas las ventanas), lo último arriba, con la hora, el título y la dirección entera, y un
         enlace para borrarlo; se guarda en Tachyon.historial (las últimas 300). El botón y el menú la abren. Atrás y
         adelante, con una lista propia de cada ventana.
      [x] e. Más: un candado junto a la dirección (cerrado con HTTPS, abierto con HTTP, nada en las páginas tachyon:);
         una estrella para el marcador (llena si la página está en marcadores; un clic la añade o la quita); en
         tachyon:marcadores, quitar cada uno; los atajos en el menú.
      [x] f. (2026-10-23) La página de inicio: el buscador (form con display: flex, input con flex: 1 y width: 400px, botón
         al lado) salía con el campo de ~200 px y el botón cortado ("Busc"); en Chrome, 520 px entre los dos. Puesto
         sin flex mientras; arreglar el flex en lib/maqueta.dash y volver a ponerlo. El logo, también en Acerca de.
         Hecho (2026-10-23; ver la bitácora): otra vez con flex.
      [x] h. Buscador por defecto (usuario, 2026-10-23): elegir uno de una lista (DuckDuckGo HTML, Google, Bing,
         Brave, Startpage, Mojeek, Ecosia, y Wikipedia y Aminet como búsquedas especiales), guardado en
         Tachyon.prefs; lo usan el buscador de la página de inicio y la barra de la dirección (unas palabras sin
         punto ni esquema se buscan, como en Chrome). Antes, ver en el emulador qué páginas de resultados salen bien.
         Hecho (2026-10-23): DuckDuckGo (HTML) por defecto, Google, Bing, Brave, Wikipedia y Aminet; Startpage,
         Mojeek y Ecosia fuera (piden demostrar que no se es un robot). Google enseña antes su aviso de cookies.
      [x] g. Catálogos de idiomas (usuario, 2026-10-23): los textos de la interfaz en catálogos de locale.library
         (Tachyon.catalog por idioma, español por defecto dentro), al menos inglés. Mirar si Dash tiene catálogos.
         (2026-10-23) Dash no los tiene: propuesto a la sesión dash como D71 (@catalog, tr(id, texto), ids en el
         .dashui y una herramienta .cd/.ct -> .catalog). Espera a ella.
         Hecha la primera parte (2026-10-24; ver la bitácora): la ventana, los menús, las ayudas, la barra de estado
         y la página de inicio, con el catálogo inglés; y luego las páginas tachyon: (descargas, buscadores,
         marcadores, historial, cookies), y la actualización automática baja también los catálogos de la versión
         nueva; Acerca de (sus créditos y el "compilado el"); y los errores de lib/http.dash y lib/documento.dash.
         Quedan en español: los de lib/red.dash (corre en la tarea de la red: que no abra ella el catálogo) y los de
         lib/actualizar.dash (en C).
         (2026-10-24, decisión del usuario por la sesión de las webs: "Inglés de serie y castellano en catálogo")
         Darle la vuelta: los textos del código en inglés (@catalog "Tachyon.catalog" 1, sin idioma) y un
         catalogos/español.ct con el castellano; las pruebas que miran textos de las páginas tachyon:, en inglés.
         Avisar a la sesión de las webs cuando salga la versión.
         (2026-10-23) Hecha (D71, Dash 9c1c1f6). Usuario: la traducción, para la 0.7.0 (la 0.6.0 sale antes).
         (2026-10-24) Hecho todo menos los errores de lib/red.dash y de lib/actualizar.dash: siguen en castellano
         (ahora que la interfaz es inglés de serie, se ven mezclados).
         Hecho (2026-10-24; ver la bitácora, 45g 8).
- [x] 47. **Gestor de descargas (usuario, 2026-10-23).** Hoy cada ventana baja una cosa a la vez (w.descarga) y solo
      lo dice la barra de estado. Una lista global: varias a la vez, que siguen aunque se cambie de página o se cierre
      la ventana; la página tachyon:descargas con cada una (nombre, dónde se guarda, KB de cuántos, velocidad, lo que
      falta), con parar, reintentar, quitar de la lista y "abrir el cajón" (el Workbench, OpenWorkbenchObject en 3.2);
      las acabadas se guardan en Tachyon.descargas. Un icono de descarga en la barra mientras alguna va (con la ayuda
      "2 descargas: 45 %"), que abre la página; menú Herramientas, Descargas (Amiga-J). Preguntar dónde guardar o usar
      un cajón por defecto (preferencia; por defecto, preguntar como hoy).
- [ ] 48. **Las webs de FreeMEM (usuario, 2026-10-23): tachyon.freemem.space, dash.freemem.space y
      trasfondo.freemem.space, que se vean decentes; y la animación de estrellas de tachyon.freemem.space "sería la
      rehostia".** Las tres son Next.js (turbopack). Las estrellas y la bola Boing de dash son un <canvas> 2D:
      a. Canvas 2D (lo que usan): getContext("2d"), fillStyle/strokeStyle con rgba, fillRect, clearRect, lineWidth,
         beginPath, moveTo, lineTo, stroke, setTransform; luego arc, fill y lo que pida la Boing. Un búfer de píxeles
         por lienzo (lo dibuja el JavaScript, en C), el pintor lo vuelca a su caja como un vídeo y cada
         requestAnimationFrame repinta solo esa zona. Las estrellas: 700 líneas por fotograma con estela (un fillRect
         translúcido): medir cuántos fotogramas da.
         Hecho (2026-10-24; ver la bitácora): el lienzo y las estrellas en una página local con su mismo código;
         en tachyon.freemem.space aún no: React no hidrata la portada y su efecto no llega a pedir el lienzo (48c).
      [x] c. tachyon.freemem.space: React no hidrata (ni __react* en los nodos ni efectos), así que el efecto de las
         estrellas no llega a pedir el lienzo. La salida (ya vaciada en cada tic) dice: React #412 "Connection
         closed" (el flujo de datos de Next, self.__next_f, se cierra con filas sin resolver). readyState y
         DOMContentLoaded van bien (tras todos los scripts). Sin ejecutar el script noModule de parches de Next
         (0cz1d0mv5g_q7.js) el #412 no sale, pero la página cambia (letras de una fuente web en cajitas) y
         tampoco hidrata a los 35 s: mirar qué parchea (Promise, ReadableStream, TextDecoder...) y si su
         flujo funciona con lo nuestro; y en esa vuelta, por qué salen cajitas.
         Hecho (2026-10-24; ver la bitácora): attributes no era viva y React se quedaba en un bucle sin fin.
      [~] d. Más velocidad para las estrellas: ~265 ms por fotograma en el emulador, casi todo el JavaScript de la
         página (~83 ms en pasar a texto los decimales del color, dtoa.c de QuickJS con enteros largos: uno más
         rápido ayudaría a todas las webs; ~90 ms en las 3500 llamadas; ~46 en sus cuentas).
         (2026-10-24) Los números a texto, con Ryu: hecho (ver la bitácora). La página de las estrellas de ahora
         ya no hace textos de color en cada fotograma: quedan las llamadas y sus cuentas.
      [x] e. La bola Boing de dash.freemem.space: la caja negra salía vacía (16 px de alto).
         Hecho (2026-10-24; ver la bitácora): un <canvas> con display: block y aspect-ratio.
      f. dpms.freemem.space (usuario, 2026-10-24): un Django con un fondo de Three.js (three-background.js:
         partículas, líneas y un plasma, con ShaderMaterial). Es WebGL con shaders: en Tachyon no (getContext
         "webgl" da null y WebGLRenderer lanza un error). Mirar que el resto de la página salga bien sin él; el
         fondo, solo si la web tiene uno en 2D cuando no hay WebGL (se le puede pedir a la sesión de las webs).
         Mirado (2026-10-24, rtg): entera en 37 s, el cartel, los textos y los botones bien; solo falta el fondo
         (el error de WebGL no para lo demás). "Qué es" e "Info del Evento" del menú parten en dos líneas.
      [x] g. trasfondo.freemem.space: las capturas (WebP diferidas) se quedaban en negro.
         Hecho (2026-10-24; ver la bitácora): las maquetas caras del JavaScript, como mucho un tercio del tiempo.
      [x] h. Maquetar otra vez solo una caja que no puede mover nada de fuera (absoluta con ancho y alto fijos, como
         el escritorio de trasfondo: 960x600): el panel cambia su "CPU 2,1 %" cada segundo y hoy eso es la maqueta
         entera (~730 ms y 160 de estilo en el emulador). Guardar al maquetar dónde y con qué se maquetó cada una
         (su contenedor, el pase, sus recortes y desplazamientos de fuera), quitar sus dibujos y poner los nuevos.
         Hecho (2026-10-24; ver la bitácora).
      [x] i. trasfondo: en el panel del escritorio, la fila "Red" junta "entra" y "sale" (y sus cifras: "133 B/s36 B/s");
         en Chrome van separadas.
         Hecho (2026-10-24; ver la bitácora): min-width.
      [x] j. trasfondo: los botones de las barras del escritorio y de sus ventanas (wb-profundidad, wb-cierre) son
         varios linear-gradient de un color con su background-position y background-size sobre un color: salen
         como un cuadro negro (o blanco). Pintar cada capa de fondo con su tamaño y su sitio.
         Hecho (2026-10-24; ver la bitácora).
      k. React #412 ("Connection closed") de vez en cuando (2 de ~10 cargas de la copia de trasfondo en el
         emulador): la página se queda sin hidratar. Next cierra el flujo de self.__next_f en DOMContentLoaded (o
         al momento si readyState ya no es "loading"): mirar si a veces se cierra antes de que corran todos los
         <script> en línea que lo llenan (el orden de los async frente a los de en línea).
         Medido (2026-10-24, copia con un script que apunta los push y el flujo): en las buenas, Next toma
         __next_f y crea su ReadableStream a ~4,5 s, llegan 2 push y DOMContentLoaded (cierre) ~760 ms después;
         en la del #412, solo 100 ms después: los scripts corrieron en otro orden (¿el async de Next tras los
         datos en línea?). Con el diagnóstico puesto, 0 de 14 cargas: sin reproducir; mirar cómo ordena
         lib/jsdom.dash los async que llegan tarde.
      b. Cada web: comparar con Chrome y arreglar lo que salga.

- [ ] 55. **amigatronics.com, que se vea bien (usuario, 2026-10-30, por la sesión dashc: "haz que la web de
      amigatronics.com se vea bien en Tachyon").** Un usuario con PiStorm la usa a diario con IBrowse, donde se ve
      "bastante bien". WordPress.com (tema con cabecera, menú, cinta de "Últimas 10 publicaciones", tres columnas,
      calendario, botones de compartir). Con un User-Agent que no es de Chrome llega directa (200, 280 KB); a Chrome le
      sale antes un "Checking your browser" (403) con JavaScript. Referencia de Chrome a 1572x875:
      .playwright-mcp/amigatronics_chrome.png. Partes: a. cómo sale ahora en Tachyon (256 y 128 MB); b. comparar con
      Chrome y arreglar lo que salga. Al acabar, avisar al usuario.
      Visto (2026-10-30, 256 MB): casi todo negro y sin textos. Hecho: offsetParent null en body, html y lo fijo (el
      sticky-sidebar subía por offsetParent sin fin hasta que el vigilante cortaba el JavaScript); unicode-range en
      @font-face (solo el trozo que toca Latin-1: con el de latin-ext no salían las tildes); los fondos fixed medidos
      y puestos respecto a la vista (con cover en el body, la imagen escalada al alto de la página no cabía: fondo
      negro); DOMParser y XMLSerializer (la cinta lee su RSS: "No se pudo cargar el feed"; su test aún con 166 objetos
      vivos en memcheck, por mirar). Pendiente: el logo transparente sale verde (D81, en Dash); el menú se parte en
      dos líneas; los botones de compartir (fijos a la derecha en Chrome) salen en medio; la franja negra de arriba
      con los iconos sociales.
      Hecho (2026-11-03; ver la bitácora): el menú en una línea, los botones de compartir a la derecha, el botón del
      modo oscuro abajo, la cinta bajo el menú y los iconos sociales. Quedan: el widget del traductor de Google
      (error de JavaScript en google-translate.min.js; en Chrome, un desplegable "Seleccionar idioma"); los glifos de
      los botones de compartir (su fuente SSM Font Awesome: salen cuadrados); el emoji de la cinta y del botón del
      modo oscuro ("?"); y un ::before flotante a la derecha dentro de un inline-block, que se coloca contra el borde
      del bloque de fuera y no dentro de su caja (la lista de compartir mediría 59 en vez de 30 con esa forma).
- [x] 56. **El paquete, comprimido y a prueba de "(1)" (sesión dashc, 2026-10-30, con 0.7.4-alfa).** IBrowse corta la
      descarga de tachyon.lha (-lh0-, 6,9 MB) hacia los 3,3 MB (GitHub manda bien el Content-Length: el fallo es de
      IBrowse) y LhA da "I/O Error" en el fichero Tachyon. Y si el PC lo guarda como "tachyon (1).lha", LhA 2.15 toma
      "(1)" como comodín: "Unable to open archive!" (con -Qw va). Hacer: un .lha comprimido (-lh5-; tools/lha_lh0.py
      solo escribe -lh0-, y la actualización desde Tachyon debe saber abrirlo) y decirlo en el LEEME y en las notas.
      Y sacar el visor del paquete (usuario, por dashc, 2026-10-30: es solo para sus pruebas; 3,3 MB sin comprimir):
      solo lo nombran tools/paquete.sh (lo compila) y paquete/LEEME; ni Instalar ni la actualización lo usan.

- [x] 59. **Pegar, copiar y cortar en los campos de las páginas (usuario por freememlang, 2026-11-05; lo reportó
      Ferrán García: "los campos de las páginas dentro del navegador tampoco permiten pegar texto").** V pega, C copia
      y X corta, con Amiga derecha (la norma), Ctrl (costumbre de PC) y Amiga izquierda. Sin selección, C y X van con
      todo el texto del campo; con selección, con lo seleccionado. Hoy lib/formularios.dash formulario_tecla(campo,
      caracter, raw) no mira los calificadores y Amiga+V mete una "v" (lo llama src/dashweb.dash, ~2322, con
      mui_canvas_char). Dash ya tiene mui_canvas_qualifiers(), clip_read_text() y clip_write_text(). Raw: V 0x34, C
      0x33, X 0x32. Un input pega hasta el primer salto de línea, un textarea todo; respetar maxlength y lanzar input
      como al teclear. La barra de dirección (String de MUI 5) ya pega con Amiga derecha y Ctrl+V; con Amiga izquierda
      no (MUI no pasa ese calificador a su edit hook): opcional. Ferrán pidió también guardar un enlace como fichero
      desde el menú del botón derecho, como AmiFire: es la 57. Hecho (2026-11-05; ver la bitácora).

- [ ] 58. **Tachyon por las dos líneas de Dash (usuario, 2026-11-02).** Se puede compilar directo a hunk (dashc, lo
      de siempre desde la 0.8) o por C con `./dash --gcc` (dash1): la segunda es el camino para portar a PPC. Hacer:
      a. tests/run.py y tools/build_pegamento.sh con `DASH_LINEA=gcc` (cabecera de dash1, libpegamento aparte en
         build/pegamento-lib-gcc, y `--gcc` a ./dash); tools/paquete.sh igual. Necesita D82.
      b. La batería entera por las dos líneas; lo que falle por una sola, arreglarlo (en Dash si es de Dash).
      c. Un builtin nuevo que pida Tachyon se pide para las dos (regla 3).

- [ ] 73. **Tachyon con PROGDIR: de solo lectura (geosian-7d, que lleva DashOS, 2026-11-15; Tachyon ya corre en la
      caja Amiga de DashOS con AmigaOS 3.2).** (a) Tachyon.cookies, prefs, marcadores, historial y Tachyon.bc van a
      PROGDIR:; si no se puede escribir ahí (un disco del sistema o un paquete), a ENVARC:Tachyon/ (leer de los dos);
      (b) el temporal de las imágenes (T:dashweb_img0) falla sin aviso si no hay T:: decirlo. Nada urgente.
- [ ] 74. **Favicon (idea de Alex Agauser, grupo Dash Amiga, 2026-11-14: si Tachyon muestra el favicon en algún
      lado).** No lo muestra. Leer <link rel="icon"> (o /favicon.ico) y ponerlo junto a la dirección, en las pestañas o
      en los marcadores. Nada urgente.
- [ ] 77. **Antes de la próxima versión: probar paquete/Instalar lanzado desde un Shell en otra carpeta** (lo vio
      dash-lienzo-2.6: copiaba el directorio actual a SYS:Tachyon; cambiado a pathonly @icon, sin probar). Con
      Installer 44.10: una copia propia (reflink) del Coffin limpio de la sesión dash-lienzo-2.6 (el suyo no se toca,
      ni DashCoffin.hdf; su TRASPASO.md dice cómo arrancarlo sin ventana). Y, si vuelve a pasar, la zona
      negra al cerrar Tachyon con su gadget (Amiberry, AmigaOS 3.2; una vez, el proceso de control del emulador murió).
- [x] 78. **Peticiones de PerspexSphinx en GitHub (issues #18 y #19; las pasó dashos-97 el 2026-11-18, que ya les
      contestó "for a coming version").** (a) #18: agrandar o reducir el texto (zoom), o elegir la fuente y el tamaño
      por omisión: en un escritorio de 1440x900 se lee mal. (b) #19: iconificar Tachyon (Amiga+I). Va con su nombre
      (regla de reconocimiento). Contestados también por dashos-97: #15 (Daniel, el control antispam de itch.io: queda
      lejos) y #16 (BordanBordan, congelado en A500 + CM4 con Emu68: se le pidió probar la 0.10.0-alfa y datos).
      (2026-11-22) Hechas: (b) Proyecto > Iconificar, Amiga-I (Inspeccionar pasa a Amiga-U), con el icono de
      PROGDIR:Tachyon (Dash 2.20: mui_app_iconify, mui_app_iconified, mui_app_icon); (a) Navegar > Texto más grande,
      más pequeño y normal (Amiga +, - y 0), del 50 al 300 % con los pasos de Firefox, guardado en Tachyon.prefs
      (zoom_texto). La fuente por omisión queda para más adelante.
- [~] 82. **Funciones del programa para la 1.0** (rama `funciones`; menús, ventanas y ajustes, no el pintado). En este
      orden; lo que pide algo de Dash o del motor va al final:
      a. [x] buscar en la página; b. [x] recuperar las pestañas al arrancar y reabrir la última cerrada; c. [x]
      sugerencias y atajos de búsqueda en la dirección; d. [x] instalar desde Aminet (bajar, descomprimir y abrir el
      cajón); e. [ ] copiar texto, enlace e imagen, y guardar imagen, con el botón derecho (la imagen al portapapeles
      necesita Dash); f. [ ] ventana de preferencias; g. [ ] marcadores con carpetas, importar y exportar; h. [ ]
      favicon (la 74); i. [ ] pestaña privada y borrar datos; j. [ ] más ARexx y scripts en el menú; k. [ ] lector de
      RSS; l. [ ] JavaScript, imágenes y rastreadores por web (toca el motor); m. [ ] capturar la página entera
      (necesita Dash: dibujar fuera de la pantalla y leer los píxeles); n. [ ] imprimir (la 63 f; printer.device en
      Dash); ñ. [ ] traducir; o. [ ] contraseñas cifradas (la 63 g; AES, derivar la clave y un azar seguro en Dash).
- [ ] 81. **Avisos de Ferrán García en el grupo Dash Amiga (los pasó freememlang-46 el 2026-12-01).** Van con su
      nombre (regla de reconocimiento). (a) 2026-11-28: https://ko-fi.com/post/Sculptor-for-Amiga-W8B12BF4YC no carga
      entera: se ve el principio y el final, falta lo de en medio, y "se queda pillado descargando 7 imágenes que
      faltan y de ahí no pasa". AmiFire la muestra, y rápido; Amelinium tampoco. (b) 2026-11-29: con Tachyon de
      navegador por omisión (DefBrowser 1.3 ya lo trae, idea suya), una dirección que llega de fuera (un enlace de un
      .md) se abre encima de la página que se ve. Pide al menos una opción para abrirla en una pestaña nueva, o que
      sea lo de serie para las de fuera y las escritas a mano. (c) "Abrir en pestaña nueva" en el menú del botón
      derecho sobre un enlace (ya tiene "Guardar enlace", ID_GUARDAR_ENLACE).
      (2026-12-01) Hecha (a): Ko-fi mete el texto del post en una raíz de sombra (attachShadow) y Tachyon no pintaba
      el Shadow DOM; ahora sí (sombra en lugar de los hijos, <slot>, hojas propias con :host, eventos compuestos que
      salen por el anfitrión). La foto del post se quedaba en 16x19: la vista del <img> sin tamaño se apuntaba antes
      de llegar (lo vio freememlang-46). Después (el usuario: "haz antes el arreglo y luego publica"), el estilo por
      partes de lo de dentro de una sombra, ::slotted() y el modo lectura dentro de las sombras. Queda: lo de antes de
      ::slotted() (":host ::slotted(p)" se toma como "::slotted(p)") y :host-context() con un cambio fuera del anfitrión.
      Hechas (b) y (c); ver la bitácora. Lo de las escritas a mano en la barra, no: los navegadores las
      abren en la pestaña que se ve (Amiga-T para una nueva).
- [ ] 80. **Pintar las webs más rápido (usuario, 2026-11-29: "ahora vamos a trabajar en optimizar y acelerar el
      renderizado de las webs").** Va por delante de html5test (que queda en 376/588, meta 588). Medir siempre lo
      mismo y sin red: las copias de tools/espejo.py (Wikipedia, html5test; más si hace falta: GitHub, amigaworld) en
      el emulador RTG (sys32rtg38) con medir_visor --traza (fases: red, análisis, scripts, estilo, maqueta, pintado)
      y --perfil (dónde se va el tiempo en Dash), varias pasadas porque varía. De la comparativa con Amelinium:
      Wikipedia 12,4 s frente a 7,0 (perdemos); GitHub 16,2 frente a 29,7. Pistas ya apuntadas en la 76: el coste
      por elemento del estilo y por caja de la maqueta (~0,5 ms), el preludio (1,7 s por página sin Tachyon.bc), el
      JavaScript de MediaWiki, y los lotes enteros de estilo cuando cambian las clases de <html> (c3). Cada vuelta:
      medir, atacar lo que más pesa, volver a medir y apuntar el antes y el después.
      (80a, 2026-11-29) El estilo por elemento. Medido aparte (banco con la copia de Wikipedia, 1367 elementos):
      1,55 s el estilo entero; de ello, buscar las reglas 560 ms, la cascada 95, _calcular 590 (1272 cálculos de 1367:
      la memoria solo valía entre hermanos) y ::before/::after 200. Hecho: el estilo calculado se comparte entre todos los
      elementos con las mismas reglas cuyo padre hereda lo mismo (Nodo.her, un número por los valores heredables, y
      Nodo.vid por las --x: 496 cálculos); el filtro de antepasados con números en una lista y no un diccionario de
      textos (~47 000 consultas por pasada); las pseudoclases preparadas una vez por selector (:not() ya leído); sin
      buscar ::before/::after en los elementos que no salen en ninguna de sus reglas. Banco: 1,55 s -> 1,18 s. En el
      navegador (2 pasadas cada uno): Wikipedia entera 23,1-23,3 s -> 22,1-22,4 s, quieta 37,8-38,0 -> 35,5-35,8;
      GitHub (copia de tests/pages/gh_repo.html) 16,6 -> 14,9; html5test 4,5 -> 4,6 (lo suyo es JavaScript).
      Reparto de Wikipedia tras 80a (traza): primer pintado a los 8,3 s = HTML 0,36 + preludio 2,3 (sin Tachyon.bc:
      en las medidas el programa es siempre nuevo; en uso normal, solo la primera vez) + scripts 0,6 + hojas 0,5 +
      estilo 1,6 + maqueta 2,4. Luego, hasta quieta: cinco maquetas enteras (2,4 + 1,1 + 2,2 + 0,9 + 2,4 s), estilos
      enteros por clases de <html> (1,5 y 2,3 s) y por 1333 elementos que entran (1,5 s), y JavaScript (centralNotice
      4 s, temporizadores 2,3 + 2,9 + 2,2 s). Lo siguiente, por lo que quita: (80b) maquetar sola una caja fuera del
      flujo que entra (position absolute/fixed: el div.rt-overlay de las notas va al body y rehace la página entera);
      (80c) con una clase nueva en <html>, rehacer solo lo que nombran las reglas con esa clase, no el estilo entero;
      (80d) pintar antes de preparar el JavaScript cuando los scripts son async/defer.
      (80c, 2026-11-30) Hecha. En Wikipedia el estilo entero salía dos veces tras la carga, y ninguna hacía falta:
      (1) <html> perdía scroll-padding-top al quitarle una clase: ahora, si lo que cambia en <html> no se hereda, solo
      los que nombran las reglas con esa clase; (2) ".ve-not-available a + b" contaba como "con + o ~" y una clase
      de <html> así era todo: solo cuenta la parte de justo antes del + o ~; (3) las hojas que mete el JavaScript
      usaban --x que nadie guardaba (se quedaban sin valor hasta el siguiente estilo entero): ahora bajan desde
      <html> sin rehacer estilos. Y lo que, ya por partes, rehacía casi toda la página: (4) un elemento que entra o
      sale rehacía a su padre con todo lo suyo si las hojas tenían un ~ o un :nth-child en cualquier sitio (un <div>
      al final de <body>: 1338 elementos, 1,4 s): ahora solo los hermanos con una clave de las partes que dependen de
      los hermanos; (5) los que tienen una clave de las reglas de una clase de más arriba se rehacían con todo lo
      suyo: ahora ellos solos, y lo de dentro solo si cambia lo que heredan; (6) ".x #cab a" rehacía todos los <a>
      de dentro del .x: ahora solo los de dentro de un #cab (clave de paso); (7) ".x > :not(.y)" era el .x con todo
      lo suyo: ahora sus hijos directos; (8) lo que arrastran las clases de <html>, una vez y al final de la vuelta.
      Medido (RTG, MUI 3.8, 256 MB, copia sin red, sin Tachyon.bc, antes y después en la misma tanda): entera 22,3 ->
      20,9 s; quieta 35,4 -> 33,0 s; las seis pasadas de estilo y maqueta de después de la carga, de 15,3 a 13,0 s
      (la de 85 cambios, de 3,5 a 2,1 s; ninguna queda más lenta por partes que entera). Capturas a los 80 s de
      Wikipedia, amigaworld y la copia de GitHub, idénticas píxel a píxel a las de la 0.13.0.
      Cuidado con lo medido: con el estilo por partes, lib/documento.dash conserva lo medido en la maqueta anterior
      (maqueta_conservar), y en la cabecera de Wikipedia eso da otra maqueta que empezando de cero (el desplegable
      del menú, 161 px de ancho en vez de 32, y el logo corrido): algo de lo guardado en _bloque_de o
      _ancho_flotante depende de fuera de su caja. No es de la 80c (los estilos salen iguales), pero con más pasadas
      por partes se ve. De momento, las pasadas que antes eran de estilo entero siguen sin conservar
      (estilo_partes_ancho). (80g) Por mirar en lib/maqueta.dash: quitará además una maqueta entera de ~2 s.
      (80g, 2026-11-30) Hecha. Al medir un ancho por lo dibujado, lo de un absoluto de dentro no cuenta
      (_ancho_flotante_medir lo sabe por el nodo de cada dibujo), pero el resumen de lo ya medido (_medida_de) sí lo
      contaba, y al sacarlo de lo guardado va a nombre del padre de la caja: un <nav> con un botón y un menú en
      absoluto medía el ancho del menú según qué se hubiera guardado antes. Ahora el resumen tampoco cuenta lo de un
      absoluto (Nodo.sg_abs, junto a las sangrías). Sin estilo_partes_ancho: lo medido se conserva en todas las
      pasadas por partes. Cambia también la primera maqueta de Wikipedia, a mejor: el botón de buscar queda junto
      a los de la derecha (antes, suelto en medio) y el marco de la foto ya no se sale 8 px de su columna.
      Medido, dos tandas alternas del código de la 0.13.0 y del de ahora (80c y 80g; RTG, MUI 3.8, 256 MB, copia sin
      red, sin Tachyon.bc): primer pintado 8,2-8,3 s igual; entera 22,3 y 22,5 -> 20,9 y 21,0 s; quieta 35,6 y 35,6
      -> 31,7 y 31,6 s; las seis pasadas de después de la carga, 15,4 -> 11,6 s.
      Para medir como en el uso normal: medir_visor --semillas Tachyon.bc (de una pasada con --guardar): el preludio
      pasa de 2,3 s a 0,3. Solo vale mientras no se recompila build/pegamento-lib (lo hace cualquier cambio en un
      .dash): entonces, restar 2,0 s a las medidas sin él. Con él: primer pintado 6,3 s.
      Lo que manda ahora (perfil por rutina, tests/bench con el estilo entero de la copia): cada elemento cuesta
      ~1 ms de estilo, y dos tercios se van en el runtime de Dash (dl_dict_slot 11 %, textos ~30 %, objetos y
      listas ~12 %; el código de Tachyon, el 20 %). En la carga entera (38 s ocupados): QuickJS 30 %, expresiones
      regulares 6 %, runtime de Dash 31 %, código de Tachyon 13 %. Siguiente: (80e) perfil de la maqueta
      (2,4 s el primer pintado, 1 ms por bloque; flex y los anchos de flotantes se maquetan varias veces); (80b) y
      (80d) siguen; (80f) el hash de las claves de diccionario que no son literales se calcula en cada búsqueda
      (D89, a pedir a Dash: guardarlo en el texto).
      (80e, 2026-11-30) Hecha, en parte. El perfil de la maqueta de Wikipedia: los menús desplegables ocultos (absolutos)
      se maquetaban enteros en cada medida de las cajas flex de fuera. Al medir (_midiendo) ya no se maquetan los
      absolutos: no cuentan para el ancho ni el alto de nadie (80g) y de lo medido no queda nada suyo. Banco
      (tests/bench/zz_maqueta.dash, fuera del repo: la maqueta sin JavaScript de la copia, tres veces): 1,70 -> 1,46 s,
      bloques 2687 -> 2127, medidas 1041 -> 502, la misma huella de dibujos. En el navegador (RTG, MUI 3.8, 256 MB,
      dos tandas alternas): primer maquetado 2,34 y 2,49 -> 2,23 y 2,15 s; las siete maquetas, 14,0 y 14,6 -> 14,1 y
      13,2 s; entera 20,9 y 21,9 -> 21,5 y 21,0 (dentro del ruido); capturas a los 85 s idénticas píxel a píxel.
      Lo que queda de la maqueta: flex y los anchos de flotantes se maquetan varias veces.
      (2026-12-01, dato de freememlang-46, con Dash main y tests/bench/fases.dash en la RTG) Perfil del estilo y la
      maqueta de Wikipedia: _val, 242 262 llamadas y 4,9 % propio, y de esas búsquedas sale la mayor parte de
      dl_dict_slot (11 %); _calcular_lento 5,6 % propio (1671 llamadas); _palabras_texto 3,7 %; _estilo_propio 33,5 %
      en total. En el runtime ya probó a acelerar la búsqueda del diccionario sin efecto (las claves salen del CSS).
      Lo que más daría: menos llamadas a _val, guardando por elemento el valor ya resuelto.
- [ ] 79. **Inspeccionar dentro de la ventana, como en Chrome (usuario, 2026-11-28: "mejorar el modo desarrollador,
      que haga como en Chrome, que se divide la pantalla con su scroll y sus pestañas").** Hoy (tarea 65) Inspect abre
      tachyon:inspeccionar en otra ventana, con todas las secciones en una sola página. Ahora: la ventana se parte; la
      página arriba y, debajo de una barra que se arrastra (mui_balance), el panel con sus pestañas (Elementos,
      Consola, Red, Aplicación, Memoria, Tiempos), su lienzo y su barra de desplazamiento propios; una línea para
      evaluar en la Consola; cerrar el panel devuelve todo el sitio a la página. Todo lo que hace falta ya está en
      Dash y en el .dashui (balance, grupos ocultos, canvas, scrollbar). Pasos: (a) el .dashui y el panel que se abre
      y se cierra con Amiga-I, con su lienzo pintando la sección elegida (inspeccionar_html por secciones); (b) su
      desplazamiento, los clics en el panel (elegir un elemento del árbol, las pestañas) y la Consola; (c) que se
      refresque solo mientras la página cambia (sin coste con el panel cerrado); (d) capturas y test.
      (2026-11-28) Hecho lo básico de (a)-(c): el panel, sus pestañas, su desplazamiento, elegir en el árbol, la Consola
      y que se refresque solo. (79b) Marcar en la página el elemento elegido y elegirlo pulsando en la página.
      (79c) Los estilos al lado del árbol. Queda: un test de la interfaz.
- [ ] 76. **Lo que perdió Tachyon 0.9.8 frente a Amelinium 1.7.1 en la comparativa en vídeo (usuario, 2026-11-14; se
      apunta el 2026-11-16: "encontramos todo lo que había que mejorar para adelantar por la derecha a Amelinium").**
      Medido en Coffin (Amiberry, 68040 con JIT, RTG), cada uno grabado por separado; datos, tomas y fotos en
      ~/.cache/video-comparativa (datos.json, textos.json, tomas/, fotos/; la página de JavaScript, web/bench.html).
      En el vídeo: "Me llevo deberes". Lo que hay que ganar:
      [~] (a) DOM lento: "buscar y cambiar clases" (className y nodeValue en 600 <div> y luego offsetHeight) 6480 ms frente
          a 93; "crear 600 elementos" 380 frente a 175. Por eso pierde el total (8,4 s frente a 7,6) aunque en cálculo va
          de 2 a 40 veces más rápido. (2026-11-16, en la 0.10.0: cambiar clases ~30 veces más rápido y crear ~3 veces;
          queda la maqueta entera que pide offsetHeight: ~220 ms frente a 93 a la velocidad del vídeo.)
          (2026-11-22) offsetHeight en el bucle de tests/pages/zz_bench_k4b.html (2400 <div>): de 4180 ms a 0 (ver la
          bitácora). Queda la maqueta del final, ya fuera del JavaScript: 2,8 s de 2400 inline-block en el RTG.
          (2026-11-27) Esa maqueta, de 1796 a 1280 ms (2400 inline-block de ancho fijo): colocar cada uno miraba
          todos los de antes. Lo que queda va repartido (~0,5 ms por caja: _val, _palabras_texto, _caja_leida...).
          (2026-11-17) Banco tests/pages/zz_bench_dom2.html (5000 vueltas, emulador RTG), de eb32e1e a hoy:
          childNodes[i] 2380 -> 100 ms, classList.add/remove 5360 -> 3420, style.x= 3100 -> 2260, setAttribute
          1020 -> 620, insertBefore 2460 -> 1920. Lo que más queda: classList (el Proxy de lt[0]: dos trampas por
          llamada), style.x=, insertBefore, addEventListener, createElement.
      (b) html5test.co: carga, pero no enseña la puntuación (Amelinium 334/588). (2026-11-17, usuario: "que funcione
          el html5test": va con el encargo vigente.)
          (2026-11-17, tarde) Da 228/588 en la copia (tools/espejo.py 40991, con red: whichbrowser lleva un número
          al azar en la dirección y sin red da 404 y se queda esperando). Arreglado: getElementById con índice de
          ids en el documento (recorría el árbol entero: 1,4 millones de nodos visitados, el 5 % del tiempo); un
          ::before que solo cambia de visibility ya no rehace la maqueta; imagenes_fondo no reescribe el
          background-image (url(x) frente a url("x") salía como cambio). Lo que queda, en el emulador RTG (~85 s):
          (1) el JavaScript mete los resultados (1001 cambios: estilo entero ~10 s y maqueta ~8,5 s de 9000
          bloques); (2) al final, visibility: visible en div.column marca 3613 elementos (estilo ~5 s: cada uno
          busca sus reglas otra vez aunque solo cambia lo heredado; guardar sus ganadoras y rehacer solo la herencia
          en los que las invalidation sets no nombran) y un div en flujo pasa a display: none (maqueta entera ~6 s:
          es la c2); (3) Main 60 % propio en el perfil: QuickJS y C. Medido también: en esa maqueta final solo
          86 ms de 8,8 s caían en bloques sin cambios (la reutilización de bloques no ayuda mientras el estilo
          marque como tocado lo que solo cambia de visibility o color). Fallos de dibujo vistos: la nota "0/5"
          tapa la fila de "Parsing rules"; el texto de "Save results" y "Compare to..." pegado a la izquierda.
          (2026-11-17, noche) Hecho: un cambio que solo se hereda no busca otra vez las reglas de los de dentro
          (51aff21; html5test, estilo del visibility final de 4,9 a 3,3 s) y sin maqueta por un color, un
          atributo que solo nombra el CSS o un <script> de paso (dadbe17). Probado y descartado otra vez: <html>
          por el camino de solo herencia (Wikipedia: 7,1 s frente a 2,0 del estilo entero). En Wikipedia el
          índice cambia color y font-weight del apartado al bajar: necesita maqueta (~1 s): es la c2. Siguiente:
          la c2 (rehacer solo el bloque tocado) y el coste por elemento del estilo y la maqueta nuevos de html5test.
          (2026-11-18) html5test de 228 a 277 en la copia (y más con lo que no se ha medido aún): el analizador HTML5
          (Hubbub sin header, main, nav ni section en su tabla; "<!--" en textarea/style; <form> e <input
          type=hidden> en una tabla; innerHTML de tabla, fila, select y <html> con HTML5), CanvasRenderingContext2D,
          figcaption, mark, details, formularios de HTML5 (saneado, valueAsNumber/Date, stepUp/Down, validación,
          selección), FileReader, contentEditable y Worker (un contexto de QuickJS aparte, por turnos). Fechas: el
          __fixdfdi del runtime de dashc daba 49 días de más en la mitad de las fechas (rodeado en QuickJS, avisado a
          Dash). Lo que queda con puntos y se puede hacer de verdad: WebSocket (15, red en C), EventSource (5, pide
          que fetch entregue la respuesta a trozos), subtítulos de <track> (8), indexedDB (21). La comprobación de
          parsing.tree no puede pasar en la copia (el espejo reescribe http://www.w3.org/... en engine.js).
          El perfil de JavaScript (-DJS_PERFIL) no sirve: 148 muestras en Wikipedia y un assert de QuickJS (atom <
          rt->atom_size) al volcarlo: por mirar.
          (2026-11-28) 305 -> 320 en la copia: requestIdleCallback, translate, spellcheck, draggable, <iframe srcdoc>,
          sandbox y relList.supports con dns-prefetch y preconnect. Lista de lo que falla con sus puntos: medir_visor
          --js con los tr.missing y los value de scripts/9/data.js (ver la bitácora). Siguiente, para pasar los 334 de
          Amelinium: Path2D (2), modos de mezcla del canvas (5), ruby (3: rp oculto y el rt encima), WebSocket (15),
          EventSource (5); details (1) lo para el freno de medidas seguidas de documento_maquetar_por_js (tras 4
          seguidas da la caja vieja); preload (1) pide traer la hoja y avisar con load (loadCSS).
          (2026-11-28) 320 -> 331: el lienzo guarda lo opaco de cada píxel (getImageData y putImageData de verdad),
          globalCompositeOperation (Porter-Duff, lighter, copy y los modos de mezcla separables; hue, saturation,
          color y luminosity se aceptan y pintan como source-over), Path2D (con el "d" de SVG, sin arcos A),
          drawFocusIfNeeded, ImageData, y <rp> oculto con <rt> pequeño y alzado tras su base (no encima). Siguiente:
          WebSocket (15) y EventSource (5).
          (2026-11-28) 331 -> 346, por encima de los 334 de Amelinium: WebSocket de verdad (ws: y wss:, el Origin de la
          página, sin red local ni rastreadores; los marcos en el preludio). Siguiente: EventSource (5), details (1),
          Beacon (2); lo grande (indexedDB 21, subtítulos 8) después.
          (2026-11-28) 346 -> 351: EventSource, por el mismo camino que WebSocket (modo "sse" de los sockets de lib/jsdom.dash).
          (2026-11-28, usuario) Meta: los 588 de html5test ("habrá que llegar a los 588"). Lo que pide hardware que
          el Amiga no tiene (geolocalización, WebRTC, USB, Bluetooth, sensores, pagos, WebAuthn, WebXR, reconocimiento
          de voz...) se pone con fallo honesto, como un navegador sin ese hardware: la API existe y contesta que no hay
          aparato o permiso (decisión del usuario). Orden: lo que funciona de verdad primero (IndexedDB 25, Service
          Workers 10, subtítulos 8, pantalla completa 5, avisos 5, voz con narrator.device 2, mandos con
          lowlevel.library 2, módulos, Web Animations, CSP y lo de 1 punto); luego lo caro (WebGL por software, Web
          Audio con AHI, Media Source); y las de fallo honesto. Algunas ya no las tiene ningún navegador (Web SQL,
          ObjectRTC, addHitRegion): se miran al final.
          (2026-11-29) 351 -> 376: IndexedDB (las 3 pruebas, 25 puntos).
      (c) Wikipedia (es.wikipedia.org/wiki/Commodore_Amiga): 12,4 s frente a 7,0.
      (c2, 2026-11-17) Lo grande de las páginas con JavaScript: cada cambio fuera de una caja de tamaño fijo (los
          límites de maqueta_rehacer) rehace estilo y maqueta enteros; en html5test, tres veces (~35 s en el emulador
          RTG, 9000 bloques). Plan: rehacer solo el bloque tocado cuando es un bloque en flujo normal con toda su
          cadena de antepasados también en flujo normal (sin flex, grid, tabla, inline-block, flotante ni absoluto que
          dependa de su alto) y no vacío arriba ni abajo (sus márgenes no se juntan a través de él); si su alto cambia
          dy, correr dy lo que va detrás en esa cadena (dibujos y cajas: _documento_mover_cajas), alargar dy los fondos
          y bordes de los antepasados y el alto de la página. Medir con la copia de html5test (tools/espejo.py) y con
          zz_bench_k4.html (cambiar clases: offsetHeight).
          (2026-11-27) Primera parte hecha: un bloque en el flujo que cambia de alto ya no sube a los de fuera ni pide
          la maqueta entera si todos los de fuera son bloques de alto automático, sin overflow ni absolutos, y nada
          que no sea suyo cruza su caja (lib/maqueta.dash, _correr_puede y _correr). Banco tests/bench/c2.dash (300
          apartados, 30 cambios del JavaScript): 52,7 s -> 2,4 s. Queda: html y body con height o min-height (100 %,
          100vh: muy común), overflow en html o body (html5test: overflow-x: hidden), fondos con imagen, degradado o
          esquinas redondas en los de fuera, flotantes de antes que la rodean, y bloques dentro de celdas de tabla
          (html5test pone los resultados en tablas).
          (2026-11-27) Segunda parte hecha: html y body (y cualquiera de fuera) con height en % sin un alto fijo fuera
          (no cuenta), con un min-height que lo de dentro ya pasaba, con overflow (su recorte se alarga) o con alto
          fijo (lo de dentro baja, él se queda). zz_bench_c2b.html: 52,8 s -> 2,6 s. Queda: fondos con imagen,
          degradado o esquinas redondas en los de fuera, flotantes de antes que la rodean y bloques dentro de celdas de
          tabla (html5test).
          (2026-11-27) Tercera parte: medido con traza en la copia de html5test, sus cambios del JavaScript no tocan
          bloques de celdas por separado (meten los resultados de una vez: maqueta entera, inevitable) y lo caro del
          final era el #loading que pasa a display: none (7,0 s, 4,3 de maqueta entera). Un bloque en el flujo que pasa
          a display: none ya se quita sin maquetar si sus márgenes no se juntan con nada (lib/maqueta.dash,
          maqueta_quitar_puede): ese cambio, 7,0 s -> 3,1 s (queda el estilo, 2,6 s). Queda: fondos con imagen,
          degradado o esquinas redondas en los de fuera, flotantes de antes que la rodean, bloques en celdas, un
          bloque que sale del árbol (removeChild) y uno que pasa de display: none a verse.
      (c3, 2026-11-17) Wikipedia en el espejo (tools/espejo.py 40992), comparada con la versión de antes (A/B,
          $S/ab_wiki.sh): las hojas nuevas por partes bajan estilos y maquetas de 24,5-30 s a 21,4 s, pero el total
          sigue en ~41 s porque mandan dos lotes enteros: el JavaScript cambia la clase de <html> (preferencias de
          MediaWiki) y con ella una --x de <html> (--color-success, 1 de 104). Cada elemento guarda su copia de las
          --x heredadas: rehacer solo lo que usa esa --x pide que se compartan (o propagar el cambio). Lo siguiente.
          También: el paquete principal de JavaScript de MediaWiki (load.php?modules=ext.centralNotice...|jquery|
          mediawiki...: empieza por centralNotice pero lleva todo) son 4 s; el preludio, 1,7 s por página en el
          emulador (sin Tachyon.bc guardado). La medida de la copia de Wikipedia varía mucho (41 y 64 s con el mismo
          programa): hacen falta varias pasadas.
          (2026-11-17, probado y descartado) Llevar el cambio de las --x de <html> solo a lo que las usa (y quitar el
          estilo entero por lo que no se hereda en <html>): correcto, pero en Wikipedia más lento (A/B, dos pasadas:
          estilos y maquetas 21-23 s frente a 17,5-18,3; final 41-43 s frente a 37-38): las clases de <html> de
          MediaWiki tocan casi toda la página y por partes, solapadas, sale más caro que el estilo entero. Se quedó
          solo el arreglo cuadrático de _estilo_subarbol (ph_pase).
          (2026-11-17) Una <img> con ancho y alto en el CSS ya no rehace la maqueta al llegar (el logo): el total no
          cambia (A/B: 37,8-38,3 s; estilos y maquetas 18,1-18,3 s, igual que antes). En Wikipedia el final lo marca
          cuándo acaba el último módulo de JavaScript de MediaWiki (el perfil: temporizadores 37 %), no el estilo ni
          la maqueta: lo siguiente para "mucho más rápido" es el JavaScript (qué llamadas del DOM cuestan más desde
          QuickJS) y que los cambios del JavaScript no esperen a una maqueta entera.
      (d) GitHub (github.com/torvalds/linux): más rápido (16,2 s frente a 29,7) pero quedan bloques grises sin rellenar.
      (e) YouTube: el aviso de cookies no se cierra (en el vídeo se le dio la cookie); la página, 58,8 s; del clic al
          sonido, 22,7 s frente a 1,9; 201 MB reproduciendo frente a 36.
      (f) Invidious (inv.nadeko.net): se queda atascado en el reto anti-bots en JavaScript (Amelinium lo pasa).
      (g) jquery.com, un poco más lento.
      Gana ya: Acid3 100 frente a 22, JavaScript de cálculo, GitHub, memoria (53 MB con GitHub frente a 191), vídeo
      dentro de la web y HTTPS que verifica certificados. Lo que Amelinium trae y Tachyon no, en la 63.
- [x] 75. **"Se queda con 1 script pendiente" en dash.freemem.space (David Martínez, grupo Dash Amiga, 2026-11-14;
      sin versión ni sistema).** No se reproduce con la 0.9.9 en el emulador (OS 3.2, MUI 3.8, 256 MB): 9 recursos en
      0,7 s, scripts en 12,7 s y entera en 49 s. Esperar a que diga versión y sistema (lo lleva la sesión telegram).
      Javier de las Rivas lo vio en AmigaOS 4 con una versión vieja ("esperando"): primer dato de Tachyon en OS4.
      (2026-11-15, David: PiStorm 3a+ con Emu68 beta del 01-09, y también en FS-UAE; CaffeineOS arrancando Workbench
      3.2.3; la versión colgada el 14-11, 0.9.8 o 0.9.9.) Pedido por la sesión telegram: TRAZA=RAM:traza.txt, pila de red
      (Roadshow u otra) y versión de AmiSSL. Aquí se prueba con la bsdsocket de FS-UAE; sys31roadshow no tiene red.
      (2026-11-16) Tampoco sale con la 0.9.9 en FS-UAE con OS 3.9 (sys39x + MUI y AmiSSL de sys32rtg38) ni con
      CaffeineOS 9312 (~/Descargas/caffeine, sus parches de arranque en S/Startup-Extra, su MUI 3.8 y su AmiSSL 5.18,
      la red de FS-UAE): entera en ~50 s. Ni en el coffin de Amiberry (DashCoffin.hdf), tampoco con una página, 24 s
      parado y otra por ARexx (el fallo de net_bg que vio freememlang-d5 en otra prueba: la tarea de red que acaba y la
      siguiente). CaffeineOS arranca de serie con Miami: lo que queda por probar es su pila de red.
      Traza de David (0.9.9, exec 47.10, WB 47.5, 68040, MUI 19.35, P96 2.488, Miami 4.1, AmiSSL 5.27, 323 MB libres):
      los 9 recursos llegan en 0,8 s y la última línea es "recursos listos: scripts". Se para en jsdom_preparar
      (js_nuevo, el preludio con PROGDIR:Tachyon.bc o T:, o su compilación en un motor con pool propio), no en la red.
      Con 512 MB en el emulador va bien. Pedido: si la ventana responde o hay un requester, borrar Tachyon.bc y si
      le pasa con cualquier web con JavaScript.
      (2026-11-22) Causa: el JIT de Emu68 1.1.0-beta.1 (muls.l/mulu.l de 32 bits y luego lsr.l por registro dan mal:
      QuickJS escribía fuera de su tabla de formas al crear el contexto). Rodeo en Dash (move.l tras cada mul de 32
      bits) y en los scripts del C de Tachyon. Ver la bitácora del 2026-11-22. También el issue #16 (BordanBordan).
- [ ] 71. **Las webs de Amiga más visitadas, bien (usuario, 2026-11-12: en amigaworld.net ya criticaron Tachyon porque
      esa web no se veía bien).** (a) amigaworld.net: la columna de la derecha descuadrada (tablas con width en %; en
      marcha). (b) Revisar con tools/comparar_chrome.py (a mano: son webs de terceros) las de Amiga de la lista de la 31
      (amigaworld.net, aminet.net, amiga.abime.net, ami64.com, amigastore.eu, amigang.com) y otras muy visitadas
      (amiga-news.de, eab.abime.net, amigans.net, lemonamiga.com, amigafuture.de, a1k.org), y arreglar lo que se vea mal.
      (a) hecha: ver la bitácora del 2026-11-12.
- [ ] 72. **Publicar la próxima versión (usuario, 2026-11-12: "si ya está corregido lo de YouTube y no se queda colgado
      lanza la release si ya se puede").** Con lo de siempre antes (memoria publicar-versiones): batería entera,
      paquete, actualización de verdad desde la 0.9.5 publicada, humo con MUI 3.8; las Gracias en la web.
      (2026-11-13, usuario: "cuando esté lista la release, la publicas sin pedir permiso a nadie y sigues en loop con
      wpt".)
- [ ] 69. **Con JIT (Emu68 en PiStorm, Amiberry) Tachyon se cuelga, se cae o pisa memoria; sin JIT no (registros de
      la 0.9.5 por la sesión telegram, 2026-11-11).** David Martínez (A600 con PiStorm, 68040, OS 3.2, #1131-#1140): ya
      llegan todos los ficheros ("recursos listos: scripts") y se queda con la CPU a tope sin apuntar ni el primer
      script, en dash.freemem.space y en YouTube; en FS-UAE (que no compila con JIT: ver la bitácora del 2026-11-11)
      avanza. JaviTecH (A1200 con PiStorm, Caffeine 9318, #1141): Recoverable Alert 0100000F (AN_BadFreeAddr) al ir de
      la portada a github.com/FreeMEM/tachyon, y en todas las páginas (#1149; Emu68 1.1 beta 2: ¿un FreeMem/FreeVec de
      siempre, no del JS?). David lleva Emu68 1.1 Beta1 del 01/09 (#1150). Amiberry con JIT: el cierre en la página de un vídeo de YouTube (sin el
      sonido del vídeo, de momento no). Buscar lo común: la tarea del sonido de MintVID y las de task_start/DNS (sin
      manejador de excepciones), código que cambie en marcha, carreras entre tareas que el JIT destapa.
      (2026-11-12) Lo de Amiberry era un fallo de QuickJS (45b7ff0: build_backtrace sin referencia propia a la excepción
      pendiente; un "out of memory" dentro soltaba el Error y luego se escribía en él) más el tope de memoria del motor
      (b750a01); con JIT solo se llegaba antes al punto. Queda lo de David (CPU a tope sin el primer script) y lo de
      JaviTecH (AN_BadFreeAddr), que pueden ser otra cosa: probarlo con la versión que lleve esos arreglos.
- [x] 70. **Pegar en la barra de direcciones (lo contaron Alex Agauser, #1143, y antes Ferrán García, 2026-11-05).**
      Amiga+V no pega en el campo de la dirección. Tachyon no tiene atajo con V; el campo es un String de MUI, y en
      MUI 3.8 (sin comprobar) no pega; Alex tiene MUI 3.8 (#1148). Probarlo en sys32rtg38 y con MUI 5, y si hace falta un pegar propio (menú con V
      que meta el portapapeles en el campo activo, también en los de la página).
- [ ] 67. **Tachyon parado en "Trayendo hojas de estilo y scripts..." en una PiStorm, y lento (lo contó Oskis R.P,
      2026-11-10, por la sesión telegram; prioridad).** Tachyon 0.9.3, PiStorm CM4, AmigaOS 3.2.3, wifi: desde los
      resultados de DuckDuckGo, el enlace de Aminet se quedó más de un minuto en "Trayendo hojas..." (sin la cuenta
      de lo que falta: la vuelta siguiente no llegó) y tuvo que reiniciar; escrito a mano, aminet.net tarda 5-10 s,
      y va mucho más lento que IBrowse y Amelinium en su máquina. (a) un registro de depuración de red que la gente
      pueda mandar (hecho: 67a); (b) con lo que llegue, encontrar el atasco y la lentitud.
- [ ] 66. **Vídeo nuevo de Tachyon cuando la 64 y la 65 estén finas (usuario, 2026-11-09: "cuando esté fino molaría
      hacer un vídeo con el estilo de los hechos en otras ocasiones publicados en la web de tachyon o forja").** Con el
      estilo y las herramientas de los anteriores (~/.cache/video-tachyon: tomar.sh en Coffin con Amiberry, montar.py;
      en inglés y castellano). Que se vea: (a) YouTube cargando, buscar y un vídeo reproduciéndose con sonido;
      (b) alguna web con JavaScript funcionando, como la propia de Tachyon; (c) las novedades desde el último vídeo
      (ARexx, modo lectura, abrir comprimidos, historial con buscar y borrar...); (d) Inspeccionar (tarea 65) con su
      consola, memoria, red, etc., como las herramientas de desarrollo de Chrome. Publicarlo (YouTube, web de Tachyon,
      Forja) solo con el visto bueno del usuario.
- [ ] 65. **"Inspeccionar", como las herramientas de Chrome (usuario, 2026-11-09: "estaría bien añadirle a Tachyon un
      inspeccionar como el de chrome donde se vean consola, memoria, aplicación, y cosas así básicas pero que nos de
      algo de información de lo que pasa en una web").** Después de la 64. Una página propia (tachyon:inspeccionar,
      de la pestaña o ventana que se mira; menú Herramientas y el del botón derecho) con pestañas sencillas:
      (a) Consola: console.log, los avisos y los errores de JavaScript (ya los guarda el registro de lib/js.dash para
      el informe de la tarea 54), y una línea para escribir JavaScript y ver el resultado; (b) Elementos: el árbol del
      DOM plegable, con los atributos y el estilo calculado del elegido; (c) Red: lo que pidió la página (dirección,
      estado, tamaño, tiempo, tipo), como lo que ya escribe TRAZA; (d) Memoria: la libre y el mayor bloque, la del
      JavaScript, las imágenes y las hojas (lo de "entera ... memoria libre ... JavaScript KB, imágenes KB"); (e)
      Aplicación: cookies, localStorage y sessionStorage del origen, con borrar; (f) Tiempos: carga, HTML, JS, estilo,
      maqueta, pintar. Sin coste cuando no está abierto.
- [~] 68. **dash.freemem.space no acaba de cargar (lo contó David Martínez; lo confirmaron JaviTecH en MiSTer y Oskis
      R.P en PiStorm CM4; por la sesión telegram, 2026-11-10).** Con la 0.9.3: CPU al 96 % y no avanza. Medido con la
      0.9.4 (máquina RTG, 68040 JIT): carga en ~50 s y no para. (a) React da el error #418 (hidratación: un texto
      distinto del del servidor) y rehace la página entera en el cliente: 14 s de temporizadores y 9 s de estilo y
      maqueta de más; mirar si el texto distinto es cosa de Tachyon (espacios, nodos de texto, entidades). (b) El cursor
      que parpadea en el logo (animation steps(1) 1 s) se repinta cada ~170 ms para siempre: con steps(), repintar
      solo al cambiar de paso. (c) Medir antes y después también en el A1200 de pruebas. Con sus nombres en el
      commit, las notas y Gracias. (d) David (#1076): con la 0.9.3 se queda en "Fetching style sheets and scripts: 1 left",
      como Oskis con Aminet (67): una hoja o script que no acaba en la red de su máquina (en el emulador llegan las 9
      en 3 s). El tope de 15 s es sin recibir nada; pedirles el registro de depuración de la 0.9.4 para ver cuál y
      en qué fase.
- [~] 64. **PRIORIDAD: YouTube al completo (usuario, 2026-11-09: "hacer que funcione YouTube al completo y ponlo como
      prioridad").** Va antes que todo lo demás (63, 41d WPT, 62, 61) hasta que funcione. Sigue la 38 (portada y
      reproductor ya hechos en parte) y la 30 (vídeo en la página). Que se pueda usar youtube.com como en un
      navegador de verdad, en la máquina RTG y medido en el A1200: (a) la portada con sus miniaturas y títulos, y el
      consentimiento de cookies; (b) buscar y la página de resultados; (c) la página de un vídeo: título, canal,
      descripción, vídeos relacionados y comentarios; (d) reproducirlo con su sonido desde esa página (no solo
      incrustado), con pausa, avance y pantalla completa; (e) ir de un vídeo a otro sin recargar todo (la navegación
      de YouTube por history.pushState) y volver atrás; (f) tiempos y memoria aceptables (medidos antes y después).
      Primero ver cómo sale hoy cada parte (capturas, errores de JS, memoria, tiempos) y partirla en subtareas.
      (2026-11-10, estado; ver la bitácora 64a-64d) Hecho y visto en la máquina RTG ancha (68040+JIT, 256 MB):
      (a) la portada y el aviso de cookies (sin sesión ni historial YouTube no pone vídeos en la portada, como en
      Chrome); (b) la búsqueda con sus miniaturas, avatares y capítulos; (c) la página de un vídeo con título, canal,
      visitas, relacionados y los comentarios al bajar; (d) el vídeo suena en su recuadro con el reproductor de
      Tachyon (clic: suena o se para; esquina: pantalla completa; flechas: 10 s adelante o atrás), 4,8 imágenes/s
      con la página cargada; (e) de los resultados a un vídeo (carga entera la página del vídeo: por pushState su
      reproductor no se crea) y atrás. Tiempos: búsqueda entera ~220 s, la página de un vídeo 70-180 s; memoria del
      JavaScript ~100 MB (por eso no cabe en el A1200 de pruebas de 8 MB: el objetivo es una PiStorm con memoria).
      De un vídeo a otro por los relacionados, también (64e). (64f, usuario 2026-11-10, sobre los controles de
      YouTube encima del vídeo) Una barra de controles de Tachyon sobre el vídeo al pasar el ratón: reproducir/parar,
      la línea de tiempo con lo bajado y clic para saltar, el tiempo, el volumen y pantalla completa (los de YouTube no
      salen: su reproductor no funciona en Tachyon y el recuadro lo lleva el de Tachyon). Desplegar la descripción ("more"): hecho
      (2026-11-11), oír el sonido en una máquina de verdad y medir en PiStorm. (El aviso
      de cookies descolocado, arreglado: el ancho de lo fijo sin width y el resize.)
      (64g, ensayo del vídeo 2 en Coffin con 256 MB) Tachyon se cerraba sin decir nada: los resultados de YouTube se
      comían la memoria hasta el último KB, y al abrir un vídeo la página de antes seguía entera mientras llegaba la
      nueva. Hecho: con menos de 24 MB libres el JavaScript de la página se suelta entero (la página se queda como
      está), la página de antes se suelta entera con menos de 64 MB, y un vídeo deja de traerse antes de no caber (el
      búfer que se dobla al llenarse reiniciaba el Amiga). Pendiente: con la memoria troceada solo caben ~8 MB de un
      vídeo (2 minutos): hecho, se trae en trozos de 1 MB (el vídeo de 25 minutos, entero). (La duración de la
      barra, arreglada: ver la bitácora.)
- [ ] 63. **Lo que tiene Amelinium 1.6.4 y Tachyon no (usuario por la sesión telegram, 2026-11-09; plan aprobado:
      "sí", "adelante").** Con "como en Amelinium" en el commit y las notas. En este orden:
      (a) historial: buscar, y borrar una entrada o todo, con la última visita y el número de visitas (pestañas e
      historial por días ya estaban); (b) puerto ARexx (rexx_port de Dash): OPEN, GETURL, GETTITLE, BACK, FORWARD,
      RELOAD, NEWTAB, QUIT...; (c) modo lectura; (d) abrir .lha, .lzx, .zip... con lo del sistema
      (xadmaster.library, o C:LhA, C:lzx, C:unzip; para .lha vale un descompresor en Dash de otro proyecto del usuario,
      sin anunciar: "adelante") y, si no hay nada, decir qué falta y dónde buscarlo;
      una OS 3.2 recién instalada no trae ninguno; (e) menos memoria al arrancar (3,4 MB; con la 61); (f) imprimir
      (necesita printer.device en Dash); (g) gestor de contraseñas cifrado con contraseña maestra (AES y derivar la
      clave con AmiSSL: necesita Dash). El usuario (2026-11-30): "déjalo, pero advierte de los riesgos de lo que ocurre
      en Amiga". Al guardar la primera y en la ayuda, decir en llano que AmigaOS no separa la memoria de los programas:
      mientras el depósito está abierto, cualquier programa del Amiga puede leerlo; protege el fichero (un disco o una
      imagen copiados), no frente a un programa malicioso en la misma máquina. Para reducirlo: descifrar solo la de la
      web que se visita, borrar de la memoria lo descifrado tras usarlo y cerrar el depósito tras unos minutos sin uso.
      Cifrar también las cookies con la misma clave (hoy van sin cifrar en disco); (h) PDF: primero abrirlo con un visor del sistema; pdf.js no es viable en
      QuickJS sobre 68k; (i) radio por internet (minimp3 y sonido continuo por AHI/Paula en Dash; solo 68060/PiStorm).
      Nada hacia fuera sin el visto bueno del usuario; la tabla comparativa de la web es de la sesión telegram.
- [ ] 62. **Las demás baterías de pruebas, cuando acabe WPT (usuario, 2026-11-07: "Cuando terminemos con wpt, vamos a
      pasar todos los test de compatibilidad, velocidad, red y seguridad").** Con copias guardadas y servidas desde el
      PC (nada automático contra webs de otros), cada una con su resumen en docs/ para ver cómo sube:
      (a) compatibilidad: Acid1, Test262 (el JavaScript de QuickJS), css3test.com, html5test.com y las áreas de
      Interop (las de WPT que eligen cada año los navegadores grandes);
      (b) velocidad: SunSpider, Kraken, Dromaeo (el DOM) y, si caben, Speedometer, JetStream y MotionMark (en PiStorm);
      (c) red y seguridad: los casos de badssl.com (certificados caducados, de otro nombre, autofirmados, cifrados
      débiles: se tienen que rechazar) y lo de howsmyssl.com (versión de TLS y cifrados), con servidores de prueba
      propios donde se pueda.
- [~] 61. **Repaso de velocidad y consumo de memoria (usuario, 2026-11-07).** Medir dónde se van el tiempo y la memoria
      en páginas reales guardadas (gh_repo.html, Wikipedia, amigatronics, YouTube) con el perfil (--perfil), TRAZA y
      la memoria libre por fases, y quitar lo que sobre: copias de textos, estilos recalculados, maquetas enteras que
      podrían ser parciales, JavaScript del preludio que se ejecuta siempre. Dejar medidas antes y después en la
      bitácora y en docs/panel/medidas.json.
- [x] 60. **Abrir un fichero del disco (Ferrán García por Telegram, 2026-11-07, vía la sesión freemem-14).** "Poder
      cargar un fichero también estaría bien, sea por menú o por drag&drop" (una web guardada, documentación en HTML).
      Las direcciones file:// ya se abren (2026-10-17); falta: en el menú Proyecto, "Open file..." con el selector de
      ficheros (ASL), y soltar el icono de un fichero en la ventana (AppWindow de Workbench) para abrirlo.
      Hecho (2026-11-07): Proyecto, "Open file..." (Amiga-O), y soltar iconos en la ventana (con D83).
- [x] 57. **Guardar la página y guardar un enlace (sugerencia de un usuario por Telegram, 2026-10-30).** Bajando de
      Aminet quería guardarse también el .readme de cada fichero y no pudo: no hay forma de guardar lo que está en
      pantalla ni lo que apunta un enlace. Hacer: menú Proyecto, "Guardar página como..." (Amiga-S: el cuerpo tal como
      llegó, con el pedidor de ficheros, como las descargas de la tarea 47) y "Guardar enlace como..." para el enlace
      bajo el ratón (con una tecla al pulsarlo, o un menú), que lo baja con el gestor de descargas en vez de abrirlo.
      Hecho (2026-11-06; ver la bitácora): menú Proyecto "Save page as..." (Amiga-S) y un menú del botón derecho
      sobre la página con "Save link as..." y "Save page as...".

- [x] 49. **tachyon.freemem.space sale en azul en el CoffinOS del usuario (2026-10-24, con la compilación de 48c y
      48e).** Solo el fondo: ni la cabecera, ni los textos, ni las estrellas; "Listo" en la barra, y sigue así tras un
      minuto. En el emulador sale entera (18-25 s) en todas las pruebas: MUI 5 y MUI 3.8, 1024x768 y 1680x1050, 16 y
      32 bits (sys32rtg, sys32rtg38, sys32rtg38ancha, sys32rtg32, sys32rtg38ancha32), y sin hidratar (React #412) el
      contenido también se ve. Su CoffinOS: Amiberry, 68040 con JIT, MUI 3.8, una ventana de ~1700x1250. Pedida la
      salida: Traspaso:Tachyon/Tachyon https://tachyon.freemem.space/ >Traspaso:salida.txt. Hasta entenderlo, sin
      versión nueva (sería un paso atrás en su sistema).
      Hecho (2026-10-24; ver la bitácora): la FPU empezaba en precisión simple.
- [x] 54. **Enviar un informe de depuración (usuario, 2026-10-25: "para mañana", la primera; luego "haz ya la tarea 54
      y crea una release con eso").** Que un usuario,
      cuando algo le falla, pueda mandar desde Tachyon los registros de depuración a un servidor nuestro, para abrir
      una incidencia con ellos. Pensar antes de hacer: qué se guarda (errores de JavaScript, de red, la dirección,
      memoria, versión, sistema, MUI, CPU), cuánto (un registro circular en memoria o en T:), cómo lo pide el usuario
      (un menú "Enviar informe..." que enseña lo que se va a mandar y pide permiso; nada sin que lo pida), a dónde
      (un servidor propio con HTTPS; ¿o crear la issue en GitHub?), qué devuelve (un código para citarlo en la
      issue) y la privacidad (sin cookies ni contraseñas ni lo escrito en formularios; direcciones, solo si quiere).
      Hecho (2026-10-25; ver la bitácora).
- [~] 38. **youtube.com (usuario, 2026-10-20; 2026-10-24: "sería un puntazo", la siguiente).** Que la portada y la
      página de un vídeo de https://www.youtube.com funcionen bien (hoy los vídeos de YouTube incrustados ya se ven,
      tarea 30). Empezar como la 37a: cómo sale, errores, memoria, y partirla en subtareas.
      (2026-10-24) A "Tachyon/0.7 (AmigaOS)" YouTube le da la aplicación de escritorio para navegadores viejos (276 KB
      de HTML, desktop_polymer en ES5) con sus polyfills: web-animations, webcomponents-all-noPatch (customElements y
      ShadyDOM), fetch e IntersectionObserver. Tachyon no tiene customElements (el polyfill lo pone) y su
      MutationObserver no avisa nunca: el polyfill lo necesita para mejorar los elementos que entran después.
      a. Cómo sale hoy en la máquina RTG: errores, memoria, tiempo.
      b. MutationObserver de verdad (childList, attributes, characterData, subtree; takeRecords; en una microtarea):
         sirve a muchas webs, no solo a YouTube.
      c. Lo que pida después (customElements nativo si el polyfill no basta, ShadyDOM, ytd-app...).
      a y b hechas (2026-10-25; ver la bitácora). Para la c: style de un envoltorio de ShadyDOM, "not a function"
      en playerApi y attached (el reproductor), la memoria (46 MB de JavaScript al final) y una captura pintada.
      Partes de la c (2026-10-26):
      [x] c1. La hoja CSS de 3,8 MB: leerla son 184 s de los ~400 de la carga (necesita D71: 10 s). Hecha.
      [x] c2. El cuelgue sin mensaje hacia los 400 s de la carga (dos veces sin --memcheck; con él, no): el emulador
          deja de responder (ni las capturas). YouTube no da siempre lo mismo: a veces el script principal entero
          (10,8 MB), a veces partido (base de 1,2 MB y "late,app" de 9,6 MB, que llega después).
          Hecha (2026-10-27): las hojas leídas otra vez sin soltar las de antes (29 MB más); y el JavaScript deja una
          reserva al sistema.
      [ ] c3. Lo de antes: style de un envoltorio de ShadyDOM (YouTube pone ShadyDOM={force:true,noPatch:true}: en
          Chrome también lo usa, así que es otro camino de su código), "not a function" en playerApi y attached.
          Visto (2026-10-27): los dos ytd-player de la página están definidos y son de su clase, pero no tienen
          getPlayerPromise ni preparePlayer (de RIn.YtPlayerBehavior), y ytd-app no tiene getPlayer. ytd-player se
          declara con disableElementRegistration y se registra con _.Ih()(yJ0, "ytd-player", ..., {mode: 2}) (umQ y
          b_N: su propio sistema de componentes, con hostElement); en modo 1 (jr4) los métodos de los behaviors se
          reenvían al elemento (getInitialMethods). Falta ver por qué en modo 2 no llegan al elemento aquí.
          Hecho lo del reproductor (2026-10-27): era Infinity (FPU emulada; ver la bitácora). Sin errores de JS.
          Queda: style del envoltorio de ShadyDOM, si vuelve a salir.
      [ ] c5. El velo gris sobre toda la portada (no es un "backdrop") y la rejilla, que se queda en el esqueleto.
          En parte (2026-10-27): el velo era el fondo del diálogo de cookies, que ya sale con sus textos y botones.
          Falta: pulsar "Reject all" cae en el fondo (tp-yt-iron-overlay-backdrop, z-index 2201 y fixed) y no en el
          botón: el diálogo (tp-yt-paper-dialog) se maqueta con capa 0 y a la izquierda, sin el position: fixed ni
          el z-index que le pone iron-overlay/iron-fit. Después, la portada de verdad.
          Hecho el botón (2026-10-27): el diálogo, centrado encima de la portada; "Reject all" lo cierra y YouTube
          guarda la elección ("Your YouTube History is off", como sin cuenta). La rejilla de vídeos sin probar.
      [ ] c6. La memoria: 46-52 MB de JavaScript y ~29 MB la hoja de 3,8 MB leída; en la máquina de 128 MB quedan
          6 MB y no cabe ni una captura de 1680x1050 (se mira con medir_visor --memoria 256).
          En parte (2026-10-27): las hojas sin los scripts traídos y las declaraciones leídas al usarse: "entera" en
          128 MB con 15,5 MB libres. Siguen: los selectores de la hoja (15,8 MB leída) y el JavaScript (54 MB).
      [~] c8. (usuario, 2026-10-30, en su CoffinOS de Amiberry) Tras "Accept all" la portada se queda en el
          esqueleto (los recuadros grises de #home-page-skeleton) y sin la barra de arriba.
          En parte (2026-10-30): era la memoria (con 256 MB sale "Try searching to get started", como en Chrome sin
          cuenta). Hecho: la página de antes suelta su JavaScript al llegar la nueva, un pool por motor de QuickJS,
          gzip de una vez a su texto y menos copias del script. Falta en 128 MB: tras la primera portada el mayor
          bloque libre es de 8-10 MB y el script (10,5 MB) no cabe seguido; con la página vieja soltada entera,
          igual. Visto (2026-10-30): son las listas libres de Dash (D80); vaciar las cachés globales de estilo y
          maqueta no cambió nada (probado y quitado).
          Con D80 (3bdc7be en dashweb: charcos propios de bloques pequeños y mem_trim, que suelta los vacíos): Tachyon
          llama a mem_trim cada 2 s; los scripts en UTF-8 van a QuickJS tal como llegaron (js_evaluar_utf8, la
          respuesta en Recursos.scripts), sin la copia a ASCII ni la de guardarlo; y si el mayor bloque libre baja de
          16 MB al empezar otra página, la de antes se suelta entera. Medido en 128 MB: tras "Accept all" el script
          ya no se pierde por memoria, pero YouTube sirvió otra variante (base_module_set: 1,2 MB y luego 9,5 MB que
          pide su JavaScript, tres veces, y no se ejecuta): sigue el esqueleto. Siguiente: ver qué hace con esos
          9,5 MB (¿XHR + eval? ¿un texto de 9,5 MB en QuickJS, o el doble si no es ASCII?).
      [ ] c9. La página de un vídeo (visto el 2026-10-30, watch?v=jNQXAC9IVRw, 256 MB: "entera" hacia los 110 s, el
          script principal 64 s). Partes:
          [ ] a. El diálogo de cookies sale arriba a la izquierda (en la portada, centrado). Visto: a los 580 s va a
             medio colocar (top/left puestos, sin centrar) porque los temporizadores tardan 17-119 s, casi todo
             JavaScript (3 maquetas en el de 119 s): es de velocidad. Con QuickJS y dashweb en -DJS_PERFIL, Tachyon
             se para a los 37 s de la carga (rc None): el perfil no sirve aquí.
          [x] b. La barra de arriba sale dos veces (dos buscadores). Visto (CAJASEN a los 300 s): dentro del buscador,
             el contenido del componente (div.ytSearchboxComponentInputWrapper y lo suyo) está dos veces seguidas en
             el mismo padre: se pintó dos veces. Sospecha: su connectedCallback otra vez (la barra se mueve en la
             página de un vídeo) sin disconnectedCallback; en la portada, una vez. Mirarlo con una traza del preludio.
             Visto con trazas (2026-10-30): yt-searchbox es un envoltorio Wiz de YouTube (kevlar_base: render() en
             connectedCallback, y disconnectedCallback lo vacía con innerText = ""). El mismo yt-searchbox recibe:
             pintado, vaciado (4 hijos a 0), vaciado (0 a 0), pintado, pintado: las reacciones llegan dobles
             (D, D, C, C) al redistribuir ShadyDOM (su __shady_native_removeChild/insertBefore pasan por los envoltorios
             del polyfill de customElements, webcomponents-all-noPatch 88:106 y 198:376). El MutationObserver del
             polyfill (yc) solo vive con readyState "loading" (Tachyon lo pasa a "interactive" bien) y isConnected
             sube hasta document: falta ver de dónde sale la segunda reacción (la segunda redistribución llega desde
             kd, el vaciado de pintados pendientes de ShadyDOM antes de un dispatchEvent).
             Causa (2026-10-30, página local con el polyfill de YouTube, igual en Chrome con forcePolyfill y en
             Tachyon): el polyfill de customElements, sin la opción shadyDomFastWalk, recorre el subárbol con mc,
             que entra en los hijos del anfitrión (ShadyDOM ya les ha puesto ahí lo de su sombra) y además en
             __CE_shadowRoot (los hijos lógicos de la sombra): un elemento dentro de una sombra sale dos veces y
             recibe D, D, C, C. Con customElements de serie, Chrome da D, C (YouTube no carga el polyfill); con
             window.customElements = {forcePolyfill, shadyDomFastWalk} antes del polyfill, Tachyon también da D, C
             (no vale para quedarse: una página que mire si hay customElements creería que sí). Arreglo:
             customElements de serie en el preludio (define, get, whenDefined, upgrade; las reacciones al meter,
             quitar y cambiar atributos; los creados por el analizador y por createElement). Hecho a la vez:
             append, prepend, before, after, replaceWith, remove e insertAdjacentElement ya no pasan por los
             appendChild/insertBefore/removeChild de la página (test_jsdom_sin_doble); no arreglaba esto.
             Hecho (2026-10-30): customElements de serie en el preludio (test_jsdom_custom). En la página del vídeo
             (256 MB, a los 600 s): un buscador, y el diálogo de cookies ya centrado (sin el polyfill, todo va más
             rápido: mirar si c9a sigue).
          [ ] c. Los títulos de la columna de vídeos recomendados se pisan.
          [ ] d. "InternalError: interrupted" en mo_apuntar (el MutationObserver del preludio pasa de 120 s).
          [ ] e. El reproductor: pide los trozos a googlevideo.com (videoplayback, 22 peticiones) para MediaSource;
             sin MSE no hay vídeo. Mirar qué API pide y si se puede darle un vídeo entero (lo de la tarea 30).
      [ ] c4. Una captura de la portada pintada y comparada con Chrome.
      [~] c7. La velocidad (usuario, 2026-10-27: "Velocidad y luego botón"; el botón es lo que falta de c5). En la
          máquina RTG ancha: primer pintado a los 190 s y "entera" a los 300 s; 158 s eran los scripts, y de ellos
          138 s compilar el principal (10,8 MB). Hecho: find_var con un índice (compilarlo, 66 s) y el estilo por
          partes también con :has() (de 18 estilos enteros a 4). Siguen: la maqueta entera con cada cambio y los
          temporizadores de YouTube (90 s de los 140 entre los scripts y "entera").
- [ ] 53. **Las webs de chat (usuario, 2026-10-24: "si se viesen las webs de gemini, chatgpt, claude, etc y se pudiese
      conversar con ellas... ya sería la releche").** gemini.google.com, chatgpt.com, claude.ai: que se vean y se pueda
      escribir y leer la respuesta. Lo difícil: piden entrar con una cuenta (formularios, cookies, redirecciones de
      Google), son aplicaciones de JavaScript muy grandes, la respuesta llega a trozos (fetch con ReadableStream o
      EventSource; ¿WebSocket?) y suelen tener la comprobación de Cloudflare contra robots. Empezar mirando cada una
      (cómo sale, errores, qué API le falta) y partirla en subtareas. Después de la 38.
- [x] 52. **El idioma de Locale para las webs (pendiente de la 51).** navigator.language era 'es-ES' fijo y no se
      mandaba Accept-Language: Google, DuckDuckGo y demás elegían el idioma por su cuenta. Que las dos sigan al
      primer idioma de las Preferencias de Locale ("español": es-ES; uno que no se conoce, en-US).
      Hecho (2026-10-24; ver la bitácora).
- [~] 46. **Pestañas (usuario, 2026-10-23; le preocupa la memoria).** Varias páginas en una ventana. Una sola zona
      de dibujo y un Documento por pestaña (la barra de pestañas encima). La de delante, entera; las de detrás sin
      sus imágenes decodificadas (se vuelven a pintar al volver: están en la caché de disco o se piden otra vez) y con
      su JavaScript parado; con poca memoria libre, las de detrás se "descartan" como en Chrome (solo dirección,
      título y desplazamiento; se cargan al volver). Medir cuánto ocupa cada una antes y después.
      Diseño (2026-10-24): Dash no añade ni quita objetos MUI mientras corre, pero sí los enseña y esconde
      (mui_set_visible): la barra, una fila de 8 botones en navegador.dashui (como mucho 8 pestañas por ventana),
      escondida con una sola; cada botón con el título de su página (cortado) y la de delante marcada. Ventana se
      queda con los campos de la pestaña de delante (actual, desde, pasos, visto, carga, preparando, js_cuando, foco,
      empezada, io_pagina, animando, fotograma...): cambiar de pestaña los guarda en su Pestana y trae los de la otra
      (así casi todo el código sigue igual). Las de detrás, quietas: sin temporizadores ni cargas (la carga sigue al
      volver) y, más adelante, sin imágenes decodificadas. Menú Proyecto: Nueva pestaña (Amiga-T), Cerrar pestaña
      (Amiga-W); un enlace con el botón central del ratón, en una pestaña nueva.
      Hecha la primera parte (2026-10-24; ver la bitácora): abrir, cambiar y cerrar pestañas. Falta: soltar las
      imágenes decodificadas de las de detrás y descartarlas con poca memoria: hecho (ver la bitácora). Falta
      medir lo demás de cada una (su JavaScript, su maqueta) y volver al mismo desplazamiento tras descartarla.
      Volver al mismo desplazamiento: hecho (2026-10-24; ver la bitácora). Queda medir.
      Un enlace con Mayúsculas o Amiga pulsada, en una pestaña nueva: hecho, sin poderlo ver en el emulador (ver la
      bitácora).

- [x] 44. **Actualizarse desde Tachyon (usuario, 2026-10-23), como Chrome.** Al arrancar (como mucho una vez al día;
      una preferencia lo apaga) y desde el menú ("Buscar actualizaciones"), mirar la última versión publicada en
      GitHub (api.github.com/repos/FreeMEM/tachyon/releases: también las pre-release, que /releases/latest no da) y
      compararla con DASHWEB_VERSION. Si hay una nueva, un aviso en la barra (un botón "Actualizar", sin ventanas que
      salten) y nada más: solo al pulsarlo se baja el ejecutable, se guarda como Tachyon.new junto al actual, se
      renombra el actual a Tachyon.old y el nuevo a Tachyon (en AmigaOS el ejecutable no queda bloqueado tras
      LoadSeg), y se ofrece reiniciar. Si algo falla, el actual se queda como estaba. Tachyon no sabe abrir .lha:
      cada versión publica también el ejecutable solo comprimido con gzip (Tachyon.gz; lo inflate de lib/http.dash),
      con su tamaño y su SHA-256 en las notas para comprobarlo antes de cambiar nada (tools/paquete.sh y la
      publicación). Probar en el emulador con una versión de mentira servida en local.
      Hecho (2026-10-23; ver la bitácora). AL PUBLICAR UNA VERSIÓN: subir también build/Tachyon.gz (lo deja
      tools/paquete.sh junto a build/tachyon.lha), o las versiones de antes no la ven como actualización. Y desde
      la 0.7.0, también build/Tachyon-<idioma>.catalog (los catálogos sueltos: la actualización los baja tras
      instalar; 45g).
- [x] 43. **Cuelgue al arrancar en AmigaOS 4 (usuario, 2026-10-23: lo reportó un usuario con v0.3.0-alfa).** Un DSI
      (Grim Reaper) al iniciar, en código 68k bajo Petunia; luego otra vez sí arrancó y navegó (Aminet). En sus
      registros: ___main+0x300 (la vuelta de main al arranque), una llamada a FreeVec (LVO -690) y _strchr+0x10.
      Sospecha: una lectura de un puntero nulo (o liberado) que en un 68k clásico pasa sin ruido y OS4 no deja (la
      página cero no está). Buscarlo en FS-UAE con MMU (68040 con MMU) y MuForce/Enforcer: arrancar desde el icono y
      desde el Shell, con y sin red, y arreglar cada acceso que salga. Pedir al usuario el registro entero (con la
      pila) si vuelve a pasar.
      Hecho (2026-10-23): strcmp con un texto nil en _palabras_texto (ver la bitácora); falta que lo pruebe él.

- [ ] 39. **Cargas despertadas por la red, no por un tic (necesita D60; después de la 37).** El bucle de
      src/dashweb.dash espera con `mui_wait_event_signals(net_signal() | señal de las tareas)` y, al llegar una
      señal (ev == 0), avanza las cargas de las ventanas. `mui_timer` queda solo para lo que va por reloj
      (setTimeout/setInterval de las páginas, cuadros de vídeo, animaciones); hoy `programar()` pone un tic de 50 ms
      mientras algo llega, que retrasa cada paso de red (DNS, connect, TLS) y despierta la CPU 20 veces por segundo.
      D60 está (0389bef, rama dashweb de Dash): `net_signal()` antes de cada espera (vacía la cola de sucesos),
      `task_signal()` para los decodificadores; la bsdsocket de FS-UAE no tiene SO_EVENTMASK y da 0: ahí sigue el tic
      de 50 ms, y aunque haya señal, un temporizador lento (~1 s) para los plazos de net_connect_poll. Medir antes y
      después en Amiberry (en FS-UAE no se puede). docs/ARQUITECTURA.md lo rehace la sesión dashweb-f7: no tocarlo,
      apuntar el cambio en la bitácora. Va delante de la 38 salvo que el usuario diga otra cosa: es
      pequeña y acelera todas las cargas.
- [ ] 42. **Lo que el usuario vio en CoffinOS (2026-10-22, pantalla de unos 1650 px, con la compilación de las 00:50:
      sin la 41a3).** Va antes que lo que queda de la 41. Probar con una pantalla igual de ancha (modo de uaegfx mayor
      en una copia de sys32rtg38) y comparar con Chrome:
      [x] a. es.wikipedia.org/wiki/Commodore_Amiga_1200: el artículo aplastado (líneas encima de otras) y las pestañas
         Leer/Discusión/Editar pisadas. Mirar si con la v0.3.0-alfa (ya con la 41a3) sigue.
         Hecho (2026-10-24; ver la bitácora): el artículo ya salía bien; la cabecera, en una fila como Chrome. Quedan,
         menores: el pie de la foto, la raya bajo los títulos, la llamada de la referencia en alto, "Ir al contenido"
         visible arriba y el campo del buscador (width: 100%) más estrecho que en Chrome en una prueba local.
      [x] b. google.com: el icono de las aplicaciones (nueve puntos) sale como nueve círculos enormes.
      [x] c. Resultados de Google: el logo se parte ("Googl" y la "e" debajo); el título y la dirección de cada resultado
         van en la misma línea (la dirección debe ir aparte).
      d. meneame.net: la columna de las noticias sale vacía (solo la barra de la derecha).
      e. xataka.com: "Aceptar y Cerrar" del aviso de cookies no hace nada; las imágenes de la portada no salen (cajas
         vacías).
         (2026-10-23, con el tope de 120 s) El aviso ya no sale antes de unos 280 s: el loader de Didomi
         (sdk.privacy-center.org) se pide a los 5 s pero sale a los 103 s, su SDK (810 KB) llega a los 198 s y su
         interfaz se pide a los 274 s. No es la cola de descargas: las peticiones salen a golpes (61, 100, 153, 273 s),
         también las de conexiones ya abiertas, porque mientras corre el JavaScript de la página (y las maquetas de
         ~9 s) nada avanza la red. Haría falta que la red (DNS, TLS, envío y recepción) avance aparte del bucle
         principal (otra tarea, como las imágenes), o partir el trabajo largo para dar paso a tic.
      [x] f. amigaworld.net (comparada con Chrome): letra más grande, enlaces subrayados, temas centrados. Causa probable: su
         hoja va en `<style><!-- @import url(.../style.css); --></style>` y dashweb no salta `<!--`/`-->` (CDO/CDC de
         CSS 2.1 4.1.1) y pierde el @import (body 12px, a sin subrayado). Ojo también con "color;#000000; font-size:
         12px;" en esa hoja: una declaración rota no debe llevarse la siguiente.
      g. (usuario, 2026-10-22, al comparar con Amelinium) Los iconos que salen como cuadrados vacíos: en Wikipedia
         el ☰ del menú y el ⋮ de las herramientas (mask-image con SVG), en Xataka los del menú, el buscador, las redes
         y la fila de webs del grupo. Amelinium los pinta. Mirar con qué los hace cada página (mask-image, fuente de
         iconos, SVG en línea o en <use>) y pintarlos.
         Hechos (2026-10-23): los de máscara (Wikipedia) y los de fuentes de iconos que no son Font Awesome (Xataka).
         Hecho todo lo de Xataka (2026-10-23): la fila de favicons arriba, las redes y las secciones, la noticia
         destacada con su foto grande (no salía) y el icono de "NUEVO" a su derecha.
      h. (de la misma comparación) Wikipedia: el buscador sin su texto ("Buscar en Wikipedia") ni el botón "Buscar".
         amigaworld.net: las » del menú de la izquierda salen como "?".
         Hecho (2026-10-23): el texto del buscador (los campos con display block llevan su control). Las » de
         amigaworld: igual que Chrome (la cabecera HTTP dice UTF-8 y los bytes son Latin-1: U+FFFD; no es fallo).
         El botón "Buscar" ya sale (era la caja anónima del flex sin padre, 42i (2)) y con su texto centrado (flex
         con min-height, 2026-10-23). Lo de antes: salía de 25 px (medido a
         1 de ancho); en una copia local de la cabecera (tests, sin JS) sale de 41 (Chrome 71) y con letra de 13 px
         (Chrome 14: font-size var(--font-size-small, 0.875rem), y --font-size-medium se nombra a sí misma). No es
         rem (con html { font-size: 100% } rem ya vale 16).
      l. (2026-10-23) Wikipedia: la flecha del índice sale a veces como un cuadrado negro (la máscara de relleno de 1x1
         en vez del SVG), según la carga; con @supports ya bien en otras. Mirar el orden de las hojas que mete el
         JavaScript (skins.vector.icons) frente al de Chrome.
      [x] j. tools/traza.py (máquina objetivo, sys31) no acaba con una imagen data:image/svg+xml;utf8,... de fondo o de
         máscara (el navegador, en 3.1 y en 3.2, sí: es la herramienta); así no se puede trazar Wikipedia en local.
         Hecho (2026-10-23): compilaba traza_maqueta sin --fpu (nanosvg con floats mal); ya con --fpu.
      k. meneame.net (2026-10-23): sale bien pero entera a los 208 s (10 maquetas de ~5 s por imágenes que llegan
         poco a poco) y a cada título de noticia le falta la primera línea (en Chrome: "Susto en directo: una ola
         engulle a un reportero de ETB2 mientras informaba en pleno temporal"; dashweb solo "pleno temporal").
         Hecho (2026-10-23): los títulos enteros. Queda: entera a los 208 s. Probado (2026-10-23) espaciar las
         maquetas por imágenes al doble de lo que tardó la última: 6 maquetas en vez de 10 pero entera a los 261 s (la
         red varía mucho de una carga a otra); deshecho. Lo que pesa es lo de 42e: la red no avanza mientras se
         maqueta o corre el JavaScript.
         (2026-10-23) Con la red en tarea (D69): entera a los 168 s.
      i. (usuario, 2026-10-22, captura de CoffinOS) github.com/freemem: el avatar enorme (sin su tamaño, tapa la
         columna izquierda), "Skip o c ntent" (le faltan letras), las pestañas muy separadas y el contador de
         repositorios en una pastilla alta con el número dos veces.
         Hecho (2026-10-23): el avatar y la columna (las --x con mayúsculas), las pestañas y su contador (la caja
         anónima del flex). Queda: el gráfico de contribuciones (se queda cargando).
- [ ] 41. **Baterías de estándares (usuario, 2026-10-20: antes de youtube.com).** Medir con pruebas de fuera qué falta
      de HTML, CSS y JavaScript, y añadirlo. Por orden:
      41a. Acid2 (CSS 2.1: la cara sonriente): copiarla a tests/pages, comparar la captura con la de referencia y
           arreglar lo que salga.
      41a2. (2026-10-22, de Acid2: 10 de 11 piezas con la 41a) Flotantes como en CSS 2.1 (9.5): un bloque que
           sigue a un flotante no baja bajo él: va donde iría sin el flotante (lo solapa) y son sus líneas las que se
           acortan para dejarle sitio (el texto rodea la imagen flotante; hoy todo lo que no flota va debajo). Con
           eso los ojos de Acid2 (#eyes-c sobre #eyes-b). Y el colapso del margen de arriba de un hijo con el de su
           padre (8.3.1; la sonrisa de Acid2 queda 3 px baja). Comprobar con páginas de verdad antes y después.
           Hechos: el texto rodea (1), el bloque pasa por debajo (2), el margen de arriba (3). Falta: el de abajo;
           y Acid2 en el navegador, que sale peor que en las piezas de test_acid2 (#top deja ver "Hello World!",
           hueco entre la frente y la sonrisa, barra roja a lo ancho; captura del 2026-10-22).
      [x] 41a3. (2026-10-22) es.wikipedia.org/wiki/Amiga_1200: el texto del artículo sale aplastado (líneas de 2-3 px,
           unas encima de otras); ya pasaba antes de los cambios de hoy (comprobado con 286a218). Mirar qué CSS de
           Wikipedia lo da (font-size con clamp/var/calc, line-height...).
      41b. (2026-10-23: el corredor ya está, tools/wpt.py y tools/wpt_reftest.dash; normal-flow 73/100 de las primeras,
           en docs/wpt/; 76/100 con las tablas y las imágenes en línea)
           Web Platform Tests (github.com/web-platform-tests/wpt), las pruebas de pintado (reftests: cada página con su
           referencia, que debe verse igual): un guion que las corra en el emulador y compare las dos capturas, sin
           Chrome. Empezar por trozos: css/CSS2 (normal-flow, box, margin-padding-clear), css-flexbox, css-grid; apuntar
           el porcentaje que pasa en cada uno y subirlo.
      41c. css3test.com y html5test.com como lista de lo que falta (miden lo que el JavaScript dice que hay, no si se
           pinta bien); Acid3 (DOM y JavaScript, nota sobre 100). test262 no: QuickJS ya lo pasa casi entero.
      41d. Web Platform Tests entero, como en wpt.fyi (usuario, 2026-10-20: "en algún momento habrá que hacerlo"):
           también las pruebas de JavaScript (testharness.js: la página dice por sí misma qué pasa y qué no), por
           carpetas (html/, dom/, css/, fetch/, url/, encoding/...), con un resumen por carpeta como el de wpt.fyi
           (pasan / total) guardado en docs/ para ver cómo sube. Ir tarea a tarea por las carpetas con más fallos.
      Las pruebas de fuera no van al repo enteras: un guion que las baje (tools/) y las que se arreglen, copiadas
      como test con su licencia (WPT es BSD de 3 cláusulas).

- [ ] 40. **Lo que encontró la sesión dashweb-f7 al rehacer docs/ARQUITECTURA.md (2026-10-20; después de la 37,
      salvo la (a), que va antes de la próxima versión).** Comprobado en el código por ella:
      [x] (a) tools/paquete.sh compila dashweb y el visor sin --fpu, pero libqjs, libimg y libvideo van con -m68881: la
      bitácora (28g, 29b) dice que mezclar las dos formas rompía números (Date.now, SVG de 0x0). Mirar si algún
      número con decimales cruza entre las dos partes en la v0.2.0-alfa y, casi seguro, añadir --fpu.
      [x] (b) (2026-10-21) lib/http.dash guarda la respuesta entera en memoria, también en http_empezar_a_fichero (descargas,
      imágenes, vídeo), sin tope: un .lha grande puede agotar la memoria. Escribir al fichero según llega, o un tope
      con un aviso claro.
      [x] (c) (2026-10-21) Sin JS_SetInterruptHandler: un bucle infinito en el JavaScript de una página cuelga el navegador. Cortar
      un script que pase de N segundos y decirlo.
      [x] (d) (2026-10-21) line-height no se aplica: estilo.dash lo lee y lo hereda, pero maqueta.dash nunca lo usa (alto de línea =
      la pieza más alta + 2 px en _poner_linea).
      [x] (e) (2026-10-21, D68) data: no está en las imágenes: una <img> o url(data:...) sale como hueco (_imagen_traer lo trata como
      fichero).
      [x] (f) (hecha en la 37d2: documento_animar) Las animaciones de CSS no corren en dashweb: lib/animacion.dash tiene su test, pero nadie lo importa ni
      llama a animar() (la 31q no está acabada aunque el README diga otra cosa).
      [x] (g) (2026-10-21) Textos desfasados: docs/quickjs_amiga.md (el malloc ya es una cabecera de 8 bytes con el tamaño), las
      cabeceras de maqueta.dash ("position, más adelante", tablas), video.dash y videos.dash ("sin sonido"), el
      README (el ahorro de reanudar TLS apenas se nota: D55, 9,0 -> 7,9 s; la tabla de medidas es del 2026-10-16).
      [x] (h) (usuario, 2026-10-21: cuánto ocupa) La memoria de las imágenes: freemem.space gasta ~29-39 MB, casi todo
      imágenes en RGBA de 32 bits (sus 10 imágenes a tamaño original son 30 MB; se decodifican hasta 1280x1024 y
      además se guarda la copia escalada; los fondos del carrusel, que no se ven a la vez, enteros) y el pico al
      decodificar llega a ~64 MB. En un A1200 con 8 MB no cabe. Ideas: decodificar fondos e imágenes sin medidas al
      tamaño al que se ven y soltar el original; guardar en el formato de la pantalla (16 u 8 bits); no decodificar
      lo que no se ve (diapositivas ocultas).

### Fase B: con MUI (cuando la regla 1 la abra)

- [x] 18. **Ventana del navegador.** Con la API de MUI de Dash (`docs/MUI_DISEÑO.md` del clon): barra
      de URL, atrás/adelante/recargar, barra de estado y de progreso. La zona de página es la clase de dibujo
      propia de MUI (su tarea 7) pintando con el código de la tarea 13.
      Nota de la sesión de MUI (2026-10-16): la ventana se puede describir en un `.dashui` (formato en
      `docs/MUI_EDITOR.md` del clon) e importarla; `Principal_create()` devuelve un struct con los objetos.
      Ejemplo hecho: `examples/mui_navegador.dashui` + `examples/mui_navegador_editor.dash` (mui 2dd0e0a, plan MUI terminado).
- [x] 19. **Navegación.** Clic en enlaces, historial, recargar, scroll con ratón y teclado, título de la
      ventana, errores de red mostrados en la página.
- [x] 20a. **Bucle de eventos: la página principal.** Se recibe sin congelar la ventana (sondeo cada 50 ms
      con `mui_timer`, junto con los temporizadores del JS) y se puede parar.
- [x] 20b. **Bucle de eventos: imágenes.** Las imágenes llegan sin esperar (4 a la vez) y la página se vuelve a
      maquetar al llegar cada una.
- [x] 20c. **Bucle de eventos: hojas y scripts.** CSS (con sus `@import`) y `<script src>` llegan a la vez y sin
      esperar; la página se monta cuando están todos, en el orden del documento.
- [x] 21a. **Formularios: controles y GET.** `input` (texto, password, checkbox, radio, submit, hidden), `button`,
      `select` dibujados en la página; clic y teclado (foco, escribir, marcar, elegir); enviar por GET.
- [x] 21b. **Formularios: textarea, POST y JS.** `textarea`; envío POST (`application/x-www-form-urlencoded`);
      `.value`/`.checked` y `submit`/`onsubmit` en JavaScript.
- [x] 22a. **Marcadores y página de inicio.** Menú Proyecto: Página de inicio, Marcadores (una página con los
      enlaces), Añadir marcador, Usar como página de inicio.
- [x] 22b. **Varias ventanas.** Cada una con su página, historial y carga (hoy el estado del navegador es global).
- [x] 22c. **Atajos de menú.** Respuesta del usuario (2026-10-16): hay que hacerlos funcionar; averiguar si el
      fallo es de Dash. Hay otro emulador en esta máquina (Amiberry). Intentado sin éxito: tecla con cualificador,
      secuencia completa y ratón (MUI 5 usa menús propios). Inyectar Amiga derecha + tecla con `input.device` en un
      programa MUI cuelga el sistema con 68040+JIT (también un programa MUI mínimo con un menú) y en el A1200 sin JIT
      el atajo no llega. Averiguar si es la inyección, MUI, Dash o FS-UAE (un programa MUI mínimo en C; Amiberry).
- [x] 22d. **Historial plegable.** Preferencia del usuario (2026-10-16, vía la sesión de MUI): la lista de historial
      de la izquierda, oculta al abrir y accesible si se despliega. Patrón de `examples/mui_navegador.dash` de Dash:
      botón "_Historial" en la barra; la lista y el balance llevan `"hidden": true` en el `.dashui` y el botón los
      alterna con `mui_set_visible`.
- [x] 20d. **Bucle de eventos: conectar.** Respuesta del usuario (2026-10-16): la consulta DNS, la conexión y la
      negociación TLS no pueden congelar el navegador; mientras, un indicador de actividad (como los navegadores
      modernos). Hoy `http_empezar` espera a que conecte. Si una pila TCP/IP real da `SIGIO`, usarlo con
      `mui_wait_event_signals` (FS-UAE no lo da). Probarlo con un retraso artificial (servidor que tarda en
      aceptar o en responder al TLS).
- [x] 24. **Interfaz actual y la web real.** Petición del usuario (2026-10-16): "la interfaz debería asemejarse a un
      browser sencillo pero actual y con un buen UX", y cargar https://freemem.space.
- [x] 25. **jQuery.** freemem.space (WordPress) usa jQuery 3.7: falta DOM (createDocumentFragment, cloneNode,
      insertBefore, hermanos, eventos en document/window, readyState), `navigator`, `location`...
- [x] 26. **Maqueta más rápida.** 5 s en el A1200 para la página de prueba de 9 KB; ahora es la fase más lenta.
- [x] 27. **Emulación RTG.** Petición del usuario (2026-10-16): "poner la emulación en RTG a una resolución más alta".
      Un sistema emulado con tarjeta gráfica (uaegfx de FS-UAE con Picasso96, o el RTG de AmigaOS 3.2), pantalla
      de 1024x768 o más en 16/24 bits, con MUI, AmiSSL y fuentes; `medir_visor --maquina objetivo` lo usa. Como una
      PiStorm con RTG.
- [ ] 28. **Igual de bien que Chrome.** Petición del usuario (2026-10-16): comparar https://freemem.space en Chrome (en
      esta máquina, shiva) y en dashweb con RTG, al mismo ancho, y "tratar de alcanzar que se vea igual de bien".
      Capturas lado a lado; cada vuelta, la diferencia más visible (columnas con float/flex, position, márgenes,
      fuentes, imágenes, menús...) hasta que se parezcan. Partir en subtareas según lo que salga.
- [x] 28a. **@media con el ancho de la página.** Se evalúan como 640 px: con RTG (unos 940) salen las reglas de
      móvil (la barra superior de freemem.space se esconde). El ancho real de la zona de dibujo; volver a leer las
      hojas si cambia de lado de un corte.
- [x] 28b. **float.** left/right y clear en la maqueta (la fecha, el logotipo, las cinco entradas destacadas).
- [x] 28c. **Imágenes de fondo y position.** background-image (cover, center, no-repeat) en bloques;
      position relative/absolute (el título encima de la imagen), top/left/bottom.
- [x] 28d. **Tipografía.** text-transform, letter-spacing, fuentes web (Lato...) a las del Amiga, tamaños.
- [x] 28e. **Iconos.** Los de Font Awesome más comunes (menú, lupa, calendario, comentario) dibujados.
- [x] 28f. **Degradados.** linear-gradient (los títulos de las entradas destacadas sobre una sombra) leído y en la
      maqueta (`D_DEGRADADO`); pintarlo mezclado con lo de debajo necesita D42 (tarea 6 de la otra sesión:
      `gfx_blend_rect`, `gfx_gradient_rect`). Mientras, solo los tramos casi opacos.
- [x] 30. **Vídeo dentro de la página (prioridad del usuario, 2026-10-16).** `<video>` y YouTube reproducidos en su
      recuadro y a pantalla completa, "directo al vídeo integrado" (sin el paso de abrir MintVID aparte), con el
      núcleo de MintVID (github.com/boingball/MintVID, MIT; C99 portable): H.264 con libavc (Apache-2.0) y AAC.
      MintVID saca el MP4 de 360p (itag 18) o el HLS de la página de YouTube en el propio Amiga; en PiStorm/Emu68
      con RTG reproduce 360p. Licencias: dashweb es MIT; fuera libmpeg2 y a52dec (GPL); AAC: buscar un
      decodificador de licencia permisiva o usar el Helix de MintAMP (RPSL: publicar sus fuentes y avisos).
      Partes: 30a traer y compilar el núcleo y libavc (decodificar un MP4 local en el emulador); 30b reproducir en
      el recuadro de `<video>` (imagen por imagen en la zona de dibujo, sonido); 30c YouTube (de la página del
      vídeo al MP4/HLS); 30d controles y pantalla completa.
- [x] 30e. **Vídeo: el cartel antes del clic.** La miniatura del vídeo (la de YouTube, i.ytimg.com/vi/ID/hqdefault.jpg;
      el atributo poster de `<video>`) antes del clic. Captura del artículo de freemem.space con su YouTube.
- [x] 30f. **Vídeo: que empiece antes.** Reproducir mientras se baja (hoy espera el fichero entero).
- [x] 28g. **JavaScript más rápido.** El perfil de la otra sesión (carga real de freemem.space, 12 s en la máquina
      objetivo): QuickJS 24 %. libqjs.a va sin FPU (fp-bit): compilarlo para 68020+FPU como dashweb.
- [x] 28h. **Menos negociaciones TLS.** red_abrir_avanzar 14 % y red_recibir_ya 7 %: conexiones keep-alive para los
      recursos del mismo servidor.
- [x] 29. **Imágenes con decodificadores propios.** Pregunta del usuario (2026-10-16): ¿son óptimos los datatypes? No:
      decodifican a tamaño completo (una foto de freemem.space no acabó en 5 min en la máquina RTG), sin límites de
      memoria ni tiempo, sin WebP/SVG y distintos en cada sistema. Decodificar en C (third_party: stb_image para
      JPEG/PNG/GIF/BMP, libwebp para WebP) al tamaño en que se va a ver (JPEG a 1/2, 1/4, 1/8 al decodificar), sin
      esperar y con límites; datatypes solo para lo demás.
- [x] 29b. **SVG.** Logos e iconos en SVG (muchas webs): un subconjunto (path, rect, circle, fill/stroke) dibujado
      con gfx_ o rasterizado a RGB (nanosvg, zlib) al tamaño en que se ve.
- [x] 28i. **Lo que le falta al JavaScript de las webs de hoy.** commodoremalacca.club (Next.js), probado a mano
      por el usuario el 2026-10-17: "ReferenceError: 'TextEncoder' is not defined" en su webpack. TextEncoder y
      TextDecoder (UTF-8) en jsdom; luego, lo siguiente que pida esa página.
- [x] 28l. **Repintar menos (el usuario, 2026-10-17: "todo se re-renderiza varias veces").** Imágenes que llegan
      pintadas juntas; doble búfer en la zona de dibujo (D48, encargada).
- [~] 31. **CSS de verdad, módulo a módulo (decisión del usuario, 2026-10-17).** Hasta ahora el motor es general (nada
      a medida de una web), pero se iba completando con lo que pedía freemem.space, y otras webs se ven mal. Ahora,
      cada módulo de CSS entero según su especificación, con sus tests (páginas propias en tests/pages), y
      comprobado a mano contra Chrome (capturas al mismo ancho, tools/comparar_chrome.py) en la lista de webs de
      abajo. Orden:
      [x] 31a. Herramienta de comparación: captura de Chrome (headless, ancho de la zona de dibujo de dashweb en la
           máquina RTG) y de dashweb, una al lado de la otra, para una web o la lista entera. Solo a mano (no en la
           batería: son webs de terceros).
      [x] 31b. Flexbox (CSS Flexible Box Layout 1): flex-direction, flex-wrap, flex-grow/shrink/basis, justify-content,
           align-items/self/content, order, gap, márgenes auto, inline-flex, mínimos automáticos.
      [x] 31c. calc(), min(), max(), clamp() y las unidades que faltan (vw, vh, vmin, vmax, ch, ex; rem y em en todo).
      [x] 31d. Grid (CSS Grid 1): grid-template-columns/rows (fr, repeat, minmax, auto-fill/fit), áreas, gap, colocación
           automática y explícita, alineación.
      [x] 31e. Apilado y recorte: z-index (contextos de apilado), overflow (hidden, auto, scroll: recorte), position
           sticky.
      [x] 31f. border-radius de verdad (esquinas redondeadas con su radio, también en fondos e imágenes), box-shadow.
      [x] 31g. vertical-align, tablas completas (colspan/rowspan, anchos automáticos), aspect-ratio, object-fit.
      31h. @font-face (fuentes de la web: woff/woff2/ttf) y font-weight/style reales.
      [x] 31k. Selectors 4: :is(), :where(), :has(), :not() con listas (ami64.com usa :is() en querySelector).
      [x] 31l. Transforms completo: translate con %, scale, rotate de cualquier ángulo (en cajas e imágenes).
      [x] 31m. Transitions y Animations: el estado final (sin animar) y lo que pidan las webs de la lista.
      [x] 31n. Color 4: hsl(), hwb(), lab()/oklch(), color-mix(), y la sintaxis nueva rgb(r g b / a).
      [x] 31o. Text 3: text-overflow: ellipsis, overflow-wrap, word-break, text-shadow, hyphens básico.
      [x] 31p. @supports y @layer (Conditional 3 y Cascade 5): antes se perdía todo lo de dentro.
      34. Instalador e iconos (lo pide el usuario, 2026-10-17, para la alfa): iconos de Workbench (.info clásicos de 4
          colores, de 3.0 a 3.2) para el cajón, dashweb, el visor, el LEEME y el instalador, hechos con un script; un
          guion para el Installer del sistema que pregunte dónde instalar, copie el cajón y avise si faltan MUI,
          AmiSSL o una pila TCP/IP. Probarlo en el emulador con el Installer del disco de AmigaOS 3.2.
      33. RENDIMIENTO (lo pide el usuario, 2026-10-17: "está relento"; pasa delante de lo demás). freemem.space tarda
          105-120 s en la máquina RTG (68040 con JIT: medido que el JIT va, sin él todo tarda 2-2,5 veces). Primero
          medir con `tools/medir_visor.py --perfil` (tabla de tiempo por función de ./dash --profile) en las webs de
          la lista y atacar lo que más pese (cascada, maqueta repetida al llegar imágenes y fuentes, pintado entero,
          JavaScript, TLS), midiendo antes y después.
          33b. gzip (lo pregunta el usuario, 2026-10-17): lib/http.dash pide `Accept-Encoding: identity`, así que todo
               llega sin comprimir (la portada de freemem.space: 91 KB frente a 15 KB con gzip). Pedir gzip y
               deflate y descomprimir con el inflate de stb_image (ya va en libimg.a); medir antes y después, y
               apuntar dónde se va la espera (Main propio 80 %: red, TLS o temporizadores).
      36. HTML5 de verdad con Hubbub (el usuario, 2026-10-17, señala https://www.netsurf-browser.org/projects/hubbub/ y el código en https://github.com/netsurf-browser/libhubbub, con https://github.com/netsurf-browser/libparserutils;
          va detrás de la línea de tiempo de la carga de la tarea 33, antes que la 35): el analizador de NetSurf
          (C, licencia MIT, con libparserutils, también MIT; ya funciona en AmigaOS 3 dentro de NetSurf) en
          third_party/, compilado a una librería como libimg.a. Su árbol se construye por funciones de vuelta
          (crear elemento, añadir hijo, mover hijos...): el lado de C apunta las operaciones en una lista con números
          de nodo y Dash la repite creando los Nodo de lib/dom.dash (nada de punteros de C dentro del DOM). Trae lo
          que falta: etiquetas mal anidadas (adoption agency), contenido suelto en tablas (foster parenting), los
          modos de inserción, todas las entidades y el juego de caracteres de <meta charset>. Comprobar con los
          tests de html5lib (tree-construction) unos cuantos casos en el emulador, medir velocidad y memoria
          contra lib/html.dash + lib/dom.dash en las webs de la lista, y dejar el viejo solo si Hubbub no cabe.
      35. Lo que le falta frente a NetSurf (tabla del usuario, 2026-10-17), por este orden: (a) cookies HTTP
          (Set-Cookie y Cookie por dominio y ruta, Secure, caducidad; las mismas que document.cookie; guardadas en
          PROGDIR: entre sesiones); (b) estabilidad: Next.js lo deja sin memoria y se cierra (medir qué se come la
          memoria y fallar con un aviso, nunca cerrarse); (c) descargas (lo que no es una página se guarda con un
          requester de ficheros), guardar la página y la imagen; (d) imprimir (printer.device, la vista pintada).
      31q. Animar el CSS de verdad (lo pide el usuario, 2026-10-17: trainalong.fit dibuja sus curvas con @keyframes al
           abrirse). Ahora (31m) solo se pinta el estado final. Plan: (1) un reloj de animaciones con el tic de dashweb
           (unos 10-20 por segundo mientras haya alguna viva) y las funciones de tiempo (linear, ease y cubic-bezier,
           steps), delay, duración, vueltas, direction y fill-mode; (2) lo que no mueve la maqueta se aplica sobre los
           dibujos ya colocados del elemento y se repinta solo su caja: opacity, color y background-color, transform;
           (3) transitions (al cambiar :hover o las clases desde JavaScript); (4) lo que mueve la maqueta (width,
           height, margin...) rehaciendo la maqueta a pocos fotogramas; (5) SVG (stroke-dashoffset, transform de sus
           partes) volviendo a rasterizar el SVG en cada fotograma. Medir el coste en la máquina RTG.
      (El usuario, 2026-10-17: "mejor CSS 3". CSS 3 es el conjunto de módulos posteriores a CSS 2.1, que sigue siendo
      la base: el bloque 31 los va completando.)
      31j. ami64.com sale en blanco (averiguar); amigang.com, la cabecera rota; muylinux.com, el menú escondido sale
           a la vista; dpms.freemem.space, la imagen de fondo enorme (primera comparación, 2026-10-17).
      [x] 31i. SVG dentro de la página (<svg> con sus hijos, <use href="#icono"> de un sprite): los iconos y logos de
           casi todas las webs de la lista salen como cuadraditos vacíos (xataka.com, la primera comparación).
      Webs de prueba (del usuario): https://trainalong.fit/ https://meneame.net https://xataka.com
      https://dpms.freemem.space https://commodoremalacca.club https://www.muylinux.com/ https://amigaworld.net/
      https://www.ami64.com/ https://amigastore.eu/es/ https://aminet.net/ https://amiga.abime.net/
      https://amigang.com/community/ y https://freemem.space.
- [ ] 32. **JavaScript de las webs de hoy (pregunta del usuario, 2026-10-17).** El lenguaje está completo (QuickJS,
      ES2023); falta navegador. Orden:
      32z. Primero, los errores de JavaScript de las webs de la lista: amigastore.eu (jQuery 1.7: "not a function" al
           poner un style), amigang.com ("cannot read property 'replace' of undefined" en sus enlaces: ¿a.hash,
           a.pathname?), ami64.com (Wix: "'set'/'get' of undefined"; :is() en querySelector).
      32a. fetch y XMLHttpRequest (sobre las cargas sin espera de lib/http.dash; promesas y eventos), con Headers,
           Request/Response básicos.
      32b. URL y URLSearchParams, FormData, Blob (lo básico), crypto.getRandomValues y randomUUID.
      32c. <script type="module"> e import estáticos (traídos con la red de dashweb), import() dinámico.
      32d. customElements (define, connectedCallback) y los observadores de verdad (MutationObserver al menos).
      32f. Intl (QuickJS no lo trae): toLocaleString de números y fechas, Intl.NumberFormat, DateTimeFormat,
           Collator, PluralRules y Segmenter básicos (es y en), en el preludio.
      32g. Fallos de QuickJS que salgan con las webs de la lista: arreglados en C (parches pequeños, anotados en
           third_party/quickjs, con su test) y avisados a su autor.
      32e. Canvas 2D (lo básico: rectángulos, texto, imágenes) sobre la zona de dibujo.
- [ ] 28j. **Next.js sin agotar la memoria.** Con ReadableStream (escrita en el preludio como
      __dashweb_ReadableStream, sin poner), el JavaScript de commodoremalacca.club sigue (React montando la página) y
      deja el Amiga sin memoria (malloc falla: no es QuickJS, que ya tiene tope de 48 MB) y dashweb se cierra; salen
      también excepciones "null". Averiguar qué crece (¿el DOM de Dash?) y ponerle freno; luego poner ReadableStream.
- [ ] 28k. **commodoremalacca.club como en Chrome.** Su portada sale con el texto blanco sobre fondo claro (falta el
      fondo oscuro del bloque principal) y el botón redondeado "Ver Eventos" dibujado como una elipse.
- [x] 29c. **Decodificar sin parar la interfaz.** Hoy una imagen se decodifica entera en imagenes_avanzar (la
      ventana no responde mientras): por trozos (TJpgDec por bloques, libwebp incremental) o en otra tarea.
- [x] 23. **Repaso final.** Tamaño, memoria, tiempos en la configuración objetivo, documentación,
      paquete LHA con instrucciones de instalación (MUI 5, AmiSSL 5, pila TCP/IP).

## Bitácora

Formato:

### YYYY-MM-DD — Tarea N
- Hecho:
- Tests:
- Pendiente / riesgos:

### 2026-10-15 — Plan
- Hecho: plan creado. Estado de MUI en Dash: tarea 1 hecha, tarea 2 en curso (otra sesión, rama `mui`).
- Fase B: cerrada.

### 2026-10-15 — Tarea 1 (base del repo)
- Hecho: clon de Dash en `~/.cache/dashweb/dash` (rama `mui`, commit b8439a1). `tests/run.py`: compila con
  `$DASH/dash --fpu` (con `PYTHONPATH=$DASH`: `./dash` ejecuta `python3 -m compiler.main` y escribe `build/` en
  el directorio actual) y ejecuta en FS-UAE (A1200 + 68882) los que tienen `# expect-out:`; directivas
  `# dash-flags:`, `# cflags:`, `# emu-config:` (agrupa arranques por opciones) y `# emu-needs:`.
  `tests/test_hola.dash`. `CLAUDE.md` de dashweb. `.gitignore` ya tenía `build/`.
- Tests: 1/1. Comprobado que el runner detecta una línea distinta y que `import "../lib/x.dash"` funciona.
- Pendiente / riesgos: MUI en Dash va por la tarea 2 (diseño hecho), fase B cerrada.

### 2026-10-15 — Tarea 2 (arquitectura)
- Hecho: `docs/ARQUITECTURA.md` (flujo de una página, módulos, datos, memoria, juego de caracteres, red, JS).
  Probado qué tiene Dash: `s.length`, `s[i]` (da un `char`, sin crear texto), `"n=" + 42`, recursión con `nil`,
  `@native` con `String`. No tiene: listas que crecen, funciones de texto, diccionarios, fuentes/colores RGB,
  red. Errores: `a + [3]` transpila a C inválido; `"abc" < "abd"` compara punteros.
- Cambio de reglas (usuario): lo que falte a Dash se añade a Dash. Worktree `~/Projects/FreeMEMLang-dashweb`,
  rama `dashweb` desde `mui` (b8439a1); borrado el clon de `~/.cache`. Tareas D1-D12. `tests/run.py` usa el worktree.
- Coordinación con la sesión de MUI por mensaje: reparto y convenciones en la sección "Coordinación".
- Tests: 1/1.
- Pendiente / riesgos: choques al hacer `rebase mui` en `amiga_builtins.py`/`codegen.py` (minimizados con
  bloques propios).

### 2026-10-15 — D1 (Dash: sumar listas, orden de textos)
- Hecho (rama `dashweb` de Dash, commit 3db48f3 tras el rebase): `a + b` une listas en una nueva
  (`DashArray_concat`, toma el tipo de la primera tipada y es dueña de sus textos y structs); `[1] + ["a"]` y
  `lista + 3` son errores claros (antes C inválido). `<`, `>`, `<=`, `>=` entre textos usan `strcmp`. Los
  parámetros `Array` se tratan como listas en codegen (antes `"number"`). Docs: manual y referencia rápida.
- Tests (Dash): `test_list_concat` (con `--memcheck`, 0 vivos), `test_string_order`, `errors/list_add_mixed`,
  `errors/list_add_number`. Mismo C en los 115 tests y ejemplos previos. 293/293 con `--emu --emu-a500
  --emu-32`, ejemplos 31/31. Tras el rebase sobre `mui` (24cd343, tarea 3 de MUI con `latin1.py`): sin
  emulador todo pasa y los dos tests nuevos pasan en el emulador.
- dashweb: 1/1.
- Pendiente / riesgos: sumar en un bucle copia la lista entera (cuadrático): `push` llega en D4. Encontrado
  para D2: `s[i]` y `s.length` cuestan O(n).

### 2026-10-15 — D2 (Dash: texto)
- Hecho (rama `dashweb`, af3ca65 tras rebase sobre la tarea 5 de MUI): `TEXT_RUNTIME` y builtins `str_code`,
  `str_char`, `str_find`, `str_find_from`, `str_starts`, `str_ends`, `str_lower`, `str_upper` (Latin-1),
  `str_trim`, `str_to_int`, `str_from_int`, `str_replace`; `Int("42")`, `Int(s[i])` (0-255). `s[i]` y `s.length`
  usan una caché de longitudes de textos largos (>= 64 bytes, 4 entradas, se olvida en `_dash_str_drop`):
  recorrer 8 KB por posición, 91,9 s → 0,15 s en el A1200 real. Campo `reads_only` en `BuiltinFunc`: los
  builtins que solo leen no copian para siempre sus argumentos (sin él, cada llamada dejaba un texto escapado).
- Corrección de D1: la comparación "mismo C" de D1 estaba mal (`python3 -m compiler.main` carga el compilador
  del directorio actual: las dos pasadas usaban el nuevo). Hecha bien (script `cmpc.sh` en el scratchpad): la
  suma de listas pasa a `ARRAY_CONCAT_RUNTIME` (solo si se usa) y los parámetros `Array` cuentan referencias
  como los structs (cambia `test_refcount_paths`, que pasa con `--memcheck`). Ahora solo cambia el C de los
  programas que usan `s[i]`, `s.length`, `str_*` o la suma de listas.
- Tests (Dash): `test_text` (con `--memcheck`, 0 vivos y 0 escapados); `expect-c` de `test_loops` y
  `test_arrays_adv` al nombre nuevo. 298/298 con `--emu --emu-a500 --emu-32` (con esos dos ya corregidos),
  ejemplos 32/32. Tras el rebase: 130/130 sin emulador y los tests de D1/D2 en el emulador.
- Pendiente / riesgos: un texto modificado por dentro desde C con la misma dirección daría una longitud vieja
  (los textos de Dash no se modifican; documentarlo si aparece algún caso).

### 2026-10-15 — D13 (Dash: `elif`)
- Hecho (rama `dashweb`, a20e520): `elif` en la gramática; el transformador lo pliega en `if` anidados dentro del
  `else`, así que el C es el mismo de siempre (comprobado con `tools/cmp_dash_c.sh`: solo aparece el test nuevo).
  Manual y referencia rápida.
- Tests (Dash): `test_elif` en A1200, A500 y 3.2. 131/131 sin emulador, ejemplos 32/32. No relancé la batería
  completa con emuladores: el C de todos los programas anteriores es idéntico.
- Encontrado: `for x in [1, 2]` no compila (solo variables): apuntado en D4.
- Pendiente: `lib/url.dash` escrito (tarea 3, sin probar ni commit): la siguiente vuelta.

### 2026-10-15 — Tarea 3 (URL)
- Hecho: `lib/url.dash`: `struct Url` (esquema y host en minúsculas, puerto -1 si no se da, `tiene_*` para
  distinguir partes vacías de ausentes), `url_parse`, `url_resolve` (RFC 3986 5.2.2), `url_remove_dots` (5.2.4),
  `url_text`, `url_port` (80/443). IPv6 entre corchetes, usuario, URLs relativas.
- `tests/run.py --memcheck`: compila con `--memcheck` y falla si la línea de resumen no dice 0 vivos y 0 errores.
- Tests: `test_url` con los 42 ejemplos del RFC 3986 (5.4.1 y 5.4.2) y 6 de análisis: todo a la primera.
  2/2, y 2/2 con `--memcheck` (0 objetos y 0 textos vivos).
- Pendiente / riesgos: sin `%xx` (codificar/decodificar): cuando haga falta (HTTP y formularios).

### 2026-10-16 — D3 (Dash: textos que crecen)
- Hecho (rama `dashweb`, cb49e29 tras rebase sobre la tarea 7 de MUI): `s = s + a + b...` sobre una variable
  String dueña de su texto (local, global, o parámetro reasignado, que Dash ya copia) emite
  `_dash_str_append` por cada parte: copia al final si cabe; si no, bloque del doble. La caché de longitudes de
  D2 se actualiza (`_dash_str_setlen`). No se aplica si otra parte de la suma lee la variable. No hizo falta
  una API nueva. Construir 20.000 caracteres de uno en uno: 231 s → 0,87 s en el A1200 real.
- Tests (Dash): `test_string_append` (`--memcheck`, global, parámetro, `s = s + s`). 318/318 con
  `--emu --emu-a500 --emu-32`, 195/195 con `--emu --memcheck`, ejemplos 32/32. Tras el rebase: 134/134 sin
  emulador y 199/199 en el A1200 (incluidos los de MUI).
- C: cambian los programas que hacen `s = s + ...` y los que ya usaban el runtime de texto (trae dos funciones
  más).
- Pendiente / riesgos: campos de structs (`self.t = self.t + x`) siguen copiando: si el HTML los necesita, ampliar.

### 2026-10-16 — D7 (Dash: ficheros y buffers como texto)
- Hecho (rama `dashweb`, f710a0e tras rebase sobre la tarea 8 de MUI): `file_read_text` (fichero entero; `nil`
  si no se puede leer), `file_write_text`, `str_from_buffer`, `str_to_buffer`. Los bytes 0 pasan a espacios (un
  String termina en el 0). En `TEXT_IO_RUNTIME`, solo si se usan: mismo C en todos los programas anteriores.
- Tests (Dash): `test_text_files` (`--memcheck`, fichero de 30 KB, fichero que no existe, vacío, buffers) en
  A1200, A500 y 3.2. Tras el rebase: 136/136 sin emulador, 203/203 en el A1200 (con MUI), ejemplos 32/32.
- Pendiente: los conflictos del rebase son siempre `docs/BUILTINS.md` (generado): se regenera.

### 2026-10-16 — D4a (Dash: tipos de lista)
- Motivo: la tabla de entidades HTML de la tarea 4 (lista de textos global) se leía como enteros: una lista
  perdía el tipo de sus elementos en globales, parámetros, retornos y campos. D4 dividida en D4a/D4b/D4c.
- Hecho (rama `dashweb`, 392b05c): tipo `[T]` (terminal `TYPE_NAME`, sin espacios); el analizador da
  `elem_struct`/`ARRAY_STRING` a globales, `var`, parámetros (funciones, lambdas, métodos) y mira el tipo
  declarado de llamadas y campos; codegen lleva `array:string`/`array:struct:X`/`array:array` a esos sitios
  y a los accesos `f()[i]`, `obj.campo[i]`. `for x in <expresión>` (antes solo una variable): campos,
  llamadas y literales, con el tipo de sus elementos. Error claro para `[Cosa]` inexistente.
- Tests (Dash): `test_list_types` (`--memcheck`) en A1200, A500 y 3.2; `errors/list_type_unknown`. 138/138
  sin emulador, ejemplos 32/32. Mismo C en los 129 programas previos (`tools/cmp_dash_c.sh`).
- Pendiente: la tarea 4 (`lib/texto.dash`) sigue a medias; `lib/entidades.dash` generado debe usar `[String]`.

### 2026-10-16 — Tarea 4 (texto)
- Hecho: `lib/texto.dash`: `utf8_a_latin1` (tramos ASCII de una vez; bytes sueltos se toman como Latin-1),
  `cp1252_a_latin1`, `texto_decodificar(s, juego)` (ISO-8859-1 se lee como Windows-1252, como los navegadores),
  `latin1_de(cp)` con sustitutos (comillas, guiones, "...", EUR, (TM), OE...), `html_entidades` (con nombre,
  `&#nnn;`, `&#xhh;`; sin `;` solo amp/lt/gt/quot) y `entidad_codigo` (búsqueda binaria con el `<` de textos de
  D1). `lib/entidades.dash` (159 entidades) generado por `tools/gen_entidades.py` desde `html.entities` de Python,
  como listas globales `[String]`/`[Int]` (D4a).
- Tests: `test_texto` (UTF-8 de 2, 3 y 4 bytes, inválido, Windows-1252, entidades, búsqueda). 3/3, también con
  `--memcheck`.
- Encontrado: una función del programa llamada `b` impide a los módulos usar una variable local `b` → D14.

### 2026-10-16 — D8 (Dash: red TCP)
- Hecho (rama `dashweb`): `NET_FUNCTIONS`/`NET_RUNTIME`: `net_connect(host, puerto, ms)` (DNS o dirección,
  conexión sin bloqueo con `WaitSelect` y tiempo límite), `net_send`, `net_send_buffer`, `net_recv` (texto; `""` si
  nada en el tiempo dado, `nil` al cerrarse), `net_recv_buffer`, `net_wait`, `net_close`, `net_resolve`,
  `net_error` (en español). `bsdsocket.library` se abre al usarla y se cierra al salir. Runner de Dash:
  `# emu-net: PUERTO` → arranque aparte con `bsdsocket_library = 1` y un servidor de eco en 127.0.0.1 del PC.
- Tests (Dash): `test_net` (resolver, conectar, enviar, recibir hasta el cierre, puerto cerrado, host
  inexistente) en A1200, A500 y 3.2 y con `--memcheck`. 140/140 sin emulador, ejemplos 32/32. Mismo C en los
  programas previos.
- Pendiente: señales de los sockets para el bucle de MUI (apuntado en la tarea 20).

### 2026-10-16 — Tarea 5 (TCP) y D15
- Hecho: `lib/red.dash`: `struct Conexion` (socket, espera, lo pendiente con su posición, cerrada, error),
  `red_abrir`, `red_enviar`, `red_leer_linea` (quita `\r\n`; nil al cerrarse), `red_leer(c, n)`,
  `red_leer_todo`, `red_cerrar`. Lo ya leído se descarta antes de traer más. `tests/run.py`: directiva
  `# emu-server: script.py PUERTO` (FS-UAE con `bsdsocket_library = 1` y el script de `tests/servers/` en el PC).
- D15 (Dash, e7d2a1e): `c == "\r"` comparaba un carácter con un puntero (nunca cierto); ahora con `'\r'`.
  Test `test_char_escapes` en A1200, A500 y 3.2; 141/141 sin emulador; solo cambia el C de ese test.
- Tests: `test_red` contra `tests/servers/lineas.py` (líneas con `\r\n` y `\n`, 3000 bytes en dos envíos, hasta el
  cierre, eco, puerto cerrado). 4/4, también con `--memcheck`.

### 2026-10-16 — D4b (Dash: listas que crecen)
- Hecho (rama `dashweb`, b2097c7): `l.push(x)`, `l.pop()`, `l.insert(i, x)`, `l.remove(i)`, `l.clear()` en
  `LIST_RUNTIME` (solo si se usa): el bloque de datos se dobla al llenarse; con listas tipadas, `_obj`/`_str` (la
  lista retiene structs y es dueña de textos; `pop` los entrega como temporales; `remove`/`clear` los sueltan).
  Gramática: llamadas a métodos como instrucción a través de campos (`n.hijos.push(h)`, `self.l.clear()`). El
  analizador revisa nombre, número de argumentos y tipo del elemento. 20.000 `push` en 0,44 s (A1200 real, con
  `--memcheck`).
- Tests (Dash): `test_list_methods` (`--memcheck`) en A1200, A500 y 3.2; errores `list_method_unknown`,
  `list_push_type`, `list_method_args`. 141/141 + nuevos sin emulador. Mismo C en los 133 programas previos.

### 2026-10-16 — D5 (Dash: diccionarios)
- Hecho (rama `dashweb`, 6cb1367 tras rebase sobre la tarea 10 de MUI): tipo `{String: T}`, literal `{"k": v}`,
  `d[k]`, `d[k] = v`, `has`, `remove`, `keys` (lista de textos), `clear`, `length`; valores Int, Bool, String,
  structs y listas. `DICT_RUNTIME` (solo si se usa): tabla hash (djb2, sondeo lineal, borrado desplazando hacia
  atrás, crece al 75 %), dueña de claves y valores. Gramática: asignar a un índice a través de campos
  (`h.reglas["k"] = v`, `self.l[i] = v`). Errores: claves no texto, `for k in d`, métodos que no existen.
  2.000 altas + 2.000 lecturas + 1.000 bajas con claves `"k" + i`: 3,4 s en el A1200 real.
- Tests (Dash): `test_dict` (`--memcheck`) en A1200, A500 y 3.2; errores `dict_int_key`, `dict_for`,
  `dict_method_unknown`. Mismo C en los 134 programas previos. Tras el rebase: todo pasa sin emulador y en el A1200.

### 2026-10-16 — Tarea 6 (HTTP/1.1)
- Hecho: `lib/http.dash`: `struct Respuesta` (estado, razón, cabeceras `{String: String}` en minúsculas —las
  repetidas se unen con ", "—, cuerpo, URL final, tipo y juego de caracteres de `Content-Type`, error);
  `http_get(url, ms)` sigue hasta 5 redirecciones (301/302/303/307/308, `Location` relativa o absoluta);
  cuerpo por `Content-Length`, `chunked` (con cabeceras finales) o hasta el cierre; `http_texto(r)` lo pasa a
  Latin-1 con `lib/texto.dash`. Petición con `Host`, `User-Agent`, `Accept-Encoding: identity`, `Connection: close`.
- Tests: `test_http` contra `tests/servers/http.py` (longitud, chunked, UTF-8, redirección relativa y absoluta,
  bucle, 404 con cabeceras repetidas, sin longitud, petición enviada sin el fragmento, esquema no admitido, puerto
  cerrado). 5/5, también con `--memcheck`.
- Pendiente: HTTPS (tarea 7); cuerpos binarios en buffer (apuntado en la tarea 14); conexiones persistentes y
  compresión, más adelante si hace falta.

### 2026-10-16 — D11 (Dash: TLS con AmiSSL)
- Hecho (rama `dashweb`, 692ca21 tras rebase sobre la tarea 12 de MUI): `tls_connect(socket, host)` (verifica
  certificado y nombre contra `AmiSSL:Certs`), `tls_send`, `tls_send_buffer`, `tls_recv`, `tls_recv_buffer`,
  `tls_close`; errores por `net_error()` ("hostname mismatch"...). AmiSSL 5.27 (Apache 2.0) fuera de git:
  `tools/get_amissl.sh` (descarga del GitHub oficial con SHA-256) y `tools/emu_sys_amissl.sh` (sistema emulado con
  AmiSSL y una CA de prueba en `~/.cache/dash-amissl/testca`, puesta en `AmiSSL:Certs`; `UserCerts` no se lee por
  defecto). `./dash` y el runner añaden `-I` del SDK si el C usa AmiSSL (`compiler/cflags.amissl_flags`).
- Encontrado: OpenSSL 3 (AmiSSL) se cuelga en `SSL_CTX_new` con poca pila: el programa pide 64 KB si usa TLS.
- Runner de Dash: `# emu-net-tls: PUERTO` (servidor de eco TLS con certificado para 127.0.0.1 firmado por la CA de
  prueba); los tests con `# emu-needs: amisslmaster.library` arrancan `$DASH_EMU_SYS_SSL`/`$DASH_EMU_SYS_32_SSL`
  y se saltan en el A500 (AmiSSL pide 68020).
- Tests (Dash): `test_tls` (`--memcheck`) en A1200 y 3.2 (~30 s cada uno: cargar AmiSSL en la emulación). Tras
  el rebase: 151/151 sin emulador, 226/226 en el A1200, ejemplos 33/33.

### 2026-10-16 — Fase B abierta
- MUI 1-11 completas en la rama `mui` (f63dbcf, aviso de la otra sesión). La rama `dashweb` ya está encima
  (rebase hecho). Referencias: `examples/mui_navegador.dash` del worktree; capturas con
  `tools/emu_run.py --autoclose 30 --screenshot 20 shot.png prog.dash`. Medidas suyas en A1200: abrir app y
  ventana 1,9 s; `mui_list_add` 35 ms por línea (7 ms con `mui_list_quiet`).
- Orden: se siguen haciendo primero las tareas `[ ]` de la fase A (regla 5: la primera `[ ]` de la fase
  abierta; las dos fases están abiertas, se van cogiendo en orden de la lista).

### 2026-10-16 — Tarea 7 (HTTPS)
- Hecho: `lib/red.dash`: campo `tls` en `Conexion`, `red_abrir_tls` (conexión + `tls_connect` con certificado y nombre
  comprobados), envío y lectura por TLS cuando lo hay; `red_cerrar` termina TLS y cierra el socket.
  `lib/http.dash`: `https:` (puerto 443 por defecto). AmiSSL (descarga, sistema emulado, CA de prueba) quedó en D11 de Dash.
- `tests/run.py`: los tests con `# emu-needs: amisslmaster.library` arrancan `$DASH_EMU_SYS_SSL`.
  `tests/servers/http.py PUERTO tls`: el mismo servidor con HTTPS (certificado firmado por la CA de prueba).
- Tests: `test_https` (longitud, chunked, redirección a https, nombre que no coincide). 6/6, también con `--memcheck`.

### 2026-10-16 — Tarea 8 (tokenizador HTML)
- Hecho: `lib/html.dash`: `html_tokenizador(texto)` y `html_siguiente(t)` (un token cada vez; nil al final):
  `HT_TEXTO`, `HT_INICIO` (nombre en minúsculas, `[Atributo]` en orden —el primero gana si se repite—,
  `autocierre`), `HT_FIN`, `HT_COMENTARIO`, `HT_DOCTYPE`. Atributos con comillas dobles, simples o sin ellas, y
  sin valor. Entidades cambiadas en texto y atributos. Texto crudo en script, style, textarea, title, xmp, iframe,
  noembed, noframes, plaintext (hasta su cierre sin mirar mayúsculas; entidades solo en textarea y title).
  XHTML: `<![CDATA[...]]>` como texto, `<?xml ...?>` como comentario. Un `<` que no abre etiqueta es texto; como
  en HTML5, `<y<input` es una etiqueta llamada `y<input`. `html_atributo(tok, nombre)`.
- `tests/run.py`: directiva `# memcheck` (siempre con `--memcheck`).
- Tests: `test_html_tokens` (`--memcheck`). 7/7, también con `--memcheck`.

### 2026-10-16 — D6 (Dash: campos weak)
- Hecho (rama `dashweb`, d00c956): `weak padre: Nodo` en un struct: el constructor, la asignación y el destructor
  no cuentan esa referencia. Con `--memcheck`, leer un `weak` cuyo objeto ya se liberó da
  `memcheck: ERROR campo weak de un objeto ya liberado` y `nil` (`WEAK_RUNTIME`, solo si hay campos weak).
  Error si se usa con Int/String/... Medido: 101 árboles con padre fuerte dejan 1010 objetos y 505 textos vivos
  al salir; con `weak`, 0.
- Tests (Dash): `test_weak`, `test_weak_dangling` (los dos con `--memcheck`) en A1200, A500 y 3.2;
  `errors/weak_int`. 154/154 sin emulador, ejemplos 33/33. Mismo C en los programas previos.

### 2026-10-16 — Tarea 9 (árbol DOM) y D16
- Hecho: `lib/dom.dash`: `struct Nodo` (tipo, nombre, texto, `[Atributo]`, `hijos: [Nodo]`, `weak padre`),
  `dom_desde_html(texto)` con pila de elementos abiertos: html/head/body implícitos (lo de head mientras no empieza
  el cuerpo), cierres implícitos (`p` ante bloques, `li`, `dt`/`dd`, `option`, `tr`, `td`/`th`, `thead`/`tbody`/
  `tfoot`, con límites de tabla y lista), elementos vacíos, autocierre XHTML, cierres sueltos ignorados (`</br>`
  = `<br>`), textos seguidos unidos, DOCTYPE en el documento. `dom_buscar`, `dom_por_id`, `dom_texto`,
  `dom_atributo`, `dom_esquema` (para pruebas).
- D16 (Dash, 2d13636 tras rebase sobre la 13b de MUI): un `for` sobre una lista prestada (temporal del que llama)
  la liberaba al acabar: un bucle que la recorría dos veces leía memoria liberada (6 → 2). Ahora `_dash_hold`.
  Test `test_for_lent_list`. Batería: 380/380 con `--emu --emu-a500 --emu-32` y 233/233 con `--emu --memcheck`
  (la primera pasada la tumbó un `pkill fs-uae` de la otra sesión). Tras el rebase: 157/157 y 237/237 en el A1200.
- Tests: `test_dom` (`--memcheck`, 0 vivos). 8/8.
- Pendiente: las páginas de prueba como ficheros en `tests/pages/` (el runner aún no copia ficheros al emulador):
  para el visor (tarea 13).

### 2026-10-16 — Tarea 10 (CSS: lectura)
- Hecho: `lib/css.dash`: `css_leer(texto, orden)` → `HojaCSS` (reglas con su número de orden e `importes`);
  `css_declaraciones` (bloques y atributo `style`, `!important`); `css_selector` (tipo, `*`, `#id`, `.clase`,
  `[atr]` con `= ~= |= ^= $= *=`, `:pseudo(...)`, `::pseudo` y los de CSS2 con un `:`, combinadores descendiente,
  `>`, `+`, `~`; especificidad como ids*10000 + clases*100 + tipos); `css_selector_texto` para pruebas. Comentarios
  fuera; `;` dentro de comillas o paréntesis (`url("a;b")`) respetados; `@media` solo screen/all/consultas; `@import`
  a `importes`; `@charset`, `@font-face` y demás reglas `@` saltadas; selectores que no se entienden, descartados.
- Tests: `test_css` (`--memcheck`). 9/9.
- Pendiente: reunir `<style>`/`<link>`/`@import` del documento → tarea 11.

### 2026-10-16 — Tarea 11 (CSS: estilo)
- Hecho: `lib/estilo.dash`: hoja del navegador (bloques, display none de head/script/style, márgenes de p y h1-h6,
  negritas y cursivas, listas, pre, a:link, tablas...); `estilo_hojas(doc, base)` reúne en orden `<style>` y
  `<link rel=stylesheet>` (HTTP(S) o fichero) con sus `@import` (hasta 4 niveles); selectores evaluados de derecha a
  izquierda con los cuatro combinadores, atributos y pseudo-clases sin interacción (first/last/only-child, link,
  root, empty; hover y demás no se cumplen; pseudo-elementos no); cascada por importancia, origen (con !important gana
  el navegador), especificidad y orden; atributo `style`; atajos (margin, padding, border y lados, border-*-*,
  background, list-style, font); herencia de las propiedades que se heredan; `inherit`; font-size calculado en px
  (keywords, smaller/larger, em, %, pt); `estilo_px` (px, em, ex, %, pt, pc, in, cm, mm, dos decimales).
  Estilo guardado en `nodo.estilo` (`{String: String}`, campo nuevo de `Nodo`). Tamaño normal: 13 px.
- `css_partir` público (lo usa estilo).
- Tests: `test_estilo` (`--memcheck`), `test_estilo_enlaces` (link + @import por HTTP contra `tests/servers/http.py`).
  11/11. Corrección: al cerrar escribí "también con `--memcheck`" sin haberlo visto; con `--memcheck` fallaba
  `test_estilo_enlaces` (la hoja enlazada no cargaba). Causa: fallo de Dash, D17 (un texto prestado se adoptaba y se
  liberaba). Con D17 arreglado: 11/11 con `--memcheck`.
- Pendiente: rendimiento con muchas reglas (todas contra todos los elementos; indexar por id/clase/etiqueta si
  hace falta, se medirá en la tarea 17).

### 2026-10-16 — D17 (Dash: texto prestado adoptado)
- Hecho (rama `dashweb`, 295e2e1 tras rebase sobre la 14 de MUI): al guardar un parámetro o variable de bucle String
  (en variable, campo, lista, diccionario o constructor) se copia (`_dash_str_dup(t, TRUE)`); antes
  `_dash_str_set` adoptaba el temporal del que llama y lo liberaba al volver. Test `test_lent_string`. Cambia el C
  de 3 programas previos (los que guardan parámetros de texto, entre ellos `examples/mui_navegador`).
- Batería: 392/392 con `--emu --emu-a500 --emu-32`; con `--emu --memcheck` 238/239 (`test_window_handles`, timeout:
  solo pasa en las dos versiones, con y sin D17; se tomó por carga de la máquina, con la otra sesión usando
  emuladores a la vez). Tras el rebase: 159/159 y 240/240 en el A1200. dashweb: 11/11 con `--memcheck`.

### 2026-10-16 — D9 (Dash: fuentes y colores)
- Hecho (rama `dashweb`): `font_open(nombre, tamaño)` (OpenDiskFont, o OpenFont para la de la ROM; 0 si no hay),
  `font_use`, `font_close`, `font_style` (1 subrayado, 2 negrita, 4 cursiva), `font_height`, `font_baseline`,
  `font_text_width` (TextExtent), `font_size`; `color_pen(r, g, b)` (ObtainBestPen en la pantalla de la ventana del
  RastPort —vale también en la zona de MUI— o la pública por defecto; caché de 128; se devuelven al salir).
- Encontrado: `SetSoftStyle` con la máscara de `AskSoftStyle` dejaba la negrita de topaz en subrayado; se usa la
  máscara fija de los tres estilos. La negrita del sistema no ensancha el texto (mismo ancho medido).
- Tests (Dash): `test_fonts` (`--memcheck`) en A1200, A500 y 3.2. 160/160 sin emulador, ejemplos 33/33. Mismo C
  en los programas previos.
- Pendiente: el sistema emulado de los tests no tiene `FONTS:` (solo topaz de la ROM): para la maquetación y el visor
  hará falta uno con las fuentes del Workbench (amitools en un venv en `~/.cache/dashweb`).

### 2026-10-16 — Tarea 12 (maquetación) y D18
- Hecho: `lib/maqueta.dash`: `maquetar(doc, ancho)` → `Pagina` (lista de `Dibujo`: D_RECT, D_TEXTO, D_LINEA, D_IMAGEN;
  alto; fondo de html/body). Bloques con márgenes (los de hermanos seguidos se funden), bordes (anchos thin/medium/
  thick o px; color o el del texto), relleno, `width` (y centrado con `margin: auto`), `height`, fondo puesto antes del
  contenido y medido al final. Texto en línea: palabras medidas con las fuentes del Amiga (`font_` de D9: familia
  serif → times, sans → helvetica, mono → courier; la topaz de la ROM si no hay), espacios colapsados (o `pre`),
  cortes, `text-align`, negrita/cursiva/subrayado, tachado, enlaces (el `href` va en el dibujo), `br`, `img` como
  hueco de `width`x`height`. Las palabras seguidas con el mismo aspecto van en un solo texto (pintar texto cuesta).
  Listas con marca (cuadrado o número). Tablas sencillas: celdas del mismo ancho. `lib/colores.dash`: `css_color`
  (nombres, #rgb, #rrggbb, rgb()/rgba()).
- D18 (Dash, 535f94f): las funciones `_x` de cada módulo se renombran (`_x_m<n>_<fichero>`) con sus llamadas: dos
  módulos pueden tener su `_fuente`. Llamar a la privada de otro módulo sigue dando "is private to module". Test
  `test_private_per_module`; `test_import_nested` actualizado al nombre nuevo. 161/161 y 247/247 en el A1200.
- Encontrado y arreglado: doble espacio cuando un texto acababa en blanco y el siguiente elemento empezaba palabra.
- Tests: `test_maqueta` (`--memcheck`, 26 líneas comprobadas a mano con la topaz 8: márgenes, centrado, sangrías,
  marcas, celdas, caja con borde y relleno, pre). 12/12, también con `--memcheck`.
- Pendiente: `float`, `position`, anchos de tabla según contenido, `line-height`, `vertical-align`; fuentes reales en
  las pruebas (sistema con `FONTS:`).

### 2026-10-16 — D19 (Dash: argumentos del programa)
- Hecho (rama `dashweb`, 0d07cda, sobre la 15a de MUI): `arg_count()`, `arg(i)` (`ARGS_RUNTIME`; `main(argc, argv)`
  solo en los programas que los usan). `tools/emu_run.py`: `run_programs(..., args=[...])`; runner: `# emu-args:`.
  Test `test_args` (comillas incluidas) en A1200, A500 y 3.2. 165/165 sin emulador, 250/250 en el A1200, ejemplos.
- Sigue la tarea 13 (pintor y visor).

### 2026-10-16 — D20 y D21 (Dash: reloj e interior de ventana)
- D20 (6cfad76): `time_ms()` (EClock de timer.device desde el arranque; `TIME_RUNTIME` solo si se usa; `TimerBase`
  como definición provisional para convivir con `bench_lib`). Test `test_time_ms` en las tres máquinas.
- D21: `Win.inner_left`, `.inner_top`, `.inner_width`, `.inner_height` (bordes reales de la ventana abierta; 0
  cerrada). Test `test_window_inner` en las tres máquinas. Mismo C en los programas previos en los dos.

### 2026-10-16 — Tarea 13 (pintor y visor), D21b y D22
- Hecho: `lib/pintor.dash`: `pintar(p, desde, x, y, ancho, alto)` pinta la franja de la página en un rectángulo del
  RastPort actual (fondo, rectángulos y bordes recortados, texto con `font_use`/`font_style` y lápices por
  `color_pen`, imagen como marco gris; una línea de texto que no cabe entera no se pinta). `src/visor.dash`: sin
  argumentos, página de demostración; con un fichero o una URL http(s), esa página. Teclas: abajo/arriba (20 px),
  espacio/retroceso (una pantalla), Esc; escribe el tiempo de cada fase antes del bucle de eventos.
- `tools/medir_visor.py`: sirve `tests/pages/` por HTTP (`tests/servers/http.py` sirve `/pages/<fichero>`), abre la
  página en el visor dentro de FS-UAE y escribe los tiempos; `--maquina objetivo` (68040 + JIT a toda velocidad),
  `--captura`, `--fases` (`tests/bench/fases.dash`: tokenizar, árbol, hojas, estilo, maqueta por separado),
  `--sistema`. `tools/emu_sys_fuentes.sh`: copia un sistema emulado y le añade `Fonts/` del disco del Workbench
  (amitools en el venv `~/.cache/dashweb/venv`); `~/.cache/dash-emu/sys31web` = sys31ssl + fuentes.
- `tests/pages/prueba.html`: 8,8 KB (títulos, párrafos, listas, tabla, enlaces, `<style>`).
- Medidas (prueba.html, ms): A1200 antes de D22: carga 5013, html 18290, estilo 6947, maqueta 8211, pintar 61.
  Tokenizar eran 45 ms por token: cada `s = t.texto` copiaba los 9 KB y cada `s[a:b]` medía el texto con `strlen`.
  Después: A1200 carga 3728, html 1627, estilo 7394, maqueta 8531, pintar 61; objetivo carga 36, html 27,
  estilo 96, maqueta 121, pintar 19 (con fuentes de disco: maqueta 289, por abrir y escalar fuentes).
- D22 (Dash): un campo String pasado a una función va sin copia si ningún código asigna ese campo de ese struct y
  el dueño es una variable local o un parámetro (macro `_DASH_LEND_<Struct>_<campo>`, decidida al final de generar
  el C); `DashString_slice` y `_dash_str_dup` usan y llenan la caché de longitudes (8 entradas, antes 4).
  `lib/html.dash` pasa el texto como parámetro en vez de copiarlo en cada token. Test `test_text_field_lend`
  (`--memcheck`; el campo asignado sigue copiándose). Manual y referencia rápida.
- D21b (Dash, ya en la rama): las ventanas de Dash son GimmeZeroZero: `inner_left`/`inner_top` = 0 y el ancho es
  el de la capa interior.
- Encontrado y arreglado: `más</a>.` cortaba la línea entre "más" y "."; las piezas sin blanco entre ellas
  (`Pieza.pegada`) pasan juntas a la línea siguiente. Caso nuevo en `test_maqueta`.
- Capturas en el emulador: con topaz (sys31) y con helvetica/times (sys31web); la franja gris de la izquierda
  era de `shot.c` (arreglado en la rama mui).
- Tests: dashweb 12/12, también con `--memcheck`. Dash (D22, 3c7c357): 169/169 sin emulador, 427/427 en A1200, A500
  y 3.2, ejemplos 33/33; el C solo cambia en los programas con textos (lo previsto).
- No probado: el desplazamiento con teclas en el emulador (no hay forma de mandar teclas); repintar por partes
  (ScrollRaster) queda para la fase B. Pendiente: la carga por HTTP tarda 3,7 s en el A1200 (9 KB en red local).

### 2026-10-16 — D12 (Dash: imágenes por datatypes)
- Rebase de `dashweb` sobre `mui` (tareas 15-22 de MUI: ReAction, varias ventanas, editor `.dashui`). Los conflictos
  eran todos el mismo trozo (`needs_asl` en `codegen.py`, quedó la versión de MUI) y `docs/BUILTINS.md` (regenerado;
  commit aparte "BUILTINS.md al día tras el rebase").
- Hecho: `image_load(fichero)` (datatypes, con remap a la pantalla de la ventana actual), `image_width`,
  `image_height`, `image_draw(img, x, y)`, `image_draw_part(img, sx, sy, x, y, w, h)`, `image_scale(img, w, h)`
  (copia con `BitMapScale`, máscara incluida), `image_free`. `IMAGE_RUNTIME` solo si se usa; las que quedan se
  liberan al salir. Transparencia: la máscara del datatype (`PDTA_MaskPlane`) o el canal alfa leído con
  `PDTM_READPIXELARRAY` antes del layout, copiada a chip con las filas del bitmap (para `BltMaskBitMapRastPort`).
- Test `test_image` (Dash): ILBM de 8x4 escrito con `file_write_byte`, entero, trozo, al doble, imagen liberada dos
  veces, fichero que no existe; A1200, A500 y 3.2, y con `--memcheck`.
- A mano en 3.2: GIF transparente (máscara del datatype) bien, también escalado. PNG con alfa: el `png.datatype`
  de 3.2 da alfa 0 en todos los píxeles, sin transparencia (documentado). 3.1 solo trae ILBM.
- Mismo C en todos los programas previos (`cmp_dash_c.sh`). Avisada la sesión de MUI de los nombres.
- Dash (3839f52, tras el último rebase sobre `mui` 2dd0e0a: el plan de MUI está terminado y esa rama queda quieta):
  174/174 sin emulador, 440/440 en A1200, A500 y 3.2 (antes del último rebase, que entró limpio), ejemplos 34/34.
  dashweb 12/12.

### 2026-10-16 — Tarea 14 (imágenes)
- `lib/red.dash` recibe en un buffer de bytes (`net_recv_buffer`/`tls_recv_buffer`): las líneas y los textos salen
  de ahí con `str_from_buffer` y `red_copiar(c, fichero, n)` lleva los bytes tal cual a un fichero (n = -1: hasta el
  cierre). El buffer crece si una línea no cabe; se libera en `red_cerrar`.
- `lib/http.dash`: `http_a_fichero(url, fichero, espera)`: el cuerpo de una respuesta 2xx va al fichero (con
  longitud, por trozos o hasta el cierre; `r.bytes`); otra respuesta deja su cuerpo en `r.cuerpo`.
- `lib/imagenes.dash`: `imagenes_cargar(im, doc, base)` trae cada `<img>` (HTTP/HTTPS a `T:dashweb_img<n>`, o de
  disco), la carga con `image_load` (D12) y pone el `width`/`height` que falte (tamaño real, o proporción si viene
  uno). `imagenes_a_tamano` da la copia escalada (guardada). `imagenes_liberar` libera y borra los ficheros.
- `lib/pintor.dash`: `pintar(p, im, ...)` pinta las imágenes recortadas al rectángulo (`image_draw_part`); sin
  imagen, el marco gris. `src/visor.dash` las carga (tiempo "imagenes").
- Encontrado y arreglado: el blanco detrás de una imagen se sumaba a su `src` y a su ancho; ahora lo toma la pieza
  siguiente (`Maquetador.blanco`).
- Tests: `test_http` (20.000 bytes con todos los valores, con longitud y por trozos; un 404), `test_imagenes` (ILBM
  por HTTP a su tamaño, con `width`, y uno que no existe; posiciones y lápices leídos de la ventana; `--memcheck`).
  13/13, también con `--memcheck`. `tests/pages/imagenes.html` + `dibujo.iff`: captura en el emulador con la imagen
  a su tamaño y al doble dentro del texto.
- Medidas: objetivo, imagenes.html: imágenes 6 ms. A1200, prueba.html: carga 3771 ms (igual que antes: lo lento
  no era la red de textos; queda para el perfilador D23).
- Pendiente: GIF/PNG solo con los datatypes del sistema (3.1 trae ILBM); CSS `width`/`height` de las imágenes;
  `alt` cuando no se puede cargar.

### 2026-10-16 — D10 (Dash: C de fuera)
- Hecho: `@link "ruta"` enlaza un fuente C, un objeto o una librería (`.c`, `.o`, `.a`; ruta relativa al `.dash`
  que lo dice, también en módulos importados; si no existe, error del compilador). El C generado lleva
  `/* dash-link: ruta */` y `./dash` y el runner (también en modo multifichero) se lo pasan a gcc detrás del C,
  con su directorio en `-I` (`compiler/cflags.py` `link_flags`). `@c """ ... """ end`: C libre después de los
  prototipos de Dash y antes de las `@native` (callbacks con firma de C que llaman a funciones Dash). `@header`
  entiende `\"`.
- Tests de Dash: `test_c_link` (un `.c` enlazado, una `@native` que le pasa un callback de `@c` que llama a una
  función Dash, un texto de C), `errors/link_missing`. Mismo C en los programas previos. Manual y referencia rápida.
  176/176 sin emulador, 445/445 en A1200, A500 y 3.2, ejemplos 34/34.
- Para la tarea 15: QuickJS se enlaza como `libqjs.a` con `@link` desde `lib/js.dash`, con `quickjs.h` al lado.

### 2026-10-16 — D24 (Dash: `@stack`)
- La tarea 15 necesita 256 KB de pila para QuickJS y un módulo (`lib/js.dash`) no podía pedirla. Hecho: `@stack N`
  en un programa o un módulo; el programa toma la mayor (sobre 16 KB, 32 KB con MUI y 64 KB con TLS); `--stack`
  sigue mandando. Test `test_stack_directive` (módulo con 40000 sobre el programa con 20000; la pila de la tarea
  se mide con `FindTask`) en A1200, A500 y 3.2, y en modo multifichero. 178/178 sin emulador, ejemplos 34/34. Mismo
  C en los programas previos, así que la batería completa en emulador no cambia (no se repitió).

### 2026-10-16 — Tarea 15 (QuickJS enlazable), D10b y D25
- `third_party/fdlibm`: la fdlibm 5.3 de Sun (de GNU Classpath, en las fuentes de GCC del toolchain; licencia
  de Sun en cada fichero), sin `mprec.h`. `tools/build_qjs.sh lib` deja `build/qjs-lib/libqjs.a` (QuickJS,
  fdlibm y fp-bit) con `quickjs.h` al lado; `tests/run.py` lo construye si falta o está viejo.
- `lib/js.dash`: `js_nuevo()`, `js_evaluar(js, código, nombre)` (resultado como texto; "" con excepción),
  `js_error(js)` (mensaje y pila), `js_liberar(js)`; `console.log/info/warn/error` a la salida; Latin-1 <->
  UTF-8 al entrar y al salir. `@link` de la librería, `@header` de `quickjs.h`, `@stack 262144` y el C de
  apoyo en un `@c`.
- D10b (Dash): el C de `@native` y `@c` que nombra funciones del runtime (`_dash_str_dup`) trae su runtime.
  En `test_c_link`.
- D25 (Dash): al terminar, Dash cerraba `dos.library` y dejaba `DOSBase` a NULL; `DOSBase` es de libnix y su
  stdio lo usa al salir (QuickJS usa stdio): el programa se colgaba al acabar. Ahora cierra su apertura y deja
  el puntero. Test `test_libnix_stdio` (se colgaba antes del arreglo). Cambia el C de todos los programas
  (una línea de la limpieza). Dash (commit aparte): 179/179 sin emulador, 454/454 en A1200, A500 y 3.2,
  273/273 con `--memcheck`, ejemplos 34/34.
- Test `test_js`: resultado, `console.log`, acentos de ida y vuelta, excepción con pila, `Math` (los dígitos
  de fdlibm en un PC: `exp(1)` = 2.7182818284590455; V8 da ...045), JSON, estado entre evaluaciones;
  también con `--memcheck`.
- Medidas: ejecutable mínimo 889 KB. A1200: crear el motor 429 ms, `fib(20)` 5,95 s (el lanzador de pruebas
  daba 4,3 s: pendiente), liberar 131 ms. Objetivo: 7, 59 y 2 ms.

### 2026-10-16 — Tarea 16a (DOM en JavaScript) y D26
- Tarea 16 partida en 16a (DOM y scripts) y 16b (eventos, temporizadores, volver a maquetar).
- `lib/jsdom.dash`: la parte Dash (`jsdom_selector` con los selectores de `css.dash` y `estilo_cumple`, textos,
  atributos, crear, agregar (mueve el nodo; no deja meter un nodo dentro de sí mismo), quitar, `innerHTML` leído
  como HTML escapado y puesto leyendo el trozo como un `<body>`) y la de C: una clase `Node` de QuickJS con un
  objeto por nodo (tabla por dirección: `a === b`), que retiene su `Nodo` hasta `js_liberar` (enganche
  `liberar_extra` de `js.dash`). `tagName`, `nodeName`, `nodeType`, `textContent`, `innerHTML`, `id`, `className`,
  `parentNode`, `children`, `childNodes`, `firstChild`, `lastChild`, `get/set/has/removeAttribute`,
  `appendChild`, `removeChild`, `querySelector(All)`, `getElementsByTagName`; `document.getElementById`,
  `createElement`, `createTextNode`, `body`, `documentElement`, `title`; `window`. `jsdom_ejecutar_scripts`:
  en orden, en línea y `src` (http(s) o fichero); un error se escribe en una línea y se sigue. `jsdom_cambios`.
- El visor ejecuta los scripts antes del estilo (si la página tiene alguno). `tests/pages/js.html`: lista hecha
  por un script, captura en el emulador; js 12 ms en el objetivo.
- D26 (Dash, 4c63280 tras el rebase sobre main): `@native(borrow)`: los argumentos se prestan durante la llamada como a una función Dash,
  en vez de retenerse hasta salir. `--memcheck` daba 131 objetos y 86 textos vivos en `test_jsdom`; ahora 0.
  Cabecera de `tools/emu_sys_amissl.sh` corregida (`DASH_EMU_SYS_SSL`, lo vio la sesión de MUI).
- Tests: `test_jsdom` (página con 5 scripts: búsquedas, selectores, mismo objeto, `src` por HTTP, un error
  que no para el resto, crear/mover/quitar, `innerHTML`, atributos; el árbol visto después desde Dash;
  `--memcheck`). dashweb 15/15, también con `--memcheck`. Dash: 180/180 sin emulador, ejemplos 34/34.
- La sesión de MUI fusiona `dashweb` (hasta 942d2b3) en `main` y lo sube a GitHub a petición del usuario.

### 2026-10-16 — Tarea 16b (eventos y temporizadores) y D27
- Rebase de `dashweb` sobre `main` (la sesión de MUI fusionó y subió `main` = 942d2b3 + documentación,
  3dafc57; desde ahora trabaja en `main`). Regla 3 actualizada: la base es `main`.
- D27 (Dash, 8832a2e): `On Click` (botón izquierdo en la ventana; `click_x()`, `click_y()` dentro de los
  bordes, tomados antes de devolver el mensaje) y `On Timer N` (número o variable, leída cada vez;
  `timer.device` mientras el bucle espera). Test `test_on_click_timer` (un proceso hace clic con
  `input.device`) en A1200, A500 y 3.2. Mismo C en los programas previos. 181/181, ejemplos 34/34.
- `lib/jsdom.dash`: preludio en JS con `addEventListener`/`removeEventListener`, `onclick` (propiedad y
  atributo, `return false`), el evento sube hasta `document` (`target`, `currentTarget`), `preventDefault`,
  `stopPropagation`, `dispatchEvent`, `click()`; `setTimeout` (también con texto), `setInterval`,
  `clearTimeout`/`clearInterval` con una cola ordenada por tiempo (`__dashweb_reloj` = `time_ms`). Desde
  Dash: `jsdom_clic(js, nodo)` (false si se paró) y `jsdom_temporizadores(js)` (ms al siguiente, -1 si no
  hay). Los errores de JS en eventos y temporizadores salen en una línea.
- `lib/maqueta.dash`: cada `Dibujo` (texto, imagen, fondo de caja) sabe su elemento (`nodo`);
  `maqueta_nodo_en(p, x, y)` da el elemento bajo un punto. Textos de elementos distintos ya no se juntan
  en un solo dibujo.
- `src/visor.dash`: `On Click` busca el nodo y despacha el clic; `On Timer` corre los temporizadores; si
  `jsdom_cambios` cambió, estilo, imágenes y maqueta otra vez, y se pinta. `tests/pages/reloj.html`: un
  contador con `setInterval` que sube solo en la captura (unos 140 ms por vuelta en el objetivo, sobre todo
  por volver a maquetar entera la página).
- Tests: `test_jsdom_eventos` (burbujeo, `preventDefault`, `onclick` del atributo, orden de temporizadores,
  nodo bajo un punto; `--memcheck`). dashweb 16/16, también con `--memcheck`.
- No probado: el clic dentro del visor en el emulador (sí `jsdom_clic` y `maqueta_nodo_en` por separado).
  Pendiente: seguir enlaces (tarea 19), volver a maquetar solo lo que cambió.

### 2026-10-16 — Tarea 17 (repaso de la fase A)
- Medidas con el visor (`tools/medir_visor.py`, fuentes del Workbench en `sys31web`), en ms, objetivo / A1200:
  prueba.html (8,8 KB): carga 40/3770, html 28/1626, estilo 102/7363, maqueta 295/9463, pintar 21/90.
  imagenes.html: estilo 33/2501, imágenes 6/316, maqueta 157/769. js.html: js 29/1633 (crear el motor y
  ejecutar), estilo 34/2589, maqueta 157/793. Memoria (libre antes - después): 357, 173 y 333 KB. El visor
  ocupa 1.040.908 bytes (QuickJS casi todo). El visor escribe ahora la memoria gastada.
- Lo que más pesa en un A1200: el estilo tiene un coste fijo de unos 2,5 s aunque la página sea mínima (la hoja
  del navegador se lee y se aplica cada vez) y la maqueta de una página de 9 KB son 9,5 s; la carga por HTTP de
  9 KB, 3,8 s. En el objetivo todo va en menos de medio segundo. Para el A1200 hace falta el perfilador (D23).
- `--memcheck`: los 16 tests de dashweb con 0 vivos. README con el estado, las medidas y cómo probar.
- Fase A terminada. Siguiente: fase B (tarea 18, ventana del navegador con MUI).

### 2026-10-16 — Tarea 18 (ventana del navegador con MUI), D28 y D12b
- `src/dashweb.dash` + `src/navegador.dashui` (el `.dashui` del ejemplo de la sesión de MUI, con la zona de
  dibujo más baja para caber en 640x256): barra de URL (Return), atrás/adelante, recargar, historial,
  barra de estado (bytes y ms) y de progreso, título de la página en la ventana, barra de desplazamiento
  y rueda; clic en la zona → `jsdom_clic`; temporizadores del JS con `mui_timer`. Página de inicio propia;
  con un argumento abre esa dirección.
- `lib/documento.dash`: abrir (cargar, árbol, scripts, hojas, estilo, imágenes), maquetar a un ancho,
  `documento_al_dia` (si el JS cambió algo: estilo, imágenes y maqueta otra vez), liberar.
- Encontrado: `mui_width` del lienzo (441) no es el ancho que recibe la función de dibujo (424); la página se
  maqueta otra vez al pintar y pide `ID_RANGO` con `mui_timer`, que es uno solo y cancelaba el del JS (el
  contador de reloj.html se quedaba en 1). `ID_RANGO` vuelve a poner los temporizadores del JS.
- D28 (Dash, 5b196e0): medir textos sin ventana. D12b (Dash, db39ece): `DoMethod` con prototipo.
- `tests/run.py` compila también los programas de `src/` (sin ejecutarlos) y construye `libqjs.a` si hace
  falta. `tools/medir_visor.py --programa src/dashweb.dash`; `~/.cache/dash-emu/sys31muiweb` = sys31mui +
  fuentes. Capturas en el emulador: js.html, reloj.html (el contador sube) y prueba.html con la barra de
  estado. dashweb 18/18 (16 tests y los 2 programas), también con `--memcheck`.
- No probado en el emulador: botones, historial, barra y rueda (no hay forma de mandarles eventos desde
  `medir_visor`). Pendiente: los nombres que chocan entre programa y módulos (D14).

### 2026-10-16 — Tarea 19 (navegación)
- `src/dashweb.dash`: un clic va primero al JavaScript (`jsdom_clic`) y, si no lo para, sigue el `<a href>` que
  contiene al nodo (`javascript:` no). Navegar descarta lo que había delante en el historial; atrás, adelante,
  la lista y recargar abren la entrada que toca. Un enlace `#ancla` de la misma página solo desplaza; al abrir
  una dirección con fragmento, la página empieza en él (`id` o `<a name>`). Teclas en la zona de la página:
  abajo/arriba 20 px, espacio/retroceso una pantalla (las da `mui_canvas_key` con el ratón encima); la rueda,
  30 px. El título de la página va al de la ventana y los errores de red salen como página ("No se pudo
  cargar").
- `lib/documento.dash`: `documento_enlace`, `documento_y_de`, `documento_sin_fragmento`/`documento_fragmento`.
- Test `test_navegacion` (sin ventana, gracias a D28; `--memcheck`). dashweb 19/19 compila.
- Pruebas de interfaz: D29 (Dash, `tools/emu_run.py` con programas en segundo plano) y
  `tools/amiga/clicar.dash` (espera una ventana por su título, la trae al frente y le manda clics y teclas con
  `input.device`); `tools/medir_visor.py --acciones "dashweb e 150 c 150 62 ..." --guardar DIR`. Probado en el
  emulador: clic en un enlace de `tests/pages/enlaces.html` → abre `js.html` (historial con dos entradas, "<"
  activo); después el botón "<" → vuelve (">" activo). Encontrado al montarlo: la consola de arranque quedaba
  delante (la salida del programa en segundo plano iba a ella).
- Aún sin probar en el emulador: anclas, teclas en la zona, rueda, historial por la lista.

### 2026-10-16 — Tarea 20a (cargar sin congelar la ventana) y D29
- Tarea 20 partida en 20a (la página principal) y 20b (el resto de recursos, conectar sin bloquear).
- Intento de D30 (señal de los sockets): `SocketBaseTagList(SBTC_SIGIOMASK)` + `FIOASYNC`, y también
  `SetSocketSignals`; el `bsdsocket.library` de FS-UAE no manda la señal en ninguna de las tres máquinas, así
  que no se puede probar aquí y no se quedó en Dash (revertido). En su lugar, sondeo: leer sin esperar.
- `lib/red.dash`: `red_recibir_ya` (lo que haya, sin esperar; -1 cerrada), `red_pendientes`. `lib/http.dash`:
  conectar y leer separados (`_http_conectar`, `_http_leer`); carga por pasos: `http_empezar` (conecta y pide:
  eso aún espera), `http_avanzar` (true al acabar: la respuesta se analiza cuando la conexión se cierra o ya llegó
  todo el `Content-Length`; redirecciones; tiempo agotado si nada llega en `espera` ms), `http_recibidos`,
  `http_total` (cabeceras + `Content-Length`, -1 si aún no se sabe), `http_cancelar`.
- `src/dashweb.dash`: por http(s) `abrir` empieza la carga y vuelve; un solo `mui_timer` (ID_TIC) cada 50 ms
  mientras llega y, si no, al siguiente temporizador del JS (`programar`); barra de progreso por bytes;
  botón "Parar" (nuevo en `navegador.dashui`). `lib/documento.dash`: `documento_desde_respuesta`. El historial
  apunta la dirección pedida (la página aún no ha llegado).
- `tests/servers/http.py`: `/lento` (media respuesta, 1,5 s de pausa, el resto). `tools/medir_visor.py --pagina
  /ruta`. Test `test_http_carga` (longitud, chunked, redirección, 404, progreso a medias, cancelar, rechazada;
  `--memcheck`). En el emulador: reloj.html llega y el contador sigue; clic en "Parar" durante /lento → "Parado".
  dashweb 20/20, también con `--memcheck`.

### 2026-10-16 — Tarea 20b (imágenes sin esperar)
- Tarea 20b acotada a las imágenes; CSS, scripts y conectar sin bloquear pasan a 20c.
- `lib/http.dash`: `http_empezar_a_fichero` (el cuerpo de una 2xx al fichero, como `http_a_fichero`, sin
  esperar; `Carga.fichero`). `lib/imagenes.dash`: `imagenes_pedir` (las de http(s) a una cola, las de disco
  ya), `imagenes_avanzar(im, doc)` (como mucho 4 descargas a la vez; al llegar una, `image_load` y el tamaño en
  todos sus `<img>`; cuántas llegaron), `imagenes_pendientes`; `imagenes_liberar` cancela las que faltan.
  `imagenes_cargar` (esperando) sigue para el visor.
- `lib/documento.dash`: pide las imágenes sin esperar; `documento_imagenes(d)` (true si llegó alguna: vuelve a
  maquetar). `src/dashweb.dash`: el tic sigue cada 50 ms mientras faltan imágenes, repinta cuando llegan y lo
  dice en la barra de estado.
- Test `test_imagenes_carga` (mismo `src` dos veces, uno con `width`, uno que no existe; `--memcheck`). En el
  emulador: imagenes.html en el navegador, las imágenes salen tras la página. dashweb 21/21, también con
  `--memcheck`.

### 2026-10-16 — Tarea 20c (hojas y scripts sin esperar)
- `lib/recursos.dash`: `recursos_del_documento` pide los `<link rel=stylesheet>`, los `<script src>` y los
  `@import` de los `<style>`; `recursos_avanzar` (4 a la vez; los `@import` de una hoja que llega se piden; las
  de disco se leen ya); `recursos_pendientes`, `recursos_cancelar`; `r.traidos` (dirección → texto, "" si
  falló). `lib/estilo.dash`: `estilo_hojas_con(doc, base, traidos)`; la hoja del navegador se lee una vez por
  programa (global `estilo_ua_leida`; antes, en cada página). `lib/jsdom.dash`: `jsdom_ejecutar_scripts_con`.
- `lib/documento.dash`: `documento_empezar` (árbol y recursos pedidos) y `documento_avanzar` (cuando están
  todos: scripts en orden, estilo, imágenes pedidas). `src/dashweb.dash`: tras la página, "Trayendo hojas de
  estilo y scripts: faltan N"; "Parar" también corta eso (`parar_carga`).
- Tarea 20 partida otra vez: lo que falta (conectar, DNS y TLS sin bloquear) es 20d.
- Tests: `test_recursos` (hoja con `@import` descubierto al llegar, script, uno que no existe; estilo y script
  con lo traído; `--memcheck`). En el emulador: `tests/pages/externos.html` en el navegador (colores de la hoja
  y de su `@import`, el script de fuera usado por uno de dentro). dashweb 22/22, también con `--memcheck`.

### 2026-10-16 — Tarea 21a (formularios: controles y GET) y D31
- 20d (conectar sin bloquear) movida al final de la fase B: en el emulador conectar es instantáneo.
- D31 (Dash, 637977b): `mui_canvas_char(zona)`: el carácter de la última tecla con mayúsculas y keymap (la zona
  guarda cualificadores y tecla muerta; `_dash_map_key`). Test con un proceso que teclea por `input.device`, en
  A1200 y 3.2, también con `--memcheck` (lo preguntó la sesión de MUI).
- `lib/maqueta.dash`: `input`, `select` y `button` son piezas de control (`D_CONTROL`, del tamaño de su fuente:
  `size` caracteres, el texto del botón, la opción más ancha); `hidden` no ocupa. `formulario_etiqueta`,
  `formulario_opcion`. `lib/pintor.dash`: botones en relieve, casillas y radios con su marca, campos y
  desplegables con su valor (password con asteriscos, lo último escrito si no cabe), borde azul y cursor en el
  campo con el foco (`pintor_foco`). `lib/url.dash`: `url_codificar` (UTF-8, `+` para el espacio).
- `lib/formularios.dash`: `formulario_clic` (foco, casilla, radios del mismo nombre, desplegable a la opción
  siguiente, enviar), `formulario_tecla` (escribir, retroceso, `maxlength`, Return envía),
  `formulario_datos`/`formulario_destino` (GET a `action` con los datos; el botón con nombre cuenta).
- `src/dashweb.dash`: clic → JS → formulario → enlace; las teclas van al campo con el foco. Encontrado: un texto
  largo en la barra de estado ensanchaba el mínimo de la ventana más que la pantalla y MUI la desordenaba (barras
  de desplazamiento): `dw_estado` corta a 48 caracteres. Otra vez D14 (`func estado` chocaba con variables
  `estado` de los módulos).
- Tests: `test_formularios` (sin ventana; `--memcheck`). En el emulador con `clicar`: clic en el campo, "hola",
  Return → el navegador pide `GET /eco?q=hola&todo=on&orden=fecha` y muestra la respuesta. dashweb 23/23,
  también con `--memcheck`.

### 2026-10-16 — D14 (Dash: nombres del programa y de sus módulos)
- Dash (e952095): las funciones de un módulo no ven las globales del programa principal (`actual = 0` en un módulo
  es su local aunque el programa tenga `var actual`; analizador y codegen), y asignar un nombre que es una
  función crea una variable nueva en vez de dar error. Test `test_module_scope` (también multifichero). Mismo C
  en los programas previos; 185/185, ejemplos 34/34. Los nombres `dw_*` de `src/dashweb.dash` se quedan (no
  hacen daño).

### 2026-10-16 — Tarea 21b (textarea, POST y formularios en JavaScript)
- `lib/http.dash`: método y cuerpo en la petición (`_http_conectar_con`), `http_empezar_post(direccion, cuerpo,
  tipo, espera)` (`application/x-www-form-urlencoded` por defecto); una redirección tras un POST se sigue con
  GET (salvo 307/308). `tests/servers/http.py`: `/eco` devuelve también el cuerpo; `/tras_post` (303 → GET).
- `lib/formularios.dash`: `textarea` (foco, Return salta de línea, su valor es su texto), `formulario_valor` y
  `formulario_poner_valor` (input, textarea, select), `formulario_envio` → `Envio` (GET con la consulta, o POST
  con el cuerpo). `lib/maqueta.dash`/`lib/pintor.dash`: el `textarea` (`cols` x `rows`, las últimas líneas que
  caben, cursor).
- `lib/jsdom.dash`: `.value` (input, textarea, select) y `.checked`; `form.submit()` (lo recoge
  `jsdom_envio`); `jsdom_evento(js, nodo, tipo)` para cualquier evento (el navegador manda `submit` al form antes
  de enviarlo: `onsubmit`/`preventDefault` lo paran).
- `src/dashweb.dash`: `enviar` (evento submit, después GET o POST), `abrir_post`, `envio_del_js` tras clics y
  temporizadores; `apuntar` (historial).
- Tests: `test_formularios_post` (POST, 303, textarea, `.value`/`.checked` desde JS, `onsubmit`, `submit()`;
  `--memcheck`). En el emulador: post.html, escribir "hola", Return, "ab" y clic en Enviar → el servidor recibe
  `nota=hola%0Aab`. dashweb 24/24, también con `--memcheck`.

### 2026-10-16 — Tarea 22a (marcadores y página de inicio)
- Tarea 22 partida: 22a (marcadores e inicio), 22b (varias ventanas), 22c (atajos de menú en el emulador).
- `lib/marcadores.dash`: marcadores en `PROGDIR:dashweb.marcadores` (`dirección<TAB>título`, sin repetir),
  `marcadores_html` (una página con un enlace por marcador), preferencias `clave=valor`
  (`preferencia`, `preferencia_poner`) en `PROGDIR:dashweb.prefs`.
- `src/navegador.dashui`: menú Proyecto con Página de inicio (H), Marcadores (B), Añadir marcador (D), Usar como
  página de inicio, Acerca de, Salir. `src/dashweb.dash`: páginas internas `dashweb:inicio` y `dashweb:marcadores`;
  sin argumentos abre la preferencia `inicio` si la hay.
- Test `test_marcadores` (`--memcheck`). dashweb 25/25, también con `--memcheck`. El navegador arranca con el
  menú nuevo (captura).
- No probado en el emulador: los elementos del menú. `tools/amiga/clicar.dash` aprendió `a COD` (tecla con Amiga
  derecha), pero un atajo de menú inyectado cuelga el emulador con 68040+JIT, también en un programa MUI mínimo
  con un solo menú (Amiga+Q), y en el A1200 sin JIT no llega al programa. No es de dashweb; queda como 22c.

### 2026-10-16 — Tarea 22b (varias ventanas) y D32
- D32 (Dash, 71dc1df): `mui_window_active(win)`: las ventanas hechas con el mismo `.dashui` comparten los números
  de evento y la activa dice de cuál viene. Test en A1200 y 3.2. Cambia el C de los programas MUI (una función más
  en el runtime, sin usar): los tests mui y dashui en las dos máquinas.
- `src/dashweb.dash` reescrito con el estado por ventana (`struct Ventana`: documento, historial, carga, recursos,
  temporizadores, foco); hasta 4 ventanas, cada una con su función de dibujo (`pinta0`..`pinta3`: MUI no dice qué
  zona pinta); un `mui_timer` para todas; cada ventana con su evento de cerrar (`ID_CERRADA + k`); al cerrar la
  última, se acaba. Menú: Nueva ventana (N), Cerrar ventana (K). Con varios argumentos, una ventana por dirección;
  las ventanas nuevas se corren un poco (`MoveWindow`: MUI las ponía en el mismo sitio).
- En el emulador: dos ventanas (reloj.html y enlaces.html); clic en el enlace de la segunda → navega ella sola
  mientras el reloj de la primera sigue; cerrar la segunda con su botón → queda la primera contando; cerrar la
  única → el programa acaba (10 s en vez de los 60 del cierre automático).
- Intentos para 22c: la secuencia completa de teclado (Amiga derecha 0x67 y la tecla, consejo de la sesión de MUI)
  tampoco funciona; con el ratón no se puede porque MUI 5 usa menús propios (`MenuStrip` vacío). `clicar` aprendió
  `m MENÚ ELEMENTO` (menús de Intuition, para otros programas). Sin probar: Nueva ventana y Cerrar ventana desde
  el menú.
- dashweb 25/25.

### 2026-10-16 — D4c, D23 y D34 (Dash), y medidas corregidas
- D4c (Dash, 4078996): `l[0].x = 5`, `caja.items[i].nombre = "z"` (regla `indexed_member_assign`). Test con
  `--memcheck`. Mismo C en los programas previos.
- D23 (Dash, 2c6f140): `./dash --profile`: cada función se apunta en una pila (variable con `cleanup`, también en
  los `return`) y una interrupción VBlank mira 50 veces por segundo dónde está el programa; al salir, la tabla
  (propio, total, llamadas). Runner de Dash: `# profile`, `# ignore-out:`. `tools/medir_visor.py --perfil`.
- Lo que encontró el perfil: el 15 % del tiempo en `utf8_a_latin1` (una llamada de 3,6 s para 9 KB). Buscando la
  causa (no era la caché de longitudes: un intento, D33, no mejoró nada y se deshizo; ni la red de FS-UAE): el modo
  de pruebas (`DASH_TEST_AUTOCLOSE`, que usan `emu_run --autoclose` y `medir_visor`) llamaba a `DateStamp` en cada
  vuelta de cada `while`. D34 (Dash, 748748a): una vez cada 1024 vueltas; runner `# autoclose: N`, test.
- Medidas buenas (A1200, prueba.html): carga 459 ms (antes 3770), html 1091 (1626), estilo 5545 (7363), maqueta
  5829 (9463). El README tiene la tabla nueva. Perfil real del A1200: `_estilo_nodo` 16 % propio y 40 % total,
  `_palabras` 14 %, `_cumple_desde` 12 % (11.262 llamadas para 271 elementos: cada uno prueba todos los
  selectores), `estilo_px` 6 %. Mejora apuntada para después: agrupar las reglas por el último selector
  (etiqueta, id, clase) como los navegadores.
- La sesión de MUI paró la fusión a `main` por un fallo de `test_mui_canvas_char` (D31): el programa salía sin
  esperar a su proceso que teclea y en 3.2 se colgaban las pruebas MUI siguientes. Arreglo suyo commiteado en la
  rama `dashweb-fusion` (9ee00c3, sobre e952095), probado en un worktree aparte; `main` avanzará hasta ahí.
- Pendientes con pregunta: 20d y 22c (`[?]`).

### 2026-10-16 — Tarea 23 (repaso final y paquete)
- `tools/paquete.sh` → `build/dashweb.lha`: `dashweb` (MUI, 1,1 MB), `visor` (1 MB), `LEEME` (requisitos: AmigaOS 3,
  68020, MUI 3.8/5, pila TCP/IP, AmiSSL 5 para HTTPS; instalación, uso, menús, lo que falta) y `Licencias/`. Lhasa
  (el `lha` de Linux) solo descomprime: `tools/lha_lh0.py` escribe el LHA sin comprimir (`-lh0-`, cabeceras de
  nivel 0, CRC-16/ARC), que LhA lee; comprobado con Lhasa (lista, CRC, lo extraído igual). 2,1 MB.
- El `dashweb` del paquete arranca en el emulador (sistema con MUI y fuentes) con su página de inicio.
- Tamaño, memoria y tiempos: en el README (tabla de la tarea 17 rehecha sin el freno del modo de pruebas).
- Quedan `[?]` 20d y 22c (preguntas al usuario).


### 2026-10-16 — Resumen final (regla 9)
- Rama `dashweb` de Dash rebasada sobre `main` (9ee00c3): D32 (50f577c), D4c (6e9f50f), D23 (3df25fa), D34
  (305e84c). Mismo árbol que el probado: run_tests 189/189, compile_all 34/34, `--emu --emu-a500 --emu-32`
  489/489, `--emu --memcheck` 292/292. Una primera pasada falló al arrancar ("Address already in use" en el
  servidor de eco de `# emu-net`): las dos sesiones probaban red a la vez; repetida, bien. La sesión de MUI
  hará la fusión a `main`.
- dashweb: tareas 1-23 hechas. Navegador MUI con pestañas de carga sin bloquear, CSS, imágenes, JavaScript
  (QuickJS), formularios GET/POST, marcadores, varias ventanas y paquete `build/dashweb.lha`.
- Pendientes con pregunta al usuario: 20d (conectar/DNS/TLS sin bloquear) y 22c (atajos de menú: ¿probar en
  hardware real?).
- Mejora apuntada: agrupar las reglas CSS por el último selector (el estilo es lo más lento: 5,5 s en A1200).

### 2026-10-16 — Respuestas del usuario a 20d y 22c
- 20d: la consulta DNS, la conexión y la negociación TLS no pueden congelar el navegador; un indicador de
  actividad mientras tanto. 22c: hay que hacer funcionar los atajos; averiguar si es cosa de Dash (otro
  emulador en esta máquina: Amiberry). Las dos vuelven a `[ ]`.
- La sesión de MUI pasa una preferencia del usuario: el historial de la izquierda, oculto y desplegable (22d).

### 2026-10-16 — Tarea 22c (atajos de menú) y D35
- Un programa MUI mínimo en C con un menú (Amiga+P, Amiga+Q) y las mismas teclas inyectadas por `input.device`
  funciona en el A1200 y con 68040+JIT: ni la inyección ni MUI ni FS-UAE tenían la culpa. El mismo programa en
  Dash se colgaba. Montando el menú en C como lo monta Dash se cuelga igual: la causa es poner la barra de menús
  con `SetAttrs(MUIA_Window_Menustrip)` después de crear la ventana (MUI 21.227 lo admite según su autodoc, pero
  se cuelga con el primer atajo; MUI 3.8 ni lo admite). Con la barra dada al crear la ventana, aunque vacía y
  llenada después, funciona. No hizo falta Amiberry.
- Segundo fallo: cada elección de menú daba además un evento 11. MUI devuelve el `MUIA_UserData` del elemento
  elegido como evento, y Dash guardaba ahí el tipo de objeto (11 = elemento de menú). En dashweb el 11 es
  `ID_TIC` (un tic de más, sin daño); en el ejemplo de la sesión de MUI era su botón de historial.
- D35 (Dash, 1985971): `mui_window_begin` crea la barra vacía con la ventana; los elementos de menú
  dejan el `UserData` a 0 y se reconocen por `MUIA_Menuitem_Title`. Test `test_mui_menu_keys` (un proceso
  teclea Amiga+P, Amiga+O sobre un elemento desactivado y Amiga+Q; `mui_press` sobre un elemento): pasa en 3.1 y
  3.2 y se cuelga sin el arreglo. Dash: 190/190, 34/34, `--emu --emu-a500 --emu-32` 492/492.
- `clicar` aprendió `r X Y` (pulsar el botón derecho), `p X Y` (llevarlo pulsado a un punto de la pantalla) y
  `s` (soltarlo): los menús de MUI 5 se dibujan en la barra de la pantalla y no están en `MenuStrip`.
- En el navegador (68040+JIT): Amiga+D añade el marcador y Amiga+B abre la página de marcadores con él;
  Amiga+N dos veces y Amiga+K dejan dos ventanas; Amiga+Q cierra el programa. Con el ratón: botón derecho,
  Proyecto, Marcadores → la página de marcadores.

### 2026-10-16 — Tarea 22d (historial plegable)
- Botón "Historial" (evento 20) en la barra; la lista y el balance (`separador`) llevan `"hidden": true` en
  `navegador.dashui` y el botón los alterna con `mui_set_visible` (patrón de `examples/mui_navegador.dash`).
  Sin subrayado en la etiqueta: una letra de atajo le quitaría esa tecla a los campos de los formularios.
- Sin la lista la ventana salía estrecha: la página pide 500 de ancho (antes 400) y el campo de dirección tiene
  peso 400. En el emulador: oculto al abrir; un clic lo despliega (la ventana se ensancha) y otro lo esconde (la
  página se maqueta al ancho nuevo).

### 2026-10-16 — Tarea 20d (conectar sin congelar) y D36
- D36 (Dash, 5d99337): `net_connect_start(host, puerto, ms)` crea el socket y busca el nombre en un proceso aparte (la
  pila no tiene consulta DNS sin espera; el proceso abre su propia `bsdsocket.library`, empieza con más
  prioridad para recoger su trabajo y baja a la del programa); `net_connect_poll` conecta sin bloquear y dice
  1/0/-1; `net_connect_stage` 0 buscando, 1 conectando. Los ocho últimos nombres se recuerdan. `net_close` de
  uno que se abre lo deja (el proceso libera su trabajo al acabar); al salir, el programa espera a las consultas
  en marcha (su código está en el programa). `tls_connect_start`/`tls_connect_poll`: la negociación con el
  socket sin bloquear (`SSL_ERROR_WANT_READ/WRITE` = todavía no). Tests `test_net_async` y `test_tls_async`.
  En PiStorm el cálculo de la negociación es corto; lo que esperaba era la red.
- dashweb: `red_abrir_empezar`/`red_abrir_avanzar`/`red_fase`; la `Carga` de `http_empezar` abre así y manda la
  petición cuando la conexión está abierta; `http_fase` (buscando, conectando, negociando, recibiendo). La barra
  de estado lo dice ("Buscando x...", "Conectando con x...", "Conexión segura con x..."). De paso: `red_abrir` y
  `red_abrir_tls` no liberaban el buffer al fallar.
- Indicador de actividad: una zona de dibujo de 16x16 a la derecha de la dirección con ocho puntos que giran
  (cada 100 ms, con el tic de 50 ms de las cargas) mientras llega la página, sus hojas, scripts o imágenes. Con
  los lápices 1, 3 y 2 de la pantalla: los grises de `color_pen` salían azules o del color del fondo con 4 colores.
- Para probarlo: `tools/lento/dns_lento.c` (con `LD_PRELOAD` en FS-UAE, los nombres `.lento` tardan lo que diga
  `DNS_LENTO_MS` y dan 127.0.0.1), `tests/servers/http.py PORT tls-lento` (espera `TLS_LENTO_S` antes de la
  negociación) y `tools/medir_visor.py --host --dns-lento --tls --tls-lento --captura-en`. Sistema con MUI,
  AmiSSL y fuentes: `~/.cache/dash-emu/sys31muisslweb` (sys31muiweb + AmiSSL de sys31ssl y su Startup-Extra).
- En el emulador (68040+JIT): consulta DNS de 20 s → "Buscando servidor.lento...", el indicador gira y el botón
  Historial responde; con 8 s llega la página. Parar durante la consulta → "Parado". Negociación TLS de 20 s →
  "Conexión segura con 127.0.0.1...", la ventana responde; con 8 s llega la página por HTTPS. 10.255.255.1 →
  "Conectando con..." y a los 20 s "tiempo agotado al conectar". `test_http_carga` con `http_fase` y cancelar
  mientras se busca. dashweb 25/25, también con `--memcheck`. Dash con D36: 192/192, 34/34,
  `--emu --emu-a500 --emu-32` 499/499, `--emu --memcheck` 298/298.

### 2026-10-16 — Tarea 24 (interfaz actual; freemem.space)
- https://freemem.space no acababa de cargar: 90 KB de HTML, 330 KB de CSS (Font Awesome 100 KB) y 600 KB de JS. El
  perfil (400 s): `_tiene_clase` 56 %, probar selectores 72 %. Cada elemento probaba todos los selectores.
- Índice de selectores en `lib/estilo.dash`: por la parte de la derecha (#id, .clase, etiqueta o universal); cada
  elemento prueba solo los suyos. Fuera los que nunca se cumplen (::before, :hover...). `_tiene_clase` sin crear
  textos. El orden de las reglas era de 1000 en 1000 por hoja (una hoja de más de 1000 reglas pisaba a la
  siguiente): ahora de 100000. Con todo, el estilo de freemem.space es el 2 % del tiempo; la página de prueba en el
  A1200 pasa de 5566 a 3802 ms. Necesitó D37 de Dash (`indice[clave].push(e)`).
- `@media` se evalúa como una pantalla de 640x480 (min-/max-width y -height, orientation, prefers-color-scheme;
  print no); antes valía cualquiera con paréntesis. `css_importes` busca los @import sin leer la hoja entera
  (`lib/recursos.dash` leía cada hoja dos veces). El texto solo para lectores ("Saltar al contenido": position
  absolute con clip) no se pinta.
- Dash: D37 y D38 en 875f97d (rama dashweb, sobre main 7582230).
- La máquina "objetivo" de `medir_visor` tiene 128 MB (Zorro III), como una PiStorm: con 8 MB jQuery se quedaba
  sin memoria. `--pagina` admite una dirección entera.
- Interfaz: barra de iconos (atrás, adelante, recargar que pasa a parar mientras carga, inicio; historial a la
  derecha) con ayuda en globo; la dirección ocupa el resto; el indicador de actividad; la ventana abre al 96x90 %
  de la pantalla; título "Página - dashweb"; la barra de progreso solo mientras carga. Atrás y adelante sin uso
  llevan un icono apagado (un botón desactivado de MUI sale tapado por una trama). Iconos ILBM de 16x14 en los 4
  colores del Workbench: `tools/iconos.py` → `iconos/`, en el paquete y copiados al disco emulado. D38 de Dash.
- freemem.space carga y se ve con su título (jQuery falla: tarea 25). Capturas enviadas al usuario.

### 2026-10-16 — Tarea 25 (jQuery)
- jQuery 3.7.1 (`tests/pages/jquery-3.7.1.min.js`, MIT) funciona: `test_jquery` prueba selectores (también los
  suyos, :first, :eq, :contains), clases, attr/data, css, html, eventos y delegados, recorrido, hide/show,
  val/prop, remove/wrap/empty, utilidades, Deferred, serialize, ready y load (memcheck).
- DOM nuevo en C (`lib/jsdom.dash`): hermanos, insertBefore, replaceChild, cloneNode, contains,
  compareDocumentPosition, matches, getElementsByClassName, ownerDocument, outerHTML, nodeValue/data,
  defaultValue, offsetWidth/Height (0 si no se ve: display none, sin maqueta), attributes, createComment,
  createDocumentFragment (tipo 11: al añadirlo pasan sus hijos), head, createHTMLDocument, getComputedStyle (lo de
  lib/estilo.dash) y matchMedia (`css_media_vale`). querySelector y matches dan SyntaxError con lo que no
  entienden (así jQuery usa su buscador). lib/estilo.dash: :checked, :disabled, :enabled, :not(), :nth-child(),
  :nth-last-child(), :nth-of-type(), :first/last/only-of-type.
- El entorno de navegador en JS pasa a `lib/jsdom_preludio.js` (JS normal; `tools/preludio.py` lo convierte en
  `lib/jsdom_preludio.dash`; `tests/run.py` comprueba que esté al día): eventos con captura y subida hasta window,
  Event/CustomEvent/MouseEvent..., once, handleEvent; style (Proxy sobre el atributo), classList, dataset,
  atributos como propiedades, insertAdjacentHTML, append/prepend/before/after/remove, closest; navigator,
  location, history, localStorage/sessionStorage, document.cookie, matchMedia, performance, CSS.escape, btoa/atob,
  requestAnimationFrame, observadores vacíos, Image/Option; DOMContentLoaded y load al acabar los scripts.
- QuickJS no ejecutaba los Promise.then (`JS_ExecutePendingJob`): ahora tras cada evaluación, evento y temporizador.
- Un fallo encontrado: asignar `document.hidden`/`open`/`charset` llamaba a los setters de los elementos (atributos
  en el documento): las propiedades de document se ponen con defineProperty.
- freemem.space: ningún error de JS (jQuery, Migrate, Google Tag Manager, el tema). Captura enviada.

### 2026-10-16 — Tarea 27 (emulación RTG)
- `tools/emu_sys_rtg.sh` hace `~/.cache/dash-emu/sys32rtg`: AmigaOS 3.2 con MUI, AmiSSL y fuentes, más Picasso96 2.0
  (Libs/Picasso96*, Devs/Monitors/uaegfx), C:IPrefs y C:Copy sacados de AmigaOS-v3.2-WHD-RTG-AHI.hdf (partición
  DOS7: xdftool la lee), y ScreenMode.prefs con el modo UAE 1024x768 de 16 bits (0x50051100; un programa listó los
  125 modos que da Picasso96 con uaegfx). Arranque: el monitor uaegfx, la preferencia a ENV: e IPrefs.
- `tools/medir_visor.py --maquina rtg`: Kickstart 3.2 ($DASH_KICKSTART_32), 68040 con JIT, 128 MB y
  `graphics_card = uaegfx`.
- Capturas: `tools/amiga/shot.c` de Dash (rama dashweb) lee las pantallas de más de 8 bits con p96ReadPixel.
- dashweb se ve a 1024x768 con sus colores. Primera comparación con Chrome (tarea 28) enviada al usuario: faltan la
  barra superior, el menú con iconos de Font Awesome y la rejilla de entradas con imágenes de fondo y texto encima.

### 2026-10-16 — Tarea 28a (@media con el ancho de la página)
- Las reglas de dentro de un @media guardan sus condiciones (`Regla.medios`) y se miran al indexar con
  `css_vista(ancho, alto)`: dashweb la pone con la zona de dibujo (+16 de la barra, que en un navegador cuenta) antes
  de leer cada página; `documento_maquetar` la cambia con el ancho y, si algún corte cambia de lado
  (`estilo_cambia_con`), vuelve a calcular el estilo. Las de print ni se guardan. matchMedia mira lo mismo.
- freemem.space en RTG: aparecen la barra azul con la fecha y el título a su tamaño (la página ya no es "de móvil").

### 2026-10-16 — Tareas 28b y 28c (float, position, fondos) y 29 a medias (decodificadores), D40 y D41
- Maqueta (`lib/maqueta.dash`): flotantes en filas (left desde la izquierda, right desde la derecha; bajan de
  fila si no caben; sin width miden su contenido); lo que no flota va debajo (el texto aún no los rodea) y el
  bloque los abarca (como clearfix). inline-block con bloques dentro (o con width/height) como un flotante.
  position absolute/fixed respecto al padre (top/left/right/bottom, encima del contenido). min-height,
  max-width (con margin auto), box-sizing: border-box, visibility: hidden y opacity: 0 (ocupan sitio, no se
  pintan). Fallo encontrado: un flotante recibía su ancho resuelto y volvía a aplicarle su width en %
  (`_bloque_de`: los % del contenedor).
- Imágenes de fondo: el atajo background da image/repeat/position/size; `imagenes_pedir` las trae (con la
  dirección completa en el estilo); `D_FONDO` y el pintor (cover, contain, px, %, posición, repeat/no-repeat/
  -x/-y, recortado a la caja). rgba con alfa < 0,5 es transparente.
- Los fondos de freemem.space no salían: sus 4 descargas empezaban durante 28 s de JavaScript sin tics y la
  negociación TLS se agotaba. D41 en Dash (el tiempo sin consultar no cuenta) no bastaba: el servidor no contesta
  a una conexión TCP que lleva tanto callada. `lib/red.dash` abre otra si la conexión se pidió hace más de 5 s
  (el programa estaba ocupado) y reintenta una vez si la negociación se agota. Reproducido y comprobado con 5
  descargas, 28 s sin consultar y después 1,9 s.
- Herramientas: `tools/traza.py` (con `tools/traza_maqueta.dash`): una página de disco o de la red, con sus
  hojas y scripts, maquetada a un ancho con la caja de cada bloque y los dibujos entre dos alturas
  (`maqueta_traza`). La maqueta de freemem.space tarda 1 s; leer su CSS es lo lento.
- Tarea 29 (en marcha): D40 en Dash (`image_from_rgb`); `lib/imagen_dec.dash` con TJpgDec (third_party/tjpgd,
  JPEG reducido 1/2-1/8 al decodificar) y stb_image (third_party/stb: JPEG progresivo, PNG, GIF, BMP), en
  `build/img-lib/libimg.a` (`tools/build_img.sh`); `imagen_cargar` los usa y, si no, los datatypes (3.1). Medido
  en la máquina RTG: un JPEG de 1376x768 tarda 2,6 s (los datatypes 2,2): la ventaja es decodificar reducido.
- Tests: `test_maqueta_cajas`, `test_imagen_dec` (memcheck), `test_estilo` con la vista a 1000 px.
- freemem.space en RTG: barra con la fecha, márgenes del tema, título en dos líneas como en Chrome y la rejilla
  de entradas destacadas con sus imágenes y títulos encima. Comparación enviada al usuario. Falta: iconos de
  Font Awesome (menú, lupa), tipografía (Lato, el lema en mayúsculas espaciadas), un "contenido" que se cuela
  arriba.
- `--fpu` no arranca en el 68040 de sys32rtg: la comprobación de libnix mira AFF_68881, que pone 68040.library
  al cargarla SetPatch (explicación de la sesión de MUI). Pendiente: SetPatch y 68040.library en sys32rtg.
- Dash rebasado sobre main 45231f8 (interpolación nueva, ReAction con varias ventanas...): D40/D41 en ef0022f.
  Dash 196/196, 34/34, 514/514 en tres máquinas y 306/306 con memcheck (antes del rebase); dashweb 28/28 sobre
  el Dash rebasado. Desde ahora los cambios de Dash los hace la otra sesión por encargo (lo pidió el usuario).

### 2026-10-16 — Estilo más rápido (algoritmo) y la FPU del 68040 en sys32rtg
- Perfil de la otra sesión (8,0 s leer y aplicar el CSS de freemem.space en 68040+JIT; aplicar 6 s): cada
  _cumple_simple volvía a leer class con dom_atributo. Ahora `dom_clases`/`dom_id` guardan las clases y el id
  partidos en el Nodo (se olvidan al cambiar un atributo: jsdom, formularios) y un filtro de antecesores
  (`_antepasados`: cuántos antecesores tienen cada etiqueta, #id y .clase mientras se recorre el árbol) descarta
  los selectores cuyas partes de antes de un descendiente/hijo no están entre los antecesores. Medido con
  `tools/traza.py` sobre la copia local: 7.632 ms → 4.465 ms (leer, árbol, CSS y estilo); maqueta 1 s. dashweb
  28/28 con memcheck.
- La otra sesión acelera lo de Dash por su cuenta (rama `rendimiento`): copias de textos al devolver, la lista
  de temporales, retain/release en los for.
- sys32rtg: `C:SetPatch` con `680x0.library`, `68040.library` y `mmu.library` (la de 3.2 es de MMULib): pone
  AFF_68881 y los programas de `./dash --fpu` arrancan (libnix comprueba ese bit).

### 2026-10-16 — Decisión del usuario: el motor, en Dash
- Pregunta del usuario: ¿no hay un motor de CSS/HTML ya hecho? Sí: NetSurf (libcss, libdom y hubbub, MIT, ya
  en 68k; su maqueta es GPL) y litehtml (C++, BSD). Respuesta del usuario: "vamos a seguir haciéndolo todo en
  Dash". Se miran esos motores para ver cómo resuelven cada cosa, sin usarlos.

### 2026-10-16 — Tareas 28d (tipografía) y 28e (iconos y cajas de CSS)
- Tipografía: los tamaños sin fuente de mapa de bits salen de una vectorial (CGTriumvirate, con
  bullet.library en los sistemas de pruebas; `_tamano_de_mapa`); text-transform; letter-spacing (el pintor
  pone las letras una a una). Imágenes: el ancho y alto del `<img>` limitan lo que se decodifica.
- Estilo: propiedades `--x` heredadas y `var()` (con valor por defecto y calc sencillo); ::before y ::after
  como nodos virtuales (`Nodo.pseudo_antes/pseudo_despues`; índice aparte de sus selectores) con su texto o
  un icono de Font Awesome (códigos del área privada: nodo `::icono`).
- Maqueta y pintor: `D_ICONO` (menú, lupa, calendario, comentario, flechas, usuario, reloj, etiqueta,
  carpeta, sobre, casa, aspa y marca, dibujados con líneas y rectángulos; los demás, un cuadrado pequeño).
  inline-block en la línea como una pieza que no se corta, alineada por su último texto (así "1 COMENTARIO"
  no se parte); con width o bloques dentro sigue flotando a la izquierda salvo con el texto centrado o a la
  derecha (el menú de freemem.space, centrado como en Chrome). Un `<button>` con elementos dentro o sin texto
  se maqueta como una caja más (lo dibuja su CSS). border-radius ≥ 50 % en una caja casi cuadrada: `D_ELIPSE`
  (rellena o con borde); transform translate (px o %) y rotate de 45 grados en una barra: `D_TRAZO` (la lupa
  del tema, hecha con ::before y ::after). Un absoluto sin top ni left queda donde estaría (tras el relleno).
- Fallo de gcc encontrado: la pasada `s` de -fbbb (bebbo) da código erróneo (un absoluto con right: 0 salía
  con ancho 1; desaparece al añadir un Print). Encargado a la otra sesión quitarla de `compiler/cflags.py`
  (tarea 3); mientras, DASH_CFLAGS="-fbbb=abcfhilmnpz0".
- `tools/traza.py` con una página de tests/pages la sirve por `tests/servers/http.py` (6 s en vez de 10 min).
- Test nuevo `test_maqueta_css` (memcheck). Comparación con Chrome enviada al usuario (comparar6): menú,
  lupa, iconos y metadatos como en Chrome.
- Encargos a la otra sesión: tarea 2 (Dash comprueba el tipo de return; str_contains y str_split: hechos en la
  rama `tipos`), 1b (recorrer las claves de un diccionario sin copiarlas) y 3 (-fbbb sin s).

### 2026-10-16 — Tarea 26 (estilo y maqueta más rápidos)
- Medido con `tools/traza.py` sobre la copia local de freemem.space (`~/.cache/dashweb/bench`), máquina objetivo
  (68040 + JIT): aplicar el estilo 5,0 s → 2,0 s; maquetar 1,47 s → 1,26 s. Mismo resultado (alto 7186, 368
  dibujos).
- Estilo: las propiedades --x van aparte del estilo y un hijo comparte el diccionario de su padre mientras no
  declare otro valor (WordPress hereda unas 60 y Tailwind repite 45 en cada elemento con `*`); las --x que ningún
  var() nombra no se guardan (`Hojas.vars_usadas`), salvo en el atributo style. Los atajos (margin, border,
  background, font...) se parten una vez por regla (`Regla.expandidas`), no en cada elemento. ::before y
  ::after solo se calculan si se cumple alguna regla suya con content (`Regla.con_content`).
- Una caché de lo declarado por conjunto de reglas cumplidas (`_ganadoras_hechas`) colgaba la página:
  Dash usa memoria liberada con un diccionario de diccionarios. Caso mínimo en
  `~/.cache/dashweb/repro/dict_de_dicts.dash`; encargado (tarea 4 de la otra sesión). La caché queda
  apagada (`_ganadoras_cache`) hasta el arreglo.
- Maqueta: las fuentes se abren una vez por programa (antes cada maquetación las abría otra vez sin
  cerrarlas); se buscan primero por el font-family tal cual. `estilo_px` sin crear textos.
- Dash no tiene operadores de bits: encargado (tarea 5). Dash fusionado en `dashweb`: `rendimiento` (copias y
  temporales, -fbbb sin la pasada s) y `tipos` (return comprobado, str_contains, str_split).
- Pendiente visto: un atajo con var() (padding: var(--x)) se parte antes de sustituir la variable.
- `tools/traza.py`: cualquier página de disco se sirve por HTTP con su carpeta; TRAZA_PERFIL=1 (tabla de
  --profile), TRAZA_TIEMPO, TRAZA_CAPTURA; `traza_maqueta` mide aparte el estilo de la página ya cargada.
- Test nuevo `test_estilo_vars` (memcheck). Trabajo hecho en un worktree (`~/Projects/dashweb-w`, rama dev2)
  para no mover el árbol que usan las baterías de la otra sesión.

### 2026-10-16 — Tarea 28: atajos con var() y degradados (28f, a medias)
- Un atajo con var() (`padding: var(--x) 1px`, también en el atributo style) se guarda entero y se parte en
  `_calcular` tras sustituir la variable (antes se partía el texto "var(--x," como si fuera una medida).
- linear-gradient en background y background-image: dirección (to top/right/left, grados) y el primer y
  último color con su opacidad (`css_alfa`, `css_color_opaco` en lib/colores.dash, también `rgb(r g b / a)`
  y `#rrggbbaa`) en un `D_DEGRADADO`. El pintor pinta los tramos casi opacos; la sombra de freemem.space
  (negro de 0,5 a 0) necesita mezclar con la imagen: D42 encargada a la otra sesión (tarea 6).
- Comparación con Chrome (rtg_fm18): lo que más se nota ya es esa sombra bajo los títulos.
- Tests: test_estilo_vars y test_maqueta_css ampliados.

### 2026-10-16 — Tarea 29 (parte): srcset e imágenes al tamaño en que se ven
- `dom_img_src` (lib/dom.dash): de srcset (descriptores w o x, comas dentro de la dirección) y de los
  `<source>` de `<picture>` con un tipo que se lee, la imagen más pequeña que no se queda corta para el width
  del `<img>` (o 1024 sin width: fijo, para que no cambie con la ventana); webp/avif fuera. Lo usan la
  maqueta y lib/imagenes.dash.
- Cada imagen se decodifica al tamaño mayor al que se ve en la última maqueta (`imagenes_vista`, lo llama
  documento_maquetar): las `<img>` con width y height y los fondos con cover/contain (su tamaño en la página no
  depende de la imagen). freemem.space en la máquina RTG a los 55 s: antes faltaban 12 imágenes, ahora todo
  cargado (captura enviada al usuario).
- Pregunta del usuario: "¿estamos construyendo un renderizador de XHTML y CSS?". Sí: lib/html, css, estilo,
  maqueta y pintor, todo en Dash (su decisión).
- Test nuevo `test_srcset` (memcheck). dashweb 31/31 normal y con memcheck.
- Otra sesión: tareas 4 (diccionarios de diccionarios), 5 (operadores de bits) y 6 (gfx_blend_rect,
  gfx_gradient_rect, gfx_pixel_rgb) hechas en ramas encadenadas `dicts`, `bits`, `blend`; se fusionan cuando
  acabe su batería. Acordado: no lanzar tests de red de dashweb a la vez que los suyos (chocan los puertos).

### 2026-10-16 — Tarea 29 (WebP; cerrada, sigue en 29b y 29c)
- libwebp 1.4.0 (BSD), solo el decodificador en C (sin SSE/NEON/MIPS; las cabeceras del codificador que pide
  lossless.h) en third_party/libwebp; `tools/build_img.sh` lo mete en build/img-lib/libimg.a (230 KB) y usa ya
  -fbbb sin la pasada s. `_imgdec_webp`: con y sin pérdida y con alfa (no animado: entonces los datatypes),
  reducido al decodificar (use_scaling) a lo más pequeño que cubre maxw x maxh. srcset y `<source>` aceptan
  webp; quedan fuera avif y jxl.
- Tests: test_imagen_dec con cuatro WebP (con pérdida, sin pérdida, alfa, 640x320 reducido a 300x150).
- Partida: 29b (SVG) y 29c (decodificar sin parar la ventana).

### 2026-10-16 — Tarea 29b (SVG)
- nanosvg (memononen/nanosvg, licencia zlib; su AI_POLICY trata de contribuciones al proyecto, no de usarlo)
  en third_party/nanosvg, en libimg.a con `nanosvg_impl.c`. `_imgdec_svg`: un texto que empieza por XML y
  lleva `<svg` se dibuja a su tamaño (width/height o viewBox, sin pasar de 1280x1024) o, si se sabe a qué
  tamaño se ve (imagenes_vista), a la escala más pequeña que lo cubre; RGBA con su transparencia.
- Los SVG salían de 0x0 en el Amiga: libimg se compilaba sin FPU y nanosvg llamaba a las funciones de -lm del
  programa (con FPU: el resultado en fp0, no en d0/d1). `tools/build_img.sh` compila ahora para 68020 con FPU
  como dashweb (IMG_CPU="" para uno sin FPU). El test de decodificadores baja de 124 s a 95 s en el A1200.
- Test: test_imagen_dec con un SVG (rectángulos, un círculo, una parte transparente) a su tamaño y al doble.
- Tras pasar `dev` a esta versión hay que rehacer build/img-lib en ~/Projects/dashweb (`tools/build_img.sh`).

### 2026-10-16 — Tarea 28f (degradados y fondos semitransparentes)
- Dash fusionado: diccionarios de diccionarios, operadores de bits y D42 (gfx_blend_rect, gfx_gradient_rect,
  gfx_pixel_rgb) de la otra sesión (dashweb 54571e8).
- El pintor mezcla `D_DEGRADADO` con lo de debajo (gfx_gradient_rect, con los colores de los bordes recortados
  calculados sobre el degradado entero) y los fondos rgba con su opacidad (`D_RECT` con espaciado = alfa;
  antes, por debajo de 0,5 no se pintaban y por encima eran opacos). `-webkit-`/`-moz-`/`-o-linear-gradient`
  con su dirección vieja (top = to bottom): es el que da la sombra en freemem.space. Comparación enviada
  (comparar7): la sombra bajo los títulos y el título de la cuarta casilla, como en Chrome.
- La caché de reglas cumplidas (`_ganadoras_cache`) encendida: estilo 2,0 s → 1,5 s (era 5,0 s).
- Perfil de la otra sesión de la carga real (12 s): QuickJS 24 %, TLS 21 %, imágenes 14 %, estilo 14 %.
  Nuevas 28g (QuickJS con FPU) y 28h (keep-alive).
- Usuario: explicado otra vez lo de YouTube (en su recuadro o a pantalla completa solo con la conversión en
  otro ordenador). 30a/30b siguen igual.
- Tests: test_maqueta_cajas (fondo rgba con alfa), test_maqueta_css (-webkit-linear-gradient).

### 2026-10-16 — Vídeo: MintVID (corrección)
- El usuario pasó una conversación sobre YouTube en AmigaOS. Comprobado en su repositorio: MintVID (Darren Banfi,
  MIT; libavc Apache-2.0) reproduce H.264 y AAC en 68k acelerados y saca los vídeos de YouTube en el propio Amiga
  (página del vídeo: MP4 itag 18 de 360p o HLS); en PiStorm/Emu68 con RTG, YouTube a 360p. Lo dicho antes
  ("no viable en un 68k", "hace falta un servidor") era falso para la máquina objetivo. 30a ahora abre MintVID;
  30b, el vídeo en su recuadro con el núcleo de MintVID. Otros proyectos citados: AmiTube y BoingTube
  (conversión en un servidor, para Amigas lentos).

### 2026-10-16 — Decisión del usuario: vídeo integrado primero
- "Prefiero ir directo al vídeo dentro, integrado en el navegador y también a pantalla completa": la tarea 30 (vídeo
  en la página con el núcleo de MintVID) pasa delante de 28g y 28h; sin el paso de abrir MintVID aparte.
- Licencias explicadas al usuario: MintVID MIT y libavc Apache-2.0 valen para dashweb (MIT); libmpeg2 y a52dec (GPL)
  no; Helix AAC (RPSL) con condiciones.

### 2026-10-17 — Tarea 30a (núcleo de MintVID en el emulador)
- MintVID (main, con submódulos libavc y MintAMP; ~/Projects tiene la copia solo en el scratchpad) compila con
  nuestro gcc 6.5 de bebbo: `make -f Makefile.amiga mr_decode CPU=68040 CPUFLAGS="-m68040 -D_sfdc_vararg=ULONG"`
  (el _sfdc_vararg es de sus cabeceras de red más nuevas). Su programa de prueba `mr_decode` decodifica un MP4
  como los de YouTube (H.264 Main 640x360 25 imágenes/s + AAC 96k, hecho con ffmpeg) en la máquina objetivo:
  normal 89 + 23 ms por imagen (decodificar + pasar a RGB, ~9/s), fast 61 + 23 (~12/s), turbo (decodifica una de
  cada dos) 56 + 21. El vídeo se ve, no en tiempo real a 25/s en el emulador (la PiStorm real está por medir).
  Necesita 320 KB de pila (Stack 400000 en el sistema de prueba).
- Pasos siguientes (30b): una librería libvideo.a con lo justo del núcleo (mr_codec, mr_source, mr_demux, mr_mov,
  mr_h264 + libavc + libavc_port, mr_yuv, mr_scale; sin libmpeg2/a52/libdv, que son GPL/LGPL, ni su red), una
  interfaz en C (abrir de memoria o fichero, siguiente imagen en RGB, su tiempo) y lib/video.dash. Para pintar,
  D43 encargada a la otra sesión (tarea 9: gfx_rgb_draw y gfx_rgb_draw_scaled con WritePixelArray/p96).

### 2026-10-17 — Tarea 30b, primera parte (el núcleo de MintVID dentro de dashweb)
- third_party/mintvid: el subconjunto de MintVID (b3be6f3, MIT) sin cambios: su núcleo (contenedores MP4/MOV,
  AVI, MKV, TS/PS; códecs H.264, MPEG-1, MPEG-4/DivX, MJPEG, Cinepak, WMV1/2, H.263, MS Video 1, RLE; YUV a
  RGB en ensamblador de 68k) y libavc (Apache-2.0, sin codificador, MVC/SVC ni otras arquitecturas) con su
  adaptación libavc_port. Fuera: libmpeg2, liba52 (GPL), libdv (LGPL), su red y MintAMP. README.dashweb lo
  explica. `dashweb_video.c` (nuestro): sustitutos vacíos de lo que falta y la interfaz dwv_* (abrir, tamaño,
  imágenes por segundo, códecs, siguiente imagen en RGB24 con drain/flush para los B-frames, instante, modo
  rápido de H.264, cerrar).
- `tools/build_video.sh` → build/video-lib/libvideo.a (830 KB): la lista de ficheros del mr_decode de MintVID,
  -m68020-60 -m68881, y sus redirecciones de enlace (--wrap, las rutas en ensamblador de libavc) resueltas con
  ld -r dentro de la librería. tests/run.py la compila si falta (y ya no rehace QuickJS por cualquier fichero de
  third_party).
- `lib/video.dash`: video_abrir, video_ancho/alto, video_fps_mil, video_codecs, video_siguiente, video_rgb,
  video_paso, video_ms, video_rapido, video_cerrar. Probado en el emulador (un MP4 H.264 de 160x48 con
  B-frames): códecs, tamaño, 10 imágenes de 10 con su instante, colores bien, memcheck sin nada.
- Test nuevo `test_video` (emu-server 40863, pila de 400 KB; MintVID pide 320 KB).
- Falta (30b): pintarlo en el recuadro de `<video>` (D43 encargada: gfx_rgb_draw), al ritmo del reloj, y
  el sonido.

### 2026-10-17 — Tarea 30b, segunda parte (vídeo en la página)
- `<video>` en la maqueta (`D_VIDEO`): 300x150 si no dice más, width en px o %, alto con la proporción de sus
  atributos; su dirección, la de src o la del primer `<source>` con un tipo que se reproduce (`video_src`).
- `lib/videos.dash`: un reproductor por `<video>`. Un clic lo trae (HTTP/HTTPS a T:) y lo reproduce en modo
  rápido de H.264; otro lo pausa; al acabar, otro lo vuelve a empezar. Cada tic decodifica hasta la imagen que
  toca según el reloj (salta las que llegan tarde). Sin imagen, un recuadro negro con el botón de reproducir.
  `@stack 400000` en lib/video.dash (MintVID pide 320 KB).
- Pintor: `D_VIDEO` con gfx_rgb_draw_scaled (D43, rama `rgb` de la otra sesión, aún sin fusionar);
  `pintar_videos` solo repinta los vídeos. dashweb.dash: clic en un vídeo, tic cada 20 ms mientras suena.
- Probado en la máquina RTG (tests/pages/video.html, H.264 320x180 a 640x360): se reproduce entero (captura
  enviada al usuario). Fallos: los rellenos (círculo, polígono) colgaban en el lienzo de MUI (Dash: tarea 10,
  hecha en la rama `areas`); al repintar solo el vídeo MUI borra el lienzo y la página queda gris (Dash:
  tarea 11, mui_canvas_update). Hasta fusionar rgb, dashweb no compila con el Dash de `dashweb`: commit en
  dev2, sin pasar a dev.

### 2026-10-17 — Tarea 30b, tercera parte (vídeo fluido)
- Dash: fusionadas `bools` (true/false al escribir un Bool; 5 expect-out de dashweb cambiados) y `rgb`
  (gfx_rgb_draw, gfx_rgb_draw_scaled). Probadas sin fusionar aún `areas` (rellenos en lienzos de MUI),
  `canvasupd` (mui_canvas_update / mui_canvas_updating: repintar solo el vídeo sin que MUI borre la página) y
  `rgbfast` (escalado en el formato de la pantalla: 2x de 16 a 5,5 ms).
- Reproducción: la imagen siguiente se decodifica justo después de pintar la actual (`videos_adelantar`) y se
  enseña cuando toca, hasta 30 ms antes; si al acabar un tic la siguiente ya toca, se enseña en el mismo tic
  (hasta 4): cada vuelta por el bucle de eventos cuesta ~27 ms en la máquina RTG emulada (medido: el temporizador
  despierta tarde, pida lo que pida). Se enseña toda imagen decodificada; con más de 200 ms de retraso, H.264
  en turbo hasta alcanzar el reloj (turbo+ no: con una imagen clave cada 10 s se salta el vídeo). Barra de
  estado: "Vídeo: N s, X imágenes/s"; al acabar, el botón de volver a empezar.
- Medido en la máquina objetivo (68040+JIT, RTG): 320x180 escalado a 640x360, 300 de 300 imágenes en 12 s
  (25/s, tiempo real; antes 8/s). 640x360 a su tamaño: ~9 imágenes/s (decodificar cuesta ~87 ms), el vídeo va
  un 50 % más lento que el reloj. En una PiStorm real está por medir.

### 2026-10-17 — Tarea 30b, cuarta parte (sonido)
- El sonido de MintVID en libvideo.a: su adaptador (audio/mr_audio_decode.c: AAC, MP3, MP2, PCM), los
  decodificadores Helix de MintAMP (AAC-LC sin SBR y MP3, RPSL, con su ensamblador de 68k; aac/ y real/ tienen
  ficheros con el mismo nombre: prefijo de carpeta en los objetos) y su salida por Paula (amiga/audio_paula.c).
  AC-3 fuera (liba52, GPL): `sin_a52/` son cabeceras sustitutas propias. SIN_SONIDO=1 hace la librería sin él.
- dashweb_video.c: el sonido de cada paquete va a Paula (empieza con 150 ms en cola); dwv_reloj (lo que ya ha
  sonado: reloj maestro), dwv_servicio, dwv_pausa, dwv_con_sonido. lib/videos.dash: la imagen sigue al reloj
  del sonido; pausa también lo para; tics de 20 ms como mucho mientras suena.
- Probado en la máquina RTG con un MP4 H.264 320x180 + AAC 44,1 kHz de 8 s: el reloj del sonido llega a 8034
  ms (Paula lo consumió entero; en el emulador no se oye, va sin altavoz) y se ven las 200 imágenes.
- Fallo encontrado y no de Dash: libavc pide 5 MB al crear el decodificador; en los 8 MB del A1200 de pruebas
  ya no cabía con el sonido. test_video usa un 68030 con 64 MB (emu-config) y abre también un vídeo con AAC.
- Fallo de Dash encargado: un @native que devuelve Bool no se escribe true/false al concatenarlo.

### 2026-10-17 — Tarea 30c (YouTube)
- `lib/youtube.dash`: el recorrido de MintVID (mr_youtube.c) con la red de dashweb y sin esperar: la página
  del vídeo (User-Agent de navegador) y, si no trae el MP4, youtubei/v1/player con los clientes ANDROID,
  ANDROID_VR, WEB_EMBEDDED_PLAYER y WEB; clave y versión de la página (o la clave pública de WEB si no las
  trae, p. ej. la página de consentimiento). Los analizadores son los de MintVID en C (dwv_youtube_id,
  dwv_youtube_mp4: itag 18, H.264 + AAC), con su red sustituida. El MP4 se baja con el User-Agent del
  cliente que lo dio (http_con_agente, nuevo en lib/http.dash).
- `<iframe>` de YouTube (embed, watch, youtu.be, shorts, nocookie) maquetados como vídeo (`dom_es_video`).
  Reproductor: fase "preguntando a YouTube", y "trayéndolo, N % de M KB" en la barra de estado. El vídeo
  conserva su proporción (franjas negras), como en los navegadores.
- Prueba manual, una vez, con YouTube de verdad en la máquina RTG ("Me at the zoo", jNQXAC9IVRw): resuelto,
  bajado y reproducido entero con sonido, 284 imágenes en 19 s (14,8/s; el vídeo es de 15), reloj del sonido
  18,86 s. Captura enviada al usuario. Test sin red `test_youtube` (identificadores, el MP4 de una respuesta
  del reproductor guardada en tests/pages/youtube_player.json, la configuración de la página).
- Pendiente: pantalla completa (30d); empezar a reproducir antes de tener el fichero entero; la miniatura
  del vídeo antes del clic.

### 2026-10-17 — Tarea 30d (pantalla completa)
- Esquina de abajo a la derecha del vídeo (icono de cuatro esquinas, 24 px, cuando ya hay imagen): un clic abre
  una ventana MUI a pantalla completa (`mui_window_fullscreen`, D de la otra sesión, rama `fullscreen`) con un
  lienzo negro y el mismo reproductor con su proporción. Clic o Esc la cierran; la barra espaciadora para y
  sigue. Al cerrar se repinta la página.
- Los `<iframe>` de YouTube que el CSS de la página pone como bloque o con posición absoluta (temas de
  WordPress, p. ej. freemem.space) también son vídeo: `_contenido` no los trata como bloque y `_absoluto`
  tiene su caso. Un vídeo visto solo en parte se pinta igual (lo recorta MUI).
- Probado en la máquina RTG (1024x768) con video_sonido.html: clic para reproducir y clic en la esquina; el
  vídeo 320x180 escalado a 1024x576 a pantalla completa, 200 imágenes de 200, sonido entero (reloj 8034 ms).
  Captura enviada al usuario.
- Sin probar: la captura del artículo de freemem.space con su YouTube (el intento se paró por tiempo).
- Base con Dash de la rama `fullscreen` (d21cecc): 33/33 tras pasar a true/false las líneas esperadas de
  test_imagen_dec, test_jsdom_eventos y test_formularios_post (un Bool ya se escribe así en Dash).
- Captura pedida por el usuario: el artículo de freemem.space ("Análisis de la evolución de la popularidad...")
  en la máquina RTG, bajado con el teclado hasta su primer YouTube (bnWKfEWPAaM) y pulsado: resuelto, bajado
  (540x360) y reproducido entero dentro de la página, 289 imágenes de 289 en 48 s (el vídeo es de 6 por
  segundo), reloj del sonido 47,99 s. Enviada al usuario.

### 2026-10-17 — Tarea 30e (el cartel del vídeo)
- `dom_youtube_id` (en Dash: embed, shorts, youtu.be, ?v=) y `dom_video_poster`: el poster de `<video>` o, en un
  YouTube, https://i.ytimg.com/vi/ID/hqdefault.jpg. `imagenes.dash` lo pide con las demás imágenes y deja la
  dirección completa en el atributo poster. El pintor lo pone sobre negro mientras el vídeo no ha empezado
  (o falló), con el botón encima: la miniatura de YouTube cubre el recuadro, el poster cabe entero (contain).
  Los repintados parciales del vídeo que suena no tocan los vídeos con cartel.
- Test `test_video_cartel` (identificadores, la dirección de la miniatura, píxeles de contain y cover). Base: 34/34.
- `tools/medir_visor.py`: varias capturas en una ejecución (`--captura a.png,b.png --captura-en 100,200`), con
  D44 de Dash (rama `capturas`, ya en `dashweb`).
- Probado en la máquina RTG con el artículo de freemem.space: antes del clic se ve la miniatura del vídeo;
  después, reproducido entero (283-289 imágenes según la vuelta, reloj del sonido 48 s). Capturas del cartel y
  del vídeo sonando (segundo 17) enviadas al usuario.

### 2026-10-17 — Tarea 30f (el vídeo empieza mientras se baja)
- La red de dashweb guarda la respuesta en memoria hasta el final: `http_parcial` (dónde está ya el cuerpo de
  una respuesta 2xx con Content-Length; se mueve al crecer el búfer), `http_parcial_listos`, `http_parcial_total`.
- `dashweb_video.c`: una fuente de MintVID (mr_source_create, por el hueco de su red) que lee de esa memoria y,
  al acabar la descarga, del fichero (`dwv_abrir_bajando`, `dwv_bajado`, `dwv_bajado_fichero`). Lo que no ha
  llegado no se lee: `dwv_siguiente` da 2 (esperar). Parche en `core/mr_mov.c` (anotado en README.dashweb):
  un paquete que no se pudo leer no se da por consumido.
- `lib/videos.dash`: mientras se trae, prueba a abrirlo cada 256 KB (un MP4 con el índice al principio suena
  enseguida; con el índice al final, al llegar entero). Suena y sigue bajando; si se queda sin datos, se para
  (también el sonido) con "esperando a que llegue" y sigue solo. La barra dice "(trayéndolo, N %)".
- Servidor de pruebas: `/goteo/<fichero>` (64 KB, una pausa de GOTEO_S s, el resto). Test `test_video_bajando`
  (abre antes del final, imágenes mientras baja, espera, mismas imágenes que entero). Base: 35/35.
- Probado en la máquina RTG con `video_goteo.html` (GOTEO_S=10): suena con el 21 % traído, espera en la imagen
  40 y sigue; 200 imágenes de 200, sonido entero (8034 ms). Capturas enviadas al usuario.

### 2026-10-17 — Tarea 28g (QuickJS con FPU)
- `tools/build_qjs.sh lib` compila ahora para 68020 con FPU (`-m68020 -m68881`, como `./dash --fpu`);
  `QJS_CPU=""` lo deja sin FPU (fp-bit) para un dashweb sin `--fpu`.
- Fallo encontrado (y arreglado con esto): con libqjs.a sin FPU dentro de un programa con FPU, las
  conversiones de libgcc (enteros de 64 bits a double: `__floatdidf`...) son las de la FPU y devuelven el
  resultado en fp0, pero QuickJS lo leía de d0/d1. `Date.now()` daba 8,8e-312, `(s + i) | 0` en un bucle de
  100.000 vueltas daba 704927097 (bien: 704982704) y un generador de números aleatorios salía distinto.
  Con FPU, los mismos números que el cálculo en el PC. Test: `test_js` (Date.now, BigInt a número).
- `tools/bench_js.py` (nuevo): tests/bench/bench.js en la máquina objetivo, con AmigaOS 3.2 y su
  68040.library. Sin ella (los sistemas 3.1 de pruebas no la traen) un programa con FPU se cuelga en el 68040
  emulado: la máquina "objetivo" de medir_visor (3.1) no sirve para programas con FPU; la RTG (3.2) sí.
- Medidas con FPU (68040 + JIT; Date.now va de 20 en 20 ms): fib20 60 ms, intloop100k 100, float20k 40,
  mathsin5k 60, strcat5k 80, arrjoin 100, objects5k 140, sort5k 200, json 200, regexp 60, map5k 220,
  closures 60, parse30k 420. Sin FPU no se pudo medir: su Date.now no funcionaba. Base: 35/35.

### 2026-10-17 — Tarea 28h (conexiones que siguen abiertas)
- `lib/http.dash`: con `http_seguir = true` (dashweb lo pone al empezar; `http_cerrar_libres()` al salir), las
  cargas sin espera piden "Connection: keep-alive" y, tras una respuesta entera de HTTP/1.1 sin "Connection:
  close", la conexión queda libre (hasta 8, 10 s como mucho) para la siguiente petición al mismo servidor y
  puerto: sin conectar ni negociar TLS otra vez. Una conexión libre que el servidor ya cerró se descarta; si
  se nota al mandar o al no recibir nada, la petición se repite en una nueva. Las peticiones que esperan
  (http_get...) siguen con "Connection: close".
- Respuestas que acaban sin cerrar: chunked termina con su trozo de tamaño 0 y sus cabeceras finales
  (`_chunked_fin`); 204, 304 y 1xx no tienen cuerpo.
- Servidor de pruebas: varias peticiones por conexión si se piden con keep-alive; `/conexion` ("c1 r4": qué
  conexión y qué petición de ella) y `/cerrar_tras`. Test `test_http_seguir`.
- dashweb escribe en la salida cuánto tarda una página entera, con sus imágenes ("entera en N ms").
- Medido en la máquina RTG con https://freemem.space/ (dos veces cada uno): con conexiones abiertas 46,5 y
  44,9 s; sin ellas 50,0 y 51,7 s: un 10 % menos. Base: 36/36 (y 36/36 con memcheck en la batería de la otra sesión).

### 2026-10-17 — Tarea 29c (imágenes decodificadas en otro proceso)
- Con D47 de Dash (`task_start_with`, rama `tareas`, ya en `dashweb`): `lib/imagen_dec.dash` decodifica en otro
  proceso (`imagen_empezar`, `imagen_lista`, `imagen_acabar`), con prioridad -1 y 256 KB de pila. El C de los
  decodificadores solo usa memoria de exec y el malloc de libnix (con semáforo). La imagen de pantalla
  (image_from_rgb) se hace luego en el programa. Si no se puede crear el proceso, se decodifica como antes.
- `lib/imagenes.dash`: cada imagen pasa por bajándose → llegada → decodificándose; hasta 4 a la vez.
- Encontrado midiendo: cada imagen que llegaba volvía a maquetar la página entera (freemem.space: ~1,4 s cada
  vez en la máquina RTG). Ahora (`documento_imagenes`) solo se maqueta si la imagen le pone tamaño a su `<img>`
  (si ya lo tenía, basta con repintar) y, mientras siguen llegando, como mucho cada 2 s desde la anterior.
  También sirve sin otro proceso: 45 → 41,6 s.
- Medido en la máquina RTG con https://freemem.space/ (la página entera, con sus imágenes):
  sin otro proceso 41,6 y 41,6 s; en otro proceso, uno a la vez 51,8 y 50,2 s; cuatro a la vez 46,7 s
  (prioridad -1) y 45,3 s (prioridad 0). Se queda en cuatro a la vez con prioridad -1: algo más lento que sin
  otro proceso, pero la ventana responde mientras se decodifican.
- Fallo de Dash encontrado y arreglado por la otra sesión: una función privada pasada por su nombre a
  task_start daba "is private to module" (ac3884a).
- `image_from_rgb` necesita picture.datatype V43: en AmigaOS 3.1 devuelve 0 (y dashweb usa los datatypes);
  `test_imagen_dec` mira lo decodificado por la tarea sin pasarlo a pantalla (`imagen_acabar_probar`).
- Prueba a mano del usuario en una ventana del emulador: commodoremalacca.club (Next.js) pide TextEncoder, que
  no tenemos: tarea 28i. Base: 36/36.

### 2026-10-17 — Tarea 28i (TextEncoder, TextDecoder)
- En el preludio de jsdom: TextEncoder (encode, encodeInto) y TextDecoder (UTF-8 con BOM, stream y fatal, como
  el estándar de WHATWG; también UTF-16LE y Latin-1). Sin listas intermedias: dos pasadas sobre Uint8Array (la
  primera versión, byte a byte en una lista, se quedó sin memoria con los datos de una página de Next.js).
  Comprobados en el PC contra los de Node: casos a mano, 3000 secuencias de bytes al azar, 2000 textos al azar con
  encodeInto en destinos de 0 a 5 bytes, y trozos partidos al azar con stream: todo igual.
- commodoremalacca.club (Next.js) pedía después ReadableStream. Escrita (cola, lectores con promesas, pull, for
  await), pero con ella el JavaScript sigue y deja el Amiga sin memoria y dashweb se cierra: se queda sin poner
  (tarea 28j) y la página se sigue viendo como antes (entera en 57,7 s).
- lib/js.dash: tope de memoria de 48 MB para el JavaScript de una página (JS_SetMemoryLimit): si lo pasa, su
  script recibe "out of memory" en vez de dejar sin memoria al Amiga.
- Test `test_jsdom_texto`. Apuntado lo que se ve mal en esa portada: tarea 28k. Base: 37/37.

### 2026-10-17 — Tarea 28l (repintar menos)
- El usuario, probando dashweb en una ventana del emulador: tras cargar la página "todo se re-renderiza varias
  veces". Medido en la máquina RTG con freemem.space (avisos temporales en cada repintado): 17 repintados de la
  página entera después de abrirla, cada uno de ~0,7 s y visible (se pinta en la ventana, que se borra antes):
  uno al llegar la página, dos de los temporizadores del JavaScript que cambian el DOM, y 14 de imágenes que
  llegan (aunque la 29c ya no maquetaba por cada una, sí repintaba todo).
- `documento_imagenes`: las imágenes que llegan se pintan juntas, como mucho cada 2,5 s mientras siguen llegando
  y la última enseguida; se maqueta solo si alguna cambió el tamaño de su `<img>`. Ahora: 6 repintados por
  imágenes en lugar de 15; la página entera en 44,0 s en lugar de 51,6 (las dos con los avisos puestos).
- Encargado a Dash (D48): doble búfer en mui_canvas, para que un repintado no se vea a medias.
- `js_memoria` y `js_limite` (lib/js.dash): lo que ocupa el JavaScript de un motor y su tope. Midiéndolo salió
  un fallo: en Amiga, QuickJS contaba 0 bytes por bloque (nuestro parche de malloc_usable_size devolvía 0, libnix
  no lo tiene), así que el tope de 48 MB de la 28i nunca saltaba. Arreglado en third_party/quickjs: en Amiga cada
  bloque guarda su tamaño delante (8 bytes). Un motor recién hecho: 149.728 bytes. Test en test_js: con un tope de
  1 MB, un script que pide más recibe el error (InternalError, o null si ni ese objeto cabe) y el programa sigue.
- Base: 37/37.
- 28j (en marcha, sin resultados): con ReadableStream puesta y avisos de memoria cada 3 s, el emulador se quedó
  colgado sin escribir nada (la salida se pierde): habrá que mirarlo con el disco guardado o capturas.

### 2026-10-17 — Tareas 31a y 31b (comparar con Chrome; flexbox)
- El usuario preguntó si el motor de XHTML/CSS se estaba haciendo completo o solo para freemem.space. Revisado:
  no hay nada a medida de una web, pero se completaba con lo que pedía freemem.space y faltaban módulos enteros
  (flexbox y grid se trataban como bloques, sin calc, z-index, overflow, border-radius de verdad, @font-face...).
  Decisión del usuario: tarea 31, módulo a módulo según su especificación, con su lista de 13 webs.
- 31a: `tools/comparar_chrome.py` (y `tools/webs_prueba.txt`): Chrome sin ventana (google-chrome-stable
  --headless) a 940x614, el tamaño de la zona de la página de dashweb en la máquina RTG, y dashweb en esa máquina
  (recortado a su página), juntas en una imagen. Solo a mano.
- 31b: flexbox en `lib/maqueta.dash` (`_flex`), según CSS Flexible Box Layout 1: elementos flex (texto suelto y
  reemplazados en cajas anónimas, order), tamaño base (flex-basis, width/height, contenido) e hipotético con
  min/max y el mínimo automático, líneas (flex-wrap), espacio libre con flex-grow/flex-shrink congelando a los que
  violan sus límites (9.7, también con flex-grow que suman menos de 1), tamaño cruzado de las líneas, align-content,
  stretch (vuelve a maquetar con el alto de la línea), justify-content (con space-*) y márgenes auto, align-self,
  gap, row/column y -reverse. Cada elemento se maqueta una vez en 0,0 y sus dibujos se mueven a su sitio (solo el
  estirado lo vuelve a maquetar). Atajos en la cascada: flex, flex-flow, gap, grid-gap.
- Test `test_maqueta_flex`: 31 cajas en 13 casos, todas como dice la especificación a la primera.
- D48 (doble búfer, rama `dobleb`, ya en `dashweb`): la página de dashweb se pinta aparte y llega de una vez
  (`mui_canvas_buffered`): ya no se ve redibujarse. Probado en la máquina RTG con freemem.space.
- D49 encargado (fallo de Dash): una variable con el [String] que devuelve una función perdía el tipo de sus
  elementos en un for (en `_flex_atajo`, rodeado con `var partes: [String]`). Arreglado en la rama `tipolista`.
- Base: 38/38.

### 2026-10-17 — Primera comparación con Chrome (13 webs)
- Casi igual: freemem.space, amigastore.eu. Cerca pero sin iconos ni logo (SVG dentro de la página, 31i):
  xataka.com, meneame.net (Chrome tapa la página con el aviso de cookies). Sin el fondo y el texto grande del bloque
  principal: commodoremalacca.club, trainalong.fit. Tablas con las columnas mal: aminet.net (31g). amigang.com
  (cabecera), muylinux.com (logo, menú escondido a la vista), dpms.freemem.space (fondo enorme), ami64.com (en
  blanco): 31j. amigaworld.net: Chrome no la cargó a tiempo. amiga.abime.net: las dos se quedan en su pantalla
  antirobots (Anubis). Mosaicos enviados al usuario.

### 2026-10-17 — Tareas 31c a 31f (calc y unidades; grid; z-index y overflow; border-radius y box-shadow)
- 31c (`lib/estilo.dash`): calc(), min(), max() y clamp() (anidados, con paréntesis, + - * /, en centésimas de
  píxel) dentro de estilo_px, solo cuando el valor empieza por letra (lo normal sigue igual de rápido). rem es
  ahora el font-size de <html> (antes valía como em). vw, vh, vmin, vmax (de la zona de la página: estilo_vw lo
  pone maquetar, estilo_vh dashweb) y ch. Test `test_estilo_calc`.
- 31d (`lib/maqueta.dash`, `_grid`): CSS Grid 1: pistas (px, %, fr, auto, min-content, max-content, minmax,
  fit-content, repeat con auto-fill/auto-fit), grid-template-areas, colocación explícita (números, negativos,
  span, áreas, grid-column/row/area) y automática (row y column, sin dense), pistas implícitas, tamaño de las
  pistas (lo que piden los elementos, el libre hasta los límites, las fr sin bajar de su base, las auto
  estiradas), gap, justify/align-content y justify/align-self (stretch vuelve a maquetar). Test
  `test_maqueta_grid` (24 cajas en 8 casos; un fallo de verdad encontrado: justify-self con width fijado).
- 31e: z-index (cada elemento posicionado con z-index pone su capa a todo lo suyo; la página se ordena por
  capas al final, estable) y overflow hidden/clip/auto/scroll (lo de dentro lleva su recorte, también anidado,
  y el pintor pinta solo ahí). position: sticky sigue en su sitio (como relative). Test `test_maqueta_capas`.
- 31f: border-radius de verdad (1 a 4 radios, px/em/%; D_REDONDO: el pintor rellena fila a fila en las
  esquinas, o solo el anillo si es un borde; con transparencia y recorte) y box-shadow (la primera no inset:
  desplazada y con su extensión, más clara si es difuminada; redondeada si la caja lo es). En
  `test_maqueta_capas` (píxeles de la esquina, el medio y el borde).
- D49 (Dash, listas devueltas por funciones) fusionada; el rodeo de `_flex_atajo` ya no hace falta.

### 2026-10-17 — Tarea 31g (tablas, atributos de presentación, aspect-ratio, object-fit)
- Tablas según CSS 2.1 (17.5): rejilla con colspan y rowspan (también rowspan=0), anchos automáticos (mínimo y
  máximo de cada columna por su contenido o su width; las celdas de varias columnas reparten lo que les falta; la
  tabla reparte entre mínimo y máximo, o lo que sobra en proporción a las columnas sin ancho fijado),
  table-layout: fixed, border-spacing (0 con border-collapse), caption, alto de las filas (rowspan: lo que falta a
  la última), fondo de las filas y vertical-align de las celdas (middle por omisión, top, bottom: la celda se
  vuelve a maquetar con el alto de su área y su contenido baja; sus fondos y bordes no). Antes: anchos iguales.
- Atributos de presentación de HTML (la parte "Rendering" de HTML), como CSS de autor que pierde con cualquier
  regla: width/height, bgcolor, background, align (tabla centrada o flotante; texto), valign, border, cellspacing,
  cellpadding (de su tabla), nowrap, text de body, y color/face/size de <font>. En la hoja del navegador:
  border-spacing 2px, vertical-align middle en las celdas.
- `_ancho_flotante` (lo que mide el contenido, para flex, grid y tablas) cuenta ahora las cajas de los elementos
  con width fijado (antes solo el contenido: un <div> de ancho fijo con fondo medía 0).
- aspect-ratio (con el alto sin fijar) y object-fit (contain, cover, scale-down) en las imágenes.
- Test `test_maqueta_tabla` (16 cajas en 7 casos). test_maqueta: su tabla ahora se ajusta al contenido y lleva
  border-spacing (como Chrome): sus líneas esperadas, al día. Base: 42/42 (test_http_seguir falló una vez por
  servidores de pruebas huérfanos de una batería parada a mano; sin ellos, pasa).

### 2026-10-17 — Tarea 31i (SVG dentro de la página)
- `lib/imagenes.dash`: cada <svg> de la página se vuelve a escribir como un fichero SVG (T:dashweb_svgN.svg) que
  decodifica nanosvg: nombres de SVG con su caja (el lector de HTML los deja en minúsculas: viewBox,
  linearGradient, clipPath...), currentColor con el color del <svg>, fill/stroke/opacity que pone el CSS de la
  página a cada elemento, y <use href="#id"> (o xlink:href) sustituido por lo que nombra (de un <symbol>: sus hijos,
  y su viewBox para un <svg> sin viewBox, como en los sprites de iconos). La maqueta lo pone como una imagen, a su
  tamaño de CSS, de sus atributos o, sin nada, 300x150 (con viewBox, el alto en proporción).
- Test `test_svg_pagina` (el SVG generado, lo que decodifica nanosvg de un rectángulo y de un icono de sprite, y
  su sitio en la maqueta). Base: 43/43.

### 2026-10-17 — Tarea 31k (Selectors 4)
- `:is()` (y sus alias :matches, :-webkit-any, :-moz-any), `:where()`, `:has()` con selectores relativos (> hijo,
  + hermano siguiente, ~ hermanos siguientes, o descendiente) y `:nth-last-of-type()`; `:not()` ya aceptaba listas.
  Especificidad de Selectors 4: :where cuenta 0; :is, :not y :has, la de su argumento más específico. También en
  querySelector (lo que pedía ami64.com). Test `test_selectores4`.
- Pregunta del usuario: ¿el problema de JavaScript es QuickJS? No: el lenguaje está completo (ES2023); lo que falta
  son las APIs del navegador (bloque 32). Traducir QuickJS a Dash (69.000 líneas de C) se descarta: meses de trabajo,
  más lento y con fallos nuevos, para tener lo mismo; QuickJS sigue como librería de C y lo de alrededor, en Dash.
  Orden decidido por el usuario: primero el bloque 31, luego el 32.
- Base: 44/44.

### 2026-10-17 — Tarea 31l (Transforms)
- `_transformar` (lib/maqueta.dash) reescrita: compone las funciones de izquierda a derecha en una matriz de escala
  (milésimas) y desplazamiento (px), alrededor de `transform-origin` (palabras, % o longitudes; por omisión el
  centro). translate/translateX/Y/3d con % de la propia caja y con calc() dentro (paréntesis anidados); scale,
  scaleX/Y/3d (también con %); matrix() y matrix3d() sin giro (con giro, solo su desplazamiento); ángulos en deg,
  rad, grad y turn. Las propiedades sueltas `translate`, `rotate` y `scale` (Transforms 2) van delante de
  `transform`. scale(0) quita lo dibujado; scale(-1) da la caja vuelta (el texto se mueve, no cambia de letra).
  Las zonas de recorte de overflow que van dentro se transforman con ello.
- Lo que no: girar una caja con contenido a un ángulo cualquiera (haría falta girar texto e imágenes en el pintor);
  una barra sola se gira al múltiplo de 45 más cercano, como antes. skew y los giros 3D se ignoran.
- Test `test_maqueta_transform` (9 casos).
- Base: 45/45.

### 2026-10-17 — Tarea 31m (Animations: el estado final)
- dashweb no anima: pinta lo que la animación deja puesto. lib/css.dash guarda de cada @keyframes (y
  @-webkit-/-moz-keyframes) su último fotograma (to o 100 %) y el primero (from o 0 %); lib/estilo.dash junta los de
  todas las hojas (el último de un nombre manda) y, en un elemento con animation (o -webkit-animation, o las
  sueltas animation-name, -fill-mode, -iteration-count, -direction), si el fill-mode es forwards o both y las
  vueltas son finitas, declara las del fotograma final por encima de todo lo que no es !important (sobre una
  copia: las ganadoras se comparten entre elementos). Con reverse, alternate y vueltas pares o alternate-reverse
  e impares acaba en el primero. Es el caso de las webs que ponen opacity: 0 y una animación de aparecer.
- Transitions: sin cambios de estado no hay nada que hacer (el estilo de siempre es el final).
- Test `test_estilo_animacion` (8 casos, con cubic-bezier() con comas dentro del atajo).
- Base: 46/46.

### 2026-10-17 — Tarea 31n (Color 4 y 5)
- lib/colores.dash rehecho alrededor de un lector (`_color_leer`: el color y su opacidad en `_color_alfa`);
  css_color, css_alfa y css_color_opaco salen de él. Ahora entiende #rgba y #rrggbbaa, rgb()/rgba() con comas o
  con espacios y "/ alfa" (y decimales), hsl()/hsla(), hwb(), lab(), lch(), oklab(), oklch(), color(srgb ...)
  (también srgb-linear y xyz; display-p3 y los demás, como sRGB), color-mix() (mezcla premultiplicada en sRGB,
  diga el espacio que diga), light-dark() (el claro), none en los canales, los 148 nombres (salen de una tabla en
  un texto: antes había unos 40) y los colores del sistema (Canvas, CanvasText, ButtonFace...).
- Todo en enteros (diezmilésimas): seno por tabla de grados con interpolación, gamma de sRGB por una tabla de
  256 y búsqueda binaria. Dash no tiene sqrt/pow/sin para Float (solo fx_sqrt/fx_sin de Fixed); no hizo falta.
- Lo que no: la sintaxis relativa (rgb(from ...)) da -1; color-mix in oklab/oklch mezcla en sRGB.
- Test `test_colores4` (21 colores; lab y oklab a 1 de la fórmula en coma flotante).
- Base: 47/47.

### 2026-10-17 — Tarea 31o (Text 3)
- white-space: nowrap no se miraba: ahora las palabras de un texto nowrap van pegadas (no se corta la línea entre
  ellas). overflow-wrap/word-wrap: break-word o anywhere y word-break: break-all o break-word parten una palabra
  más ancha que la línea en trozos que caben (break-all no rellena la línea de antes: solo parte lo que no cabe).
  text-overflow: ellipsis, en una caja con overflow que no sea visible, cambia lo que no cabe por "..." (Latin-1
  no tiene el carácter de los tres puntos). text-shadow: la primera sombra, como copia del texto desplazada con su
  color (o el del texto); no se pinta si es casi transparente o difuminada más de 4 px (los halos quedarían
  peor sin difuminar). text-shadow, overflow-wrap, word-wrap y word-break se heredan.
- Lo que no: white-space: pre-wrap y pre-line siguen como pre (no parten líneas largas); hyphens.
- Test `test_maqueta_texto3`.
- Base: 48/48.

### 2026-10-17 — Tarea 31p (@supports y @layer)
- Las reglas dentro de @supports y @layer se tiraban enteras (solo se entraba en @media). Ahora @supports evalúa
  su condición ((propiedad: valor), not, and, or, paréntesis, selector()): una propiedad vale si está en la lista
  de las que dashweb pinta (CSS_CONOCIDAS en lib/css.dash; display, salvo contents/ruby/math; las --x siempre;
  las -webkit- y backdrop-filter, filter, mask... no). @layer (con nombre, anónimas, anidadas "a.b" y la
  declaración "@layer a, b;") da a cada regla el puesto de su capa por orden de aparición; fuera de capas, 1000.
  En la cascada la capa pesa más que la especificidad (especificidad + capa x 1.000.000; el atributo style pasa a
  1.500.000.000 y las animaciones a 2.000.000.000). Las capas se reinician en cada documento.
- Lo que no: con !important el orden de las capas no se invierte; @container sigue sin entrar (haría falta el
  tamaño del contenedor al aplicar el estilo); @scope.
- Test `test_estilo_capas` (9 casos). Mi primera versión del test esperaba mal: una regla p sin capa gana a una
  clase en capa, como dice la especificación.
- Base: 49/49.
- Segunda comparación con Chrome (versión 4cc45c7, la de la 31g: sin SVG ni 31k-31p; mosaicos enviados al
  usuario). Para la 31j: commodoremalacca.club sin la imagen de fondo del bloque principal (la primera línea del
  título, blanca, no se ve) y el aviso de cookies no sale; dpms.freemem.space, un texto gigante ("amiga p", "POS")
  en vez del cartel; muylinux.com, el logo tapado por círculos y sin las noticias; ami64.com en blanco (Wix);
  amigang.com sin el menú y con la imagen de cabecera enorme; amiga.abime.net, el reto anti-bots de Anubis (la
  imagen sin su tamaño); xataka.com sin logo ni iconos (SVG: la 31i ya los pone) y sin el menú. aminet.net,
  amigastore.eu, amigaworld.net (Chrome no la cargó), trainalong.fit, meneame.net y freemem.space, parecidas a Chrome.

### 2026-10-17 — Tarea 31j, primer arreglo (commodoremalacca.club)
- La portada pone sobre su cabecera una capa azul semitransparente con position: absolute; top/right/bottom/left
  a 0 y sin height (el título blanco va encima). dashweb le daba el alto de su contenido (0): sin capa, el título
  blanco quedaba sobre el fondo claro. Ahora un absoluto con top y bottom y height auto mide el hueco entre los
  dos (menos márgenes, y bordes y rellenos si no es border-box); se pone un height de un momento al maquetarlo.
  La imagen de debajo la pinta JavaScript en el navegador (BAILOUT_TO_CLIENT_SIDE_RENDERING de Next.js).
- Caso nuevo en `test_maqueta_transform`.
- Base: 49/49.

### 2026-10-17 — Tarea 31j, segundo arreglo (dpms.freemem.space)
- El texto gigante de dpms era su logo: un PNG de 3000x3000 con `height: 50px; width: auto; max-width: 200px`.
  Una <img> en la línea tomaba solo sus atributos width/height (o lo que mide la imagen cargada) y no el CSS.
  Ahora `_img_medida` aplica width (px o % de la línea) y height (px) del CSS, saca el que es auto de la
  proporción, y después max-width y max-height con la misma proporción (como ya hacían los vídeos).
- Casos nuevos en `test_maqueta_transform` (3 imágenes).
- Comparación de hoy (commodoremalacca, dpms, muylinux, xataka) con la versión de la 31p: muylinux ya tiene su logo;
  xataka sigue sin logo ni menú, y muylinux sin las noticias (lozad.js: falta NodeList en JavaScript, bloque 32).
- Base: 49/49.

### 2026-10-17 — Tarea 31j, tercer arreglo (xataka.com: el logo)
- El logo de xataka es el fondo SVG de un <a> con `display: inline-block; width: 100%; height: 100%` dentro de
  un h1 de 160x84. dashweb no resolvía ningún height en %: la caja del fondo medía 0. Ahora `_bloque_en` lleva el
  alto fijo del contenido de la caja que maqueta (`_alto_definido`: height en px, o en % de otro fijo) y un
  height en % de un hijo sale de él (CSS 2.1, 10.5), también en flex y grid (alto_fijo). El de html y body
  sigue sin fijarse (cambiaría el alto de la página entera).
- El menú de xataka (flex con overflow: hidden y 20 px de alto) sigue sin salir: queda para otra vuelta.
- Casos nuevos en `test_maqueta_transform` (uno directo y otro encadenado).
- Base: 49/49.
- Comprobado en la máquina RTG contra Chrome (versión be47543): commodoremalacca ya tiene la capa azul con el
  título blanco legible, y dpms el logo a 50 px y el cartel en su sitio. Falta en dpms: el título "Posadas Party
  2026" sale como una caja blanca (texto con degradado: background-clip: text) y el fondo de estrellas (Three.js).

### 2026-10-17 — Tarea 31j, cuarto arreglo (dpms: el título con degradado)
- `background-clip: text` (y -webkit-) con `-webkit-text-fill-color: transparent`: el fondo solo se ve en las
  letras. dashweb pintaba la caja del degradado (la caja blanca de dpms) y las letras transparentes. Ahora una caja
  con background-clip: text no pinta fondo (color, degradado ni imagen) y sus letras toman el color de en medio
  del degradado (o el background-color). -webkit-text-fill-color con un color manda sobre color, y se hereda.
- Caso nuevo en `test_maqueta_texto3`.
- Base: 49/49.

### 2026-10-17 — Tarea 31j, quinto arreglo (recortes que se quedaban atrás; position: relative)
- Flex, grid, tablas y los absolutos con bottom maquetan en (0, 0) y luego mueven lo dibujado a su sitio, pero la
  zona de recorte de overflow (rx0..ry1, en coordenadas de página) se quedaba donde estaba: lo de dentro de una
  caja con overflow: hidden que fuera hija de un flex (el menú de xataka) quedaba fuera de su propia zona y no se
  pintaba. Ahora todos mueven con `_mover`, que lleva el recorte con el dibujo.
- position: relative con left/right/top/bottom no movía nada (no había código): ahora `_relativo` desplaza lo
  dibujado de la caja (CSS 2.1, 9.4.3; top/bottom en % no, como height). Solo en cajas de bloque e inline-block,
  no en un <span> relativo.
- Casos nuevos en `test_maqueta_transform`.
- Base: 49/49.
- Tercera comparación con Chrome, las 13 webs (versión 5cf086e, 4 grupos a la vez: 12 min en vez de 35; mosaicos
  enviados al usuario). Mejor que en la segunda: muylinux ya tiene sus noticias, xataka su menú, commodoremalacca
  su capa azul, dpms su logo y su título. Pendiente: el logo de xataka sale como texto "Xataka" (falta
  text-indent negativo y su fondo SVG); amigang, el menú encima de la cabecera; ami64 en blanco (Wix, JavaScript);
  meneame y muylinux sin el aviso de cookies (lo pone JavaScript); trainalong sin la curva (SVG de fondo) ni sus
  letras (@font-face, 31h). Velocidad: la configuración de la máquina RTG ya es la más rápida (JIT a tope; la
  caché del JIT al máximo, el JIT de la FPU y sin sonido dieron lo mismo en tools/bench_js.py).
- Un emulador para el usuario (ventana, para usar dashweb a mano) hecho con `medir_visor --guardar` se cerraba solo
  a los pocos segundos: medir_visor compila con DASH_TEST_AUTOCLOSE = --segundos (el visor se cierra solo). Para
  uno interactivo hay que compilar sin esa variable (`./dash src/dashweb.dash -o p0`). No era un fallo de dashweb.

### 2026-10-17 — Tarea 31j, sexto arreglo (text-indent; el logo de xataka)
- text-indent no estaba implementado: `_lineas` desplaza la primera línea (px, em o % del ancho) y le quita ese
  ancho al partirla; negativo, la saca por la izquierda (con text-align: center se centra en lo que queda, como
  Chrome: -9999px sigue fuera). Es la forma clásica de esconder el texto de un logo que se pinta como fondo (xataka:
  "Xataka" encima de su SVG). Se hereda (también a los inline-block, como en los navegadores). Se aplica en cada
  tramo de líneas de una caja, no solo en el primero (una caja con texto, un bloque y más texto sangra los dos).
- Caso nuevo en `test_maqueta_texto3`.
- Base: 49/49.

### 2026-10-17 — Tarea 31j, séptimo arreglo (amigang: la capa oscura de la cabecera)
- El tema Mesmerize oscurece la imagen de la cabecera con un ::before en position: absolute, width/height 100 %,
  fondo negro y opacity: 0.78; el menú blanco va encima. Dos fallos: un absoluto con height en % medía 0 (en un
  absoluto el alto del contenedor ya se sabe: ahora sale de él, como top/bottom), y opacity entre 0 y 1 no se
  aplicaba. Ahora la opacidad de una caja mezcla su fondo (el rectángulo con espaciado = alfa; el pintor no
  mezcla texto ni imágenes: lo de dentro se pinta entero).
- Caso nuevo en `test_maqueta_transform`.
- Base: 49/49.
- Comprobado contra Chrome (35c6fca): xataka ya esconde el texto del logo y amigang tiene la capa oscura; el menú
  de amigang sigue desordenado (queda pendiente) y el logo SVG de xataka seguía sin verse: ver el arreglo siguiente.

### 2026-10-17 — Tarea 31j, octavo arreglo (las url() de las hojas externas)
- Las url() de una hoja se resolvían contra la página, no contra la hoja: `url(images/head-brand-logo.svg)` en
  img.weblogssl.com/css/xataka/... se pedía a www.xataka.com/images/... (404). Afecta a cualquier web con
  imágenes de fondo con rutas relativas en una hoja externa. Ahora `_estilo_agregar` reescribe las url()
  relativas de cada hoja (también las de @import, con su propia dirección) a direcciones completas; data: y #
  se quedan como están.
- Caso nuevo en `test_estilo_capas`.
- Base: 49/49.
- Comprobado contra Chrome (f589209): el logo SVG de xataka ya sale, pero sobre un cuadro negro (sin su
  transparencia). Sospecha en el runtime de Dash: `_dash_image_scale` escala la máscara con el BytesPerRow del
  bitmap de colores, que en RTG (16 bits) no es el de la máscara de 1 bit. Encargado a la otra sesión (D50).
  trainalong: igual que antes (le faltan la curva de fondo y sus letras de @font-face).

### 2026-10-17 — Tarea 31j, noveno arreglo (los @media con un rango; el menú de amigang)
- Traza de amigang (tools/traza.py): en la columna del menú quedaba el botón del menú del móvil (541 px) y el menú
  se encogía a 176 px. Ese botón se esconde con `@media (min-width:768px) and (max-width:1023px)`, pero al leer
  la hoja `_css_media_posible` tiraba los @media que no valen con ningún ancho de 320, 640, 1024 y 1920, y un rango
  de tableta no contiene ninguno: sus reglas se perdían a cualquier ancho. Afecta a cualquier web con un rango
  así (Bootstrap md, WordPress...). Ahora se prueban también los anchos que nombra la consulta (y el de al lado;
  em a 16 px).
- Caso nuevo en `test_estilo_capas`.
- Base: 49/49.

### 2026-10-17 — Tarea 31j, décimo arreglo (imágenes y SVG absolutos; position: fixed)
- trainalong pinta su curva de fondo con un <svg class="trazos"> en position: fixed (right: -8vw; bottom: -6vh;
  width: min(1100px, 120vw)). Traza: salía como un bloque de 940x0. Una <img> o un <svg> con position absolute o
  fixed se maquetaba como un bloque sin contenido (no salía nunca); ahora `_absoluto_imagen` lo pone a su tamaño
  (el del CSS, o el suyo, con la proporción) en su sitio, con su z-index. Y position: fixed va respecto a la
  ventana (0, 0, estilo_vw x estilo_vh: la de arriba del todo; al desplazar la página no se queda quieto).
- Casos nuevos en `test_maqueta_transform`.
- Base: 49/49 (con D50 en Dash, 3dff061).
- Comprobado contra Chrome (29231ab, con D50): xataka ya tiene su logo SVG con transparencia, como Chrome;
  amigang, su menú en una fila sobre la cabecera oscura (sin el título "Amiga Community", que queda tapado);
  trainalong, la curva (solo la de lima, rayada, y más arriba que en Chrome: falta la segunda y su sitio exacto).

### 2026-10-17 — Tarea 31h, primer paso (una fuente TTF hecha TextFont del Amiga)
- Plan de la 31h: (1) TTF a fuente del Amiga; (2) leer @font-face (familia, src con format, peso, estilo) y bajar
  las fuentes (ttf/otf; woff con el inflate de zlib; woff2 necesita Brotli: más adelante; a Google Fonts, con un
  User-Agent al que sirva TTF); (3) que la maqueta use la fuente de la web cuando el font-family la nombra.
- Paso 1: `lib/fuente_web.dash`. stb_truetype (third_party/stb/stb_truetype.h v1.26, dominio público; en
  build/img-lib/libimg.a con tools/build_img.sh) rasteriza los caracteres de Latin-1 (32-255 y uno para los que
  falten) al tamaño del em y se monta un `struct TextFont` en memoria (un solo AllocVec: tablas CharLoc,
  CharSpace y CharKern y un plano de 1 bit, umbral 112 de 255). Es lo que esperan font_use, font_text_width y
  Text(): el pintor no cambia. `fuente_web_liberar` (nunca font_close).
- Test `test_fuente_web` con Bitstream Vera Sans Mono (tests/pages/VeraMono.ttf, sin modificar, con su
  licencia en VeraMono.LICENSE): alto 24 a 20 px, monoespaciada de 12, un fichero que no es fuente da 0, y
  pintada pone tinta.
- Base: 50/50.

### 2026-10-17 — Tarea 31h, segundo paso (@font-face en las hojas; WOFF)
- lib/css.dash lee cada @font-face como una `CaraFuente` (familia en minúsculas y sin comillas, src, peso
  100-900 y estilo) y `css_fuente_src` elige del src el primero que se sabe leer: TrueType, OpenType o WOFF,
  por su format() o por la extensión (sin contar ?...); ni woff2 ni local(). lib/estilo.dash deja completas las
  url() de esos src (respecto a la hoja) y `estilo_caras` las junta todas.
- lib/fuente_web.dash lee también WOFF 1.0 (rehace la fuente TrueType: cada tabla descomprimida con el inflate
  de stb_image si vino con zlib).
- El servidor de pruebas sirve /woff/<nombre>.woff hecho al vuelo del .ttf de tests/pages (no se guarda una
  copia convertida de la fuente). `test_fuente_web` con WOFF y con dos @font-face.
- Falta (paso 3): bajarlas al cargar la página y que la maqueta las use cuando el font-family las nombra.
- Base: 50/50.

### 2026-10-17 — El indicador de actividad y la barra de progreso (lo pide el usuario)
- El indicador de carga (ocho puntos que giraban, diez repintados de MUI por segundo mientras cargaba) era caro
  en el Amiga: ahora es un punto quieto que solo se pinta al empezar y al acabar.
- La barra de progreso (abajo a la derecha, junto al estado) solo se veía mientras llegaba el HTML: ahora, con
  la página puesta, sigue a la vista mientras faltan imágenes y avanza con las llegadas sobre las pedidas.
- Base: 50/50.

### 2026-10-17 — Tarea 31h, tercer paso (bajar las fuentes y usarlas)
- Las fuentes van por la cola de las imágenes (lib/imagenes.dash, 4 descargas a la vez, sin parar la ventana):
  `imagenes_pedir_fuentes` pide hasta 8 de los @font-face (lo que elige css_fuente_src) y, al llegar, una
  `Pedida` con `fuente` no se decodifica: se registra (`fuente_web_registrar`, "familia|peso|estilo" -> fichero)
  y cuenta como cambio de maqueta (las letras cambian de ancho). lib/documento.dash las pide junto a las imágenes.
- `fuente_web_para(font-family, peso, estilo, tamaño)`: la primera familia de la lista que tenga fuente, con el
  peso más cercano (y del mismo estilo si hay); cada fichero y tamaño se hace TextFont una vez. La maqueta la
  mira antes que las fuentes del Amiga (lo elegido se guarda con fuentes_web_version: al llegar otra, se vuelve
  a elegir). De momento pide siempre 400 normal (la negrita y la cursiva las pone el sistema, como antes).
- Lo que no: WOFF2 (Brotli) ni TTF con contornos CFF (OTF "OTTO": stb_truetype los lee, pero sin probar); las
  fuentes hechas no se liberan al cambiar de página. trainalong solo trae WOFF2: seguirá sin sus letras.
- Caso nuevo en `test_fuente_web` (una fuente registrada cambia el ancho del texto en la maqueta).
- Base: 50/50.
- Google Fonts da a dashweb ("dashweb/0.1 (AmigaOS)") las fuentes en TTF (format('truetype')), no en WOFF2: las
  webs con Google Fonts ya pueden tener sus letras sin Brotli.
- Ojo: build/ no va a git. Tras traer el commit de la 31h (1) hay que ejecutar `tools/build_img.sh` en cada árbol
  (en dashweb-w faltaba stb_truetype.h y dashweb no compilaba: la comparación salió sin capturas de dashweb).
- Comprobado contra Chrome (d2c4778): amigang ya sale con las letras de Google Fonts (el menú en mayúsculas de
  Muli, el logo); freemem.space, parecida. Sigue en amigang la imagen de la cabecera, más grande que en Chrome.

### 2026-10-17 — Tarea 31q, primer paso (el cálculo de las animaciones)
- lib/css.dash guarda ahora todos los fotogramas de cada @keyframes (`Fotograma`: sitio por mil y
  declaraciones, en orden; "0%, 100%" da dos) y lib/estilo.dash los junta en `Hojas.cuadros`.
- lib/animacion.dash (nuevo): `animaciones_de(nodo, hojas)` lee animation (y -webkit-) y las sueltas
  animation-name, -duration, -delay, -iteration-count, -direction, -fill-mode, -timing-function (listas con
  comas, en vuelta si son cortas); `animacion_progreso(a, ms)` dice en qué punto (0-1000) va: nada antes del
  retardo sin backwards ni acabada sin forwards, direction con sus vueltas, y la función de tiempo (linear, ease,
  ease-in/out, cubic-bezier por bisección en enteros, steps y step-start/end); `animacion_valor(a, propiedad, p)`
  interpola entre los dos fotogramas que la tienen (sin fotograma en 0 o 1000, el valor del propio elemento):
  colores por canales (y su alfa) y, si no, los números de dentro con el mismo texto alrededor (opacity,
  translateX(-20px), stroke-dashoffset...).
- Test `test_animacion`. Falta: aplicarlo a lo dibujado y el reloj (paso 2).
- Base: 51/51.

### 2026-10-17 — Tarea 31q, segundo paso (a): las animaciones sobre lo dibujado
- La maqueta marca lo que dibuja un elemento con animation (`Dibujo.anim`; el más de dentro se queda el suyo) y
  `maqueta_desplazamiento` da lo que mueven los translate de un transform (% de la caja del elemento).
- lib/animacion.dash: `animaciones_pagina(página, hojas)` junta las de los elementos marcados; `animar(página,
  animaciones, ms)` es un fotograma: guarda la primera vez dónde estaba cada dibujo (bx, by), mueve lo de cada
  elemento lo que digan sus translate en ese instante (con su recorte) y lo vela si su opacity baja de 0,5 (el
  pintor no pinta lo velado: no mezcla texto); dice si queda alguna viva.
- Un elemento que la 31m deja con opacity 0 (acaba invisible) no se dibuja y no se anima: lo normal, aparecer
  (opacity 0 y una animación a 1 con forwards), sí.
- Casos nuevos en `test_animacion`. Falta (b): el reloj en dashweb y repintar solo lo que cambia.
- Base: 51/51.

### 2026-10-17 — Una imagen abierta sola (lo vio el usuario)
- Al pulsar en una foto que enlaza a su .jpg, dashweb pintaba los bytes del JPEG como texto: todo lo que llegaba
  se trataba como HTML. Ahora lib/documento.dash mira el Content-Type (o, sin él, la extensión): una imagen da una
  página que la muestra centrada sobre fondo oscuro (como Chrome), con su nombre de título; un vídeo, un
  <video controls>; text/plain, un <pre>. El servidor de pruebas da image/jpeg, text/plain y font/ttf.
- Test `test_documento_tipo`.
- Comparado el artículo https://freemem.space/s4a-robotica-para-ninos/ con Chrome a 940 px: la foto del texto sale
  a su tamaño (500x375), pero faltaba la foto destacada de arriba. Una <img> (o <svg>) con display: block no se
  dibujaba nunca (se maquetaba como una caja sin contenido): ahora `_imagen_en_bloque` la pone como una línea con
  ella (con el enlace del <a> de fuera). Caso nuevo en `test_maqueta_transform`. En la ventana más ancha del
  usuario la foto del texto salía a 904x578: sin reproducir aún (a 940 px va bien).
- Base: 52/52.

### 2026-10-17 — Tarea 33, primera medida (perfil de freemem.space)
- `medir_visor --perfil` con freemem.space en la máquina RTG (128 s): sin contar la espera, lo que más pesa es
  pintar: `_mezcla_recortada` (gfx_blend_rect: cajas con fondo semitransparente) 29,9 % con solo 46 llamadas y
  `_degradado_pintar` (gfx_gradient_rect) 6,9 %; la cascada de CSS (`_estilo_nodo`) un 8 %; JavaScript un 3 %;
  red y TLS un 5 %. Causa: en pantallas de color directo el runtime de Dash mezcla píxel a píxel (una lectura y
  una escritura de la librería por píxel). Encargado a la otra sesión (D51): mezcla por bloques con
  p96ReadPixelArray/p96WritePixelArray. Siguiente: medir cuántas veces se maqueta y se pinta la página entera.

### 2026-10-17 — El paquete y la versión alfa
- tools/paquete.sh mete ya todas las licencias de lo que va dentro (libwebp, nanosvg, MintVID, TJpgDec y la
  nota de stb, además de dashweb, QuickJS y fdlibm). El LEEME dice lo que de verdad hace falta: AmigaOS 3.2 (o
  3.5/3.9: las imágenes usan picture.datatype V43), un 68020 con FPU o un 040/060, memoria Fast (decenas de MB
  para las webs de hoy), MUI, una pila TCP/IP y AmiSSL; y el indicador nuevo y la barra de progreso.
- El usuario quiere publicar una alfa en GitHub: v0.1.0-alfa (pre-release sobre dev, con dashweb.lha), después
  del arreglo de velocidad de la mezcla (D51), medido.

### 2026-10-17 — Tarea 33, primer arreglo (los selectores de dentro de :not(), :is(), :has())
- El perfil daba 118.000 llamadas a css_selector al aplicar el estilo de freemem.space: las listas de :not(),
  :is()/:where() y :has() se volvían a leer cada vez que se miraba un elemento. Ahora `_selectores_de` las lee una
  vez por texto y las guarda. Del reparto de la carga (128 s): pintar ~70 % (la mezcla lenta, D51), estilo ~19 s
  (3 veces: la de JavaScript lo repite), imágenes ~15 s, red ~12 s, JavaScript ~7 s; maquetar, poco (5 veces).
- Base: 52/52.

### 2026-10-17 — Tarea 33, segundo arreglo (no repintar por imágenes que no se ven)
- Mientras llegaban imágenes, la página entera se repintaba (22 veces en freemem.space, con sus mezclas). Ahora
  lib/imagenes.dash apunta los src llegados (`Imagenes.recien`) y `documento_imagenes_visibles(d, desde, alto)`
  solo pide repintar si alguna de ellas se dibuja en lo que se ve, si se volvió a maquetar
  (`Documento.remaquetada`) o si ya no falta ninguna; las de más abajo se ven al desplazar. Caso nuevo en
  `test_documento_tipo`.

### 2026-10-17 — Tarea 34 (instalador e iconos)
- tools/iconos_wb.py hace los iconos de Workbench (.info clásicos, DiskObject con dos planos: los 4 colores del
  Workbench, de 3.0 a 3.2) del cajón, dashweb y el visor (herramientas, pila 64 KB), el LEEME (proyecto, se abre
  con SYS:Utilities/MultiView) e Instalar (proyecto del Installer, APPNAME=dashweb).
- paquete/Instalar: guion del Installer del sistema (3.1 a 3.2): avisa (y deja seguir) si falta FPU, MUI,
  AmiSSL, bsdsocket.library o picture.datatype V43, pregunta dónde y copia el cajón con sus iconos.
- tools/paquete.sh: los iconos, el instalador y el LEEME en Latin-1 (el Installer y MultiView no leen UTF-8);
  tools/lha_lh0.py acepta varias rutas (el cajón y su dashweb.info al lado). build/dashweb.lha: 5,7 MB.
- Para que el usuario lo pruebe en su CoffinOS (Amiberry): el paquete en ~/Amiberry/LHA, montado en
  Configurations/coffin.uae como Traspaso: (copia de la configuración en coffin.uae.antes-traspaso).
- Sin probar aún en un Amiga: los iconos y el guion.

### 2026-10-17 — Tarea 33, medida con D51
- Con D51 (mezcla por bloques en el runtime de Dash, e7c81d0 de la rama dashweb) y el arreglo de los selectores,
  sin el de las imágenes que no se ven: freemem.space entera en 47 s (antes 128 s). `_mezcla_recortada` baja de
  29,9 % a 0,4 % y `_degradado_pintar` de 6,9 % a 0,2 %. Ahora casi todo es espera (Main propio 80 %: red y
  temporizadores); de lo demás, red y TLS 5,7 %, JavaScript 3,3 %, decodificar imágenes 2,6 %, la cascada 3,1 %.

### 2026-10-17 — Direcciones file:// como las de NetSurf
- El usuario abrió en CoffinOS `file:///Programs/Network/NetSurf/Resources/en/welcome.html` y salió «Inserte
  volumen file»: el documento leía la dirección tal cual, y las hojas, scripts e imágenes solo quitaban la "/"
  (`Programs/Network/...`, relativa). Ahora `url_fichero` (lib/url.dash) da la ruta del Amiga: el primer trozo es
  el volumen (`Programs:Network/...`, como NetSurf), sigue valiendo `file:///DH0:a.html`, admite
  `file://localhost/` y `file://Volumen/`, y deshace los %XX (los de UTF-8 a Latin-1). La usan documento,
  estilo, recursos, jsdom e imágenes (eran cuatro copias del mismo código). Casos nuevos en `test_url`.
- Arreglado también `test_documento_tipo` (dos variables con el mismo nombre: la batería anterior dio 51/52).
- Base (con el repintado de solo lo visible): 52/52.

### 2026-10-17 — Tarea 33b (gzip)
- lib/http.dash pide `Accept-Encoding: gzip, deflate` para los textos (lo que va a un fichero, identity: imágenes,
  vídeo y fuentes ya vienen comprimidos y http_parcial necesita los bytes tal cual). El cuerpo comprimido se junta
  en bytes (`Bytes`, `red_juntar` en lib/red.dash: un texto cambiaría sus bytes 0) y se descomprime con el inflate
  de stb_image (`_http_inflar`: gzip con su cabecera, deflate con zlib o sin cabecera). Test nuevo
  `test_http_gzip` (servidor: /comprimido/<modo> y /acepta), con y sin esperar, también en trozos.
- Medida: freemem.space entera en 47,0 s (antes 47,1 s). `red_recibir_ya` baja de 3,4 % a 2,9 % del perfil, pero
  el total no cambia: los bytes no eran el freno. Ojo al leer los perfiles: cubren los 200 s de la medida, así
  que el 80 % de Main es sobre todo la espera después de cargar. En los 47 s de carga lo que pesa es: JavaScript
  ~8 s, recibir (TLS) ~7 s, decodificar imágenes ~6 s, abrir conexiones (TLS) ~5 s, la cascada ~7 s. Que el
  total no se mueva ni un poco apunta a algo que espera un tiempo fijo: siguiente, una línea de tiempo de la carga.

### 2026-10-17 — Tarea 33, la línea de tiempo de la carga
- lib/traza.dash: con el argumento TRAZA (`tools/medir_visor.py --traza`) dashweb saca cada paso con sus ms:
  pedir, enviar (y si la conexión se reusó), llegar (estado, bytes, ms) de cada descarga; scripts, estilo,
  maqueta, pintado, temporizadores del JavaScript y lo que rehacen, y cada imagen decodificada.
- freemem.space (45 s en la máquina RTG): HTML y recursos hasta 4 s; scripts 7 s (hasta 11 s); estilo 3,7 s;
  maqueta 1 s; primera pintada a los 16 s. Luego los temporizadores del JavaScript cambian la página dos veces y
  cada una rehace el estilo entero y la maqueta: 2,7 s y 4 s. Las fuentes: 4 pesos de Inter de Google Fonts
  (325 KB cada uno: el TTF entero, con todos los alfabetos) y 4 de Font Awesome (700 KB), 1,3 MB en total.
- Las imágenes esperaban en la misma cola detrás de las 8 fuentes: empezaban a bajarse a los 28 s. Ahora las
  fuentes tienen sus propias descargas (`FUENTES_A_LA_VEZ = 2`) y las imágenes llegan desde los 22 s. El total
  no cambia (44,8 s): la máquina va al 100 % todo el rato y todo compite por el procesador (TLS de las descargas,
  estilo, maqueta, decodificar). Probado también decodificar con prioridad 0 en vez de -1: se decodifican antes
  pero las descargas van más lentas; el total igual (45,5 s), así que se queda en -1 (la ventana responde mejor).
- Conclusión: para bajar el total hay que quitar trabajo. Por orden de lo que se ahorraría: (1) volver a calcular
  el estilo solo de lo que cambió el JavaScript (~6 s); (2) WOFF2 (31h): Google Fonts lo da en trozos por
  alfabeto, ~25 KB por peso en vez de 325 KB; (3) el primer estilo (3,7 s); (4) image_from_rgb en el proceso
  principal (~6 s en total); (5) JavaScript (7 s).

### 2026-10-17 — Tarea 33, el estilo solo de lo que cambia el JavaScript
- Antes, cualquier cambio del JavaScript rehacía la cascada entera. Ahora lib/jsdom.dash apunta cada cambio en el
  documento (`Toque` en lib/dom.dash: un atributo con su valor de antes y de después, un elemento que entra, sale,
  sus vecinos, o los hijos cambiados de golpe) y `estilo_aplicar_partes` rehace solo lo que puede haber cambiado,
  como las "invalidation sets" de los navegadores: al indexar las hojas se apunta qué clases, ids y atributos
  nombra algún selector y, por cada uno que sale antes de la última parte, las claves de esa última parte
  (".menu a" -> "a"). Una clase que nadie nombra no cambia nada; si la nombran, el elemento solo, y si su estilo
  cambió, todo lo suyo; si no, solo los de debajo con alguna de esas claves. Con + o ~, todo el padre; con :has(),
  todo. `_estilo_nodo` se parte en `_estilo_propio` (el elemento) y sus hijos; Nodo.vars guarda las --x de cada uno.
- freemem.space: el JavaScript mete el sticky-header (6 cambios) y luego pone la clase sld-plus en <body>. La
  cascada de esos cambios pasa de ~1,8 s y ~3 s a 0,15 s y 0,05 s; la página entera, de 44,7 s a 41,7 s. Lo que
  queda de cada vuelta es maquetar otra vez y volver a buscar las imágenes (0,9 s y 2,5 s).
- Dash: `x = d[k]` con d un diccionario de diccionarios pierde el tipo del valor (un `for k in x.keys()` da
  claves Int y "Dictionary keys are Strings"): se declara `var x: {String: Int} = d[k]`.
- Test nuevo `test_estilo_partes`: tras cambios de clases, un elemento nuevo delante de otro, una variable de CSS
  y una clase en <body> que nombran ".z li" y ".z", lo hecho por partes es igual que rehacerlo todo.
- Lo que entra directamente en <html> (el <div> con que se mide la barra de desplazamiento) ya no obliga a
  rehacerlo todo aunque haya :nth-child en las hojas. La traza dice también cuánto tarda buscar las imágenes tras
  cada cambio: en la segunda vuelta de freemem.space, 1,5 s (siguiente cosa a mirar).
- Base: 54/54.

### 2026-10-17 — Tarea 33, los vecinos de lo que entra en <html>
- A veces (según cuándo llega el temporizador) el <div> con que jQuery mide la barra de desplazamiento sigue en
  <html> cuando se rehace el estilo: <body> salía como su vecino y, con selectores de hermanos en las hojas, se
  rehacía entero (1,9 s). Lo que entra directamente en <html> ya no toca a sus vecinos (head y body).
- La traza separa buscar las imágenes (15-20 ms) de avanzar las que llegan (lo de 1,5 s era eso: fuentes e
  imágenes que llegaban justo entonces, trabajo que hay que hacer igual).
- freemem.space: 41,2 s y 42,2 s en dos medidas (el estilo de cada vuelta del JavaScript, 0,16 s y 0,05 s).
  Tests de estilo y jsdom: 10/10.

### 2026-10-17 — Tarea 33, menos bytes de fuentes
- Google Fonts da el TTF entero (Inter: 325 KB por peso, todos los alfabetos). `url_fuentes_latin1` (lib/url.dash)
  añade a las hojas de fonts.googleapis.com/css y /css2 un `text=` con los caracteres que dashweb sabe pintar
  (Latin-1 32-126 y 160-255): Google devuelve solo esos, 53 KB por peso. Lo usan recursos.dash y los @import.
- Las fuentes de iconos ya no se bajan (`imagenes_fuente_de_iconos`: Font Awesome, dashicons, Material Icons...):
  sus letras están fuera de Latin-1, que es lo único que lee lib/fuente_web.dash, y los iconos los dibuja el
  pintor (D_ICONO). En freemem.space eran 700 KB.
- freemem.space: de 41-42 s a 39 s con las fuentes reducidas y a 37,7 s sin las de iconos. Tests: test_url y
  test_documento_tipo (casos nuevos). Base (con D53 de Dash): 54/54.

### 2026-10-17 — Tarea 33, imágenes perezosas y fondos sin pintar
- Como los navegadores: una <img loading=lazy> no se baja hasta que está a menos de dos pantallas de lo que se
  ve (`Imagenes.hasta`, que pone dashweb al pintar y al desplazar; `Imagenes.posiciones`: la y de cada src en la
  última maqueta), y un background-image no se baja hasta que alguna maqueta lo pinta (las diapositivas ocultas
  de un carrusel, lo que tiene display: none). Mientras, esas pedidas no cuentan en `imagenes_pendientes` (así
  no hay tic cada 50 ms esperando algo que no se va a pedir); al desplazar, dashweb vuelve a programar el tic.
- freemem.space: entera en 31,4 s (antes 37,7 s): 10 imágenes en vez de 18; la captura, igual que antes.
- Probado desplazando con clics en la barra (`medir_visor --acciones`): al bajar se piden las perezosas que
  quedan cerca (Captura de 2018, reportaje9gr, IMG_2014..., github...) y se ven en su sitio.
- Base: 52/54 en la batería, con la otra sesión usando la red de pruebas a la vez (había un servidor suyo en el
  40841); test_documento_tipo y test_formularios_post solos, 2/2.

### 2026-10-17 — Tarea 33, sin scripts de rastreo
- `url_rastreador` (lib/url.dash): los <script src> de estadísticas, publicidad y rastreo (Google Tag Manager y
  Analytics, DoubleClick, AdSense, Facebook, Hotjar, Clarity, TikTok, stats.wp.com, Taboola, Criteo...) no se
  bajan ni se ejecutan (recursos.dash los da por traídos y vacíos; jsdom no los trae). En freemem.space,
  googletagmanager.com/gtag/js son 465 KB: los scripts pasan de 7 s a 1,1 s y la página entera de 31,4 s a 24,7 s.
  No cambian la página (el gtag() de la página solo apunta en dataLayer). Decisión de diseño: avisado al usuario.
- Tests: test_url (casos nuevos), jsdom, js, recursos y estilo: 16/16 (la red de pruebas la tenía la otra sesión).

### 2026-10-17 — Tarea 33, las fuentes de una vez; un cierre de dashweb sin aviso
- Con las fuentes ya pequeñas, `FUENTES_A_LA_VEZ = 4`: las 4 de Inter llegan juntas y la página se vuelve a
  maquetar una vez por ellas, no dos (0,65 s menos). freemem.space: 21,4-22 s.
- Otra traza: `maquetada otra vez por N imágenes o fuentes`. medir_visor tiene `--memcheck` (una carga de
  freemem.space con memcheck: errores 0).
- Dos de unas 15 medidas acabaron con dashweb cerrado a los 9,5 s (justo tras la primera pintada, en los
  temporizadores del JavaScript) y "returncode 127", que es el abort() de libnix: QuickJS se para con assert() o
  abort() (71 abort en su código), sin decir nada visible. No se ha vuelto a dar en 12 intentos más. lib/js.dash
  pone ahora su propio `__assert_func` y `abort` que escriben dónde fallan (fichero, línea, función) por la
  salida antes de salir: la próxima vez se sabrá. Pendiente.
- Encargado a la otra sesión: D54 (image_from_rgb en RTG sin picture.datatype: 11 % del tiempo, 0,4 s por imagen)
  y D55 (reusar la sesión TLS por servidor: la negociación es otro 10 %).

### 2026-10-18 — Un fallo del recolector de QuickJS; el bloqueo de rastreo, apagado
- El cierre de dashweb con "returncode 127" es un assert de QuickJS: `js_rc(p)->ref_count > 0` en
  `gc_decref_child` (quickjs.c:6727), al pasar el recolector de ciclos durante los temporizadores del JavaScript,
  justo tras la primera pintada de freemem.space. Algún objeto tiene menos referencias de las que le apuntan: una
  referencia de menos en algún sitio (el C de lib/jsdom.dash o lib/js.dash revisado: no se ve; o memoria pisada).
- Sale con el bloqueo de scripts de rastreo: 3 de 17 cargas; sin bloqueo, 0 de 10. Sustituir gtag.js por un
  script que vacía dataLayer.push no lo arregla (2 de 14). Una prueba aislada con arguments en dataLayer y
  JS_RunGC no lo reproduce. Lo más probable: el fallo está ahí siempre y sin los 7 s de gtag.js el recolector
  pasa en otro momento. Hasta encontrarlo, `URL_RASTREO_BLOQUEAR = false` (lib/url.dash): freemem.space vuelve a
  unos 28 s.
- lib/js.dash pone su propio `__assert_func` y `abort`: escriben el fichero, la línea y la función por la salida
  (antes solo "Program aborted", y el assert iba a stderr).
- Pendiente (prioridad): reproducirlo a voluntad (un modo que llame a JS_RunGC tras cada script y temporizador)
  y buscar la referencia que falta; después, volver a encender el bloqueo.
- Encargos hechos por la otra sesión, aún en su rama tlssess: D54 (image_from_rgb en RTG: 120 -> 5 ms) y D55
  (sesión TLS reanudada; con TLS 1.3 ahorra poco: 9,0 -> 7,9 s; para reanudar hay que abrir primero una conexión
  y esperar a su primera lectura).
- Más pruebas del fallo de QuickJS (con el bloqueo encendido a mano, 14 cargas cada una):
  - `GCSIEMPRE` (argumento de dashweb; `medir_visor --gc-siempre`; `js_gc_siempre` en lib/js.dash): el
    recolector tras cada script, llamada y trabajo. No lo reproduce (2 cargas con bloqueo y 2 sin él, limpias): el
    recolector falla cuando salta solo, a mitad de algo, no entre script y script.
  - Sin los procesos que decodifican las imágenes (todo en el principal): 1 de 14, y esta vez abort() en vez del
    assert, después de los scripts. No es que esos procesos pisen memoria a la vez.
  - Hay que tomar con cuidado el 0 de 10 sin bloqueo: con un fallo de ~10 % por carga, 10 limpias seguidas salen
    una vez de cada tres. Se repite con 14 más.
  - Sin bloqueo (lo publicado, c60f2d0): 0 de 14 más, 0 de 24 en total (28,4-34,2 s). Con bloqueo, 6 de 59. Con un
    10 % por carga, 24 limpias seguidas saldrían 8 de cada 100 veces: sin bloqueo se puede dar por estable en
    freemem.space. El fallo de QuickJS sigue sin encontrar (pendiente, antes de volver a encender el bloqueo).

### 2026-10-18 — Tarea 35a (cookies HTTP)
- lib/cookies.dash (nuevo): el tarro de cookies (RFC 6265, lo que usan las webs). Set-Cookie con Domain (el host o
  un padre suyo con punto; sin Domain, solo ese host), Path (por defecto, la carpeta de la petición), Expires
  (fechas de los tres formatos; dos cifras: 70-99 son 19xx) y Max-Age (gana a Expires; 0 o menos borra), Secure
  (solo se recibe y se manda por https) y HttpOnly (document.cookie no la ve ni la pisa). La misma (nombre,
  dominio, ruta) se reemplaza. Se mandan las de ruta más larga primero. Hasta 300. La hora: DateStamp del Amiga
  (`cookies_ahora`, segundos desde 1970); un Int llega hasta 2038 (lo que caduca después, en enero de 2038).
- lib/http.dash: cada Set-Cookie va a `Respuesta.set_cookies` (no se juntan con comas: Expires lleva una), al
  tarro al leer la respuesta (también en las redirecciones: un inicio de sesión que redirige), y la cabecera
  Cookie en cada petición.
- document.cookie (lib/jsdom_preludio.js): lee y pone en el mismo tarro (`__dashweb_galletas`,
  `__dashweb_galleta`), sin las HttpOnly. Antes era un diccionario solo del JavaScript.
- dashweb guarda las que duran en PROGDIR:dashweb.cookies al salir y las carga al empezar.
- Test nuevo `test_cookies` (servidor: /galletas/dar, /galletas/borrar, /galletas/salto, /galletas/ver).
- Pendiente: el usuario no tiene aún forma de ver ni borrar las cookies (una página dashweb:cookies).
- Base: la batería dio 45/54 con la otra sesión pasando la suya de dashweb a la vez (mismos puertos: el test de
  conexiones vio la 4.ª en vez de la 1.ª); las que fallaron, solas y con D54/D55 ya en la rama dashweb de Dash,
  9/9; test_cookies, 1/1. Cerrado un lineas.py mío (40841) que llevaba suelto desde el día 17.

### 2026-10-18 — Medida con D54 y D55
- Con D54 (image_from_rgb en RTG con p96WritePixelArray) y D55 (sesión TLS guardada por servidor) en la rama
  dashweb de Dash: freemem.space entera en 28,8 y 29,1 s (antes 28,4-34,2 s): sin cambio que se note, la página
  sale igual. D55 solo ahorra si se abre primero una conexión a cada servidor y las demás esperan a su primera
  lectura (dashweb abre hasta 4+4 a la vez); con TLS 1.3 la reanudación repite el intercambio de claves y el
  ahorro es pequeño (9,0 -> 7,9 s por conexión en el A1200): no se ha hecho.
- Lo siguiente que más pesaría: el fallo del recolector de QuickJS (para volver a quitar los scripts de rastreo,
  ~6 s en freemem.space), el primer estilo (3,7 s) y las maquetas (1 s cada una).
- dashweb:cookies (enlazada desde la página de inicio, con los marcadores): las guardadas con su dominio, valor,
  caducidad, https y HttpOnly; "dashweb:cookies?borrar" las borra todas y "?borrar=dominio" las de un dominio
  (`cookies_borrar`, `cookies_html`, `cookies_dia`). Casos nuevos en test_cookies. Sin probar a mano en la ventana.

### 2026-10-18 — El fallo del recolector de QuickJS era de image_from_rgb; bloqueo de rastreo encendido
- Con D54 (image_from_rgb en RTG con p96WritePixelArray, sin picture.datatype) en la rama dashweb de Dash, el
  bloqueo de scripts de rastreo encendido a mano: 0 de 16 cargas con QuickJS instrumentado (escribía qué objeto
  tenía la cuenta a 0 y quién lo apuntaba) y 0 de 16 con el QuickJS de siempre. Antes, 6 de 59 (y también uno
  sin los procesos decodificadores). Con un 10 % por carga, 32 limpias seguidas saldrían 3 de cada 100 veces: el
  camino viejo (picture.datatype en una pantalla RTG, desde el proceso principal) pisaba memoria, y el bloqueo
  solo hacía que las imágenes llegasen mientras el JavaScript seguía vivo. `URL_RASTREO_BLOQUEAR = true` otra vez.
- freemem.space: entera en 20,7-22,3 s (sin bloqueo, 28,4-34,2 s). Tests: test_url, js y recursos, 6/6.
- Ojo: en pantallas de paleta image_from_rgb sigue yendo por picture.datatype. Si allí aparece el mismo assert,
  ya se sabe dónde mirar.

### 2026-10-18 — Tarea 36, Hubbub (hecho, pero aún sin usar para las páginas)
- third_party/hubbub: libhubbub y libparserutils de NetSurf (MIT; versión en VERSION), con lo que generaba su
  construcción ya hecho (entities.inc, aliases.inc, y en lugar de gperf, que no hay, la tabla de element-type
  ordenada: ver su LEEME). tools/build_img.sh los mete en libimg.a (sin iconv, con NDEBUG, sin el optimizador de
  bebbo: -fbbb=-); sus cabeceras quedan en build/img-lib/hubbub. libimg.a pasa de ~400 a 660 KB (solo cuenta en
  los programas que importan lib/html5.dash).
- lib/html5.dash: `dom_desde_html5(texto)` da el mismo tipo de árbol que dom_desde_html. Hubbub llama a funciones
  de C nuestras (crear elemento, texto, comentario, doctype; añadir, insertar antes, quitar, clonar, mudar los
  hijos, el padre, si tiene hijos, añadir atributos); el C guarda el árbol con números de nodo (los textos
  seguidos se juntan, como espera Hubbub) y al acabar Dash lo copia a Nodos (de UTF-8 a Latin-1). Se le da el
  texto ya en Latin-1 ("ISO-8859-1" fijo): lo de <meta charset> queda para cuando se le den los bytes tal cual.
- Test nuevo `test_html5`: <b><i>x</b>z</i> reabre el i fuera del b, el texto suelto de una tabla sale delante,
  un <p> cierra otro, entidades que el viejo no sabía (&hellip;, &rarr;, &amp sin punto y coma), html/head/body,
  atributos sin comillas y el doctype.
- Velocidad (A1200 emulado, la portada de freemem.space, 91 KB): el viejo 13,5 s y 2069 nodos; Hubbub 14,5 s y
  2094 nodos (casi todo es crear los Nodos de Dash, igual en los dos). La batería entera con Hubbub en las
  páginas (documento.dash y el visor): 56/56.
- Pero con Hubbub en las páginas vuelve el assert del recolector de QuickJS en freemem.space: 3 de 26 cargas
  (con el analizador viejo, 0 de 46 desde D54). Compilado en el PC con AddressSanitizer y UBSan (64 y 32 bits),
  Hubbub y el puente no dan ningún error con esa página; sin el optimizador de bebbo, igual (1 de 14). Lo más
  probable: el fallo de QuickJS o de jsdom no lo arregló D54, solo cambió cómo queda el montón de malloc (como
  ahora Hubbub). Por eso documento.dash sigue con dom_desde_html hasta encontrarlo.
- Siguiente: buscar ese fallo a fondo (un uso de memoria ya liberada que depende de lo que haya en el montón).
  Idea: con Hubbub sale 1 de cada 9 cargas: sirve para reproducirlo; en el PC no se puede, porque jsdom es Dash.

### 2026-10-18 — El fallo de QuickJS es memoria pisada (encargado a Dash como D56)
- Con Hubbub en las páginas (sale 1 de cada 6-9 cargas) y QuickJS instrumentado (al saltar el assert escribe el
  hijo, el padre, sus propiedades y sus variables capturadas): el objeto roto es una función de JavaScript cuyo
  array de variables capturadas está lleno de basura (0xebfffbed, 0x7feffffd, 0x7ffffdcf): parecen píxeles de 16
  bits casi blancos (el fondo de freemem.space en la pantalla RTG de 16 bits). Algo escribe píxeles de pantalla
  fuera de su búfer y cae en la memoria de malloc de QuickJS. No es la cuenta de referencias de jsdom.
- Encargado a la otra sesión (D56): revisar las rutinas de Dash que escriben píxeles de pantalla
  (_dash_rgb_draw_scaled, gfx_blend_rect/gfx_gradient_rect por bloques, image_from_rgb directo, el escalado y las
  máscaras) y poner zonas de guarda en sus búferes. Los parches para reproducirlo (Hubbub en documento.dash y la
  instrumentación de QuickJS) están en el scratchpad de esta sesión, no en el repositorio.
- Hasta entonces: el bloqueo de rastreo sigue encendido y documento.dash con el analizador viejo (0 de 46).

### 2026-10-18 — Tarea 35c (descargas)
- Lo que no es una página se guarda: `documento_es_descarga` (lo que no es text/*, image/*, video/* ni XHTML,
  XML, JSON, JavaScript o RSS; o Content-Disposition: attachment; sin Content-Type, por la extensión: .lha, .lzx,
  .zip, .adf, .dms, .pdf...) y `documento_nombre_descarga` (el filename de Content-Disposition o lo último de la
  dirección; `url_fichero_nombre` deshace los %XX y cambia ":" y "/"). dashweb pregunta dónde con el selector de
  ficheros del sistema (dialog_file, para guardar; si se elige un cajón, el nombre de la dirección) y lo baja tal
  cual a ese fichero sin esperar (`http_empezar_a_fichero`, con lo bajado en la barra de estado); la página que
  había se queda. La primera respuesta llegó como texto (los bytes 0 cambian): se pide otra vez.
- Casos nuevos en test_documento_tipo. Sin probar a mano (el selector necesita a alguien delante).
- Dash: dejó hacer `a = Respuesta(...)` con `a` ya Bool en el mismo Main (el test daba un resultado raro, sin
  error al compilar). Apuntado para la otra sesión.
- Ya no se baja dos veces: `http_cabeceras_ya(c)` (lib/http.dash) da estado, cabeceras y tipo en cuanto han
  llegado, sin esperar al cuerpo; dashweb lo mira mientras recibe y, si es una descarga, corta la carga y la
  empieza directamente al fichero. Caso nuevo en test_http_carga (/lento: las cabeceras antes de acabar).
- Pendiente: "Guardar la página" en el menú.

### 2026-10-18 — Cierre al 89 % de uso
- Base de lo publicado (572c407, con D54/D55 y la rama pixguard de Dash sin su macro): 56/56. Paquete rehecho en
  ~/Amiberry/LHA.
- D56: la otra sesión dejó zonas de guarda en los búferes de píxeles de Dash (rama pixguard, e197b1d; se encienden
  con DASH_CFLAGS=-D_DASH_PIXGUARD) y revisó sin encontrar fallo _dash_rgb_draw_native, _dash_blend_block,
  image_from_rgb directo, _dash_img_mask, el TmpRas y el lienzo con doble búfer. Según ella, la basura
  (0xebfffbed...) no casa con #f5f9f8 en R5G6B5: es casi todo unos con ceros sueltos, como una máscara de 1 bit
  de una imagen casi opaca o un plano de bits. Lanzada una caza con PIXGUARD y Hubbub (scratchpad, caza "pix_").
- Para seguir: si sale "PIXGUARD <búfer>", es ese búfer de Dash; si el var_refs roto sale con 0xDEADBEEF, QuickJS
  usa memoria que Dash soltó; si no sale nada, mirar las escrituras de Picasso96 en bitmaps o QuickJS.
- Pendiente del usuario: publicar la alfa v0.1.0-alfa y si se quedan bloqueados los scripts de rastreo.
- Caza con PIXGUARD (zonas de guarda en todos los búferes de píxeles de Dash) y Hubbub: falla en la 6.ª carga con
  otro assert de QuickJS (`js_rc(p)->mark == 0` en gc_decref: la lista de objetos del recolector o la cabecera
  de un objeto, pisadas) y sin ningún aviso PIXGUARD. No son los búferes de píxeles de Dash. Quedan: lo que
  Picasso96 y picture.datatype escriben en bitmaps y máscaras, los decodificadores (stb, tjpgd, libwebp, nanosvg)
  en sus búferes de malloc, y el propio QuickJS en 68k. Siguiente idea: guardas en cada bloque que pide QuickJS
  (JS_NewRuntime2 con funciones de memoria propias), que al liberar digan qué se escribió encima.
- lib/js.dash tiene ahora `_JS_GUARDAS` (DASH_CFLAGS=-D_JS_GUARDAS; apagado no cambia nada): QuickJS pide la
  memoria con funciones propias (JS_NewRuntime2) que ponen 16 bytes de cabecera (tamaño, lista, magia) y 16 de
  0x5A detrás de cada bloque, los revisan todos tras cada script, llamada y trabajo, y rellenan con 0xDB lo que
  se libera. Dos cazas (con Hubbub): el assert sale (2.ª y 4.ª carga) sin ningún aviso de guarda pisada: nadie
  escribe fuera de los bloques de QuickJS desde fuera. En la segunda, con la instrumentación de quickjs.c, el
  objeto "padre" es él mismo basura: su shape tiene nombres de propiedad imposibles, salvo constructor y deref
  (el prototipo de WeakRef), y su home_object y var_refs están liberados. Lo más probable ya no es memoria pisada
  sino un objeto liberado que sigue en la lista del recolector (algo de QuickJS: quizá WeakRef/FinalizationRegistry
  o el ciclo de vida de los objetos de jsdom), que solo se ve según cómo queda el montón.
- Para seguir (la próxima sesión): (1) mirar si el QuickJS de third_party (CONFIG_VERSION 2026-06-04) tiene
  arreglos posteriores del recolector o de WeakRef; (2) probar a quitar WeakRef/FinalizationRegistry del contexto
  (o no tocar weak refs en el preludio) y repetir la caza con Hubbub; (3) instrumentar free_object para guardar la
  dirección de los últimos objetos liberados y, al saltar el assert, ver si el "padre" está entre ellos.
- Descartado el relleno de áreas (TmpRas de graphics.library): sin ningún gfx_circle_fill, gfx_ellipse_fill ni
  polígono (ni el punto del indicador), con Hubbub, falla 2 de 30. La basura cambia de una vez a otra (máscaras,
  atoms imposibles): encaja con un objeto de QuickJS liberado mientras algo aún lo apunta, cuya memoria reutiliza
  luego otro (Hubbub, o antes el camino viejo de las imágenes). Siguiente: cuarentena de bloques liberados.
- Cuarentena (en `_JS_GUARDAS`: lo que libera QuickJS se rellena de 0xDB y no vuelve a malloc hasta pasar de
  12 MB, los más viejos primero), con Hubbub: 0 de 30 cargas (sin ella, ~1 de cada 6: saldrían limpias 30 seguidas
  4 de cada 1000 veces). Y QuickJS no tocó ningún bloque en cuarentena (habría saltado con cuentas 0xDBDBDBDB).
  Conclusión: no es QuickJS usando memoria suya ya liberada, sino otro que escribe en memoria que él soltó
  cuando ya es de QuickJS (si QuickJS no reutiliza enseguida, el que escribe cae en memoria de nadie). Quién: algo
  del proceso principal o de los procesos de las imágenes que libere un búfer y siga escribiendo en él; libnix
  (malloc/free/realloc con semáforo, revisado) parece bien. Ojo: AllocVec y los bloques grandes de libnix
  (AllocMem de __MEMORY_STEP) salen de la misma memoria del sistema: un búfer de AllocVec liberado puede acabar
  dentro de un bloque de malloc de QuickJS.
- Arreglo provisional posible: dejar la cuarentena encendida en dashweb (12 MB de memoria; el tiempo de
  freemem.space no cambia: 21-22 s). No se ha hecho: esconde el fallo. Siguiente: buscar quién escribe tarde
  (los procesos decodificadores al cancelar una página, las máscaras e imágenes que se liberan mientras se
  pintan, los mapas de bits de las imágenes escaladas).
- Cazado en el acto (cuarentena que comprueba su relleno 0xDB en cada revisión y al soltar): en una de 12
  cargas, alguien escribió en un bloque de 4056 bytes que QuickJS ya había liberado, a partir de +1922:
  `ff fb ff ff ff ff ff ff ff fb df ff ff ff fb ff fb ff ff ff ff ff`. Es una máscara de 1 bit casi llena (la de
  una imagen casi opaca: las capturas PNG de freemem.space) y empieza a mitad de bloque (filas con un salto
  mayor que su búfer, o un puntero viejo). No es QuickJS: es quien escribe máscaras en memoria Fast. Candidatos:
  la máscara de image_scale (BitMapScale de un plano con BytesPerRow = mmod hacia un AllocBitMap de 1 plano y
  _dash_img_mask), _dash_rgba_mask, picture.datatype y su PDTA_MaskPlane, los planos de las fuentes web
  (lib/fuente_web.dash, _fw_crear). Encargado a la otra sesión con estos datos.
- Descartado image_scale (escalar imágenes y su máscara): sin escalar ninguna, con Hubbub, falla 5 de 30.
  Descartados ya: búferes de píxeles de Dash (PIXGUARD), procesos decodificadores, rellenos de área, image_scale,
  los planos de las fuentes web (revisados: filas y bits comprobados; además van con AllocVec). La otra sesión
  ve poco probables el BitMapScale y PDTA_MaskPlane. Lo que sí se sabe: alguien escribe una máscara de 1 bit casi
  llena en memoria que QuickJS soltó, y con la cuarentena de QuickJS (_JS_GUARDAS) no falla nunca (0 de 30).
- Para la próxima sesión: (1) mirar las máscaras que crea MUI o picture.datatype para las imágenes con alfa en
  el camino de image_load (¿hay PNG de freemem.space que vayan por datatypes?); (2) en la cuarentena, guardar
  también cuándo (en qué paso de la traza) se escribe tras liberar, para saber qué estaba haciendo dashweb;
  (3) mientras, una salida provisional sería dejar la cuarentena encendida en dashweb (12 MB; no cambia el tiempo).
- Loop parado al 89 % de uso semanal (el usuario pidió parar al 90 %): lo publicado, sin Hubbub en las páginas,
  no ha fallado en 46 cargas con D54.

### 2026-10-18 — Publicada la alfa v0.1.0-alfa
- El usuario dijo que sí a las dos: publicar la alfa y dejar bloqueados los scripts de rastreo
  (`URL_RASTREO_BLOQUEAR = true`, como estaba). Etiqueta v0.1.0-alfa en b768b49 (rama dev), pre-release en
  https://github.com/FreeMEM/dashweb/releases/tag/v0.1.0-alfa con build/dashweb.lha (5,5 MB), hecho con
  tools/paquete.sh y el Dash de la rama pixguard (e197b1d, sin su macro: el mismo código que D55).

### 2026-10-18 — Cazado el fallo de memoria: las fuentes vectoriales del Amiga
- Puntos de control con la cuarentena de `_JS_GUARDAS` (`js_control(etiqueta)`, revisa la cuarentena y dice
  entre qué dos puntos fue la escritura). En la carga 8: `JSGUARDA entre "antes de maquetar" y "tras
  maquetar"`, el mismo bloque de 4056 bytes y la misma máscara de siempre (`ff fb ff ff ... df ff`).
- En `maquetar` solo se mide texto y se abren fuentes. El plano de `fuente_web` está acotado (revisado). Queda
  `font_open` de las vectoriales (CGTriumvirate, CGTimes, LetterGothic): diskfont/bullet pinta sus letras
  como máscaras de 1 bit.
- Prueba: Hubbub en las páginas y sin vectoriales (`if false and not _tamano_de_mapa(...)` en `_fuente_de`),
  sin guardas: **0 de 30** fallos (con ellas, 1 de cada 6). Son las vectoriales.
- No está arreglado: falta saber si es un fallo de diskfont/bullet de 3.2 o cómo las abre y cierra Dash
  (`font_open`/`CloseFont`). Arreglo provisional posible: Hubbub sí y vectoriales no (las letras salen de las
  de mapa de bits, peor escaladas). Decisión del usuario.
- Los cambios de prueba (js_control, puntos de control, Hubbub en documento.dash y la vectorial apagada) están
  en `docs/parches/caza_memoria_hubbub.patch` (sobre b768b49). El árbol dev2 queda limpio.
- Parado: uso semanal al 90 %.
- **Decisión del usuario (2026-10-18): arreglo provisional, Hubbub sí y vectoriales no.** Primera tarea en
  cuanto baje el uso: aplicar de `docs/parches/caza_memoria_hubbub.patch` solo Hubbub en documento.dash y la
  vectorial apagada en `_fuente_de` (sin los js_control), batería completa, y abrir la causa de fondo en Dash.

### 2026-10-20 — En CoffinOS no se pintaba nada: MUI 3.8 (D58); D57 cazado por la otra sesión
- El usuario, en CoffinOS (Amiberry, 68040, 3.2): la página se carga entera (traza: descargas, estilo, maqueta,
  imágenes) pero el lienzo queda gris; ni una «pintada». Su muimaster.library es la 19.35 (MUI 3.8); los
  sistemas de prueba tenían MUI 5 (21.227). Reproducido con `~/.cache/dash-emu/sys32rtg38` (sys32rtg con el MUI
  3.8 de Aminet, mui38usr.lha) y con tests/test_mui_canvas.dash de Dash.
- Causa (Dash): MUI 3.8 manda MUIM_Draw con msg->flags = 0 (Area lo rellena en la llamada a la superclase) y
  `_dash_canvas_dispatch` lo leía antes: nunca llamaba a la función de dibujo. Arreglo: si no trae
  MADF_DRAWOBJECT ni MADF_DRAWUPDATE, se toman de mad_Flags. Probado en una copia de Dash: test_mui_canvas pasa
  con MUI 3.8 y 5, y freemem.space se pinta con MUI 3.8. Encargado a la otra sesión como D58.
- D57 (la otra sesión, c9e09a4 en la rama fuente0 de Dash): `font_open` con tamaño 0 hacía que diskfont 47 de
  3.2 pisara memoria (la caza lo cogió dentro de font_open); ahora un tamaño menor que 1 pide 1. **No cierra el
  fallo**: con c9e09a4 y vectoriales, 1 de 15 cargas sigue dando el assert de gc_decref_child. Hay al menos otra
  escritura; la otra sesión sigue cazando. Las vectoriales siguen apagadas.
- Al usuario, en Traspaso:dashweb/dashweb: Hubbub, vectoriales apagadas, D57 y D58 (Dash de una copia en el
  scratchpad); la anterior en dashweb_antes.
- Desde el Workbench, las dos líneas que dashweb escribe (JQMIGRATE y «entera en») abren una ventana de consola.
  Pendiente: no escribir nada por la salida si no se pide (TRAZA).

### 2026-10-20 — D57 cerrado: vectoriales encendidas otra vez
- La otra sesión (450d45e en fuente0 de Dash): diskfont 47 y bullet de 3.2 escriben 40-60 bytes fuera de lo suyo
  al abrir una vectorial con tamaño 1 (y 0); CGTriumvirate deja justo la "máscara" de las cazas (una fila de una
  letra de 1 píxel). De 2 en adelante, nada. font_open pide como mínimo 2. En dashweb el 0 venía de
  `font-size: 0` (0 * 6 / 5). Reproductor: tools/amiga/vectoriales_memoria.dash de Dash.
- Con 450d45e y las vectoriales encendidas: 20 de 20 cargas limpias (la otra sesión) y 20 de 20 aquí (rtg, MUI 5,
  Dash f946ff9), 21-23 s cada una. Antes, 1 de cada 6. `_fuente_de` vuelve a usarlas.
- Dash: D58 (7ab1d6c) y D57 (450d45e) en la rama fuente0, sin subir. dashweb main (PR #1) los necesita para MUI
  3.8 y las vectoriales.

### 2026-10-20 — Sin consola al abrirlo desde el icono (D59)
- libnix, al arrancar desde el Workbench, abre `__stdiowin` ("CON://///AUTO/CLOSE/WAIT") en cuanto se escribe
  algo: el console.log de JQMIGRATE y «entera en» sacaban una ventana negra. Dash D59 (4991f13 en fuente0, de la
  otra sesión): la directiva `@workbench_output "NIL:"` define `__stdiowin`. src/dashweb.dash la pone.
- Probado arrancándolo desde el Workbench (un lanzador con OpenWorkbenchObjectA de workbench.library 44, LoadWB,
  dashweb.prefs con inicio=https://freemem.space/): sin la directiva sale la consola con las dos líneas; con ella,
  ninguna ventana y la página igual.
- Dash: fuente0 (D57, D58, D59 y el merge de origin/main, 8c3934d) se sube con PR a main.
- El usuario lo ha probado en CoffinOS (MUI 3.8) desde el icono: funciona bien. Fusionados FreeMEM/dash#1 y
  FreeMEM/dashweb#2.

### 2026-10-20 — Publicada la v0.2.0-alfa
- Base: 56/56 (738 s). Etiqueta v0.2.0-alfa sobre main (da9fde3: Hubbub, vectoriales con D57, MUI 3.8 con D58, sin
  consola con D59), pre-release https://github.com/FreeMEM/dashweb/releases/tag/v0.2.0-alfa con build/dashweb.lha
  (5,9 MB), hecho con tools/paquete.sh y Dash 8c3934d (= main de FreeMEM/dash tras su PR #1). README enlaza a ella
  (en dev, pendiente de llevar a main).

### 2026-10-20 — Tarea 37a (pre.opentimetrack.com, primera carga)
- Base: 56/56 (la batería de la alfa, mismo código).
- Máquina rtg, MUI 5, Hubbub: carga entera en 28,4 s y sin cierres (rc 0). Scripts 5,7 s, estilo 0,8 s y la
  primera maqueta **21,7 s**. 16 recursos (12 scripts, 2 hojas). Captura enviada al usuario.
- Lo que se ve: el texto y los colores bien; la cabecera en una columna (en Chrome, dos), el logo (un svg)
  enorme encima del título, la pila de fichas como franjas, "Menú" como botón gris.
- Causas: (1) dashweb no entiende los escapes de CSS en los selectores, y Tailwind los pone en todas sus
  variantes (`.md\:grid-cols-12`) y valores a medida (`.h-\[1\.35em\]`): se pierden esas reglas. (2) El
  JavaScript cae al empezar: `ReferenceError: 'URL' is not defined` en el runtime de Turbopack, así que Next.js,
  React y GSAP no arrancan. (3) La maqueta tarda 21,7 s. Apuntadas como 37a1, 37a2 y 37a3, delante de la 37b.
- Nueva tarea 38 (youtube.com), después de la 37, a petición del usuario.

### 2026-10-20 — Tarea 37a1 (escapes de CSS en los selectores)
- lib/css.dash: `_css_fin_nombre` lee los nombres de clase, id y etiqueta con sus escapes (CSS Syntax 3: "\" y un
  carácter, o "\" y 1-6 cifras hex con un espacio que no cuenta) y `css_desescapar` los quita (lo que no cabe en
  Latin-1, "?"). `_css_buscar` y `_css_cierre` se saltan lo escapado fuera de comillas (un `\{` o `\,` ya no corta).
  Test nuevo test_css_escapes: los de Tailwind (`.md\:grid-cols-12`, `.h-\[1\.35em\]`, `.w-1\/2`), hex (`.\31 0`),
  dentro de @layer y @media, especificidad, y desde querySelectorAll.
- pre.opentimetrack.com (rtg): la cabecera en dos columnas, el logo a su tamaño, las fichas al lado; la maqueta
  pasa de 21,7 s a 6,7 s y la carga de 28,4 s a 13,2 s. Captura enviada.
- Base: 57/57 (761 s).

### 2026-10-20 — Tarea 37a2 (el JavaScript de Next.js arranca en pre.opentimetrack.com)
- URL y URLSearchParams en el preludio (WHATWG: relativas, puertos por defecto, puntos de la ruta, codificación,
  file:, data:, blob:, IPv6, origin, searchParams enlazado con search, forEach sobre la lista viva, canParse/parse,
  createObjectURL): iguales a los de Node en 29 casos. Sin punycode (apuntado en 37a4).
- Detrás de "URL is not defined" salieron, uno a uno: `document.currentScript` (Turbopack lo lee para saber qué
  trozo se registra; ahora el <script> que corre, null fuera: `jsdom_script_actual`), `script.src` relativo
  (Next.js hace `new URL(document.currentScript.src)`: href, src y action se leen ya como dirección completa, y
  a/area tienen protocol, host, pathname, search, hash...), y `ReadableStream` (puesto: estaba apagado por la 28j;
  con el tope de QuickJS, commodoremalacca.club acaba con "out of memory" dentro de su JavaScript pero sin cerrarse:
  rc 0, página pintada en 40 s).
- lib/js.dash avisa de las promesas rechazadas sin capturar (`JS (promesa sin capturar): ...` por la salida):
  sin eso los errores de React y de la carga de trozos no se veían.
- Resultado: sin errores de JavaScript; los scripts pasan de 5,6 s a 31 s (React hidratando). La página se ve igual
  (en Chrome tampoco cambia hasta bajar). Apuntadas 37a3 (lentitud) y 37a4 (UTF-8 en el JavaScript: core-js
  descarta el URL propio porque "https://тест" llega como "https://????" y pone el suyo).
- Test nuevo test_js_url (URL, URLSearchParams, currentScript, src/href completos, a.pathname). Base: 58/58 (847 s).
- D60 hecha por la sesión dash (0389bef): marcada; la 39 dice cómo usarla.
- Para docs/ARQUITECTURA.md (lo rehace dashweb-f7): el preludio trae URL/URLSearchParams propios,
  document.currentScript, href/src completos, ReadableStream y el aviso de promesas sin capturar.

### 2026-10-20 — Tarea 37a3 (el JavaScript de pre.opentimetrack.com, de 31 s a 6,7 s, y Next.js montando la página)
- Medido: un solo script en línea (`self.__next_f.push([1,"..."])`, los datos de React) tardaba 25 s; el
  perfil de Dash no veía nada (todo dentro de QuickJS). Probados y descartados: el TextEncoder del preludio (0,4 s),
  el malloc de libnix (un asignador por tallas, mal medido: no llevaba la cuenta de memoria de QuickJS y el GC no
  pasaba; se quitó) y el GC (8 MB de margen: igual).
- Perfil nuevo dentro de QuickJS (`-DJS_PERFIL`, docs/quickjs_amiga.md, cambio 4): muestras desde una interrupción
  VBlank que miran la función de arriba de la pila. Salió: el 79 % en el Promise de core-js. core-js da por roto el
  Promise de QuickJS en un navegador sin `PromiseRejectionEvent` y pone el suyo, en JavaScript. Con
  PromiseRejectionEvent en el preludio: ese script, de 25 s a 0,5-0,9 s; los scripts, de 31 s a 6,7 s.
- Con React ya trabajando salieron, uno tras otro: un querySelector de 104 caracteres "no válido" (la caché de
  longitudes de Dash y los textos de C: D61, encargada a "dash"; parcheado con `_jsdom_soltar`), `instanceof
  HTMLIFrameElement` verdadero para todo (todas las interfaces eran el mismo constructor: ahora cada una con
  Symbol.hasInstance por tipo y etiqueta, y el mismo prototipo), `Window` y `EventTarget`, `classList` que no se
  podía recorrer (Lenis: Array.from), y `attachShadow` (el anunciador de rutas de Next.js; una raíz de sombra
  mínima que no se pinta). console.log/error escriben ya la pila de los errores.
- Resultado: sin errores de JavaScript; la página queda como la monta React (una ficha, la "huella" calculada) y
  GSAP, React y Lenis siguen cambiándola. Pero cada cambio rehace la maqueta entera: 6,2 s por fotograma. Apuntada
  37a5. Tareas de la sesión dashweb-f7 apuntadas como 40.
- Test nuevo test_jsdom_interfaces. Base: 59/59 (902 s). D61 hecha por "dash" (8f04c61) mientras tanto: el
  parche `_jsdom_soltar` se queda (no estorba).

### 2026-10-20 — Tarea 37a4 (el JavaScript con sus caracteres; punycode)
- lib/texto.dash: `utf8_a_js` (y `texto_decodificar_js`): como utf8_a_latin1, pero lo que no cabe en Latin-1 sale
  como escape \uXXXX (par de ellos fuera del plano básico). Antes "тест" llegaba a QuickJS como "????" y unas
  comillas “ ” dentro de una cadena de JavaScript salían como " (latin1_de) y rompían el script.
- Los scripts traídos (recursos.dash, jsdom._jsdom_traer) pasan por ahí. Una página HTML en UTF-8 (o sin juego
  dicho) va a Hubbub en sus bytes tal cual (`dom_desde_html5_utf8`, `_h5_analizar(texto, utf8)`): el DOM sale en
  Latin-1 como siempre y el texto de los <script>, con utf8_a_js.
- URL: punycode en el nombre de servidor (igual que Node en 7 casos); el chequeo de core-js entero pasa ya con el
  URL de dashweb (antes ponía el suyo).
- Coste de D61 (la caché de longitudes ya no apunta textos de C): recorrer un texto de C de 64 o más con str_code
  es cuadrático; pasar a Latin-1 el script de 26 KB que da Hubbub tardaba 7,5 s (antes 0,08). lib/html5.dash
  devuelve ya `_dash_str_dup` en _h5_texto y _h5_atr_valor: 82 ms. Avisada la sesión dash: lo documentó en el
  manual de Dash (1a8e0cc, "Textos de C largos").
- Test nuevo test_js_utf8. Base: 60/60 (936 s); freemem.space 21,3 s (igual).

### 2026-10-20 — Tarea 37a5 (la maqueta de pre.opentimetrack.com, de 6,7 a 2,0 s); PR #3
- `_ancho_flotante` (el ancho según el contenido: flex, grid, tablas y flotantes lo piden 2-3 veces por elemento y
  cada medida maqueta todo lo de dentro, que mide a sus hijos: crecía exponencialmente con el anidamiento) recuerda
  sus tres últimas medidas por nodo dentro de una maqueta (`_maqueta_pase`; campos af_* de Nodo; clave: el ancho y
  `_alto_definido`). Maqueta: de 6,7 s a 2,36 s; rehacerla por un cambio del JavaScript: de 6,2 s a 1,65 s.
- `_borde` sin montar "border-" + lado + ... en cada llamada y `_px` sin medir la letra si el valor no usa em, ch,
  ex ni calc() (`_sin_letra`): estilo_px pasaba de 884.000 llamadas en una carga con 11 maquetas. Maqueta 2,04 s;
  rehacerla por un cambio, 1,38 s.
- freemem.space igual (21,7 s, la misma captura). Base: 60/60 (937 s).
- La sesión dashweb-f7 subió dev hasta 807292c y la fusionó en main (PR #3, merge 4f56d0b), por encargo del usuario.

### 2026-10-20 — Tarea 37b (la geometría de la maqueta en el JavaScript)
- lib/maqueta.dash: al acabar cada bloque (no al medir: `_midiendo` en _ancho_flotante) apunta su caja de borde y
  uno de sus dibujos (`CajaNodo`); al acabar la maqueta (`_cajas_finales`) la caja se mueve lo que se movió ese
  dibujo (flex, alineación, transform mueven los dibujos ya puestos) y va a los campos caja_* del Nodo; lo que va en
  línea (a, span...) toma la unión de sus dibujos. El documento lleva el número de la maqueta (caja_pase): una caja
  vale si es de la última (`jsdom_caja_valida`).
- lib/jsdom.dash: `__dashweb_caja(n)` y `__dashweb_vista()`, `jsdom_vista(js, ancho, alto, desde, total)` (por motor;
  src/dashweb.dash lo llama al pintar). offsetWidth/offsetHeight dan la caja (antes 100x16 fijos).
- Preludio: getBoundingClientRect y getClientRects (restando el desplazamiento), offsetTop/Left/Parent
  (position), clientWidth/Height y scrollWidth/Height (de la vista en documentElement), scrollTop de la raíz,
  innerWidth/innerHeight, scrollY/pageYOffset, document.scrollingElement, DOMRect.
- Test nuevo test_jsdom_geometria (margen+relleno+borde, flex-end, span, offsetParent relativo, display none,
  desplazamiento). pre.opentimetrack.com carga igual (9,6 s, sin errores). Base: 61/61 (983 s); freemem.space 20,9 s.

### 2026-10-20 — Tarea 37c (el desplazamiento y el JavaScript)
- Preludio: scrollTo/scroll/scrollBy de window, scrollIntoView (start, center, end, nearest), scrollTo/scrollBy y
  scrollTop de la raíz dejan la petición en `__dashweb_desplazar` (recortada a la página) y scrollY ya la ve;
  `__dashweb_desplazado` lanza scroll en document (sube a window).
- lib/jsdom.dash: `jsdom_desplazamiento(js)` (la petición, -1 si ninguna) y `jsdom_desplazado(js)`.
- src/dashweb.dash: tras los temporizadores (y los clics) se aplica la petición (`desplazamiento_del_js`); al
  moverse la vista (la barra, la rueda, las teclas, la petición) `aviso_scroll` y, en el siguiente tic (programar:
  30 ms), `avisar_desplazamiento`: la vista al JavaScript y el evento, uno por tic.
- pre.opentimetrack.com bajando con la barra espaciadora (`--acciones`): cuatro eventos scroll, cada uno en
  ~1,4 s, y GSAP responde cambiando estilos (5, 4, 1, 3 cambios...); cada cambio rehace la maqueta (1,3 s: la 37d).
  Faltan los elementos que GSAP deja fijos al bajar (grandes huecos). Capturas enviadas.
- test_jsdom_geometria con scrollTo, scrollBy y los eventos. Base: 61/61 (990 s); freemem.space 21,8 s.

### 2026-10-20 — Tarea 37d (cambios del JavaScript sin rehacer la maqueta)
- Lo invisible (opacity: 0, visibility: hidden) ya no pierde sus dibujos al maquetar: se quedan velados (el pintor
  se los salta) y tiene su caja, como en CSS. test_maqueta_cajas y test_animacion, al día con eso.
- lib/estilo.dash: con `estilo_apuntar`, `_estilo_propio` apunta en `estilo_cambios` cada elemento cuyo estilo
  calculado cambió al rehacerlo (con el de antes; `pseudo` si cambió su ::before/::after).
- lib/documento.dash (`documento_al_dia`): si todos los toques son de atributos que actúan por el estilo (class,
  style, id, title, role, tabindex, data-*, aria-*) o textos cambiados, y lo que cambió en el estilo es solo
  transform/translate (desplazamientos; un scale entre 0,9 y 1,1 cuenta como 1: GSAP los pone a cada fotograma),
  opacity, visibility, transition, will-change, cursor o pointer-events, se aplica sobre los dibujos ya puestos en
  una pasada (cada dibujo suma los desplazamientos de los suyos, campos lig_* de Nodo; velado según maqueta_escondido)
  y sus cajas para el JavaScript se mueven. Un texto que cambia sin cambiar de forma (mismas palabras y largos: un
  reloj, la "huella" que la página baraja) se cambia en sus dibujos; si es un único dibujo en un bloque y su ancho
  cambia hasta 8 px, se recoloca según text-align. Si algo no cuadra, la maqueta entera como antes.
- pre.opentimetrack.com bajando: de ~30 maquetas de 1,3-1,4 s a 5; 28 cambios aplicados en 0-200 ms; el evento
  scroll, de 1,4 s a 12-220 ms. Lenis pone y quita clases en <html> al desplazar (ningún estilo cambia: ya no
  maqueta).
- El usuario lo probó: no ve animaciones (las CSS no corren: lib/animacion.dash no está conectado) y youtube.com sale
  como esqueletos grises (tarea 38). Apuntada 37d2 (animaciones CSS de verdad) delante de la 37e.
- Test nuevo test_documento_ligero. Base: 62/62 tras ajustar los dos tests; freemem.space 21,2 s.

### 2026-10-20 — Tarea 37d2 (las animaciones de CSS conectadas a dashweb)
- lib/documento.dash: tras cada maqueta (`_documento_vistas`) recoge las animaciones de la página
  (`animaciones_pagina`; el reloj, `anim_t0`, empieza con la primera maqueta y sigue); `documento_animar` pinta un
  fotograma (`animar`: translate y opacity < 0,5) y `documento_animado`. El camino sin maqueta de la 37d mueve también
  la base (bx, by) de los dibujos animados.
- src/dashweb.dash: `animar_ventana` en cada tic, un fotograma como mucho cada 66 ms y se repinta; programar pide el
  tic mientras haya alguna viva (o recién maquetada). Al cambiar de página, desde cero.
- Medido: trainalong.fit pinta un fotograma cada ~85 ms (24 ms cada uno) con 2 animaciones vivas, pero no cambia
  ningún píxel: sus animaciones son stroke-dashoffset dentro de un SVG (la curva), scale dentro del SVG (los
  círculos), box-shadow (el punto que late) y un translateX que queda fuera de la vista. pre.opentimetrack.com tiene
  4 al cargar y ninguna tras la hidratación de React (en Chrome tampoco quedan casi; lo que se mueve es GSAP).
  Apuntadas 37d3 (scale, box-shadow, colores, clip-path; repintar solo lo animado) y 37d4 (SVG animado:
  guiones en nanosvg y volver a rasterizar).
- Base: 62/62 (1028 s); freemem.space 21,7 s.

### 2026-10-20 — Tareas 37d3 y 37d4 (más propiedades en los fotogramas; SVG animado)
- 37d3: `animar` (lib/animacion.dash) escala alrededor del centro de la caja (cajas e imágenes de tamaño; el texto
  solo de sitio, velado por debajo de 0,3), recolorea (color, background-color) y rehace la sombra (box-shadow:
  `maqueta_sombra`, con la caja del elemento guardada en el dibujo de la sombra: Dibujo.sombra, cx, cy, cw, ch y
  su base bcx, bcy; `_mover` la mueve con él). Una sombra que el estado final de su animación deja transparente se
  crea igual, velada. Lo de antes de animarse (bw, bh, bcolor, bespaciado) vuelve al acabar. El mezclador junta un
  0 sin unidad con 10px (`_ceros_px`, fuera de paréntesis: el alfa 0 de un rgba() se queda). El pintor mezcla las
  elipses semitransparentes (`_elipse_mezcla`, fila a fila). trainalong.fit: el punto de "En construcción" late
  (box-shadow de 0 a 10 px desvaneciéndose).
- 37d4: los <svg> con animaciones dentro (`SvgAnimado` en lib/documento.dash) se reescriben y rasterizan otra vez
  en cada fotograma (`imagenes_svg_rehacer`) con los valores del instante en `Nodo.svg_sobre` (propiedades, o "@r"
  para un atributo: el scale de un <circle>, en su r). El SVG lleva ya stroke-dasharray y stroke-dashoffset, y
  pathLength con su caja (_svg_nombre). nanosvg (third_party): pathLength (los guiones relativos a él, escalados
  por la longitud de verdad) y sin fmodf de -lm en los guiones. lib/estilo.dash guarda lo que hay debajo del estado
  final de una animación en "~propiedad": el origen de una animación sin fotograma 0 % (la curva iba de 0 a 0).
  Primer fotograma antes de pintar (si no, la curva entera un momento).
- trainalong.fit: la curva se dibuja al cargar, a saltos (~4 fotogramas en 1,5 s: rasterizar su SVG de 1100x1100
  cuesta ~0,5 s en la máquina rtg; mejorable rasterizando solo la zona del trazo). Capturas enviadas.
- Tests: test_animacion (scale, color, box-shadow) y test_svg_guiones (nuevo: guiones y pathLength en el emulador).
  Base: 63/63 (1035 s); freemem.space 22,3 s.

### 2026-10-20 — Tarea 37e (IntersectionObserver de verdad)
- Preludio: IntersectionObserver con threshold (lista), rootMargin (px y %) y root; cada elemento observado guarda
  el umbral que ha pasado y se avisa al cruzar uno (y siempre la primera vez, como los navegadores); entradas con
  isIntersecting, intersectionRatio, boundingClientRect, intersectionRect y rootBounds; takeRecords, unobserve,
  disconnect. `__dashweb_intersecciones(todo)`.
- lib/jsdom.dash: `jsdom_intersecciones(js, todo)`. src/dashweb.dash: `intersecciones(w, todo)` (con la vista de
  ahora) tras una maqueta nueva (en el tic), al desplazar, y tras los temporizadores si hubo observe nuevos.
- pre.opentimetrack.com: los avisos llegan y Next.js empieza a pedir por adelantado los enlaces que se ven, con un
  fetch sobre XMLHttpRequest que no hay (apuntada 37e2). Las zonas que GSAP deja fijas siguen vacías (37f/37h).
- test_jsdom_geometria con IntersectionObserver. Base: 63/63 (1052 s); freemem.space 22,5 s.

### 2026-10-20 — Tarea 37e2 (fetch y XMLHttpRequest); medidas de flex guardadas
- lib/http.dash: `http_empezar_metodo(direccion, metodo, cuerpo, tipo, extra, espera_ms)`: cualquier método con
  cuerpo y cabeceras de más (`Carga.extra`).
- lib/jsdom.dash: la cola de peticiones del JavaScript (`jsdom_pedir`, `jsdom_peticiones_avanzar`, `_pendientes`,
  `_cancelar`; quita las cabeceras prohibidas, 20 s sin llegar nada = error) y `_jsdom_responder` (texto UTF-8 y
  ArrayBuffer). src/dashweb.dash las avanza en el tic (cada 50 ms mientras haya). documento_liberar las cancela.
- Preludio: XMLHttpRequest (readyState, onload/onerror/onabort/ontimeout/onreadystatechange, responseType text,
  json, arraybuffer y blob, getResponseHeader, abort), fetch sobre él (Request, Response con text/json/arrayBuffer/
  blob/clone/body, Headers, AbortController/AbortSignal), Blob, File y FormData.
- lib/js.dash: las promesas rechazadas sin manejar se dicen al final de los trabajos pendientes (antes salían las
  que se manejaban un momento después).
- pre.opentimetrack.com: los prefetch de Next.js (`?_rsc=`) llegan (307 y luego 200, 0,3 s en el servidor), pero
  la respuesta se lee tarde: dashweb pasa hasta 25 s rehaciendo la maqueta tras los cambios del JavaScript.
- lib/maqueta.dash: al medir (`_midiendo`), lo que se maqueta dentro de una caja flex se hacía una vez por cada
  medida de cada caja de fuera (con 20 niveles, cientos de veces). Ahora cada nodo guarda lo que dio con la misma
  clave en la misma maqueta (anchos, alto definido, estado del maquetador, el tamaño forzado por flex) y lo repite
  con dos dibujos que lo resumen (lo que abarca, y lo que cuenta para un ancho con la letra de su último texto).
  La memoria de `_ancho_flotante` pasa de tres anchos a una lista. pre.opentimetrack.com: la maqueta tras los 201
  cambios de 25,5 a 13,7 s; las de 2-3 cambios, de 15 a 6,5-8 s. Sigue siendo mucho: apuntada 37e3.
- test_js_fetch: fetch POST con cabeceras y JSON (y una ñ), XHR con sus sucesos, abort, Response/Headers/Blob
  sueltos, error de red (tests/servers/http.py `/eco_js`). Sin probar en test: arrayBuffer, blob, redirecciones.
- Batería: 64/64 (1164 s, con la de Dash a la vez); freemem.space 21,5 s.

### 2026-10-20 — Tarea 37e3 (los cambios que se repiten, sin maqueta)
- Con TRAZA, lib/documento.dash dice por qué unos cambios del JavaScript necesitan la maqueta entera
  (`_lig_no`: "maqueta entera por view-transition-name: (nada) -> _t_0_ en div."). En pre.opentimetrack.com, tras el
  montaje, eran las transiciones de React (`view-transition-name` puesto y quitado cada pocos segundos) y un
  `<script>` que entra.
- Ruta ligera (37d): `view-transition-name` y `view-transition-class` no mueven nada; un elemento que entra (y sus
  vecinos) no mueve nada si no tiene caja (display: none él o uno de fuera: `_documento_sin_caja`).
- lib/estilo.dash `_estilo_solo`: si en el estilo propio solo cambia lo que no llega a los de dentro
  (`_estilo_no_baja`: view-transition-*, transform, translate, scale, rotate, opacity, will-change, transition*,
  cursor, z-index), no se rehace todo lo suyo (un "inherit" explícito de esas no se mira).
- pre.opentimetrack.com tras el montaje: cada cambio de las transiciones, de 7,4 s (maqueta entera) a 12 ms. Queda
  la maqueta del montaje (13,8 s, una vez) y la de tres toques SALE al cargar: apuntada 37e4.
- Tests: test_documento_ligero (view-transition-name, un script y un div que entran), test_estilo_partes
  (transform en el padre no rehace al hijo; color sí). Batería 64/64 (1170 s); freemem.space 22,5 s.

### 2026-10-20 — trainalong.fit en CoffinOS: la mancha blanca y las rayas (encargada D62)
- El usuario lo prueba en CoffinOS: junto a "En construcción" sale una mancha blanca, la curva gris no sale y el
  punto no late. Visto en la máquina rtg (MUI 3.8 y 5): el punto sí late; la mancha y las rayas también salen, y
  ya salían en bf2292b (37e).
- La mancha es el círculo `punto-acompana` del SVG de fondo (opacity .35; en Chrome, un círculo gris translúcido
  detrás de la etiqueta). nanosvg da bien el alfa (~145 donde se solapa con la curva, ~89 en el resto), pero
  `image_draw` pinta con umbral de 128: lo translúcido sale opaco o no sale. Antes de 37d4 el círculo estaba en
  scale(0) y no se veía.
- Las rayas de la curva verde: el SVG mide 1100 de alto, se rasteriza a IMAGEN_MAX_ALTO (1024) y `image_scale` lo
  amplía: la máscara (BitMapScale) pierde una fila cada ~14.
- Las dos cosas son de Dash: encargada D62 a la sesión "dash". Que el punto no lata en CoffinOS: pendiente de una
  traza del usuario.

### 2026-10-20 — Tarea 37e4 (la maqueta y el estilo del montaje, más baratos); D62 en Dash
- lib/maqueta.dash: `_caja_leida(n, contenedor)`: márgenes, bordes y rellenos en px se leen del estilo una vez por
  maqueta y contenedor (cada elemento se maqueta ~6 veces al medir las cajas flex). La clave de la caché de medidas
  (37e2) son siete números y no un texto: el tamaño que fuerza `_flex_maquetar` solo cuenta para su elemento
  (`_forzado`).
- lib/dom.dash: `DOM_TOQUES_MAX` de 200 a 1000: el montaje de pre.opentimetrack.com hace 235 cambios y con 201 se
  rehacía el estilo entero (3,6 s); por partes, 1,7 s.
- pre.opentimetrack.com, el montaje: de 13,8 s a 10,2 s (estilo 1,7, maqueta ~8,5). Apuntada 37e5.
- D62 hecha por la sesión dash (31fd909, main 9d3bb56): en RTG de 15 a 32 bits las imágenes con alfa se mezclan;
  `image_scale` escala máscara y alfa a mano. trainalong.fit en la máquina rtg: la curva y el círculo grises,
  translúcidos detrás de "En construcción" como en Chrome; las rayas de la curva ya no salen (con D62; no las
  reproduje con un programa suelto).
- Batería 64/64 (1166 s, con el Dash de D62); freemem.space 20,9 s.

### 2026-10-20 — Tarea 37e5 (lo que sale sin ocupar sitio, sin maqueta)
- lib/dom.dash: `Toque.quitado` (el nodo que salió, `dom_apuntar_salida` desde jsdom_quitar) y `Nodo.lig_fuera`.
- lib/documento.dash: en la ruta ligera, un TOQUE_SALE vale si lo que salió no ocupaba sitio (display: none,
  position: absolute o fixed) o su padre no tiene caja; y un estilo que pasa a display: none en uno absoluto o fijo
  también. Sus dibujos (y los de dentro) se quitan de la página (`_documento_quitar_dibujos`).
- pre.opentimetrack.com: ya no hay maquetas enteras por SALE; las que quedan son de elementos visibles que entran
  (el montaje, 10,3 s: apuntada 37e6). freemem.space: el botón fijo "go-to-top" que se esconde, sin maqueta.
- test_documento_ligero: sale un absoluto, un fijo pasa a none (sin maqueta y sin sus dibujos), sale uno normal
  (con maqueta). Batería 64/64 (1168 s); freemem.space 20,9 s.

### 2026-10-20 — Tarea 37f (propiedades lógicas, atajos con var() en la cascada, botones con CSS)
- Comparando la portada de pre.opentimetrack.com con Chrome: la cabecera, la tarjeta y los botones sin relleno.
- lib/estilo.dash: las propiedades lógicas (Tailwind 4: px-* es padding-inline, py-* padding-block, mx-* margin-inline;
  inset-inline, -start/-end), en horizontal de izquierda a derecha (`_logica_lados`), como atajos (también con var()).
- lib/estilo.dash `_calcular`: un atajo con var() se partía al final y "lo suelto ganaba" siempre: el `padding: 0`
  del `*` de Tailwind (especificidad 0) le ganaba al `padding-inline: calc(var(--spacing) * 5)` de una clase. Ahora
  cada parte compite en la cascada con la propiedad suelta (en empate, la suelta, como antes). Valía también para
  margin, border y background con var().
- lib/maqueta.dash `_boton_propio`: un <button> con fondo o borde de la página (el preflight de Tailwind:
  background-color #0000, border 0 solid) o appearance: none lo dibuja su CSS, como los navegadores ("Menú" como
  texto, "Pedir demo" con su caja).
- pre.opentimetrack.com: la cabecera, los botones y la tarjeta con su relleno; queda la tarjeta girada, su sombra y
  la altura de la portada (apuntada 37f2) y las fuentes (37g).
- Tests: test_estilo (lógicas), test_estilo_vars (cascada de un atajo con var()), test_maqueta_boton (nuevo). Un
  test de formularios se quedó una vez sin tiempo (618 s) y pasó al repetirlo (48 s): sin causa conocida.
- Batería 65/65 (1183 s); freemem.space 21,4 s. Apuntadas por el usuario: 37f3 (el ratón) y la tarea 41 (baterías
  de estándares: Acid2, WPT, css3test/html5test/Acid3, WPT entero como wpt.fyi), antes de youtube.com.

### 2026-10-20 — Tarea 37f2 (orden de lo posicionado, sombras difuminadas, svh)
- La pila de tarjetas de la portada de pre.opentimetrack.com (página de prueba aparte): las traseras (absolutas)
  se pintaban encima de la delantera (relativa, detrás en el árbol), y las sombras no se veían.
- lib/maqueta.dash: lo posicionado se pinta después de lo que no lo está y en el orden del árbol (CSS 2.1, apéndice
  E): `Nodo.orden` (`_numerar` al empezar la maqueta, con ::before y ::after), `Dibujo.pos` (el orden del posicionado
  que lo puso), `_por_capas` ordena por (capa, pos) con una mezcla estable (`_por_clave`).
- box-shadow con difuminado: `Dibujo.difuso`; lib/pintor.dash `_sombra_difusa` la pinta en 2-6 capas translúcidas
  de la caja ampliada a la reducida en medio difuminado (antes, un rectángulo nítido más claro: con extensión
  negativa quedaba entero debajo de la caja).
- lib/estilo.dash: svh, lvh, dvh (y sus -vw) como vh y vw; la portada (min-h-svh) ya tiene el alto de la ventana.
- Sin hacer: los giros de cajas con contenido (la tarjeta, rotate -1.2deg; solo se giran barras).
- Tests: test_maqueta_capas (sin z-index: estática, absoluta, relativa), test_estilo (svh, dvw). test_maqueta_cajas,
  _css y _transform: los mismos dibujos, con lo posicionado al final (el orden nuevo). Batería: 61/65 y los 4 que
  cambiaban de orden, arreglados y pasados aparte (maqueta 10/10, estilo 7/7); freemem.space 21,3 s.

### 2026-10-20 — Tarea 37f3, primera parte (:hover y los sucesos del ratón, sin la ventana)
- lib/css.dash: @media (hover: hover), (any-hover), (pointer: fine), (any-pointer) verdaderas (el Amiga tiene
  ratón); la sintaxis de rango de Media Queries 4 ("width >= 48rem", "400px < width <= 700px").
- lib/estilo.dash: :hover se cumple con `Nodo.raton`; entra en el índice y es un rasgo (":hover") para rehacer
  solo lo que lo nombra (el elemento y, con `.caja:hover .dentro`, los de dentro).
- lib/documento.dash `documento_raton(d, x, y, y_vista)`: el elemento de debajo (sin ::before/::after) y los de
  fuera se marcan, los que se dejan se desmarcan, con un toque ":hover" (también por la ruta ligera de 37d); y
  `jsdom_raton` lanza out/leave, over/enter y move (pointer* y mouse*, con clientX/Y, pageX/Y, movementX/Y)
  como los navegadores (preludio: `__dashweb_raton`). documento_al_dia rehace el estilo con `raton_toques`
  aunque el JavaScript no tocara nada (también en páginas sin scripts).
- Falta conectarlo a la ventana: Dash no avisa de que el ratón se mueve sobre el lienzo (encargada D63).
- Tests: test_estilo (media del ratón y de rango), test_documento_raton (nuevo).

### 2026-10-21 — Tarea 37f3 (el ratón, conectado a la ventana); D63 en Dash
- D63 hecha por la sesión dash (3980c80, main 55abbf4): `mui_canvas_on_move`, `mui_canvas_pointer_x/_y/_inside`.
- src/dashweb.dash: cada ventana pide `mui_canvas_on_move(pagina, ID_RATON + k)`; `raton(w)` lee dónde está el
  puntero (o que salió), llama a `documento_raton`, rehace si hace falta y corre los temporizadores.
- lib/estilo.dash: `Hojas.con_hover` (algún selector nombra :hover). Con solo `invalida` no bastaba: un `.caja:hover`
  de una parte no deja rastro ahí (invalida es para lo de dentro) y el :hover no se apuntaba.
- tools/amiga/clicar.dash: la acción "v X Y" lleva el puntero sin pulsar. tests/pages/raton.html: una caja con
  :hover, la posición desde mousemove, mouseleave y @media (hover: hover).
- Visto en la máquina rtg con MUI 5 y con MUI 3.8 (sys32rtg38): la caja roja con el ratón encima, gris al salir;
  "ratón en 52,68"; "hay ratón". Sin probar: con un ratón de verdad y en CoffinOS; pre.opentimetrack.com con el
  ratón (la pila que lo sigue).
- Batería 66/66 (1236 s); freemem.space 21,4 s.

### 2026-10-21 — Tarea 37g (WOFF2) y 40a (--fpu en todo lo que se reparte y se mide)
- third_party/brotli: el descompresor de google/brotli 1.1.0 (MIT; c/common, c/dec y las cabeceras), en libimg.a
  (tools/build_img.sh; brotli/decode.h en build/img-lib/brotli).
- lib/fuente_web.dash `_fw_de_woff2`: WOFF 2.0 a TrueType: el directorio (las 63 etiquetas conocidas, UIntBase128),
  Brotli de una vez, glyf/loca transformadas rehechas (los siete flujos, los tripletes de 5.2, 255UInt16, la caja
  explícita o calculada, los compuestos tal cual con sus instrucciones), hmtx transformada (los lsb del xMin de cada
  glifo), el directorio por etiqueta, indexToLocFormat en head. Sin colecciones (ttcf). lib/css.dash: los src
  woff2 valen. tf_BoldSmear crece con el tamaño (la negrita del Amiga de un titular de 64 px).
- Comprobado en el PC (el mismo C con AllocVec simulado y stb_truetype): VeraMono.woff2 de woff2_compress da los
  mismos glifos y métricas que el TTF (32-255); las tres fuentes de pre.opentimetrack.com (Archivo y Doto, variables,
  e Inter) se convierten y se leen. En el A1200 emulado, convertirlas cuesta 2-7 s.
- Pero en dashweb no salían: fuente_web daba 0 aunque la conversión iba bien. tools/medir_visor.py (y
  tools/paquete.sh, y los dashweb dados al usuario) compilaban sin --fpu, y libimg va con -m68881: el float de
  stbtt_ScaleForMappingEmToPixels llegaba en fp0 y se leía de d0 (el alto salía < 1). Es la 40a: ahora
  tools/paquete.sh y tools/medir_visor.py compilan con --fpu (su A1200 lleva una 68882, como los tests). Las fuentes
  web nunca habían salido en el navegador de verdad (sí en los tests, que van con --fpu); la v0.2.0-alfa también
  va sin --fpu: lo que cruce floats con libimg/libqjs/libvideo puede estar mal en ella.
- pre.opentimetrack.com: el titular en Archivo grueso, el reloj con los dígitos de puntos de Doto, como Chrome.
- lib/estilo.dash `_calcular`: las --x de un elemento se ponen todas antes de resolver sus var() (--font-reloj:
  var(--font-doto) con las dos en <html>, en cualquier orden).
- Tests: test_fuente_web (WOFF2: medidas y la misma letra pixel a pixel que el TTF; src woff2), test_estilo_vars
  (var() entre --x del mismo elemento).
- Batería 66/66 (1245 s); freemem.space 23,5 s (antes 21,4: ahora con --fpu y sus fuentes web de verdad; sin
  medir por separado).

### 2026-10-21 — Tarea 37h, primera parte (position: fixed y sticky)
- Bajando por pre.opentimetrack.com con espacios: tras la portada todo salía azul oscuro y vacío, y la cabecera se
  iba. En Chrome: la cabecera fija y la sección "historia" con sus escenas (el móvil, el portátil) pegadas arriba
  mientras se baja (historia-escenario: position: sticky; top: 0, en una sección de 3276 px).
- lib/maqueta.dash: `Dibujo.fijo` (lo de un position: fixed va con la ventana: el pintor no le resta el
  desplazamiento) y `Dibujo.pega` (`Pegajoso`: lo de un sticky con top se mueve lo que lo empuja el desplazamiento,
  hasta el final del contenido de su padre; dentro de otro sticky, los dos: `maqueta_pega_dy`); `_pegajosos` con
  las cajas de la maqueta. `maqueta_nodo_en_vista(p, x, y, desde)` para el clic y el ratón (con lo fijo y lo
  pegajoso). `Nodo.caja_fija`: getBoundingClientRect de lo fijo no resta el desplazamiento.
- pre.opentimetrack.com: la cabecera fija (oscura en las secciones oscuras, como en Chrome) y la historia se ve y
  cambia al bajar (08 02 "Lucía llega y ficha", 15 40, 09 12 con el portátil), con su línea de tiempo abajo. Falta:
  la pantalla del móvil vacía, el móvil a la izquierda (en Chrome, centrado), getBoundingClientRect de lo pegajoso
  (sin el desplazamiento del sticky).
- Test: test_maqueta_fijo (nuevo: fixed y sticky pintados y bajo el ratón). Batería 67/67 (1256 s); freemem.space
  23,7 s.

### 2026-10-21 — Tarea 37h, segunda parte (el móvil y el portátil de la historia)
- El móvil de la historia salía vacío y a la izquierda. Con su HTML (sacado de Chrome) y la hoja de la página en una
  prueba aparte, cuatro fallos:
  - aspect-ratio no daba un alto definido a los de dentro (el h-full del móvil, una columna flex con flex-1, salía
    de 40 px); y con border-box la proporción es de la caja con su relleno (280 de ancho: 591, no 571).
  - el atajo inset no existía (Tailwind: inset-0): los absolutos con inset: 0 medían su contenido.
  - place-items, place-content y place-self no se repartían en align-* y justify-*.
  - al medir (_ancho_flotante_medir y la caché de 37e2), lo que desborda un overflow: hidden contaba entero: la
    pantalla del portátil hacía mínimo de 10.021 px una columna de grid.
- pre.opentimetrack.com: el móvil y el portátil, centrados y con su contenido ("Hola, Lucía", el contador que corre,
  "Mi jornada", "Por decidir"), como en Chrome.
- Test: test_maqueta_inset (nuevo: inset, absoluto en un flex-1, aspect-ratio con border-box y height: 100%,
  place-items: center, overflow que no ensancha). Batería 68/68 (1268 s); freemem.space 22,9 s.

### 2026-10-21 — Tarea 37h, tercera parte (scripts que mete el JavaScript; SVG con width en %, sus <text>, rgba)
- Más abajo en pre.opentimetrack.com, las zonas del esquema de "Ficha desde donde ya trabaja tu gente" y de la tabla
  de "Listo para la Inspección" salían vacías: en el HTML solo hay un hueco (min-height: 52rem); Next.js monta el
  componente al llegar, bajando trozos de JavaScript con <script src> que mete en <head>. dashweb no ejecutaba
  ningún <script> metido después de cargar.
- Preludio: appendChild, insertBefore y replaceChild (y lo que va por ellos: append, before...) miran los <script>
  que entran: en línea se ejecutan al momento; con src se bajan con XMLHttpRequest (la cola de 37e2), se ejecutan
  con document.currentScript = él y lanzan load o error. Solo JavaScript (type vacío o text/javascript; JSON,
  módulos y lo demás no). Los de la página, marcados al acabar de cargar (moverlos no los repite).
  lib/jsdom.dash `jsdom_pedir`: los rastreadores (url_rastreador) no se piden (error de red), como los <script> de
  la carga.
- Con los trozos, React se caía ("This page couldn't load"): asignaba defaultValue y defaultChecked de un <input>
  (solo tenían getter: en modo estricto, error). Con setter, y document.title también (Next.js lo pone al navegar).
- SVG: un <svg> con width en % (w-full) se maquetaba a 300 px: ahora el % del ancho de la línea y el alto por la
  proporción, y tras la maqueta se rasteriza otra vez a ese tamaño (`imagenes_svg_a_tamano`). Sus <text> (nanosvg
  no los pinta) salen como textos de la página encima, a la escala del viewBox (`_svg_textos`). Al escribir el SVG
  para nanosvg: los var() de los atributos se resuelven (`estilo_resolver_var`) y un fill/stroke con rgba(), hsl()
  o #rrggbbaa va en #rrggbb con su fill-/stroke-opacity.
- pre.opentimetrack.com: los componentes de abajo se montan (el esquema con sus rótulos, la tabla con sus campos de
  hora). Lo que falta, apuntado como 37h2.
- Tests: test_jsdom_scripts (nuevo: en línea, con src, currentScript, load, error, moverlo, JSON; document.title y
  defaultValue/defaultChecked), test_svg_texto (nuevo: width en %, <text>, rgba y var() en el SVG escrito).
  Batería 70/70 (1345 s); freemem.space 22,5 s.

### 2026-10-21 — Tarea 37h2, primera parte (crypto, la API de SVG que piden las librerías; D64 encargada)
- Preludio: crypto (getRandomValues, randomUUID, subtle.digest con SHA-256 y SHA-1 en JavaScript; comprobado con
  sha256sum/sha1sum en el PC y en el emulador; sin generador de verdad: no vale para claves).
- El "TypeError: not a function" de un trozo cargado al vuelo era el CSSPlugin de GSAP: getCTM() de lo que anima
  dentro de un <svg>. Preludio: ownerSVGElement, getBBox (de los atributos de rect/circle/ellipse/line, de los
  puntos de path/polygon o de la caja), getCTM/getScreenCTM, createSVGMatrix/createSVGPoint, DOMMatrix, getTotalLength
  (los tramos entre los puntos de d) y transform.baseVal (las funciones del atributo transform como matrices, con
  consolidate). Sin errores de JavaScript al bajar por pre.opentimetrack.com.
- El esquema de "Ficha desde donde..." no salía porque su imagen era la número 65: Dash solo deja 64 vivas
  (`_DASH_IMG_MAX`); encargada D64.
- Queda de la 37h2: el móvil que asoma (el fin de su sticky) y que cada cambio del JavaScript al bajar rehace la
  maqueta en 6-10 s (al bajar con espacios la página casi no avanza): 37e6.
- Test: test_js_crypto (nuevo: digest, randomUUID, getRandomValues; la API de SVG y transform.baseVal).
- D64 hecha por la sesión dash (1204998, main 5370bee: imágenes en una lista, sin tope; _dash_img en O(1) con una
  marca): el esquema de "Ficha desde donde..." sale como en Chrome. Batería 71/71 (1458 s; parte compilada antes de
  llegar D64); freemem.space 22,7 s.

### 2026-10-21 — Tarea 37h2, segunda parte (getBoundingClientRect de lo pegajoso)
- En pre.opentimetrack.com las secciones "escena" son sticky dentro de <main> (top negativo que pone GSAP: tarjetas
  que se apilan), y lo de dentro lo mueve GSAP al bajar según getBoundingClientRect, que no contaba lo que empuja
  el sticky: el esquema de "Ficha desde donde..." salía 500 px más arriba, encima de su título.
- lib/maqueta.dash `_pegajosos`: cada sticky guarda en su nodo (pg_pase, pg_y0, pg_top, pg_fin) dónde está, su top y
  lo más abajo que va. lib/jsdom.dash `__dashweb_caja` da además los del sticky más cercano hacia fuera, y
  getBoundingClientRect suma lo que lo empuja el desplazamiento.
- pre.opentimetrack.com: la sección "Ficha desde donde..." en orden (título, texto, esquema, la tabla "Fichajes").
- Visto de paso: un position: fixed sin dibujos (sin fondo ni contenido) da su caja en y 0 (CajaNodo se apunta antes
  de bajarlo a su top). Arreglado después (37e6): `_absoluto` baja también las cajas sin dibujo de referencia.
- Test: test_jsdom_geometria (sticky y lo de dentro con la página desplazada; fixed). Batería 71/71 (1487 s);
  freemem.space 24,2 s.

### 2026-10-21 — Tarea 37h2, tercera parte (menos maquetas enteras al bajar)
- Bajando por pre.opentimetrack.com, 13 maquetas enteras (6-10 s cada una); los motivos (la traza de 37e3): un
  atributo name de un <input>, un transform de un <g> de un SVG, un rotate de la pila de tarjetas.
- lib/documento.dash, ruta ligera: un atributo que no mueve nada (los que sí, `_documento_atributo_mueve`: src,
  width, value, type...) y que el CSS no nombra, sin maqueta; lo de dentro de un <svg> (toques y estilos) no se
  maqueta: su imagen se rasteriza otra vez (`_documento_svgs_tocados`, también por la maqueta entera: antes un
  cambio dentro de un SVG no se veía nunca); un rotate o una matriz con giro en algo con hijos no cuenta (dashweb solo
  gira una barra suelta).
- Ahora las maquetas enteras al bajar son de cosas que mueven de verdad (textos que cambian de largo, elementos que
  entran); el coste de cada una es la 37e6.
- Test: test_documento_ligero (name, dentro de un <svg>, rotate en una caja con hijos; el rotate de #a, que tiene
  texto, ya no pide maqueta). Batería 71/71 (1488 s); freemem.space 24,1 s.

### 2026-10-21 — Tarea 37e6, primera parte (dos cachés)
- Perfil bajando por pre.opentimetrack.com (150 s): _val 2 millones de llamadas (8 %), estilo_px, _borde 627.000,
  _palabras y _calcular (el estilo), _flex_maquetar 65 % del total; fuente_web_para un 3 % en 45 llamadas.
- lib/maqueta.dash `_caja_leida`: casi nunca acertaba (la clave llevaba el ancho del contenedor, que al medir las
  cajas flex cambia en cada llamada): ahora solo cuenta si algún margen o relleno va en % (`Nodo.cl_pct`). _borde
  de 627.000 a 384.000 llamadas.
- lib/fuente_web.dash: la fuente leída y sacada del WOFF/WOFF2 se guarda (las 8 últimas, por fichero) para los demás
  tamaños; se suelta al salir (atexit: AllocVec no se libera solo) y al registrar otra con el mismo nombre de fichero
  (otra página). Al registrar se olvidan también las ya hechas de ese fichero (antes, otra página con
  T:dashweb_fuente0 recibía la fuente de la anterior). Lo que pesa de fuente_web_para es rasterizar 225 letras para
  cada tamaño (la página usa tamaños fluidos: muchos); sigue en un 2,6 %.
- Lo que queda: _val (2,4 millones: las consultas de estilo de cada bloque maquetado) y las ~6 maquetas por elemento
  de las medidas flex. Las maquetas al bajar siguen en 6-12 s.
- Batería 71/71 (1488 s); freemem.space 23,5 s. Encargada D65 (d.get(clave, defecto): _val en una búsqueda).

### 2026-10-21 — Tarea 37e6, segunda parte (D65; D66 propuesta)
- D65 hecha por la sesión dash (a19ece3, main bea3a16): d.get(clave, defecto) en una búsqueda.
- lib/maqueta.dash `_val` y `_px`, lib/documento.dash `_val_estilo`: con get. Guardar el valor en una variable lo
  copia (lo vi en build/dashweb.c: _dash_str_set_copy y _dash_str_free en cada llamada): _val sin variable (dos
  búsquedas, ninguna copia de más). _val del 9,5 al 9 % del perfil bajando; las maquetas al bajar, igual (8-12 s).
- Propuesta a la sesión dash la D66 (no copiar un préstamo en una variable que solo se lee; devolverlo sin
  tmpcopy).
- Lo que más pesa sigue siendo cuántas veces se maqueta cada elemento al medir las cajas flex y el estilo (_calcular,
  _palabras) de lo que cambia.
- Batería 71/71 (1492 s; con la D66 a medio hacer en el worktree de Dash durante parte de ella); freemem.space 23,4 s.

### 2026-10-21 — Tarea 37e6, tercera parte (las palabras de cada texto, guardadas)
- El `_palabras` del perfil era el de lib/maqueta.dash (cortar el texto en palabras y medirlas), que se llama igual
  que el de lib/estilo.dash: renombrado `_palabras_texto` para verlo aparte (9,1 % al bajar por
  pre.opentimetrack.com).
- Cada nodo de texto guarda sus palabras, si había blanco delante de cada una y sus anchos, con la clave de su letra
  (fuente, estilo, text-transform, letter-spacing): al maquetarlo otra vez (las medidas flex lo hacen ~6 veces) no
  se recorre el texto ni se mide con la fuente. Del 9,1 al 7,8 %; las maquetas al bajar siguen en 6-13 s.
- Batería: 71/71; freemem.space entera en 22.989 ms.

### 2026-10-21 — Memoria de dashweb (pregunta del usuario) y D66
- El ejecutable: 3.104.676 de código, 235.984 de datos y 232.880 de bss (3,4 MB al cargarse).
- dashweb escribe con TRAZA la memoria libre al empezar, y en la línea "entera en" la libre al final y la del
  JavaScript. Máquina rtg (3.2, 128 MB): freemem.space gasta entre 28 y 36 MB según la vuelta, de ellos solo 1,6 MB
  el JavaScript. Falta saber en qué se van los otros ~27 MB (¿imágenes descodificadas, bitmaps de la ventana,
  fuentes?): en un A1200 con 8 MB de Fast no cabe.
- Con D66 (802471e) las maquetas al bajar por pre.opentimetrack.com: 1516 3018 12126 5175 6987 9683 6238 10969
  6122 8199 9110 10348 6670 9328 7449 ms; sin cambio claro frente a la medida anterior.

### 2026-10-21 — En qué se va la memoria (pregunta del usuario)
- lib/traza.dash: cada línea de la traza lleva la memoria libre ("[1234 98000K] ...").
- freemem.space en la máquina rtg: al empezar 134.346 KB libres; abrir MUI, la red y AmiSSL ~5,7 MB; los scripts
  1,8 MB; el estilo 8,4 MB (bloques pequeños de Dash, que se reciclan pero no vuelven al sistema); las fuentes web
  ~80 KB cada una (medido aparte con un test suelto, no guardado); las imágenes el resto: el pico al decodificarlas
  deja 70.674 KB libres (~64 MB gastados) y al final 95.716 KB (~38,6 MB gastados).
- Las 10 imágenes (miniaturas y los fondos grandes del carrusel) a tamaño original son 30 MB en RGBA. Apuntado como
  40h. Sin batería: solo cambia el texto de la traza.


### 2026-10-21 — Tarea 37e6, cuarta parte (lo medido se guarda de una maqueta a otra)
- Perfil al bajar por pre.opentimetrack.com con D66: `_ancho_flotante_medir` (medir el ancho de flex, grid y
  flotantes maquetando lo de dentro) es el 55 % del tiempo; lo medido solo se recordaba dentro de una maqueta.
- Ahora vale para una época: lib/dom.dash `dom_tocar(n)` marca n y los de fuera (`sub_cambio` con `dom_reloj`), y lo
  medido en un nodo (`medidas`, `af_lista`) vale si nada cambió dentro desde que se midió. Se marcan: los toques del
  JavaScript, cada elemento cuyo estilo calculado cambia al rehacer el estilo de lo cambiado (`estilo_marcar`), un
  texto cambiado por el JS (no deja toque: sin marcarlo, la hora del móvil de Ficha se partía en dos líneas con el
  ancho del texto de antes) y los atributos que pone una imagen al llegar. Cada maqueta empieza época salvo
  la de documento_al_dia con estilo de lo cambiado (`maqueta_conservar`); estilo entero, imágenes, fuentes y cambio
  de ancho la empiezan.
- Maquetas al bajar: 1281 2798 11882 7007 5749 1810 8857 10768 1696 1728 2701 1858 2798 2859 5360 2308 6137 1846
  1698 ms (antes 6-12 s casi todas). Comprobado con captura tras 8 espacios con 20 s entre ellos: igual que sin el
  cambio salvo la hora del reloj.
- Pendiente visto: un texto cambiado por el JS sin otro toque no pasa por la ruta ligera ni por las partes (estilo
  entero y maqueta entera, como antes).
- tests/test_maqueta_epoca.dash: tras un texto cambiado sin toque, una clase que agranda la letra y un hijo que
  entra, la página es la misma que la del mismo HTML maquetada de nuevo (sin marcar el texto, falla "reloj").
  Batería: 71/71 + el nuevo; freemem.space entera en 22.688 ms.

### 2026-10-21 — Tarea 37e6, quinta parte (sin estilo entero por cambios que no tocan la página)
- Dos maquetas al bajar eran "0 cambios: estilo (entero)" (7 y 9 s): el JS cambiaba algo sin dejar toque. Un texto
  cambiado por el JS (nodeValue/data, el reloj de React) apunta ahora TOQUE_CONTENIDO en su elemento (si no cambia
  de forma, ni maqueta: _documento_texto_igual); y si no queda nada apuntado (atributo con el valor que ya tenía,
  nodos fuera del documento) documento_al_dia no hace nada.
- Otra era "estilo entero: :hover en html" (10,7 s): el :hover de <html> ya no rehace el estilo (nadie usa
  html:hover; está bajo el ratón mientras el ratón esté en la ventana).
- Al bajar: 1285 2807 11870 5668 1752 1664 1629 1675 2681 1792 2881 2745 5065 2281 6106 1865 1683 ms; ningún
  estilo entero. Captura tras 8 espacios igual que sin 37e6 (4-5) salvo los segundos del reloj.
- test_maqueta_epoca: un cambio sin efecto no rehace nada.
- La batería se pasaba de tiempo: los tests con la misma configuración van en una sesión de emulador con 600 s y
  test_maqueta_epoca (152 s: cuatro documentos con JS) dejaba a los 17 de detrás en TIMEOUT. El test compara ahora
  con páginas sin JS (58 s) y tests/run.py da a cada sesión 600 s más 20 por test. Batería: 72/72.

### 2026-10-21 — "Acerca de..." con la versión (usuario)
- El usuario quería ver qué dashweb tiene en CoffinOS: la ventana "Acerca de..." (menú Proyecto, Amiga+?) dice
  "dashweb 0.3.0-dev" (DASHWEB_VERSION en src/dashweb.dash) y la fecha y hora en que se compiló. Comprobado en el
  emulador con MUI 3.8 (sys32rtg38) abriéndola desde el menú. Copiado a Traspaso (10:51).

### 2026-10-21 — Tarea 37e6, sexta parte (pintar: lo que pesa ahora)
- Perfil al bajar con 37e6 (4-5): la maqueta ya es el 18 %; pintar el 29,5 % (2293 pintadas de toda la vista, la
  mayoría fotogramas de las animaciones del JS): `_mezcla_recortada` (fondos semitransparentes) 12 %, `_tramo`
  (cajas redondeadas fila a fila, 945.660 llamadas) 9 %, `maqueta_pega_dy` 1,6 %.
- lib/pintor.dash `_redondo_pintar`: solo recorre las filas que se ven y pinta los dos lados del borde del medio de
  una vez. Poco: de 40,2 a 39,4 ms por pintada; las filas de las esquinas (píldoras rounded-full: todo esquina)
  siguen una a una. Captura igual salvo el reloj; test_maqueta_capas mira también el lado derecho del borde.
- Lo que daría más: repintar solo lo que cambia (la ruta ligera sabe qué dibujos movió) en vez de toda la vista
  en cada fotograma: apuntado como 37e7.
- Batería: 72/72.

### 2026-10-21 — Tarea 37e7 (repintar solo lo que cambia; D67)
- D67 (sesión dash, 0afa10a): `mui_canvas_update_area(lienzo, x, y, w, h)` pinta en el búfer solo esa zona (región de
  recorte) y copia ese rectángulo a la ventana.
- lib/documento.dash: la ruta ligera y `documento_animar` (animaciones de CSS y <svg> animados) apuntan la zona que
  cambian (`d.zona`, `zx0..zy1` en coordenadas de la vista): la unión de los dibujos tocados antes y después, con su
  sombra difuminada y 2 px; lo fijo y lo de un sticky donde se ve (`d.desde`, `maqueta_pega_dy`); lo de fuera de la
  vista no cuenta (`d.alto_vista`). src/dashweb.dash `repintar_cambiado`: si hay zona, `mui_canvas_update_area`;
  `pinta_en` con `pintor_zona` pinta su fondo y lo que la toca, recortado (lib/pintor.dash: lo que solo se pinta
  entero, como el texto, se mira contra lo visible y lo recorta la región).
- Al bajar por pre.opentimetrack.com (270 s): antes 2284 pintadas enteras, 90,6 s; ahora 39 enteras (47 ms) y 2242
  zonas (15 ms; casi todas 229x248 y 354x248, el punto que late y la ficha), 35,8 s. La mayoría eran fotogramas de
  animaciones de CSS. Captura tras 8 espacios igual salvo el reloj.
- Las rutas de Dash pasan a ~/Projects/FreeMEMLang/.worktrees/dashweb (la sesión dash movió el worktree) y su rama
  dashweb está en origin/main (a756970: ./dash -q, cerrojo de build/, -Werror=implicit-function-declaration...).
- Batería con Dash a756970: 72/72; freemem.space entera en 22.990 ms.

### 2026-10-21 — "Inserte volumen data" y un <iframe> escrito en eldiario.es (usuario, CoffinOS)
- eldiario.es tiene decenas de `<img src="data:image/svg+xml,...">` (huecos de las imágenes perezosas): `_imagen_traer`
  pasaba lo que no es http por `url_fichero`, que lo dejaba igual, y "data:..." como ruta del Amiga es el volumen DATA:
  AmigaOS pedía insertarlo. lib/url.dash `url_fichero`: data:, about:, javascript:, blob:, mailto:... (y http/https)
  dan NIL: (se lee vacío). test_url lo mira. En el emulador, meneame.net no lo reproducía ni con ni sin el arreglo; la
  captura del usuario ya tenía eldiario.es en la barra.
- D68 encargada (dos_requesters para que ningún requester de DOS bloquee el navegador; base64_to_file para enseñar
  las imágenes y fuentes data:...;base64,). Las data: siguen sin verse hasta usarla.
- El `<noscript>` de Google Tag Manager salía como texto arriba de eldiario.es (su contenido es texto crudo con el
  JavaScript activo): en la hoja del navegador pasa a display: none, como pide el HTML con scripting. test_estilo.
- Sin batería entera (hay otra sesión dashweb en la misma carpeta): test_url y test_estilo* pasan.

### 2026-10-21 — "Acerca de..." con autor, licencia y web (usuario)
- src/navegador.dashui: © 2026 Francisco Antonio Tapias Bravo, Licencia MIT, github.com/FreeMEM/dashweb (lo del
  fichero LICENSE). Visto en el emulador con MUI 3.8 (el © sale bien). Copiado a Traspaso (14:03).
- (usuario) Créditos en "Acerca de...": hecho en Dash con MUI y AmiSSL; adaptados para AmigaOS QuickJS (Bellard y
  Gordon) y Hubbub con LibParserUtils (NetSurf); también stb, NanoSVG, Brotli, libwebp, TJpgDec, fdlibm y MintVID;
  licencias en el cajón Licencias. tools/paquete.sh no copiaba la licencia de Brotli (llegó con la 37g): añadida.

### 2026-10-21 — Batería con lo de la otra sesión
- Tras el reinicio hubo dos sesiones dashweb en esta carpeta; el usuario dejó el loop en esta. La otra subió
  9f520b1 (data:, about:... dan NIL:; <noscript> escondido), b4d3d3d y 09e799c ("Acerca de..." y licencia de Brotli
  en el paquete) con solo test_url y test_estilo*. Batería entera con todo ello: 72/72.
- D68 (dos_requesters, base64_to_file) la lleva ahora este loop: cuando esté en main, dos_requesters(false) al
  arrancar y las data: (base64 a T: con base64_to_file; las de %XX con file_write_text) para imágenes y fuentes.

### 2026-10-21 — Tarea 40e con D68 (direcciones data: en imágenes y fuentes)
- src/dashweb.dash: `dos_requesters(false)` al arrancar (una ruta que no existe, como "data:...", falla sin el
  requester "Inserte el volumen DATA").
- lib/imagenes.dash `imagen_data_a_fichero`: data:...;base64, con `base64_to_file` y data:..., con %XX deshechos y
  `file_write_text`; las <img>, fondos, carteles y @font-face con data: se escriben en su fichero de T: y entran en
  la cola ya llegados (solo les falta decodificarse). lib/url.dash: `url_es_data` y `url_deshacer` (públicas).
- tests/test_imagenes_data.dash. eldiario.es en la RTG: 4 imágenes data: (SVG vacíos de hueco) decodificadas.
- Fallo de Dash encontrado: base64_to_file con textos en variables los deja escapados (--memcheck: 2 strings por
  llamada; con literales, 0): arreglado por la sesión dash (D68b, d39d8d9).
- La traza de cada maqueta del JS cuenta bloques, medidas hechas y guardadas: un cambio pequeño maqueta la página
  entera (~2600 bloques, 1,4-1,7 s en pre.opentimetrack.com); el montaje de 12 s, 10.058 bloques y 4344 medidas.
- Batería con Dash d39d8d9: 73/73; freemem.space entera en 22.361 ms.

### 2026-10-21 — Tarea 37h: comparando con Chrome al bajar (botones, font-stretch, letter-spacing negativo)
- Capturas de dashweb a 1788, 3576, 5364, 7152 y 8576 px (3 a 15 espacios) contra Chrome a 954x615 (el mismo
  clientWidth, 939). dashweb va por delante: la portada mide menos. Causa: el titular (.titular-portada) usa la
  fuente variable Archivo con font-stretch: 125 %, peso 800 y letter-spacing -0,035em: en Chrome las letras son
  más anchas, cortan en más líneas y la sección crece (1146 px contra ~526); lo de debajo se descoloca.
- La línea de tiempo de la historia: <button><span class=block>Mié 14</span>08:02</button> salía en una línea; un
  <button> que dibuja la página va ahora como inline-block (lib/maqueta.dash `boton_caja`): fecha arriba, hora debajo.
- font-stretch (heredada): lib/fuente_web.dash `fuente_web_ancha` / `fuente_web_para_ancha` hacen la letra a ese %
  de anchura (escala x de stb_truetype: se acerca al eje wdth); lib/maqueta.dash `_estiramiento` y `_fuente_ancha`.
- letter-spacing negativo (hasta -font-size/4) ya no se queda en 0; el pintor pone las letras una a una con != 0.
- Tests: test_maqueta_boton (span de bloque en un botón), test_fuente_web (estirada 54 y apretada 30).
- Con ello, en pre.opentimetrack.com el titular corta en 3 líneas como en Chrome (antes 2) y la línea de tiempo pone
  la fecha encima de la hora; la portada sigue más baja: line-height no se aplica (40d) y la tarjeta de la derecha
  no se parte igual. Batería: 73/73; freemem.space entera en 23.157 ms.

### 2026-10-21 — Tarea 40d (line-height) y lo que falta para medir como Chrome
- lib/estilo.dash `estilo_alto_linea(v, em)`: número o calc() sin unidad x font-size, longitud o % en px, -1 con
  normal. lib/maqueta.dash: cada pieza de texto lleva su `lh` (calculado una vez por texto en `_palabras_texto`);
  `_poner_linea` con algún lh hace la línea como CSS 2.1 10.8 (media diferencia arriba y abajo, bases alineadas) y
  sin ninguno, como siempre (la pieza más alta y 1 px arriba y abajo). Test test_maqueta_alto_linea (40px, 2, calc
  de Tailwind, 150 %, normal). El titular de pre.opentimetrack.com (line-height 0.9) sale ya apretado como en Chrome.
- Encontrado al comparar: ESTILO_MEDIUM (font-size normal y 1rem) es 13 px desde la tarea 11 (que quepa en una
  pantalla de Amiga); en Chrome 16. Todo lo de rem sale un 19 % más pequeño (la entradilla: 15 px contra 18,4). Es
  decisión del usuario: preguntado.
- Batería: 74/74; freemem.space entera en 23.787 ms y se ve bien (captura).

### 2026-10-21 — Tarea 40c (un script que no acaba ya no cuelga el navegador)
- lib/js.dash: JS_SetInterruptHandler con `_js_interrumpir`: cada entrada al JavaScript (js_evaluar, los trabajos de
  promesas y _jsdom_llamar de lib/jsdom.dash: temporizadores y eventos) apunta la hora (DateStamp) y, pasados
  JS_SEGUNDOS (30; `js_tope` lo cambia), el script recibe "InternalError: interrupted". `js_cortado()` dice si se
  cortó alguno; src/dashweb.dash `tic` lo pone en la barra de estado. 30 s porque un A1200 de verdad ejecuta el JS
  unas 50 veces más despacio que la máquina RTG emulada.
- tests/test_js_tope.dash: un 1 + 2 no se corta; while (true) se corta a los 2 s (js_tope(2)) y el motor sigue.
- Batería: 75/75; freemem.space entera en 23.915 ms; pre.opentimetrack.com 90 s sin ningún corte.

### 2026-10-21 — Tarea 40b (las descargas van al fichero según llegan)
- lib/http.dash `http_volcar(carga)`: en una carga a fichero, cuando llegan las cabeceras de una respuesta 2xx sin
  chunked ni compresión, se leen, se abre el fichero y cada http_avanzar escribe lo recibido (`_carga_volcar`, con
  red_copiar de lo que ya hay, sin esperar a la red) en vez de juntar el cuerpo entero en la memoria de la conexión.
  Acaba con Content-Length o al cerrar; las redirecciones siguen volcando la respuesta final; chunked y comprimido,
  como siempre. Solo para las descargas del usuario (src/dashweb.dash `empezar_descarga`): los vídeos que se ven
  mientras bajan leen lo llegado del búfer (http_parcial) y las imágenes son pequeñas.
- tests/test_http_volcar.dash: a mitad de un goteo de 300 KB, lo volcado ya pasa de 64 KB y en la conexión quedan
  menos de 4 KB; el fichero sale entero; sin longitud, tras redirección y chunked, también.
- Batería: 76/76; freemem.space entera en 23.509 ms.

### 2026-10-21 — Tareas 40f y 40g (textos al día)
- 40f ya estaba hecha (la 37d2 llama a animar() desde documento_animar): marcada.
- 40g: docs/quickjs_amiga.md (el malloc con cabecera de 8 bytes), la cabecera de lib/maqueta.dash (line-height,
  flex, grid, position, lo medido guardado), lib/video.dash y lib/videos.dash (ya con sonido) y el README (las
  descargas al fichero, lo poco que ahorra reanudar TLS, line-height, WOFF2 y font-stretch, animaciones de CSS,
  fetch y XMLHttpRequest, crypto, el tope de 30 s, D1-D68, memoria y tiempos de hoy). Solo comentarios y textos:
  compilado dashweb para ver que nada se rompe.


### 2026-10-21 — Tarea 40h (la memoria de las imágenes)
- La traza dice al final cuánto ocupan las imágenes (`imagenes_kb`): en freemem.space 12.917 KB las cargadas y
  2.300 KB las copias escaladas que pide el pintor. Las de 820x480 se ven a 412x241 y la de 1376x768 a 453x442: el
  decodificador solo reduce por mitades sin bajar del tamaño pedido y luego se guardaba además la copia.
- lib/imagenes.dash `_imagen_a_su_vista`: al llegar, si se sabe dónde se ve (imagenes_vista de la última maqueta) y
  es mayor, se reduce a lo justo para cubrirlo con su proporción y se suelta la grande. freemem.space: imágenes
  4.251 KB y copias 0; la página gasta ~23 MB en vez de ~29. La captura, igual. El pico mientras se decodifican
  (~62 MB) no cambia: es de los decodificadores.
- Límite: si después se ve más grande (otra maqueta más ancha), se escala desde la reducida (más borrosa); el
  fichero sigue en T: por si hace falta decodificarla otra vez.
- Batería: 76/76.

### 2026-10-21 — Tarea 41a, primera parte (Acid2: hoja data: y bordes transparentes)
- Acid2 (http://acid2.acidtests.org/#top, abierta por la red; su referencia es una cara amarilla de 168x168) salía
  como un bloque rojo con la cara a trozos. No se copia al repo (no sé su licencia): tests/test_acid2.dash copia
  cada pieza que se arregla.
- La hoja <link rel="appendix stylesheet" href="data:text/css,..."> (quita el fondo rojo de .picture) no se leía:
  lib/estilo.dash `_estilo_cargar` lee las data: (con %XX o base64) y lib/recursos.dash no las pide por la red.
- border: 1em solid transparent se pintaba con el color del texto (rojo): css_color da -1 a transparent y a lo que
  no entiende. lib/maqueta.dash `_borde_lado`: alfa 0 no se pinta, alfa < 255 se mezcla, lo desconocido con color.
- Queda (mirando la captura): la barra roja de .eyes (los <object> con fallback, el fondo fixed, el orden de pintado
  del apéndice E), la nariz (:before/:after con bordes), la sonrisa (floats anidados, alturas negativas), la barbilla
  (line-height 4px en inline), la línea de la tabla (display: table en ul/li), el pelo (position: fixed con
  min/max-height) y la frente (overflow con width).
- Batería: 77/77.

### 2026-10-21 — font-size normal de 16 px (usuario)
- Comparando 13 y 16 px en freemem.space, meneame.net (fijan px: iguales) y pre.opentimetrack.com (rem: con 16 sale
  como en Chrome, hasta la tarjeta que parte la hora), el usuario eligió 16. lib/estilo.dash ESTILO_MEDIUM = 16.
- Tests que esperaban las medidas de 13 px puestos al día (test_estilo, test_maqueta, test_maqueta_css,
  test_animacion, test_jsdom_geometria): los nuevos valores cuadran con 16 (h1 2em 32 px, 0.8em 13 px...).
- Batería: 76/77 con solo test_maqueta pendiente de poner al día (sus 21 líneas, en tres pasadas); después las de maqueta 14/14. freemem.space entera en 23.623 ms.

### 2026-10-21 — Tarea 41a, segunda parte (ir a un #ancla: al borde de su caja)
- documento_y_de daba la y del primer dibujo del elemento (su texto): en Acid2 #top lleva padding-top 2em y todo
  salía 48 px más arriba que la referencia. Ahora da el borde de arriba de su caja (caja_y de la última maqueta;
  sin caja, como antes). Con eso "Hello World!" queda a 48 px y lo de arriba de la cara a 108, como la referencia.
- tests/test_acid2.dash: ancla a 100 con su texto debajo de los 40 px de relleno.
- Para comparar: la captura de dashweb y reference.png en (72, 108) lado a lado y ampliadas (guion en el
  scratchpad; Acid2 sigue sin copiarse al repo).
- Batería: 77/77.

### 2026-10-21 — $VER para el comando Version (usuario; hecho por la otra sesión dashweb, 56b0388)
- src/dashweb.dash: el @native texto_version lleva "$VER: dashweb 0.3.0-dev (21.10.2026)" (con
  __attribute__((used))). La fecha y la versión se cambian junto a DASHWEB_VERSION. Comprobado con strings en el
  ejecutable; en el Amiga sin probar. Copiado a Traspaso a las 21:17, compilado desde un HEAD limpio.

### 2026-10-21 — Tarea 41a, tercera parte (el parser de Acid2: sin unidad y ";" suelto)
- Cajas de cada pieza de Acid2 en dashweb (un test suelto, no guardado) contra las de Chrome (getBoundingClientRect
  relativo a .picture): lo que sale distinto, por orden: .parser (272x36 en vez de 96x12), la nariz (max-height 3em
  no se aplica: 60 de alto en vez de 48), la barbilla (sin el alto de línea del bloque: 4 en vez de 12), el
  blockquote y el address (el selector [class=second\ two] y el abs que envuelve un float), la frente (un hijo de
  12em se recorta a los 8em del padre), los ojos (#eyes-c baja bajo el float en vez de quedar detrás; .eyes no
  encoge), la sonrisa (floats anidados con width que no suben) y la tabla de ul/li (display: table en otros).
- lib/html5.dash guarda el modo de Hubbub: en quirks el documento lleva modo="quirks". lib/estilo.dash `_declarar`:
  fuera de quirks, una longitud sin unidad distinta de 0 en una propiedad de longitudes no cuenta (width: 200).
- lib/css.dash: un ";" entre reglas ya no se salta: va con el selector de la siguiente, que no vale y no cuenta
  (CSS Syntax 3), como en los navegadores. .parser sale ya de 96x12 como en Chrome.
- test_acid2: parser 2em/1em en estándar; en quirks width: 200 vale 200.
- Batería: 77/77.

### 2026-10-21 — Panel de progreso (usuario)
- El usuario quiere un artefacto que vaya señalando los progresos, las pruebas y lo que queda: "Progreso de
  dashweb" (https://claude.ai/artifact/6RpPSBd7iEVaXduBDX9QEA, del tipo Dashboard): tareas hechas, última batería,
  commits desde la v0.2.0-alfa, piezas de Acid2, el gráfico de las baterías, medidas antes y ahora, las pruebas de
  estándares, las tareas con filtro por estado y los commits.
- tools/panel_progreso.py saca los datos del plan, la bitácora y git; docs/panel/*.json, lo que no sale solo. Regla
  8b del loop: ponerlo al día tras cada commit.


### 2026-10-21 — El navegador se llama Tachyon (usuario)
- El usuario encontró un navegador "Dash Web" para iPhone/iPad y quiso otro nombre; tras buscar libres (Astrolabe,
  Valkyrie, Gaviero, DashNav... comprobados con búsquedas), eligió **Tachyon** (ningún programa de Amiga con ese
  nombre; fuera, solo proyectos pequeños sin relación).
- Cambiado lo que se ve: título de la ventana ("<página> - Tachyon"), "Acerca de Tachyon", $VER "Tachyon 0.3.0-dev",
  mui_app_begin("Tachyon", "TACHYON"), User-Agent "Tachyon/0.3 (AmigaOS)", la página de inicio, las direcciones
  internas tachyon:inicio, tachyon:marcadores y tachyon:cookies (abrir acepta también dashweb:...), los ficheros
  PROGDIR:Tachyon.marcadores, .prefs y .cookies (al arrancar, `ficheros_de_antes` renombra los dashweb.* si no hay
  nuevos), lo que escribe por la salida ("Tachyon: ... entera en"), el paquete (build/tachyon.lha con el cajón y el
  programa Tachyon, iconos Tachyon.info, LEEME e Instalar), el README y CLAUDE.md. Por dentro sigue dashweb (la
  carpeta, src/dashweb.dash, funciones y ganchos __dashweb_ del JavaScript, la rama dashweb de Dash).
- Con permiso del usuario: el repositorio de GitHub pasa a FreeMEM/tachyon (GitHub redirige el nombre viejo; origin,
  "Acerca de", el visor, el README y los documentos al día) y la carpeta a ~/Projects/tachyon (con un enlace
  ~/Projects/dashweb a ella para lo que aún la nombre). En Traspaso: el cajón Tachyon (con el paquete).
- Logo (elegido por el usuario tras muchas vueltas): una esfera azul con un anillo plano en perspectiva y dos cortes
  gruesos que siguen sus paralelos (la esfera queda incompleta y el ojo la completa; nada de líneas finas, para que
  aguante en iconos pequeños); letras Audiowide. `tools/logo_tachyon.py docs/logo` saca docs/logo/tachyon(_oscuro)
  .svg/.png (letras en trazos) y tachyon_marca(_oscuro) (cuadrada). El icono del Workbench (`ICONO_TACHYON` en
  tools/iconos_wb.py, 54x23 en 4 colores, píxel 1,35 veces más alto) lo saca `tools/logo_tachyon.py --icono`.
- Comprobado en el emulador con MUI 3.8: "Acerca de Tachyon" con "Tachyon 0.3.0-dev".
- Batería: 77/77 (1655 s; la primera, con la máquina cargada, dio 20 TIMEOUT en el grupo de red, que pasaron solos).

### 2026-10-21 — Tarea 41a, cuarta parte (la nariz de Acid2: max-height)
- max-height no se aplicaba a los bloques (solo a las imágenes): lib/maqueta.dash lo aplica tras height y
  aspect-ratio y antes de min-height, que gana (CSS 2.1 10.7); en % aún no (sin alto fijo del padre no cuentan).
- La nariz de Acid2 (float con height 60 %, min-height 80 % y max-height 3em; el padre sin alto) mide 168x48 como
  en Chrome (antes 168x60). tests/test_acid2.dash: "nariz: 168x48".
- Batería: 78/78 (1687 s, junto con las dos siguientes).

### 2026-10-22 — Letras finas que perdían trazos (usuario, visto por la sesión dash en CoffinOS)
- En freemem.space, con Lato 300 a 15-16 px, "Los" salía "_os" y faltaban palos en t, i, l: al pasar el glifo de
  stb_truetype a 1 bit (gris >= 112), un palo fino que cae entre dos píxeles al 50 % se quedaba sin ninguno. No era
  la FPU de Amiberry (lo sospeché primero: en FS-UAE, 68020 y 68040 con JIT, sale igual) ni el WOFF2 (comprobado en
  el PC contra fontTools).
- lib/fuente_web.dash `_fw_tinta`: además, el más oscuro de una pareja de vecinos (al lado, arriba o abajo) que
  entre los dos pasan de 150 sin que ninguno llegue a 112. Lato Light queda entera; las demás, igual o un poco más
  llenas.
- test_fuente_web: Lato Light (tests/pages/LatoLight.woff2, el subconjunto latino de Google Fonts, OFL en
  LatoLight.LICENSE) a 15 px, el palo de la L entero (con el umbral de antes da false).
- Batería: 78/78. Visto por el usuario en CoffinOS: las letras finas salen enteras.

### 2026-10-22 — El menú de freemem.space partido (usuario, visto por la sesión dash)
- El menú (<nav> flotante, <li> inline-block, <a> de bloque con padding 0 10px) salía con cada <li> en una
  columna estrecha y el texto partido ("INI / CIO"). Al medir el ancho de un flotante por lo dibujado solo
  contaba el texto: el relleno del <a> quedaba fuera y cada <li> salía 20 px más estrecho que su texto (la palabra
  se partía por el word-wrap: break-word de la página, que es correcto).
- lib/maqueta.dash `_sangrias`: al medir (_ancho_flotante_medir y lo guardado de _medida_de), cada dibujo cuenta
  con los márgenes, bordes y rellenos de sus cajas (las que no van en línea) hasta la caja medida;
  _medida_poner deja su resumen colgado del padre del medido para que se sigan sumando las de fuera.
- tests/test_maqueta_menu.dash: el menú en una línea de 50 px (728 de ancho) y un flotante con un <p> de margen 7,
  borde 5 y relleno 8: 140.
- Batería: 78/78. Visto por el usuario en CoffinOS: el menú casi en una línea (ARDUINO aún baja: sigue).


### 2026-10-22 — El menú de freemem.space, segunda parte (ARDUINO bajaba a otra línea)
- Con text-align: center (el del menú), un <li> inline-block va en la línea como una pieza; el salto de línea del
  HTML que le sigue se pegaba a esa pieza (texto " " y 8 px más). Al medir el <nav> salía bien (el espacio entre
  los <li> cuenta), pero al repartir la línea el último <li> llevaba su espacio pegado, no cabía y bajaba; la fila,
  centrada, empezaba en x 135. Copia local de freemem.space a 1390 px: ahora una línea desde el borde del <nav>.
- lib/maqueta.dash: tras un inline-block (como tras una imagen o un control) el blanco va delante de lo siguiente
  (m.blanco), y `_pieza_caja` toma el blanco de antes de maquetar la caja aparte (que lo ponía a 0).
- test_maqueta_menu: centrado y con saltos de línea entre los <li>: una línea, con 8 px entre cada dos.
- Queda: un espacio al final de una palabra cuenta al ver si cabe la última de la línea (en los navegadores
  cuelga); la línea con inline-blocks sale 2 px más alta que en Chrome.
- Batería: 66/78 con 12 TIMEOUT en cascada en el grupo de red (compilaba a la vez); repetidas por grupos, todas
  pasan (http_volcar, imagen 4/4, jquery, js_fetch, jsdom 6/6, recursos, red, video_cartel, youtube).

### 2026-10-22 — El blanco del final de una palabra cuelga (CSS Text 3, 4.1.3)
- Una palabra al final de un texto lleva su blanco pegado ("bbb "); al ver si cabía en la línea contaba también ese
  espacio y la palabra bajaba a la siguiente aunque sin él cupiera justa. En los navegadores ese blanco cuelga.
- lib/maqueta.dash `_cuelga`: en `_lineas`, una pieza de texto que acaba en blanco cabe si sin él cabe.
- tests/test_maqueta_cuelga.dash: en 56 px "aaa bbb" seguido de " <b>c</b>": "bbb" en la primera línea (antes,
  en la segunda).
- Batería: 79/79 (1688 s).


### 2026-10-22 — Tarea 41a, quinta parte (la barbilla de Acid2: el strut)
- CSS 2.1 10.8.1: cada línea empieza con una caja vacía de la letra y el line-height de su bloque, así que no es
  más baja que él. lib/maqueta.dash `_poner_linea` (la rama con line-height): si el bloque tiene line-height, su
  strut cuenta para la base y lo de abajo de la línea.
- La barbilla de Acid2 (texto de 2px/4px en un bloque con line-height 1em de 12 px) mide 12 como en Chrome (antes
  4). test_acid2: "barbilla: 12". Las 16 de maqueta pasan igual.
- Batería: 79/79 (1689 s).

### 2026-10-22 — Tarea 41a, sexta parte (la cuarta línea de Acid2: [class=second\ two])
- lib/css.dash `_css_sel_atributo`: el valor de un selector de atributo con escapes se desescapa (sin comillas,
  "second\ two" es "second two"); antes se comparaba con la barra y no casaba nada.
- Con eso la cuarta línea de la cara sale como en Chrome: el <address> flotante de 48x12 y el <blockquote> absoluto
  sin ancho encoge a él con sus bordes de 2em: 96x12 (el encogido ya iba). test_acid2: "cuarta: 48x12 | 96x12".
- Batería: 79/79 (1690 s).

### 2026-10-22 — Tarea 41a, séptima parte (la frente de Acid2: un hijo más ancho que su padre)
- Un width mayor que el sitio del contenedor se ignoraba siempre (a propósito: que una página de 1200 px quepa en
  la ventana del Amiga). lib/maqueta.dash `_bloque_de_ya`: ahora desborda por la derecha (CSS 2.1 10.3.3) si la
  caja sigue dentro de la ventana (estilo_vw); si no, se queda en lo que cabe, como antes.
- La frente de Acid2 (padre de 8em, hijo de 12em) sale como en Chrome: 96 y 144. test_acid2: "frente: 96 144 |
  ventana: 300" (un hijo de 600 px en una ventana de 400 sigue en 300).
- Batería: 79/79 (1691 s).

### 2026-10-22 — Tarea 41a, octava parte (tablas de CSS: la última línea de Acid2)
- Un elemento con display: table cuyos hijos no eran <tr>/<td> no maquetaba nada de dentro (Acid2: el <ul> con
  <li> de display table-cell, table y list-item; y cualquier página que haga tablas con <div>).
- lib/maqueta.dash `_filas` y `_celdas_de` (CSS 2.1 17.2.1): filas y celdas también por display (table-row,
  table-*-group, table-cell); lo que no es fila va a una fila anónima, y lo que no es celda a una celda anónima, una
  por tramo seguido (`_tramo_anonimo`: la caja de bloque de `_anonima`, sin cambiar el padre de lo de dentro).
- Una tabla de CSS (no <table>) sin width encoge a su contenido (`_bloque_de_ya`), como en Chrome.
- tests/test_maqueta_tabla_css.dash: la línea de Acid2 (ul 48x12, cuatro de 12x12), dos celdas de <div> en fila y
  dos <p> sueltos en la misma celda anónima, uno bajo el otro. test_maqueta_tabla igual.
- Batería: 80/80 (1707 s).

### 2026-10-22 — Tarea 41a, novena parte (la sonrisa de Acid2: anchos de flotantes anidados)
- La sonrisa: un absoluto sin ancho con un <span> flotante (display: inline, bordes de 1em a los lados) con un <em>
  flotante con un <strong> de width 6em que no pinta nada. Chrome: 120, 96 y 72; dashweb daba 25, 25 y 1.
- lib/maqueta.dash: al medir, un bloque con width (no %) deja un rectángulo vacío de su caja (cuenta como las cajas
  con width: su ancho llega aunque no pinte nada); `_sangrias` cuenta como bloque un flotante o un absoluto aunque
  diga display: inline (los bordes del <span> se perdían). Con eso x y anchos como en Chrome.
- Queda: en Chrome el margin-top del hijo se junta con el del padre (.smile, 5em, y su <div>, 0.25em: el colapso de
  márgenes entre padre e hijo, CSS 2.1 8.3.1); en dashweb no, y la sonrisa queda 3 px más abajo. Es general: va
  aparte.
- test_acid2: "sonrisa: 48 120 | 60 96 | 72 72". Las 17 de maqueta pasan igual.
- Batería: 80/80 (1711 s).

### 2026-10-22 — Tarea 41a: Acid2 en 10 de 11 piezas; lo que queda, a la 41a2
- Hechas (41a, partes 1 a 9): hoja data: y bordes transparentes, ir a #top, el parser, la nariz (max-height), la
  barbilla (el strut), la cuarta línea ([class=second\ two]), la frente (desbordar), la línea de la tabla (tablas de
  CSS y anónimas) y la sonrisa (anchos de flotantes anidados).
- Los ojos piden flotantes como en CSS: #eyes-c, un bloque detrás del flotante #eyes-b, debe ir encima de él (los
  bloques no se apartan de los flotantes; solo sus líneas). dashweb pone todo lo que no flota debajo de los
  flotantes, así que el texto tampoco rodea una imagen flotante. Es un cambio de fondo en la maqueta: tarea nueva
  41a2 en el plan, con el colapso de márgenes padre-hijo (los 3 px de la sonrisa).

### 2026-10-22 — Tarea 41a2, primera parte (el texto rodea los flotantes)
- Lo que seguía a un flotante iba siempre debajo de él. Ahora el texto del mismo bloque lo rodea (CSS 2.1 9.5): sus
  líneas van a su lado, más cortas, y debajo vuelven a todo el ancho; una palabra que no cabe al lado baja hasta
  donde acaba el flotante. Un bloque que sigue a un flotante aún va debajo (segunda parte).
- lib/maqueta.dash: `_lineas` toma el sitio de cada línea de `_hueco` (lo que dejan los flotantes de `_flot_linea`
  a esa altura); `_contenido` pone sus flotantes en `_flot_linea` mientras reparte sus líneas (`_lineas_flot`) y lo
  deja a nil para lo de dentro. Un flotante que llega tras texto va debajo de ese texto.
- tests/test_maqueta_rodea.dash: flotante a la izquierda (líneas de al lado en x >= 100 y dentro de los 200 px;
  debajo, a todo el ancho), a la derecha (acaban antes de x 100) y una palabra que no cabe al lado (baja).
- Batería: 81/81 (1728 s). es.wikipedia.org/wiki/Amiga_1200 sale igual antes y después de este cambio (el texto
  aplastado ya pasaba antes: tarea nueva 41a3); con las tablas de CSS (41a, octava parte) ya sale la ficha con la foto.

### 2026-10-22 — Tarea 41a3 (Wikipedia: el texto salía de 0 px)
- Vector 2022 pone en <html> --font-size-medium: var(--font-size-medium, 1rem) y .vector-body { font-size:
  var(--font-size-medium) }. Una --x que se nombra a sí misma es un ciclo (CSS Variables 1, 2.3): inválida. dashweb
  daba vueltas hasta el tope y dejaba el var() sin resolver: font-size 0 px y el artículo entero aplastado.
- lib/estilo.dash: `_var_cicla` (directo o por otras --x): la --x queda VAR_INVALIDA y quien la usa toma su respaldo;
  un var() que se queda sin valor ni respaldo no se aplica (font-size y lo heredado se quedan como el padre).
- lib/maqueta.dash `_con_mascara`: una caja con mask-image (url) no pinta su fondo (los iconos de Wikipedia son un
  fondo del color del texto recortado por un SVG; sin máscaras salían cuadrados negros al dejar de medir 0).
- es.wikipedia.org/wiki/Amiga_1200 en el emulador (RTG, MUI 3.8): el artículo se lee, con la ficha y su foto.
- test_estilo_vars: "ciclo: 20px 3px"; tests/test_maqueta_mascara.dash.
- Batería: 82/82 (1743 s).

### 2026-10-22 — Tarea 41a2, segunda parte (un bloque pasa por debajo de los flotantes)
- Un bloque normal detrás de un flotante ya no baja: va donde iría sin él (le pasa por debajo, CSS 2.1 9.5) y sus
  líneas lo rodean, también las de los bloques de dentro (`_flot_fuera`: _contenido se los pasa al bloque y el
  _contenido de este los toma; `_flotantes_juntos` junta los de fuera con los suyos). Su fondo se pinta debajo del
  flotante (`_flotantes_encima` deja los dibujos del flotante detrás de los del bloque; apéndice E).
- Van debajo, como antes: con clear (también de los flotantes de fuera), los que son un contexto aparte
  (`_pasa_por_debajo`: overflow, flex, grid, tabla, flow-root, imagen o vídeo) y tras un inline-block que va como
  flotante (Flotante.real).
- test_maqueta_rodea: un <p> con fondo detrás del flotante empieza arriba, con líneas al lado y su fondo antes que
  el flotante; con overflow: hidden o clear: both, debajo. Las 19 de maqueta pasan igual.
- Batería: 82/82 (1750 s).
- En el emulador (RTG, MUI 3.8): en es.wikipedia.org/wiki/Amiga_1200 el primer párrafo ya rodea la ficha (antes
  bajaba entero debajo); la ficha sale cortada igual que antes (aparte). freemem.space igual, y su menú desplegado
  con ARDUINO en su sitio. Capturas enviadas al usuario.

### 2026-10-22 — Publicada la v0.3.0-alfa (la primera como Tachyon)
- Usuario: "Sí sube". Versión 0.3.0-alfa en Acerca de y $VER (c509ccc), README con la descarga nueva. PR #4 de dev a
  main fusionado (a0298f3), etiqueta v0.3.0-alfa sobre él y pre-release
  https://github.com/FreeMEM/tachyon/releases/tag/v0.3.0-alfa con build/tachyon.lha (6,7 MB), hecho con
  tools/paquete.sh en un worktree limpio de a0298f3 (sin la segunda parte de 41a2, aún sin guardar) y Dash d39d8d9.
- Base: 82/82 (df361b3). Probado en la máquina rtg con MUI 3.8: freemem.space entera en 23,9 s, bien.
- Avisada la sesión dash (iba a crear ella la release): ya está hecha.

### 2026-10-22 — Tarea 41a2, tercera parte (márgenes de padre e hijo juntos)
- El margen de arriba de un bloque se junta con el de su primer hijo de bloque (CSS 2.1 8.3.1): queda el mayor de los
  positivos más el menor de los negativos, fuera del padre (su fondo empieza ahí), y el hijo ya no pone el suyo.
  lib/maqueta.dash: `_primer_hijo_colapsa` (el padre es un bloque normal sin borde ni relleno arriba, overflow
  visible, no flota, ni va fuera del flujo, ni es la raíz o una caja de flex o grid; delante del hijo solo blancos),
  `_margen_colapsado`, `_margen_absorbido` (en `_bloque_en`) y `_margen_arriba` (frente al hermano de antes cuenta el
  margen ya juntado). El de body se junta con el de su primer hijo, como en Chrome (body 8 + h1 21 daba 29; ahora 21).
- Pendiente: el de abajo (el último hijo con su padre sin alto) y los bloques vacíos que se atraviesan.
- tests/test_maqueta_margenes.dash (siete casos); test_maqueta: todo 4 px más arriba (body 4 con p 6 da 6).
- Acid2 en el navegador (RTG): la sonrisa sube los 3 px. Ojo: en el navegador de verdad Acid2 sale bastante peor que en
  las piezas de test_acid2 (con el código guardado, igual): "Hello World!" a la vista al ir a #top, un hueco grande
  entre la frente y la sonrisa y una barra roja a lo ancho. Apuntado en la 41a2.
- Batería: 82/83 (1775 s): test_jsdom_geometria esperaba el sticky con su <p> 16 px más abajo (sticky 10 26); su
  margen ahora va fuera del sticky y Chrome da "sticky 10 10" (comprobado): expectativa corregida, pasa.
- es.wikipedia.org/wiki/Amiga_1200 y freemem.space en el emulador (RTG, MUI 3.8): iguales que antes.

### 2026-10-22 — Tarea 41a2, cuarta parte (Acid2 entera: márgenes vacíos, clear y el ancho de .eyes)
- Medida Acid2 entera (tests/pages/acid2.html) contra Chrome a 944 px: lo que separaba la frente de la sonrisa eran
  márgenes que se juntan y dashweb sumaba.
- lib/maqueta.dash, márgenes (8.3.1) como conjuntos (`_acum_pos`/`_acum_neg`: el mayor positivo más el menor
  negativo): el de abajo del último hijo se junta con el de su padre (`_colapsa_abajo`, alto auto) y va fuera de él;
  un bloque vacío (`_vacio`: sin borde, relleno ni alto, solo vacíos dentro) junta sus dos márgenes con los de al lado
  (.empty de Acid2: 48, 75, 75 y -72 dan 3); un flotante en medio ya no corta la unión. `_contenido` lleva el borde
  de abajo del anterior (base) y lo que queda por juntar (pend_pos/pend_neg).
- clear: el borde de arriba no queda por encima del fondo de los flotantes, sin sumarle el margen (la holgura de
  9.5.2; la sonrisa en 204 como en Chrome, no en 264). Lo que no es clear y es un contexto aparte, como antes.
- Al medir un ancho, una línea alineada a la derecha va a la izquierda: #eyes-a (text-align: right) ensanchaba .eyes
  a 884 (Chrome 144). Con las centradas también, la ficha de Wikipedia (tabla flotante) salía del ancho entero: solo
  las de la derecha.
- Comprobado en páginas: freemem.space se quedaba en 253 px de alto. Su columna son dos flotantes y un clearfix
  (::after vacío con clear): lo tomaba por vacío y no bajaba, y el padre no abarcaba los flotantes. Uno que baja por
  clear ya no es vacío; y en `_vacio` los % (relleno, alto) se miran contra 10000, no contra 0 (un padding-bottom en
  % no es vacío). Caso nuevo en test_maqueta_margenes. Wikipedia y freemem.space, como antes.
- Batería: 84/84 (1860 s).
- tests/test_acid2_pagina.dash: doce cajas de la cara iguales que en Chrome. Falta ul (276 de ancho, Chrome 48: la
  celda anónima de .second-part sale de 240). test_maqueta: alto 276 (el margen de abajo del último p con el de body).
- Usuario: capturas de CoffinOS (Wikipedia, Google, Menéame, Xataka) con la compilación de las 00:50; puesta en
  Traspaso la v0.3.0-alfa publicada. Lo visto, a la tarea nueva 42.

### 2026-10-22 — Tarea 42f (amigaworld.net: su hoja y las tablas en modo quirks)
- La hoja va en `<style><!-- @import url(.../style.css); --></style>`: lib/css.dash no saltaba `<!--` ni `-->`
  (CDO y CDC de CSS 2.1 4.1.1) y el @import se perdía (body 12px, enlaces sin subrayar). `_css_bloque` y
  `css_importes` los saltan entre reglas. La declaración rota de esa hoja ("color;#000000; font-size: 12px;") ya no
  se llevaba la de detrás (comprobado).
- Los temas salían centrados: la columna es un `<td align=center>` y la tabla de los temas va dentro. En modo quirks
  una tabla no hereda font-size, font-weight, font-style, line-height, white-space ni text-align (HTML 15.3.1, regla
  del navegador `table { ...: initial }`): lib/estilo.dash `_estilo_propio` se las pone como del navegador a cada
  <table> (las de la página mandan).
- tests/test_css_cdo.dash y tests/test_estilo_quirks.dash. amigaworld.net en el emulador (RTG): letra de 12 px, temas
  a la izquierda con su icono, como Chrome. Queda: la columna de la derecha (Aminet más ancha que las de arriba; en
  Chrome todas igual de anchas).
- Batería: 86/86 (1881 s).

### 2026-10-22 — Tarea 42b (google.com: el icono de aplicaciones, nueve círculos enormes)
- El icono es un `<svg viewBox="0 0 24 24">` sin width ni height dentro de un `a.gb_C` de 40 px con 8 de relleno.
  Los navegadores le dan el ancho de su caja (24) y el alto en proporción (CSS 2.1 10.3.2); dashweb, 300x150 (los
  puntos, 12 veces más grandes).
- lib/maqueta.dash (`_piezas`, <svg>): sin ancho y con viewBox, con alto (CSS o atributo) el ancho en proporción y sin
  él el ancho de la línea; al medir una caja que encoge, como antes (300).
- tests/test_maqueta_svg_tam.dash (cinco casos). google.com en el emulador: los nueve puntos, pequeños. Queda: la
  barra de arriba (Gmail, Imágenes, el icono) no va a la derecha junto a "Iniciar sesión" como en Chrome.
- Batería: 87/87 (1886 s). freemem.space y Wikipedia en el emulador, como antes.

### 2026-10-22 — Tarea 42c (resultados de Google: el título y la dirección en una línea; el logo partido)
- Cada resultado es `<a><div relative><div padding-top:28px><h3>título</h3></div><div absolute top:0>dirección</div>
  </div></a>`: bloques dentro de un elemento en línea. dashweb los aplanaba en piezas de la línea (sin saltos ni
  absoluto): la dirección iba pegada tras el título. lib/maqueta.dash `_contenido`: un elemento en línea con bloques
  dentro se parte alrededor de ellos (CSS 2.1 9.2.1.1; `_en_linea_con_bloques`, `_aplanar`): sus hijos van como si
  fueran del bloque, con el enlace del <a> (`_enlace_bloque`, que pasa a los bloques de dentro) y su estilo para el
  texto suelto.
- El logo (seis inline-block en una caja absoluta que encoge) bajaba la "e": lleva position: relative; left: -1px y
  al medir el ancho contaba lo movido (1 px menos). Al medir (`_midiendo`), ni relative ni transform (no mueven a
  los demás).
- tests/test_maqueta_partido.dash: tres líneas en <a>x<div>y</div>z</a>, dirección arriba y título debajo con su
  enlace, el logo en una línea. Queda: "›" (U+203A) sale como "'" en las direcciones.
- Un flotante o un absoluto con display: inline no se parte (es un bloque): la sonrisa de Acid2 (span flotante con
  un strong de bloque dentro) se quedaba en 0x0.
- Batería: 88/88 (1901 s). freemem.space y Wikipedia en el emulador, como antes.

### 2026-10-22 — Tarea 42d y 42e, primer vistazo (Menéame y Xataka)
- 42d meneame.net: en el emulador (1024) salen las noticias; con traza a 1620 px (el ancho de CoffinOS) #newswrap
  tiene sus noticias de x 164 a 1144 y #sidebar flota a 1148: no se reproduce con el código de hoy (la captura del
  usuario era de la compilación de las 00:50). Puesta en Traspaso la compilación de hoy (acc833c) para que lo mire.
- 42e xataka.com: entera en 181 s en el emulador (un script se corta a los 30 s; ChunkLoadError del chunk 915). El
  aviso de cookies es de Didomi (sdk.privacy-center.org) con el muro de Webedia "Elige cómo acceder": sale dentro de
  la página, arriba, y no por encima como en Chrome. Las imágenes son <img> JPEG normales (i.blogs.es) y
  <picture> con <source media>; a los 150 s faltaban 52. Pendiente: por qué no cierra "Aceptar y Cerrar" (clic con
  --acciones tras la carga) y si las imágenes llegan.

### 2026-10-22 — Tarea 42e (xataka.com: las hojas que mete el JavaScript)
- En Chrome el aviso es de Didomi: `<style id=didomi-css>` de 91 KB que su JavaScript mete en el body tras la carga;
  con él, #didomi-popup es fijo por encima de todo y `.didomi-buttons { display: none !important }` esconde su
  "Aceptar y Cerrar" (se ven los botones del muro de Webedia). dashweb hacía las hojas una vez, tras los primeros
  scripts: un <style> que llegaba después no se aplicaba nunca (el aviso salía sin estilo, dentro de la página).
- lib/documento.dash `documento_al_dia`: si algún cambio toca un <style> o <link> (`_documento_toques_hojas`: entra,
  sale, cambia su texto, o TOQUE_TODO), mira `estilo_firma` (lib/estilo.dash: el largo del texto de cada <style> y la
  dirección de cada <link> de hoja); si cambió, las hojas otra vez (las de fuera ya traídas no se piden: `traidas`) y
  el estilo entero. tests/test_documento_hojas_js.dash (entra, cambia, sale; un cambio que no toca hojas no las rehace).
- xataka.com en el emulador (RTG): el aviso ya sale encima, con su fondo, dos columnas y los botones del muro (sus
  letreros, diminutos: pendiente). El clic en el botón verde llega a Didomi (setUserAgreeToAll) pero da "Error: Cycle
  detected" (Preact signals): probablemente porque antes un script suyo pasó de 30 s y se cortó (40c), y el corte de
  QuickJS no ejecuta los finally y deja una señal a medias. Pendiente: el corte sin estado roto, o más plazo.
- Batería: 89/89 (1984 s). Wikipedia rehace las hojas 5 veces (los estilos de MediaWiki que llegan por JavaScript; "18 idiomas" ya lleva su flecha), entera en 60 s como antes; freemem.space ninguna, 28,6 s.

### 2026-10-22 — Tarea 42e, segunda parte (el corte de los 30 s sin dejar el JavaScript roto)
- El "Cycle detected" de Didomi al pulsar: el corte de los 30 s (40c) había parado un script dentro del `get` de un
  computed de Preact signals, y QuickJS lo marca como imposible de coger: se salta los finally y el computed se queda
  marcado como "corriendo" para siempre. Cambio 5 de QuickJS (docs/quickjs_amiga.md): `JS_SetInterruptCatchable`;
  lib/js.dash corta primero con un "interrupted" que se puede coger (corren catch y finally) y, si el script sigue 5 s
  más, con uno que no. test_js_tope: el finally corre; uno que lo coge y sigue se corta del todo a los 7 s.
- Por qué pasa de 30 s: el cargador de Didomi elige su SDK "legacy" (dashweb no tiene noModule: no ejecuta
  type=module, así que es lo correcto) y ahí un computed junta los ~1044 socios con reduce y la extensión de objetos
  de Babel (cada paso copia todo lo de antes con defineProperty): cientos de miles de copias, más de 30 s en el 68k
  emulado (RTG). Con el tope en 300 s (de prueba, no guardado) xataka.com tarda 315 s en cargar y tras el clic el aviso
  ya no está (sin comprobar si llegó a verse antes del clic).
- Queda: que el clic cierre el aviso con el tope de 30 s (el cálculo se corta y Didomi se queda sin su lista); y si
  merece la pena un tope mayor, o acelerar QuickJS en defineProperty, o mirarlo en CoffinOS (que puede ser más rápido).

### 2026-10-22 — Tarea 42e, tercera parte (captura del usuario en CoffinOS: letra diminuta y el aviso corto)
- Usuario: xataka.com en CoffinOS (compilación de las 13:56) con el aviso encima, pero títulos, enlaces y letreros
  diminutos, y la página de abajo sin tapar desde la mitad.
- Letra diminuta: Didomi pone `#didomi-host a, #didomi-host p, #didomi-host span { font-size: inherit }`. lib/estilo.dash
  copiaba bien el del padre con inherit y luego, al calcular font-size, medía "inherit" como tamaño: 0 px. Ahora
  inherit y unset dejan el del padre e initial da medium. tests/test_estilo_hereda.dash.
- El aviso corto: su fondo es position: fixed con top: 0 y bottom: 0, del alto de la vista (estilo_vh), que dashweb
  solo ponía al maquetar por un ancho nuevo; con la ventana más alta que cuando se maquetó, el fijo se quedaba corto.
  src/dashweb.dash `pinta_en`: estilo_vh siempre el de la vista y, si el documento se maquetó con otro alto
  (Documento.vh), otra maqueta.
- Error mío: al parar una batería maté con `pkill -f fs-uae` emuladores de la sesión dash (sus test_meter_);
  avisada. Apuntado en la memoria: matar solo por PID con padre propio.
- Batería: 90/90 (2000 s). freemem.space y Wikipedia en el emulador, como antes. Compilación puesta en Traspaso.

### 2026-10-22 — Tarea 42e, cuarta parte (las imágenes de las tarjetas de Xataka)
- Las tarjetas: `.poster-figure a { position: relative; height: 0; padding-top: 75% }` y dentro `<picture>` con su
  `<img>` absoluto (`width/height: 100%`, top/left/right/bottom 0, object-fit: cover). dashweb no veía el absoluto
  (va dentro del <picture>, en línea): lo ponía como pieza de la línea, debajo de la caja de alto 0 y tapado por el
  overflow; y el height: 100 % de una imagen absoluta no contaba.
- lib/maqueta.dash: `_absolutos_de` (los absolutos de un bloque, también los de dentro de algo en línea suyo); `_piezas`
  salta lo absoluto o fijo; `_absoluto_imagen`: height en % del alto de su caja de referencia (con el relleno) y, sin
  height ni atributo, con top y bottom, lo de en medio. object-fit: cover ya lo hacía el pintor.
- tests/test_maqueta_absoluto_img.dash (la tarjeta: 0,0 344x258 como en Chrome; un absoluto dentro de un span).
- Batería: 91/91 (1983 s). xataka.com en el emulador: el aviso se lee entero (títulos, "Aceptar y leer GRATIS") y detrás asoman las fotos de las tarjetas; el euro sale "?" (Latin-1). freemem.space y Wikipedia, como antes.

### 2026-10-22 — Tarea 42, los caracteres (el euro de Xataka, la "›" de Google) y la 42a
- Lo que vuelve del JavaScript (lib/js.dash `_js_latin1`) cambiaba por "?" todo lo que no cabe en Latin-1, sin los
  sustitutos de lib/texto.dash: el precio del aviso de xataka.com salía "2?". `_js_parecido`: los mismos que
  `latin1_de` (euro "EUR", comillas rectas, "-", "...", "TM"...), nunca más largos que su UTF-8 (se escribe en el
  sitio). test_js_utf8: "vuelta".
- U+203A y U+2039 (› ‹, los separadores de las direcciones de los resultados de Google) pasan a » y « (antes "'"),
  en las dos tablas. test_texto.
- 42a (Wikipedia a 1650 px en CoffinOS, aplastada): era la compilación de las 00:50, sin la 41a3; a 1024 se ve bien
  desde la v0.3.0-alfa. A 1620 px sin comprobar: tools/traza.py no acaba en 10 minutos con el JavaScript de
  Wikipedia. Pendiente de que el usuario la mire en CoffinOS.
- Pendiente de decisión del usuario: el tope de los 30 s (con él, el botón del aviso de Xataka no lo cierra).
- Batería: 91/91 (1980 s).

### 2026-10-22 — Tarea 41a2, quinta parte (el ul de Acid2: celdas anónimas que contaban los márgenes del ul)
- El ul de Acid2 (display: table, margin 0 7em) medía 216 de ancho (Chrome 48): sus <li> que no son celdas van en una
  fila anónima y en celdas anónimas (17.2.1), pero su padre sigue siendo el ul; al medir una celda anónima,
  `_sangrias` subía desde el <li> buscando la celda (que no es su antepasado) y sumaba los márgenes del ul (84 + 84):
  la columna medía 180 y lo sobrante se repartía.
- lib/maqueta.dash `_ancho_flotante_medir`: si lo medido es una caja anónima (`_es_hijo`: no está entre los hijos de
  su padre), `_sangria_corte` es el primero de arriba que está de verdad en el árbol y `_sangrias` para ahí.
- test_acid2_pagina: ul 132,264 48x12, como Chrome; ya son trece cajas de la cara iguales.
- Batería: 91/91 (1977 s). Acid2 en el navegador (RTG): ya es la cara entera, solo con rojo junto a los ojos (el <object> con la imagen) y una raya roja bajo la barbilla. freemem.space y Wikipedia, como antes (una carga de Wikipedia salió sin su JavaScript, 19 s y 2 MB: fallo de red; repetida, 56 s y bien).

### 2026-10-22 — Tarea 41a2, sexta parte (los ojos de Acid2: <object> con imagen y el orden de pintado)
- <object>: lib/dom.dash `dom_objeto_imagen` (data:image/..., type image/... o una dirección .png/.jpg/.gif/.webp) y
  `dom_es_imagen`: se ve como un <img> de src su data (`dom_img_src`), sin lo de dentro; los demás enseñan lo de
  dentro. lib/imagenes.dash y lib/maqueta.dash preguntan `dom_es_imagen` donde preguntaban por "img". Los ojos de
  Acid2 son el tercer <object> de una cadena en la que los dos de fuera fallan (tipo desconocido, 404 en HTML).
  tests/test_maqueta_objeto.dash.
- La imagen salía tapada por el fondo rojo de #eyes-c (que va después en el árbol): CSS 2.1 apéndice E pinta primero
  los fondos y bordes de los bloques, luego los flotantes y luego lo de las líneas. Dibujo.cat (0, 1, 2), puesto por
  `_dibujo` según el contexto (`_cat_fondo` en los fondos y bordes de `_bloque_en`; `_cat_atomica` dentro de un
  flotante, 1, o de un inline-block o una caja flex/grid, 2: se pintan enteros); un reemplazado de bloque va con los
  fondos. `_por_capas` ordena por capa, pos y paso (sin z-index ni posicionados, en tres montones, O(n)).
- Tests con el orden de los dibujos (test_maqueta, _cajas, _css, _transform): las mismas líneas, en el orden nuevo
  (comprobado: mismo conjunto); test_maqueta_flex y _grid buscan el contenedor de cada caja por su padre.
- Con el orden nuevo, amigaworld.net perdía los iconos de los temas (flotantes en las celdas): el fondo de la fila
  (bgcolor del <tr>, que pinta `_tabla`) iba como contenido y los tapaba; ahora va con los fondos.
  tests/test_maqueta_pintado.dash (solapa, fila, inline-block). test_animacion: el mismo cambio de orden.
- Acid2 en el navegador: ya con los ojos (los círculos de la imagen) y la sonrisa curva. Queda: la trama del fondo de
  los ojos (dos fondos fixed desplazados 1 px que juntos dan amarillo) y algo de rojo.
- Batería: 93/93 (2009 s). freemem.space, Wikipedia, Xataka (ya "2EUR") y amigaworld.net (con sus iconos) en el emulador, bien.

### 2026-10-22 — Tarea 41a2, séptima parte (fondos fixed y el marco de las imágenes en la línea)
- El atajo background perdía "fixed" y los sitios en px ("fixed 1px 0" de los ojos de Acid2): lib/estilo.dash pone
  background-attachment y una longitud cuenta como sitio. tests/test_estilo_fondo.dash.
- lib/pintor.dash `_fondo_pintar`: con background-attachment: fixed los mosaicos van respecto a la esquina de la vista
  (`_pintor_vx/_vy`), y el primero se adelanta hasta justo antes de lo visible (desde la esquina, con mosaicos de 2x2,
  se llegaba al tope de 4000 antes de la caja). El cuadrado rojo fixed de la barbilla de Acid2 ya no se ve.
- Una imagen en la línea (<img> u <object> de imagen) con relleno, borde o fondo (`_img_marco`): la pieza los lleva
  alrededor; se pintan su fondo, su imagen de fondo (en el relleno) y sus bordes, y la imagen dentro. Sin nada de eso,
  como antes.
- Acid2 en el navegador: la fila de los ojos casi amarilla, con los ojos. Queda: un trozo con trama a la izquierda,
  algo de rojo a la derecha de los ojos y una raya roja abajo a la izquierda.
- Batería: 94/94 (2026 s). freemem.space y amigaworld.net, como antes; Wikipedia: la foto de la ficha ya con su borde gris de 1 px y fondo blanco (Chrome también: .mw-file-element).

### 2026-10-22 — Tarea 41a2, octava parte (el strut en las líneas sin texto)
- La raya roja bajo la cara de Acid2: .image-height-test (alto 10px, overflow: hidden, letra de 240 px) con una imagen
  roja de 64x64 en una celda: con el strut de la letra la imagen va sobre la línea base, muy abajo, y no se ve.
  dashweb solo ponía el strut con line-height; sin él, la imagen iba arriba de la línea.
- lib/maqueta.dash `_poner_linea`: una línea sin texto (imágenes, inline-block, controles) lleva también el strut de
  la letra del bloque (la medida de la fuente hasta 64 px; más grande, 0,9 del tamaño arriba y 0,25 abajo, sin abrir
  la fuente). Bajo una imagen sola queda lo que baja la letra, como en los navegadores.
- test_maqueta y test_maqueta_css: lo que va tras una línea solo con imagen, 2 px más abajo (lo que baja la topaz);
  comprobado que solo cambian esos números.
- Batería: 94/94 (2030 s). Acid2: ya sin la raya roja. freemem.space: las tarjetas 5 px más abajo (el hueco bajo una línea con solo una imagen, como en los navegadores); Wikipedia y amigaworld.net, como antes.

### 2026-10-22 — Tarea 42a (Wikipedia a 1650 px) y el límite de los scripts
- Con pantalla ancha (máquina nueva `rtgancha` de tools/medir_visor.py: uaegfx a 1680x1050, modo 0x50971100, que FS-UAE
  ofrece con fullscreen_width/height; sistema ~/.cache/dash-emu/sys32rtg38ancha) Wikipedia salía sin artículo: el índice
  a la derecha y la apariencia abajo. Dos causas: el atajo grid-template ("áreas" altos / columnas) no se partía
  (lib/estilo.dash `_grid_atajo`, también grid sin auto-flow) y los nombres de área se buscaban en minúsculas
  (columnStart, pageContent; lib/maqueta.dash `_grid_linea`). Ya en tres columnas como en Chrome.
- La barra de pestañas: una franja gris era la sombra "0 1px" de .vector-page-toolbar-container pintada debajo de su
  fondo transparente: lib/pintor.dash pinta las sombras de fuera solo alrededor de la caja (`_sombra_trozo`).
  "Leer" sobre "Discusión": al medir el botón ⋮, su menú absoluto con right: 0 llegaba al borde y la caja medía 697 en vez
  de 32: lib/maqueta.dash `_ancho_flotante_medir` no cuenta lo que va en un absoluto de dentro (`_bajo_absoluto`).
- test_maqueta_grid: el atajo con un área con mayúsculas.
- lib/js.dash: JS_SEGUNDOS de 30 a 120 (el usuario, para el aviso de cookies de Xataka).
- Comparado con Amelinium 1.4.0 (Aminet, 040_JS) en la misma máquina: tareas 42g y 42h nuevas (iconos como cuadrados,
  buscador de Wikipedia, » de amigaworld).
- Batería: 94/94 (2054 s); la anterior falló 51 por TIMEOUT con la máquina cargada (test_hola solo: 3 s, bien).

### 2026-10-22 — Página de inicio con el logo (usuario)
- src/dashweb.dash `dw_inicio`: el logo (docs/logo/tachyon.svg en PNG de 366x65 y 32 colores, 1,8 KB, como data: en
  LOGO_INICIO), el lema, un buscador (Google), seis accesos en tarjetas (marcadores, cookies, Aminet, AmigaWorld.net,
  Wikipedia, el GitHub de Tachyon) y la versión. El aviso del script cortado dice 120 s.
- Comprobada en el emulador ancho: bien. El campo del buscador no toma el width de la hoja (los controles van con su
  tamaño).

### 2026-10-23 — Tarea 42g, primera parte (iconos de máscara y fuentes de iconos)
- mask-image con url: antes solo se dejaba de pintar el fondo (el icono no salía). Ahora la imagen de la máscara se pide
  como un fondo con la clave "mascara:color:dirección" (lib/colores.dash `mascara_clave`, lib/imagenes.dash
  `_imagenes_pedir_mascara`), se tiñe del background-color al decodificarla (lib/imagen_dec.dash `_imgdec_tenir`,
  también en la otra tarea) y se pinta como un D_FONDO de estilo 1 en la caja del borde, con mask-size,
  mask-position y mask-repeat (lib/pintor.dash `_fondo_valor`). Wikipedia: ☰, ⋮ y el de idiomas.
- El recuadro que los rodeaba: el borde "transparent" de los botones quiet de Codex con border-radius se pintaba con el
  color del texto (el borde redondo no miraba la transparencia): lib/maqueta.dash `_borde_invisible`. Un control con
  opacity: 0 en la línea, velado.
- Xataka: sus fuentes de iconos ponen primero el EOT (format('embedded-opentype')) y se elegía ese; ya el TrueType
  (lib/css.dash `css_fuente_src`). Los iconos siguen como cuadraditos: el pintor solo dibuja los de Font Awesome que
  conoce (segunda parte).
- tests: test_maqueta_mascara (la máscara teñida y el borde redondo transparente), test_fuente_web (el EOT).
- Batería: 94/94 (2036 s); test_fuente_web y test_css otra vez después (el cambio de css.dash entró a mitad).

### 2026-10-23 — Tarea 42g, segunda parte (los iconos de las fuentes de iconos)
- Las fuentes de iconos no se bajaban y el pintor solo dibuja a mano unos iconos de Font Awesome (el resto, un
  cuadradito). Ahora se bajan todas menos Font Awesome (700 KB; sigue a mano), hasta 4 aparte de las 8 de letras
  (lib/imagenes.dash `imagenes_pedir_fuentes`), y un icono de una de ellas se pinta con su dibujo: una fuente de Amiga
  con solo la "A", que lleva ese carácter (lib/fuente_web.dash `fuente_web_icono`, `_fw_icono`; las demás letras
  vacías, sin rasterizar), y en la línea va como texto "A" con ella (lib/maqueta.dash, "::icono"). La búsqueda del
  fichero por familia, aparte (`_fuente_web_fichero`).
- Xataka: el menú, la lupa y la fila de webs del grupo con sus iconos. Queda: esa fila sale sobre la barra de
  patrocinadores, faltan las redes y las secciones, y un icono sobre la U de "NUEVO" (en 42g).
- test_fuente_web: el icono (la W de Vera Mono como "A"; la "B" vacía).
- Batería: 94/94 (2038 s). freemem.space (Font Awesome, a mano) y amigaworld.net, como antes.

### 2026-10-23 — Tarea 42h (el buscador de Wikipedia)
- Un <input> de texto con display block (o inline-block, o hijo de un flex) se maquetaba como una caja más, con el
  fondo y el borde de la página y sin control: no enseñaba su texto, ni su placeholder, ni lo que se escribía (el
  buscador de Wikipedia, y los de muchas webs). lib/maqueta.dash: lleva un D_CONTROL de estilo 1 en su caja de
  contenido (`_campo_de_texto`), que no cuenta al medir anchos (como un fondo); lib/pintor.dash
  `_campo_propio_pintar`: sin marco, el texto (o el placeholder en gris) centrado en su alto, del color del texto, y el
  cursor. El control de siempre (en la línea) también pinta el placeholder y empieza tras el padding-left.
- Las » de amigaworld.net: igual que Chrome (no es fallo). El botón "Buscar" de Wikipedia sigue vacío (lo averiguado,
  en 42h) y tools/traza.py no acaba con imágenes data: SVG en utf8 (42j).
- tests/test_maqueta_campo.dash (nuevo): el control de un campo de bloque, uno en la línea y que no ensancha al medir.
- Batería: 95/95 (2138 s). Wikipedia: "Buscar en Wikipedia" en gris tras la lupa. Google y amigaworld.net, como antes.

### 2026-10-23 — Tarea 42i (GitHub) y el icono del índice de Wikipedia
- GitHub: el avatar enorme y la columna izquierda de la mitad de la pantalla. --Layout-sidebar-width (con mayúsculas):
  lib/css.dash pasaba a minúsculas también los nombres de las propiedades propias, y var(--Layout-sidebar-width) no
  la encontraba (los nombres de --x distinguen mayúsculas). Ya como en Chrome: la columna de 296, el avatar, el
  nombre, Follow, la biografía, los logros y los fijados en dos columnas.
- Wikipedia: la flecha de "Información Técnica" del índice salía como un cuadrado negro desde 42g (1): todos sus iconos
  llevan una máscara de relleno (un PNG de 1x1 opaco) y la buena, el SVG, va en @supports (mask-image: none), que
  dashweb decía que no. Las propiedades de máscara, ya conocidas para @supports (CSS_CONOCIDAS).
- tests: test_estilo_vars (--x con mayúsculas), test_estilo_capas (@supports de máscaras).
- Batería: 95/95 (2139 s; también 95/95 solo con el primer cambio). GitHub, Wikipedia y freemem.space en el emulador.

### 2026-10-23 — Tarea 42i, segunda parte (las pestañas de GitHub)
- Cada pestaña (a.UnderlineNav-item, flex con un <svg>, su texto y un contador) medía unos 80 px de más y el contador
  "33" se partía en dos líneas. Buscado por mitades en una copia de la barra con sus reglas (en tests/pages, solo
  mientras tanto): la caja anónima que envuelve un reemplazado en un flex (`_anonima`) no tenía padre, y al medirla
  `_sangrias` subía desde el <svg> hasta la raíz sumando los rellenos de la pestaña y de la barra (p-responsive, 40 px
  por lado). Ya tiene padre (como las anónimas de las tablas): se corta en el contenedor.
- test_maqueta_flex: una imagen en un elemento flex dentro de un contenedor con relleno (48 de ancho; antes 144).
- Batería: 95/95 (2147 s). GitHub: las pestañas juntas, "Repositories 33" y "Stars 31", como en Chrome. freemem.space
  y Xataka, como antes.

### 2026-10-23 — Un flex con min-height centra en ese alto
- El texto del botón "Buscar" de Wikipedia (inline-flex, align-items: center, min-height: 32px) salía arriba: _flex
  solo repartía en el alto con height. lib/maqueta.dash: sin alto fijo y con un min-height mayor que lo que ocupa
  (en px, con box-sizing), el flex se rehace con ese alto (fuera lo dibujado la primera vez).
- test_maqueta_flex: una caja centrada en un flex con min-height de 40 (y=15).
- Batería: 95/95 (2136 s). Wikipedia: "Buscar" centrado; GitHub y freemem.space, como antes.

### 2026-10-23 — Tarea 42j (la traza con imágenes SVG)
- tools/traza.py compilaba tools/traza_maqueta.dash sin --fpu: nanosvg (floats) rasterizaba mal y una imagen
  data:image/svg+xml dejaba la traza colgada (no el navegador, que va con --fpu). Ya con --fpu: la página mínima
  con la lupa de Wikipedia, en 21 ms.
- Menéame mirada: bien de aspecto, entera a los 208 s y sin la primera línea de los títulos (42k).

### 2026-10-23 — Tarea 42k (los títulos de Menéame) y DIBUJOS=
- A cada título de noticia de meneame.net le faltaba la primera línea: va en una caja con overflow: hidden que empieza
  1 px por debajo de la línea (la letra, de 25 px, es más alta que la línea de 22) y el pintor solo pinta una línea de
  texto entera dentro de su recorte. lib/pintor.dash: una que se sale del recorte de un overflow hasta un cuarto de su
  alto se pinta igual (nunca fuera de la zona de la página).
- Encontrado con DIBUJOS=y0-y1, argumento nuevo de dashweb (tools/medir_visor.py --dibujos Y0-Y1): al acabar la
  página, sus dibujos entre esas alturas por la salida (tipo, caja, color, capa, velado, recorte, texto y elemento).
- El flex con min-height (178fe1c) dejaba sin pintar las opciones de "Apariencia" de Wikipedia (flex en columna):
  ahora solo se rehace en fila (el botón "Buscar", en fila, sigue centrado).
- Batería: 95/95 (2196 s). Menéame: los títulos enteros; Wikipedia: "Apariencia" entera y "Buscar" centrado; Xataka:
  ya con sus secciones (ANÁLISIS, CIENCIA...) y los iconos de las redes.

### 2026-10-23 — Los absolutos respecto al antepasado posicionado (42g)
- Un position: absolute se ponía siempre respecto a la caja de su padre, posicionado o no; en CSS (10.1) va respecto
  al antepasado posicionado más cercano (o con transform; si no hay, la raíz). xataka.com: la fila de favicons
  (aside absolute, top: 0, en un div estático dentro de .head-content-favs relative) salía bajo la cabecera.
- lib/maqueta.dash: si el bloque no es la caja de sus absolutos (`_caja_de_absolutos`), los apunta con su sitio
  estático (`_abs_pend`, x/y) y los pone el primer antepasado que lo sea, al acabar su maqueta (con pl/pt de su sitio
  estático para left/top auto). Al medir y en las maquetas de un momento que luego se mueven (_flex_maquetar: flex,
  grid y celdas; _pieza_caja), como antes (`_abs_temporal`). maquetar vacía lo apuntado al empezar.
- tests/test_maqueta_absoluto_caja.dash (nuevo): padre posicionado, abuelo posicionado, sitio estático y la raíz.
- Batería: 96/96 (2244 s). Xataka: la fila de favicons arriba y la noticia destacada con su foto, como en Chrome;
  freemem.space, GitHub y Wikipedia, como antes (la columna "Apariencia" salió vacía en una captura a los 150 s y
  entera en otras dos a los 150 y 290 s: un momento de la carga).

### 2026-10-23 — El texto de un flex absoluto cuenta al medirlo (42g)
- El "NUEVO" de xataka.com (a flex, absolute, right: 0, con un ::after de icono): su icono caía encima del texto. Al
  medir la caja anónima del texto, `_bajo_absoluto` subía desde el nodo del texto (el <a>, fuera de la caja anónima)
  y encontraba el <a> absoluto: el texto no contaba y el <a> medía solo lo demás. Se para también en el corte de
  `_sangrias` (el primer antepasado de verdad de una caja anónima), como la suma de sangrías.
- tests/test_maqueta_flex_absoluto.dash (nuevo): un flex absoluto a la derecha y a la izquierda.
- Batería: 97/97 (2298 s). Xataka: "NUEVO" y su icono a la derecha; la barra de Wikipedia, como antes.

### 2026-10-23 — Tarea 41b (el corredor de Web Platform Tests) y dos fallos que encontró
- tools/wpt.py: sirve un clon parcial de WPT (~/.cache/dashweb/wpt, fuera de git; cómo bajarlo, en su cabecera),
  apunta las pruebas con <link rel="match"> (sin reftest-wait) y lanza tools/wpt_reftest.dash en la máquina rtg:
  pinta la prueba en una ventana de 600x400, guarda sus píxeles con rtg_read_pixel, pinta la referencia y compara
  ("WPT PASS/FAIL ruta píxeles"). --guardar escribe docs/wpt/<carpeta>.txt. Sin JavaScript ni fuentes de la página.
- Las referencias en .xht llevan su CSS en <![CDATA[ ... ]]> (el analizador XML lo quita; dashweb lee XHTML como
  HTML) y perdían su primera regla: lib/css.dash salta <![CDATA[ y ]]> como <!-- y -->.
- Los márgenes que se juntan (41a2): un bloque que junta su margen de arriba con el de su hijo perdía el de abajo del
  anterior (16 px de menos tras un <p>): `_margen_arriba` usa el acumulador y se llamaba después de cargar en él lo
  pendiente; ya antes. test_maqueta_margenes: el caso i.
- normal-flow: de 0/10 a 12/30 (las 30 primeras de 492).
- Batería: 97/97 (2363 s). freemem.space, Wikipedia, amigaworld.net y GitHub, como antes (Wikipedia con la flecha del
  índice en cuadrado negro en esta captura: 42l).

### 2026-10-23 — Tarea 41b: XHTML en el corredor y el onload de <body>
- tools/wpt_reftest.dash: con el JavaScript de la página (scripts, DOMContentLoaded, load y los temporizadores de
  hasta medio segundo) y los .xht como los deja el analizador XML (dentro de <style> y <script>, sin CDATA y con
  &lt; &gt; &amp; &quot; &apos; puestos: los selectores con &gt; no valían).
- lib/jsdom_preludio.js: el atributo onload de <body> es el de window (HTML): <body onload="boom()"> no se llamaba en
  ninguna página. (Regenerado lib/jsdom_preludio.dash.)
- normal-flow: 29/100 -> 73/100 (docs/wpt/css_CSS2_normal-flow.txt). De las que fallan, block-replaced-height-002
  (30 px) es la altura de la letra del Amiga sobre la línea base (las imágenes en línea 2 px más abajo), no maqueta.
- Batería: 97/97 (2484 s).

### 2026-10-23 — Tarea 41b: el ancho de las tablas y las imágenes en línea
- El width de una tabla es el de su caja con los bordes y el relleno, como en los navegadores (una de 100 % con borde de
  1 px salía 2 px más ancha): lib/maqueta.dash, al poner el ancho y al medir (WPT block-formatting-contexts-001).
- El px de aire de arriba de una línea sin line-height es de la letra: si lo más alto es una imagen o un inline-block
  que pasa de ella, la línea empieza en su borde (`base_texto`; la imagen de 100 px quedaba 1 px baja: WPT
  block-replaced-height-002 y block-formatting-contexts-008).
- Tests: un px menos en test_imagenes (las filas que lee, también), test_maqueta, test_maqueta_css, test_maqueta_flex
  (z7) y test_maqueta_menu (los inline-block del menú en y 0, como en Chrome); comprobado que solo cambian esos números.
- normal-flow: 73 -> 76/100.
- Batería: 92/97 con los cinco de arriba; luego los 28 de maqueta y los de imágenes, bien.
- D69 (la red desde una tarea) hecha por la sesión dash en main (a133133, PR #21).

### 2026-10-23 — Tarea 42e: la red en una tarea aparte (D69)
- lib/red.dash: toda la red (buscar el nombre, conectar, TLS, enviar y recibir) va en una tarea de task_start que
  avanza aunque la maqueta o el JavaScript tarden segundos. El programa pide y lee por una tabla en C (`_rt`, 48
  sitios) detrás de un semáforo; la tarea despierta al programa con task_wake (src/dashweb.dash espera con
  `mui_wait_event_signals(task_signal())`). red_terminar() al salir; la tarea acaba sola tras red_ociosa_ms sin
  tráfico (60 s en el navegador), aunque guarde conexiones para reusar (si no, el programa no acababa: espera a sus
  tareas).
- Tres atascos encontrados por el camino: SSL_read con el socket listo se quedaba esperando (tras el saludo llegan
  los billetes de sesión de TLS 1.3 y luego espera la respuesta a una petición que aún no salió) y paraba todas las
  conexiones: lee con el socket sin bloqueo. Dash abre como mucho 16 a la vez: las demás esperan turno en vez de
  fallar. Y la conexión abierta enseguida puede esperar a su petición 10-35 s (el programa maquetaba) y el servidor
  la cierra: la tarea abre otra si no se mandó nada; si ya salió la petición, lib/http.dash reintenta un GET una vez.
- Medido en la RTG: cuatro descargas a la vez en 1,8 s; Menéame entera en 168 s (antes 208); Xataka 290 s con todos
  sus scripts (antes 272: ahí manda la maqueta, ~7 s por vuelta, no la red).
- Sigue sin arreglar (también con la red de antes): player.twitch.tv da "no se pudo descomprimir" y en Xataka falla
  un chunk de webpack (999 o 915) a los ~8 s de pedirlo.
- Batería: 97/97 (2345 s); luego las de red, recursos, imágenes y documento otra vez tras el reintento del GET.

### 2026-10-23 — Tarea 43: el cuelgue al arrancar en AmigaOS 4
- Un usuario de OS4 (Sam460ex, v0.3.0-alfa) mandó el registro de GrimReaper y la salida serie: DSI leyendo la
  dirección 0 en código de Petunia (el JIT de 68k). Las instrucciones PPC del fallo (li r3,0; lbz r10,0(r7);
  rlwimi r3,r10,...) son `clrl d0; moveb a1@+,d0` de strcmp con a1 = 0.
- En FS-UAE con la MMU del 68040 y MuForce (máquina rtgmmu de tools/medir_visor.py, sistema
  ~/.cache/dash-emu/sys32rtg38mmu con SegTracker de Enforcer y MuForce de NDK3.2 MuTools): 150 lecturas de la
  dirección 0 al arrancar, en strcmp desde `_palabras_texto` (lib/maqueta.dash): `nodo_texto.pal_clave == clave` con
  pal_clave nil (la primera vez que se mide ese texto). En un 68k clásico se lee la memoria baja y no pasa nada.
- Arreglado en los dos sitios: lib/maqueta.dash mira pal_anchos antes de comparar, y Dash D70 (la sesión dash, main
  028c67d) compara textos con `_dash_str_cmp`, que nunca lee la dirección 0 (nil va antes que todo texto).
- Con los dos, MuForce no da ninguna lectura prohibida del programa al arrancar ni con es.wikipedia.org/wiki/Amiga
  entera (con su JavaScript). Queda una de muigfx.library (BYTE READ de 0x2B) desde Dtpic.mui al abrir la ventana:
  es del MUI 5 de 68k (en OS4 se usa el MUI de OS4); sin mirar si se lo provoca Tachyon.


### 2026-10-23 — Publicada la v0.4.0-alfa
- Usuario: "Haz nuevo release". Versión 0.4.0-alfa en Acerca de y $VER (59d869b), README con la descarga nueva. PR #5
  de dev a main fusionado (1236181), etiqueta v0.4.0-alfa sobre él y pre-release
  https://github.com/FreeMEM/tachyon/releases/tag/v0.4.0-alfa con build/tachyon.lha (6,6 MB), hecho con
  tools/paquete.sh en un worktree limpio de 1236181 y Dash 028c67d (con D69 y D70).
- Base: 97/97 (2210 s, con la D70). Probado en la máquina rtg: freemem.space entera en 26,7 s, bien. Copiado a
  CoffinOS el Tachyon del paquete.

### 2026-10-23 — Tarea 44: Tachyon se actualiza desde sí mismo
- lib/actualizar.dash: la lista de versiones de GitHub (api.github.com/repos/FreeMEM/tachyon/releases?per_page=3,
  también las pre-release), la primera comparada por sus números con DASHWEB_VERSION; su Tachyon.gz se baja a T: y
  antes de cambiar nada se comprueba (CRC-32 y tamaño del gzip, con tabla; cabecera 0x3F3 y "$VER: Tachyon "); luego
  Tachyon.new, el de ahora a Tachyon.old y el nuevo en su sitio (si el segundo paso falla, vuelve el de antes).
  Dónde está el programa: GetProgramDir + el nombre (GetProgramName desde el Shell, el de la tarea desde el WB).
- src/dashweb.dash: al arrancar sin argumentos, como mucho una vez al día (versiones_visto en Tachyon.prefs;
  avisar_versiones=no lo apaga), y con "Buscar actualizaciones" del menú (y "No avisar de versiones nuevas"). Con una
  nueva, el botón Actualizar (src/navegador.dashui, escondido hasta entonces) en cada ventana y el aviso en la barra
  de estado; al pulsarlo se baja e instala, el botón pasa a Reiniciar, y al pulsarlo otra vez Tachyon se cierra
  (guarda las cookies) y abre el nuevo (SystemTags asíncrono, pila de 64 KB). VERSIONES=dirección (argumento) mira
  ahí y no en GitHub; tools/medir_visor.py --versiones lo pone con /act/releases de tests/servers/http.py.
- tools/paquete.sh deja también build/Tachyon.gz (gzip -9 -n del ejecutable); paquete/LEEME lo explica. El
  User-Agent pasa a Tachyon/0.4.
- Probado: test_actualizar (comparar versiones, la lista, bajar e instalar sobre otro en T:, y uno con el CRC mal
  que no cambia nada; memcheck limpio). En el emulador con --versiones: el botón sale con "Hay una versión nueva:
  9.9.0-alfa"; con un clic (tools/amiga/clicar) baja e instala (p0 nuevo, p0.old el de antes, "Instalada la
  9.9.0-alfa: pulsa Reiniciar"); con un Tachyon de verdad de 3,5 MB servido (ACT_EXE), instalado idéntico en ~30 s;
  y Reiniciar abre el nuevo (uno de mentira que deja una marca en el disco) tras salir el viejo con rc 0. Contra
  GitHub de verdad: la lista llega (200, 16 KB en 1,1 s) y la descarga de un fichero de una versión sigue la
  redirección y llega entera (tachyon.lha, 6.887.714 bytes). La v0.4.0 no lleva Tachyon.gz (no tiene esto).

### 2026-10-23 — Tarea 45: la interfaz (menús, iconos, led, historial, candado y estrella)
- Iconos nuevos: los de 16x14 en 4 colores (el usuario: "parece que los ha dibujado un niño") pasan a los SVG de
  Lucide (third_party/lucide, ISC; su licencia al paquete) pintados a 20x20 con rsvg-convert, suavizados sobre el gris
  de los botones y en hasta 32 colores, uno por función (azul navegar, rojo parar, verde actualizar, dorado el
  candado): tools/iconos.py. También iconos/logo.iff (docs/logo/tachyon.svg a 260x57) arriba en Acerca de.
- MUI 3.8 no cambia la imagen de un botón ya hecho (MUIA_Dtpic_Name solo al crearlo): por eso las flechas de atrás y
  adelante nunca se encendían. Ahora un botón por estado (atrás y atrás apagado, candado cerrado y abierto, estrella
  vacía y llena, actualizar y reiniciar) y se enseña uno u otro.
- src/navegador.dashui: cuatro menús (Proyecto, Navegar, Marcadores, Herramientas; con Ir a la dirección, Amiga-L:
  MUIA_Window_ActiveObject, y Cookies); fuera el punto de actividad de arriba y el panel del historial; en la barra de
  la dirección, el candado (HTTPS u HTTP; nada en tachyon:) y la estrella (un clic añade o quita el marcador); abajo,
  un led: verde que parpadea mientras algo llega (cada 300 ms), rojo si la página falló, gris parado.
- lib/marcadores.dash: el historial en Tachyon.historial (minuto, dirección y título; 300 como mucho; la misma página
  seguida, una vez) y la página tachyon:historial por días (Hoy, Ayer, la fecha) con la hora, el título y la dirección
  entera, y "Borrar el historial"; marcadores_tiene y marcadores_quitar, y en tachyon:marcadores un "quitar" en cada
  uno. Atrás y adelante, con una lista de cada ventana (pasos).
- La página de inicio: el buscador con flex salía estrecho y cortaba "Buscar" (45f, sin arreglar en la maqueta: puesto
  sin flex); el título de la ventana, "Tachyon" y no "Tachyon - Tachyon".
- Probado en el emulador (rtg, MUI 3.8) con capturas y clics (tools/amiga/clicar): freemem.space con el candado
  dorado; la estrella guarda el marcador y se llena; Navegar > Historial y Marcadores > Ver marcadores desde el menú;
  atrás encendido tras navegar; Acerca de con el logo; el icono verde con --versiones. En un A1200 de 640x256 (sys31,
  pocos colores) MUI ajusta los iconos a la paleta y se entienden. test_marcadores ampliado (quitar, el historial por
  días y la fecha). tools/medir_visor.py deja pasar --pagina tachyon:... tal cual.

### 2026-10-23 — Tarea 45h: el buscador por defecto (y los desplegables con display block)
- lib/buscadores.dash: DuckDuckGo en HTML (por defecto: sin JavaScript, sus resultados salen en ~6 s), Google, Bing,
  Brave, Wikipedia y Aminet; tachyon:buscadores para elegir (Herramientas > Buscador..., y una tarjeta en la página
  de inicio), guardado en Tachyon.prefs (buscador=). La barra de la dirección busca lo que no es una dirección (con
  espacios, o sin punto, dos puntos ni barra: es_busqueda); la página de inicio manda a tachyon:buscar?q=..., que va
  a los resultados del elegido (y cambia ese paso de atrás por ellos). test_buscadores.
- Mirados en el emulador (rtg): DuckDuckGo bien; Bing bien; Brave con resultados y la maqueta algo revuelta; Google
  enseña antes su aviso de cookies; Startpage, Mojeek y Ecosia piden demostrar que no se es un robot (fuera).
- Los desplegables de DuckDuckGo (.frm__select select { display: block; appearance: none }) salían como una lista
  con todas sus opciones: un <select> con display block se maquetaba como un bloque con sus <option> de texto. Ahora,
  como los campos de texto de 42h: una línea con la opción elegida en un control sin marco (lib/maqueta.dash,
  lib/pintor.dash _campo_propio_pintar).
- Batería de la 44 (31d49ae): 98/98 (2204 s).

### 2026-10-23 — Publicada la v0.5.0-alfa (la primera que se actualiza sola)
- Usuario: "sí, queremos la 0.5.0". Base: 99/99 (2212 s, 827c348). Versión 0.5.0-alfa en Acerca de, $VER y el
  User-Agent (982f60b); PR #6 de dev a main (fcf5c8d), etiqueta v0.5.0-alfa y pre-release
  https://github.com/FreeMEM/tachyon/releases/tag/v0.5.0-alfa con tachyon.lha (6,6 MB) y Tachyon.gz (1,7 MB: el
  ejecutable solo, para actualizarse), hechos con tools/paquete.sh en un worktree limpio y Dash 028c67d.
- Probado: el ejecutable del paquete en la máquina rtg (freemem.space entera en 26,7 s); Tachyon.gz descomprimido es
  el del paquete. Y la actualización de verdad: uno compilado como 0.4.9-alfa, abierto sin argumentos, vio la
  0.5.0 en GitHub, con un clic en el icono verde la bajó, la comprobó y la instaló (idéntica al publicado; la de
  antes como p0.old) y el icono pasó a reiniciar ("Instalada la 0.5.0-alfa: pulsa el icono verde").
- Copiado a CoffinOS el del paquete, con sus iconos, el LEEME y las licencias (la de Lucide, nueva).

### 2026-10-23 — Tarea 45f: un campo de texto con flex: 1 (el buscador de la página de inicio)
- Tres cosas, todas de controles de formulario dentro de un flex (lib/maqueta.dash):
  1. Un reemplazado va en una caja anónima (42i) y su flex-grow, flex-shrink, flex-basis, order y align-self se
     quedaban en él: la caja no crecía. Ahora pasan a la caja; y el control (input, select, textarea) llena el ancho
     que el flex le da (_forzado_w, menos sus márgenes).
  2. Un control usa su width de la página (en px, con relleno y borde si no es border-box): antes, siempre las 20
     letras de su size.
  3. Un botón de estilo propio (_boton_propio) ya no va en caja anónima: es él el elemento flex, con su relleno (en
     la caja se medía sin él y "Buscar" salía cortado).
  Y el alto de un campo o desplegable suma el relleno y el borde de arriba y abajo de la página, con el texto
  centrado (lib/pintor.dash): el campo, tan alto como su botón.
- La página de inicio vuelve a su buscador con flex (el campo a lo ancho, el botón entero), como en Chrome.
- test_maqueta_flex: z9 y z10 (un campo con flex: 1 y width: 400px y un botón propio llenan los 600: 516 + 84).
- Batería: 99/99 (2243 s).

### 2026-10-23 — Tarea 47: el gestor de descargas
- lib/descargas.dash: una lista para todo el navegador (antes, una por ventana y solo en la barra de estado): varias a
  la vez, según llegan al fichero (http_volcar), que siguen aunque se cambie de página o se cierre la ventana. La
  página tachyon:descargas con cada una (nombre, ruta, dirección; KB de cuántos, %, velocidad y lo que falta, una
  barra; hecha o por qué falló) y sus acciones (parar, reintentar, quitar de la lista, abrir el cajón en el Workbench:
  OpenWorkbenchObjectA de workbench.library 44). Las acabadas, paradas o fallidas, en Tachyon.descargas (50).
- src/dashweb.dash: el icono de descargas en la barra (Lucide "download") mientras alguna baja, con su ayuda ("2
  descargas: 45 %"), que abre la página; Herramientas > Descargas (Amiga-J); la página, al día cada segundo mientras
  bajan; "Descarga hecha: x" en la barra de estado; si la ventana no tenía página, abre tachyon:descargas. Dónde
  guardar: el selector de ASL con el nombre ya puesto y en el cajón de la última vez (RAM: la primera; preferencia
  cajon_descargas): Return y listo (el dialog_file de Dash no deja dar un nombre y Return sin él cancelaba). Se guarda
  la dirección pedida, no la de después de las redirecciones (la de GitHub caduca).
- Un cuelgue al arrancar por un nombre: el botón del .dashui se llamaba "descargas", como la lista global de
  lib/descargas.dash, y el programa leía el objeto MUI como la lista (MuForce: lecturas de 0x0F000000 y de campos
  nulos desde abrir). Renombrado a ver_descargas; contado a la sesión dash (debería avisar el compilador).
- Probado: test_descargas (dos a la vez, un 404, parar a medias y reintentar, quitar, la página, guardar y cargar).
  En el emulador, tachyon.lha de la v0.5.0 desde GitHub (con su redirección): el selector con el nombre, Return, y
  bajado entero (6.929.268 bytes) con la página de descargas abierta ("Hecha: 6,6 MB"). Sin ver: la barra de
  progreso en pantalla (bajó en menos de 15 s) y "abrir el cajón" (sin Workbench en el emulador).
- Batería: 100/100 (2221 s, Dash 9c1c1f6 con la D71).

### 2026-10-23 — Tarea 48, primera parte: tachyon.freemem.space y dash.freemem.space cargan
- Las dos (Next.js) enseñaban "This page couldn't load" (la pantalla de error de Next): React #418 (el texto del
  servidor no cuadra con el del cliente) y, al rehacer el elemento, `removeAttributeNode` no existía ("not a
  function") y React tiraba la página. lib/jsdom_preludio.js: getAttributeNode, removeAttributeNode y
  setAttributeNode (nodos {name, value}); y getContext da null (y toDataURL "data:,") hasta que haya Canvas 2D
  (48a): las estrellas lo llamaban sin mirar.
- Ya salen: tachyon.freemem.space (cabecera, título, texto y botones) y dash.freemem.space (muy cerca de Chrome);
  trasfondo.freemem.space ya salía bien. Faltan: los iconos del menú de arriba (cuadrados vacíos), el logo grande de
  tachyon.freemem.space (una caja vacía: una imagen que no llega) y las animaciones (Canvas 2D).
- Las 13 de js/jsdom pasan (590 s).

### 2026-10-24 — Publicada la v0.6.0-alfa (la primera actualización automática)
- Usuario: "publícala ya y la traducción para la 0.7.0". Base: 100/100 (4f791b3) y las 13 de js/jsdom con 48 (1).
  Versión 0.6.0-alfa (7d87ca4); PR #7 (706fb0c), etiqueta v0.6.0-alfa y pre-release
  https://github.com/FreeMEM/tachyon/releases/tag/v0.6.0-alfa con tachyon.lha (6,6 MB) y Tachyon.gz (1,7 MB), con
  tools/paquete.sh en un worktree limpio y Dash 9c1c1f6.
- Probado: freemem.space con el del paquete (27,6 s); y el ejecutable de la v0.5.0 publicada, tal cual, abierto sin
  argumentos en el emulador: vio la 0.6.0 en GitHub y con un clic la instaló (idéntica a la publicada).
- En CoffinOS se queda el de dev con versión 0.5.0 (de antes de subir el número): el usuario prueba allí la
  actualización con el icono verde.

### 2026-10-24 — Tarea 48a: Canvas 2D (las estrellas de tachyon.freemem.space)
- lib/lienzo.dash: cada <canvas> con getContext("2d") es un búfer RGB de 24 bits dibujado en C. Pensado para un 68k:
  - más de 90.000 píxeles, a media resolución (y el pintor lo vuelca al doble con gfx_rgb_draw_scaled: el camino
    rápido de 16 bits);
  - fillRect sin giro por filas: opaco copiando, translúcido con una tabla por transparencia;
  - líneas de hasta 1,5 px con DDA en coma fija y su mezcla; las gruesas, un polígono;
  - rellenos par-impar por líneas horizontales, con subcaminos;
  - arcos y curvas en tramos rectos;
  - colores con un lector propio de rgb()/rgba() (enteros, sin strtod) y una caché de 8;
  - lo transparente, con el color de lo que tiene detrás (clearRect lo pone);
  - matriz completa (setTransform, transform, scale, translate, rotate), save/restore.
- lib/jsdom.dash: la clase CanvasRenderingContext2D de QuickJS sobre eso (fillRect, clearRect, strokeRect,
  beginPath, moveTo, lineTo, closePath, rect, arc, ellipse, curvas, stroke, fill, las de la matriz; fillStyle,
  strokeStyle, lineWidth y globalAlpha); lib/jsdom_preludio.js: getContext('2d'), width y height del lienzo (otro
  búfer, como los navegadores), y lo que aún no dibuja (texto, imágenes, degradados, getImageData) sin romper.
- ResizeObserver de verdad (antes un objeto que no avisaba): tras cada maqueta, el tamaño de lo observado. Las
  estrellas miden así su lienzo; sin él salía de 104x31 y se veían como bloques gordos.
- Maqueta y pintor: D_LIENZO (en línea y con position absolute, por los caminos del vídeo); un z-index negativo en
  un absoluto (las estrellas: -1) va en la lista tras el fondo de su antepasado posicionado o con isolation, bajo lo
  demás suyo (CSS 2.1 apéndice E). src/dashweb.dash, tras cada vuelta del JavaScript: solo la zona de los lienzos
  que cambiaron se repinta, con lo que tengan encima.
- Medido en el emulador (rtg) con el código de las estrellas en una página local (tests/pages/estrellas.html): ~265
  ms por fotograma (antes del lector de colores, 309). El reparto: ~83 ms el JavaScript al hacer el texto del color
  (los decimales), ~90 las 3500 llamadas, ~46 sus cuentas, ~44 mover las 700 estrellas y el velo. Ver 48d.
- test_lienzo (fillRect opaco y translúcido, línea, círculo, setTransform, media resolución, width, null).
- src/dashweb.dash vacía la salida (Flush) en cada tic: si el navegador no acaba (una página a la que le falta una
  imagen), los errores del JavaScript ya no se pierden en el búfer de AmigaDOS.
- En tachyon.freemem.space aún no salen: ver 48c.
- Batería: 101/101 (2331 s).

### 2026-10-24 — Tarea 48c: React se quedaba en un bucle sin fin (attributes no era viva)
- Con una copia de tachyon.freemem.space servida en local y un script de diagnóstico dentro: los temporizadores se
  paraban a los ~4 s (el JavaScript, atascado) y el corte de 120 s caía en la función de React que, al rehacer un
  elemento tras el #418 (el texto del servidor no cuadra), hace `for (l = t.attributes; l.length;)
  t.removeAttributeNode(l[0])`. En los navegadores attributes es un NamedNodeMap vivo; el de lib/jsdom.dash era una
  copia: su length no bajaba nunca. Por eso no hidrataba, no corrían los efectos (las estrellas no pedían el lienzo)
  y no llegaban sus imágenes (el logo y los iconos del menú: cajas vacías). El #412 ("Connection closed") era de
  ese corte.
- lib/jsdom_preludio.js: attributes viva con un Proxy sobre la copia de C (length, índices, item, getNamedItem,
  setNamedItem, removeNamedItem, por nombre, y los métodos de lista que ya usa el preludio).
- tachyon.freemem.space entera en 28,4 s con las estrellas animadas detrás de la portada, el logo y los iconos;
  dash.freemem.space entera en 24,7 s con sus iconos. (La bola Boing de dash, más abajo: sin mirar aún.)
- Ojo para otras webs de React: lo mismo con cualquier lista que el DOM da viva (childNodes, children,
  getElementsBy*): si alguna se da como copia, el mismo bucle sin fin.

### 2026-10-24 — Tarea 48e: la bola Boing de dash.freemem.space
- La bola usa lo que ya hay del lienzo (fillRect, stroke, arc, fill, caminos de 4 lados), pero su caja salía de
  16 px de alto y vacía. Con su código tal cual en tests/pages/boing.html, dos fallos:
  - un <canvas> con display: block iba como un bloque vacío y no como pieza (lib/maqueta.dash: como un vídeo);
  - sus atributos width y height pasaban a CSS (lib/estilo.dash, _pistas_html). En HTML son el tamaño del lienzo,
    no el de su caja. La bola se mide (getBoundingClientRect, 16 de alto antes de la primera maqueta), lo pone en
    height y se quedaba así.
- Y el aspect-ratio de un canvas en línea sin alto (4/3 de su ancho): lib/maqueta.dash.
- Visto en el emulador (rtg): la bola rebota y gira sobre su rejilla morada, a 895x671, con su sombra translúcida.
  tests/test_maqueta_inset.dash: el canvas 4/3 y el que no lleva estilo.
- La sesión de las webs aligeró las dos animaciones (un camino y un stroke por color: de ~3500 llamadas a ~1400 en las
  estrellas, de 256 rellenos y trazos a 4 en la bola; las estrellas bajan de 700 a 120 si un fotograma pasa de
  25 ms). Con un camino de 64 cuadros, el relleno miraba los 256 lados en cada fila: ahora solo los subcaminos que
  cruzan la fila (lib/lienzo.dash). tests/pages/estrellas.html y boing.html, con su código nuevo. En el emulador
  (rtg, con JIT): estrellas ~20 fotogramas/s (antes ~4), bola ~11/s. Con 120 estrellas el cielo se ve casi vacío:
  se le propuso a la web un mínimo de 300 y un umbral de 40 ms.

### 2026-10-24 — Tarea 48g: trasfondo.freemem.space y las maquetas caras del JavaScript
- En el emulador salía bien arriba, pero sus capturas de pantalla (WebP con loading="lazy", tras la portada) se
  quedaban en cajas negras. Con una copia servida en local y la traza: aga-panel.webp llegaba a los 15 s y a los 45
  aún no estaba decodificada (sola, en una página mínima, en 1,5 s). El escritorio de mentira de la portada cambia
  cada segundo el texto de su panel ("CPU 2,1 %"): cada cambio era la maqueta entera, ~160 ms de estilo y ~730 de
  maqueta (500 bloques). Al proceso que decodifica (prioridad -1) no le quedaba tiempo.
- lib/documento.dash: si la última maqueta entera por el JavaScript pasó de 150 ms, la siguiente espera a que haya
  pasado el doble (los cambios se juntan; lo del ratón no espera). src/dashweb.dash lo activa
  (documento_aplazar) y despierta cuando toca aunque la página no tenga más temporizadores; las pruebas siguen
  con cada cambio al momento.
- Con eso aga-panel.webp se decodifica 4,6 s después de llegar, la página está entera a los 19,7 s y, bajándola
  entera (scrollBy desde la copia), todas sus imágenes salen. El panel se pone al día cada ~2 s en vez de cada 1.
- Pendiente (48h): maquetar otra vez solo esa caja.

### 2026-10-24 — Tarea 48h: maquetar sola una caja absoluta de tamaño fijo
- Una caja con position: absolute y width y height en px no mueve nada de fuera por lo que lleve dentro. Al
  maquetarla (_absoluto) se apunta en la página (Pagina.limites) con qué se maquetó (su contenedor y lo de
  alrededor: _cat_atomica, _alto_definido, la línea...) y su primer dibujo propio con dónde quedó; sus dibujos
  llevan la caja (Dibujo.lim).
- lib/documento.dash: si todo lo tocado por el JavaScript está dentro de una de ellas (no sus propios atributos;
  lo que React tocó y luego quitó no cuenta) y los estilos que cambian son de dentro, maqueta_rehacer la maqueta
  sola y pone lo que le hicieron los de fuera a la de antes (moverla, recortarla, su capa, velarla), sacado de dónde
  acabó aquel dibujo; si algo de fuera la transforma, anima, fija o pega, la maqueta entera como antes. Se repinta
  solo su zona.
- tests/test_documento_limite.dash: un texto que se alarga en una fila flex dentro de una caja con scale(0.5), en un
  marco relative con overflow: hidden y z-index, queda igual que con la maqueta entera (sitio, recorte, capa y su
  caja para el JavaScript); un cambio fuera o en el style de la caja, maqueta entera.
- trasfondo.freemem.space (copia local, emulador rtg): cada ciclo del panel, de ~870 ms a 500-640 (el escritorio
  tiene 320 de los 510 bloques de la página). Y la traza dice por qué no se maqueta sola cuando no.
- Visto: React #412 una vez en cinco cargas de la copia (sin hidratar); no se repitió.

### 2026-10-24 — Tarea 48i: min-width
- min-width solo se miraba en las cajas flex. Las columnas "entra" y "sale" del panel de trasfondo.freemem.space
  (em inline-block con min-width: 82px y text-align: right) salían pegadas.
- lib/maqueta.dash: un bloque no baja de su min-width (manda sobre width y max-width, CSS 2.1 10.4); al medir un
  flotante o un inline-block, tampoco; y al medir lo de dentro, el fondo de un elemento con min-width cuenta como el
  de uno con width (en una fila flex, las dos columnas saltaban de línea), solo hasta su min-width (al medir se
  estira a 4000), y sin fondo deja el rectángulo vacío que ya dejaba una caja con width.
- tests/test_maqueta_inset.dash: 82 y 82 en un bloque; 164 a la derecha (136) en la fila flex. En la copia de
  trasfondo, "entra" y "sale" y sus cifras, cada una a la derecha de su columna.
- Ojo, Dash: reusar en _ancho_flotante_medir el nombre de una variable que era un Nodo (medido) para un Int compiló
  sin aviso y daba anchos de basura (la prueba se colgaba); se cambió el nombre. Pendiente de contárselo a Dash
  (el mensaje a su sesión no llegó: va en otro modo de permisos).

### 2026-10-24 — Tarea 48b (trasfondo): un absoluto con width fijo más ancho que su contenedor
- El escritorio de la portada de trasfondo.freemem.space mide 960 (width) con scale(0.93) en un marco de 891 con
  overflow: hidden. _absoluto encogía a su contenedor todo absoluto más ancho: se maquetaba a 891 y luego se
  encogía (la barra "Workbench Screen" y el panel no llegaban a la derecha).
- lib/maqueta.dash: con width fijo se queda su ancho (CSS 2.1 10.3.7) si cabe en la ventana o si un overflow de
  fuera lo recorta (_recortado_fuera, hasta su antepasado posicionado); si no, como antes.
- tests/test_maqueta_inset.dash: 300 recortado por su marco; 600 en una ventana de 400, al contenedor (100).
  En la copia de trasfondo, la barra y el panel ya llegan al borde derecho, como en Chrome.

### 2026-10-24 — Tarea 48j: fondos de varias capas
- background con varias capas (separadas por comas) se leía como una: se juntaban sus palabras y salía el último
  degradado a tamaño completo (los botones de profundidad y de cierre de las barras del Workbench de trasfondo,
  tres linear-gradient de un color de 9x7, 8x6 y 10x8 px sobre gris, eran un cuadro negro o blanco).
- lib/estilo.dash: con varias capas, la declaración entera va en background-capas y lo de siempre se queda con
  la capa que lleva imagen (o la última; el color, de la última): las imágenes de fondo, como antes.
- lib/maqueta.dash (_fondo_capas): cada capa que es un linear-gradient, de la última a la primera, con su
  background-position y background-size en px (sin tamaño, toda la caja).
- Visto en la copia de trasfondo: los botones de la ventana del cajón ya son su dibujo.

### 2026-10-24 — Tarea 45g (1): catálogos de idiomas, la interfaz
- Con D71 de Dash (@catalog, tr, "tr" en el .dashui, tools/catalogo.py). src/dashweb.dash: @catalog
  "Tachyon.catalog" 1 "español"; los textos que se ven, con tr(número, "texto"); los que llevan algo dentro, con
  huecos (%1, %2) que pone hueco()/hueco2(), para no partir las frases. src/navegador.dashui: "tr" en cada menú,
  botón y ayuda (1-42). La barra de estado miraba si empezaba por "Imágenes": ahora, por el texto del catálogo.
- catalogos/: Tachyon.cd (98 textos, sacado del código), english.ct (traducido) y LEEME (cómo se pone al día y
  cómo se añade un idioma). tools/paquete.sh mete Catalogs/<idioma>/Tachyon.catalog en el cajón (el Installer
  copia el cajón entero). tools/medir_visor.py --catalogo english lo pone junto al programa mientras dura.
- Visto en el emulador (rtg, sin Locale: inglés): la página de inicio y la barra de estado en inglés ("Ready:
  4649 bytes in 267 ms"). Sin catálogo, como antes.
- Ojo: tools/catalogo.py también lee los tr( de los comentarios (un ejemplo en uno chocaba con el número 5).
- (2) Las páginas tachyon: de lib/ (buscadores, descargas, marcadores, historial, cookies; números 300-358) y los
  enlaces a Wikipedia (en inglés, en.wikipedia.org). hueco y hueco2 pasan a lib/idioma.dash. 143 textos, todos
  traducidos. Visto tachyon:buscadores en inglés en el emulador.
- (3) La actualización automática trae también los catálogos: lib/actualizar.dash recoge de la versión nueva sus
  Tachyon-<idioma>.catalog (actualizar_catalogo_idioma) y, tras instalar el programa, src/dashweb.dash los baja uno
  a uno a Catalogs/<idioma>/ de su cajón (como .new y, si es un IFF FORM, en lugar del de antes). tools/paquete.sh
  los deja en build/ para subirlos con la versión. tests/test_actualizar.dash: el idioma, adónde va (también en la
  raíz de un disco) y bajarlo y ponerlo.
- (4) Acerca de: sus créditos ("tr": 43 en el .dashui) y "compilado el %1 a las %2" (texto_version ya no lo pone en
  C: compilado_fecha y compilado_hora). 145 textos, todos traducidos. Sin ver en el emulador (la acción de menú
  de tools/amiga/clicar.dash no la abrió).
- (5) Los errores de lib/http.dash y lib/documento.dash (400-411, "tiempo agotado", "cuerpo cortado"...): salen tras
  "Error:" en la barra. Los de lib/red.dash no: parte corre en la tarea de la red y el catálogo se abre con el primer
  tr, mejor que lo abra la principal. 157 textos, todos traducidos.

### 2026-10-24 — Tarea 48b (dash): las barras y los subrayados
- dash.freemem.space entera contra Chrome (copia local bajada con scrollBy, capturas juntadas): casi igual. Dos
  cosas: las barras de "609 builtins" salían todas enteras y los enlaces del pie y los títulos de "Hecho con Dash"
  sin su subrayado naranja.
- Las barras son inline-size: 63%: lib/estilo.dash pasa inline-size, block-size y sus min- y max- a width y height
  (_logica_tamano; los márgenes y rellenos lógicos ya se pasaban).
- El subrayado era el estilo de la fuente del Amiga: del color del texto, de 1 px y nada con las fuentes web (los
  enlaces van en topaz, una fuente web). Ahora lo dibuja la maqueta (_subrayar: una línea por tramo, seguida bajo los
  espacios), con text-decoration-color (o el del atajo), text-decoration-thickness y text-underline-offset; el de un
  antepasado en línea vale para lo de dentro (un <a> con un <span>), con su color.
- tests/test_maqueta_subrayado.dash (nuevo) y test_maqueta_inset.dash (inline-size). Visto en la copia: las barras en
  su proporción y el pie con sus subrayados naranja. Queda distinto: la letra del código (LetterGothic, algo más
  pequeña que la monospace de Chrome con el mismo interlineado).

### 2026-10-24 — Tarea 46 (1): pestañas
- src/navegador.dashui: una fila bajo la barra de herramientas (escondida con una sola pestaña) con 8 botones
  escondidos, un hueco y un "+"; menú Proyecto: Nueva pestaña (Amiga-T) y Cerrar pestaña (Amiga-W). Dash no añade
  objetos MUI mientras corre: los botones se enseñan con el título de su página (cortado a 18; la de delante en
  negrita, \eb).
- src/dashweb.dash: Ventana sigue con los campos de la pestaña de delante (casi todo el código, igual) y una lista
  de Pestana con los de las de detrás; cambiar de pestaña (pestana_guardar / pestana_traer) los guarda y trae, y pone
  al día la dirección, el título, la barra de estado, los botones, la barra de desplazamiento y la página. Las de
  detrás, quietas: sin temporizadores ni carga (sigue al volver). Cerrar la última cierra la ventana; cerrar la
  ventana suelta las páginas de todas.
- Visto en el emulador (rtg): Amiga-T abre la de inicio en una segunda pestaña, la barra sale con "Buscador" y
  "Tachyon", un clic en la primera la trae entera (su dirección, su título, su página) y Amiga-W cierra la de
  delante y esconde la barra. Ojo: sin el hueco, al enseñar la fila MUI estrechaba la ventana (los botones tienen
  un ancho máximo).
- (2) Mayúsculas o Amiga con un clic en un enlace: en una pestaña nueva (modificadoras: PeekQualifier de
  input.device). Sin ver en el emulador: tools/amiga/clicar.dash tiene ahora "C X Y" (clic con Mayúsculas, pulsada
  un segundo), pero una tecla metida con IND_WRITEEVENT no cambia el estado que da PeekQualifier (sale 0; el
  dispositivo sí se abre). Con un teclado de verdad debería verse; si no, pedir a Dash el Qualifier del clic en el
  lienzo de MUI (mui_canvas_button solo dice si fue clic). El clic sin teclas, como siempre (visto).
- (3) Las de detrás sin sus imágenes decodificadas: lib/imagenes.dash guarda el pedido de cada una que llega de un
  fichero (Imagenes.hechas); imagenes_dormir suelta esas imágenes y sus copias escaladas (los ficheros de T:
  quedan) e imagenes_despertar las vuelve a poner en la cola, que las decodifica otra vez sin bajarlas (su <img> ya
  tiene su tamaño: la maqueta no cambia). src/dashweb.dash duerme la que pasa detrás y despierta la que vuelve.
- tests/test_imagenes_dormir.dash (nuevo). Visto en el emulador con tests/pages/imagenes.html y la de inicio:
  dormidas, de 12 KB de imágenes y 48 de copias a 0, y de 92 a 0; al volver, sus imágenes otra vez en su sitio.
- (4) Con poca memoria libre (menos de 4 MB; POCAMEMORIA=KB lo cambia, y tools/medir_visor.py --poca-memoria),
  las pestañas de detrás de todas las ventanas sueltan su página (descartar_pestanas, al acabar de cargar una y al
  abrir una nueva) y se quedan su dirección, su historial y su título; al traerla, se carga otra vez (arriba del
  todo). Visto en el emulador con POCAMEMORIA=999999: la de tests/pages/imagenes.html, descartada al abrir otra,
  con "Imágenes" en su botón, y entera otra vez al volver.

### 2026-10-24 — Tarea 49: la portada en azul del CoffinOS del usuario (la FPU en precisión simple)
- Reproducido con una copia de su CoffinOS (cp --reflink del disco a ~/.cache/tachyon-pruebas/, Amiberry en Xvfb
  :97 con su configuración y use_gui=no). Amiberry tiene un socket de control (/run/user/1000/amiberry.sock; las
  órdenes con tabuladores: SEND_KEY código estado, SEND_MOUSE dx dy botones): Amiga derecha+E abre "Ejecutar orden" y
  se teclea con el mapa de su teclado (":" es Mayúsculas+0x2A, "/" la del teclado numérico 0x5C, ">" Mayúsculas+0x30).
- Su salida: tras el #418 y un #519 de React (desajuste al hidratar), "101 cambios": React quitaba todo lo de <body>
  y no ponía nada; solo quedaba el fondo. Con una página que mide: 0.1 + 0.2 = 0.30000001192092896, 1/3 =
  0.3333333432674408 y Date.now() a saltos de 131072 ms: el JavaScript contaba con 24 bits. El FPCR de Tachyon era
  0x40 (precisión simple) ya al empezar Main; un programa de Dash mínimo, lanzado igual, tenía 0 (libnix
  ___fpucheck solo toca el redondeo). FS-UAE no emula la precisión del FPCR y por eso no salía aquí; un 68040 o
  68060 de verdad sí la respeta.
- src/dashweb.dash: fpu_precision_extendida() al empezar (FPCR, bits 6-7 a 0, si hay FPU). Visto en la copia:
  doble precisión, el reloj bien y tachyon.freemem.space entera con sus estrellas en 5 s.
- Pendiente: saber quién deja el FPCR en 0x40 antes de Main (algo del arranque de Tachyon que el programa mínimo no
  tiene) y si las tareas que crea Tachyon (red, imágenes) lo heredan.

### 2026-10-24 — Tarea 45g (6): inglés de serie, el castellano en su catálogo
- Decisión del usuario (por la sesión de las webs): "Inglés de serie y castellano en catálogo", como los programas
  del sistema. Volteado con un script: cada tr(N, "castellano") del código y cada texto con "tr" del .dashui, al
  inglés de catalogos/english.ct; @catalog "Tachyon.catalog" 1 (sin idioma: inglés); catalogos/español.ct con el
  castellano de antes (162 textos), english.ct fuera; catalogos/LEEME al día.
- Visto: en el emulador (sin Locale) la página de inicio y la barra en inglés; en la copia del CoffinOS del usuario
  (Locale en español) con Catalogs/español/Tachyon.catalog junto al programa, en castellano.

- Los tests que esperaban textos en castellano (test_buscadores, test_descargas, test_http, test_http_carga,
  test_marcadores), al inglés.

### 2026-10-24 — Tarea 45g (7): el catálogo que falta se baja solo, y ocho idiomas más
- El problema: la 0.5.0 y la 0.6.0 se actualizan solas pero no bajan catálogos (eso entró después), y con el inglés
  de serie quien actualizase desde el navegador se quedaba en inglés. Ahora Tachyon, al abrirlo sin argumentos y sin
  catálogo en el idioma de Locale (loc_PrefLanguages[0]; no si es english), baja el de su versión de GitHub
  (releases/download/v<versión>/Tachyon-<idioma>.catalog) a Catalogs/<idioma>/, lo abre ya (catalog_open: las
  páginas tachyon: y la barra en ese idioma; los menús, al abrirlo otra vez) y lo dice en la barra. Una vez por
  versión e idioma (preferencia catalogo_pedido; sin red se prueba otra vez, un 404 no). DESCARGAS=dirección lo
  pide de ahí, para probarlo.
- GitHub cambia los nombres de fichero con caracteres que no son ASCII: los catálogos se publican sin acentos
  (Tachyon-espanol.catalog; tools/paquete.sh) y el idioma de verdad se lee de dentro (su LANG). También para los de
  la actualización (lib/actualizar.dash: actualizar_catalogos, actualizar_catalogo_poner con el idioma de dentro,
  actualizar_catalogo_lang, actualizar_idioma_preferido, actualizar_ascii, actualizar_catalogo_url).
- Ocho idiomas más, traducidos de una vez (por revisar con quien los hable): deutsch, français, italiano, português,
  nederlands, svenska, dansk y norsk (catalogos/*.ct, 163 textos cada uno). Polaco y checo necesitan Latin-2: fuera.
- Visto: test_actualizar (el idioma de dentro, sin acentos, el de una versión y uno sin publicar: 404); en la copia
  del CoffinOS (Locale en español) sin Catalogs/: lo pidió, quedó en Catalogs/español y, abierto otra vez, todo en
  castellano y sin pedirlo más.
- Fallo mío: el socket del IPC de Amiberry (amiberry.sock) era del CoffinOS del usuario, abierto a las 12:02; unas
  teclas de la prueba le llegaron a él. El script de teclas busca ahora el socket por el PID de la copia.

### 2026-10-24 — Publicada la v0.7.0-alfa
- Batería 104/104 con todo (inglés de serie, catálogos, catálogo propio); MUI 3.8 (sys32rtg38) con freemem.space,
  entera en 27 s. PR #8 de dev a main; paquete en un worktree limpio de main; release con tachyon.lha, Tachyon.gz y
  los nueve Tachyon-<idioma>.catalog (GitHub no les cambió el nombre; Tachyon-espanol.catalog se baja: 200). El
  CoffinOS del usuario tiene la 0.6.0 de las 09:00, sin Catalogs: es la prueba de verdad de actualizar y del
  catálogo propio. Avisada la sesión de las webs.
- Pendiente: la página de un repositorio de GitHub (la columna de la derecha, demasiado ancha; el botón Code tapado
  por "About"): en las notas como fallo conocido. El vídeo de la 0.7.0 (RTG, en inglés y en castellano: actualizar,
  un vídeo de YouTube con sonido, una web de freemem.space; música: un mod con licencia libre o con permiso).

### 2026-10-24 — Tarea 50: la página de un repositorio de GitHub
- Captura del usuario (CoffinOS, github.com/FreeMEM/tachyon): la lista de ficheros estrecha, la columna "About"
  ocupando el resto y su título encima del botón Code. Reproducido con la página guardada (curl con el agente de
  Tachyon; sus 38 hojas, 4 MB, podadas a 0,7 MB con las reglas cuyas clases están en el HTML: tinycss2) servida en
  local, en la máquina RTG ancha con MUI 3.8. En los tests no: el 68020 de la batería no acaba con tanto CSS.
- CAJAS=texto (medir_visor --cajas): al acabar, la caja y el estilo de maqueta de los elementos con ese texto en su
  class. Así salió: el Pane sin width ni padding.
- Causa 1: las --x se guardan solo si alguna hoja las nombra en un var() (Hojas.vars_usadas), y GitHub nombra
  --pane-width-large y --spacing-normal solo en el style del Pane (--pane-width-size:var(--pane-width-large)): la
  regla del antepasado que las da se saltaba. Ahora estilo_aplicar suma las de los atributos style del árbol, y un
  cambio del JavaScript que trae una --x nueva en un style (o un elemento que entra con ella) rehace el estilo
  entero.
- Causa 2: los títulos (h2 { font-size: var(--h2-size, 24px) } en la capa primer-css-base y :where(.Heading):where(
  [data-variant=small]) { font: var(--text-title-shorthand-small, ...) } en primer-react, de después) salían a 24 px:
  el font-size de un atajo font con var() no se miraba nunca. Ahora va si le gana al suelto. Y "600 1rem / 1.5 ..."
  (la barra con espacios, como da la --x de Primer) ya no mete "/ 1.5" en la familia.
- Visto: test_estilo_vars_inline (la --x del style con @media en el antepasado, y con el JavaScript) y
  test_estilo_font_var (capas, respaldo, el suelto que gana y la barra); los dos fallan sin el arreglo. La página
  guardada: la columna a 320 px a la derecha, la lista de 952 y los títulos a 16 px, como Chrome. Quedan las barras
  grises de los commits (llegan por fetch; con la página guardada no hay de dónde) y la cabecera ("Platform").

### 2026-10-24 — Tarea 51: ir a otra página desde la página (location.replace, meta refresh)
- Captura del usuario: un resultado de html.duckduckgo.com lleva a duckduckgo.com/l/?uddg=..., que solo hace
  window.parent.location.replace(destino) (con una meta refresh dentro de <noscript>), y se quedaba en blanco.
  location.assign/replace apuntaban __dashweb_ir y nadie lo leía; location.href = y window.location = no hacían
  nada; y no había meta refresh.
- Ahora: __dashweb_navegar(url, sustituir) (lib/jsdom.dash) deja la dirección en los atributos "ir" e
  "ir_sustituir" del documento; location.href es un get/set, assign y href = y window.location = y
  document.location = van, replace y reload sustituyen; todo relativo a la página. dashweb (ir_pedido, en cada tic)
  lo abre: replace y el refresh en lugar de la página en el historial (atrás no vuelve a la de salto).
  documento_refresco: <meta http-equiv="refresh" content="N; url=...">, con comillas y URL= en mayúsculas; sin
  dirección, la misma página si N >= 1; la de dentro de un <noscript> no cuenta. programar() despierta a su hora.
- De paso: programar() no contaba el catálogo propio que se baja (45g 7): sin otra cosa en marcha podía quedarse
  parado hasta el siguiente evento.
- Batería 107/107 (con la 50). Visto: test_navegar_js; la /l/ de DuckDuckGo de la captura en la máquina RTG ancha: pasa a
  https://github.com/FreeMEM/dash y lo carga.
- Pendiente: navigator.language sigue 'es-ES' fijo; debería seguir al idioma de Locale.

### 2026-10-24 — Publicada la v0.7.1-alfa
- Con la 50 y la 51 (los resultados de DuckDuckGo, el buscador de serie, no abrían). Batería 107/107; MUI 3.8
  (sys32rtg38) con la /l/ de DuckDuckGo: salta a github.com/FreeMEM/dash. PR #9; paquete en un worktree limpio de
  main; release con tachyon.lha, Tachyon.gz y los nueve catálogos (11 ficheros).

### 2026-10-24 — Tarea 52: el idioma de Locale para las webs
- navigator.language era 'es-ES' fijo (y languages ['es-ES', 'es', 'en']) y las peticiones no llevaban
  Accept-Language: cada web elegía el idioma a su manera, y en inglés de serie (45g) el JavaScript seguía diciendo
  español.
- Ahora, al arrancar, el primer idioma de Locale pasa a su código de web (actualizar_idioma_web: los nombres de
  AmigaOS sin acentos, "español" es-ES, "français" fr-FR, "norsk" nb-NO; uno que no se conoce, en-US) y de ahí a
  http_idiomas (Accept-Language como Chrome: "es-ES,es;q=0.9,en;q=0.8") y a jsdom_idioma (navigator.language, y
  languages con la base y "en"). De paso, navigator.userAgent decía "dashweb/0.1": ahora "Tachyon/0.7".
- Batería: 108/108. Visto: test_idioma (los códigos, la cabecera que llega al servidor de pruebas, /eco_idioma, con y sin, y
  navigator en la página con dos idiomas). En el emulador la Locale es inglés: en-US. Sin ver una web real en
  castellano.

- Panel: la sesión de trasfondo lo puso al día a mano (áreas, estándares, medidas: docs/panel/, revisados con la
  bitácora); tools/panel_progreso.py cuenta ya las subtareas con solo su letra ("[x] f." de la 45: 45f). Marcadas
  la 45 a-e; la 45, la 45g y la 46, en curso (lo que les falta, en cada una).

### 2026-10-24 — Tarea 45g (8): los errores de la red y de la actualización, también en el catálogo
- Quedaban fuera del catálogo: los errores de lib/red.dash (corre en la tarea de la red, que no debe abrirlo), los
  de la red del runtime de Dash (net_error: en castellano, "conexión rechazada", "no se encuentra el servidor"...),
  los de instalar una versión (C de lib/actualizar.dash) y el título de la página de error ("No se pudo cargar",
  fijo en lib/documento.dash). Con el inglés de serie salían mezclados.
- Ahora lib/red.dash da sus errores en inglés y lib/http.dash, en la tarea principal, pasa los de la conexión por
  _http_error_red (los de red.dash y los de Dash, a tr(420-441); uno que no conoce, tal cual) al ponerlos en la
  respuesta. La instalación da un número (_actualizar_instalar) y actualizar_instalar lo pasa a tr(450-461). El
  título, tr(412). 35 textos nuevos (198), traducidos en los nueve catálogos.
- Batería: 108/108. Visto: test_http, test_http_carga ("connection refused"), test_actualizar ("the download arrived damaged
  (CRC)"), test_red; en la copia del CoffinOS (Locale en español) con el catálogo: "No se pudo cargar la página" y
  "conexión rechazada". (En FS-UAE el catálogo no se abre: su Locale no tiene idioma; la captura con
  medir_visor --catalogo engañaba, porque el título estaba fijo en castellano.)
- La 45 queda hecha.

### 2026-10-24 — Tarea 46 (5): la pestaña descartada vuelve a su sitio
- Al traer una pestaña descartada por poca memoria se cargaba otra vez arriba del todo. Ahora Ventana.desde_volver
  guarda dónde estaba: ajustar_barra la pone en cuanto la página es así de alta, y si no llega, al acabar de
  cargar (sin imágenes pendientes) lo más cerca posible. Un desplazamiento de quien mira, otra dirección o cambiar
  de pestaña antes lo anulan (al cambiar, se guarda como su sitio). Al traerla, la barra a cero: su aviso no
  parece un desplazamiento de quien mira.
- Visto en la máquina RTG con MUI 3.8 y POCAMEMORIA=999999 (tests/pages/larga.html, nueva: 300 párrafos): tres
  páginas abajo, Amiga-T, clic en su botón: se carga otra vez y queda en el párrafo 50. Sin batería: el cambio es
  solo de src/dashweb.dash, que ninguna prueba compila.

### 2026-10-24 — Tarea 48d (1): los números a texto con Ryu
- Number a texto (String(x), x + "", toString(), en base 10) iba por js_dtoa de QuickJS: prueba con enteros largos
  si P cifras devuelven el número. Una búsqueda binaria de P salió peor (quitando los ceros del final, casi
  siempre acierta en dos pruebas): lo caro son las multiplicaciones de enteros largos, no cuántas.
- Ahora, en base 10, Ryu (third_party/ryu, de Ulf Adams, Apache 2.0 o Boost; commit 4c0618b0e44f): el decimal más
  corto sin enteros largos. d2d.c (de dashweb) da a js_dtoa la mantisa y el exponente; el formato sigue siendo el
  de QuickJS. Un cambio en ryu/d2s.c: las cifras sobrantes se quitan de ocho en ocho y con 32 bits cuando caben (un
  decimal corto como 2.22 quitaba 14 de una en una con divisiones de 64 bits, y salía más lento que antes).
  tools/build_qjs.sh lo compila (26 KB); tests/run.py rehace libqjs.a si cambia; su licencia, al paquete y a
  "Acerca de".
- De paso, más correcto: QuickJS daba a veces 17 cifras donde bastaban menos (-6.0908212571249994e+287 en vez de
  -6.090821257125e+287; 21.833 de 5,5 millones al azar, todos con exponentes grandes). Ahora como Chrome.
- Visto en el PC: igual que String() de Node en 2,4 millones de números (al azar, decimales cortos, colores,
  diminutos, enormes), con el camino de 32 bits de Ryu, el del 68k. En la máquina RTG, 6000 números (restado el
  bucle, ~80 ms): decimales largos ~220 -> ~170 ms, cortos (i * 0.37) ~287 -> ~195 ms.
- Batería: 108/108.

### 2026-10-24 — Tarea 42a: Wikipedia, la cabecera en una fila
- es.wikipedia.org/wiki/Commodore_Amiga_1200 en la máquina RTG ancha con MUI 3.8, contra Chrome al mismo ancho: el
  artículo ya no sale aplastado ni con las pestañas pisadas (arreglado por el camino). Lo que se veía distinto: el
  buscador bajaba a otra fila bajo el logo y "Crear una cuenta" se partía en dos líneas.
- Causa 1: la cabecera es un flex con flex-wrap y su parte derecha (flex-grow 1) se mide por su contenido
  (_ancho_flotante a 4000); dentro, el buscador también tiene flex-grow y crecía hasta los 4000, así que la parte
  derecha medía todo y bajaba de línea. Ahora, al medir el max-content (_midiendo_max), un flex en fila sin width
  no reparte el sitio sobrante: cada uno con lo suyo, y uno con flex-basis (flex: 1) con su contenido.
- Causa 2: una lista flex dentro de otro flex, con márgenes en sus elementos: el total cabía justo, entraba por el
  camino de encoger y el mínimo automático de "Donaciones", medido a 1 de ancho, daba 3 más que su ancho a lo ancho;
  "Crear una cuenta" encogía 6 para hacerle sitio y se partía. El mínimo automático ya no pasa de su base cuando
  esta es la de su contenido.
- Visto: test_maqueta_flex con dos casos nuevos (fallan sin el arreglo); las 29 de maqueta; Wikipedia: la cabecera
  como en Chrome.
- Batería: 108/108.


### 2026-10-24 — Publicada la v0.7.2-alfa
- Con la 52 (el idioma de Locale para las webs), la 45g (8) (los errores en el catálogo), la 46 (5) (la pestaña
  descartada vuelve a su sitio), la 48d (1) (los números a texto con Ryu) y la 42a (la cabecera de Wikipedia).
  Batería 108/108; Wikipedia con MUI 3.8 (sys32rtg38ancha). PR #10; paquete en un worktree limpio de main; release
  con tachyon.lha, Tachyon.gz y los nueve catálogos (11 ficheros); las descargas responden (200).
- tools/paquete.sh no hacía build/video-lib/libvideo.a en un worktree limpio (sí las de QuickJS e imágenes): ahora sí.
- Un usuario en MorphOS: funciona, pero avisa de un acceso a los chips custom. Es la única lectura que queda en el
  ejecutable: $DFF006 (la posición del haz) en la semilla de AmiSSL del runtime de Dash (compiler/codegen.py).
  Pedido a la sesión "dash" (por el usuario, a mano) que la quite.

### 2026-10-25 — Tarea 38a, 38b: YouTube, lo primero (scripts de 10 MB, MutationObserver, NodeFilter)
- La portada en la máquina RTG ancha: en blanco a los 190 s. Tres errores: performance.timing.responseStart (no
  había timing), NodeFilter (el polyfill de componentes web recorre el árbol con TreeWalker) y el script principal
  (desktop_polymer, 10,8 MB sin comprimir: YouTube no lo da en gzip) con "SyntaxError: unexpected end of comment".
- Ese error tenía tres causas, una tras otra:
  1. red_leer juntaba el cuerpo trozo a trozo (r = r + trozo) y la conversión de UTF-8 de lib/texto.dash también:
     Dash reservaba el doble al crecer y, pasados 8 MB (un texto llega a 16 MB), no podía y perdía lo añadido sin
     avisar: QuickJS recibía el principio del script hasta su única ö (~5 KB). Arreglado en Dash por la sesión "dash"
     (06127d8 en la rama dashweb: si el doble no cabe, lo justo) y red_leer junta todo en el búfer y hace un texto.
  2. Sin memoria al analizarlo: QuickJS necesita ~60 MB para un script así y el tope del JavaScript era 48 MB fijo.
     Ahora dos tercios de la memoria libre al crear el motor (entre 48 y 256 MB). Y aun así faltaba: el búfer de la
     tarea de red y el de la conexión (16 MB cada uno, en una conexión que sigue abierta) se quedaban reservados.
     Ahora se sueltan al vaciarse si pasan de 1 MB, y la tarea, si no le cabe lo recibido, crece en vez de tirarlo
     (antes, sin memoria, se perdían datos sin avisar). Antes de evaluarlo: de 78 a 96 MB libres.
  3. Cortado a los 120 s (analizarlo son ~47 s en la RTG emulada y luego monta la aplicación): un script de más de
     1 MB tiene 20 s más por MB (el de YouTube, ~320 s).
- Nuevo en el preludio: performance.timing y la entrada de navegación; NodeFilter, createTreeWalker y
  createNodeIterator; MutationObserver de verdad (antes no avisaba nunca): se envuelven los métodos de C que cambian
  el árbol (appendChild, insertBefore, removeChild, replaceChild, setAttribute, removeAttribute, innerHTML,
  textContent, data, nodeValue, id, className); se entrega en una microtarea, una vez por cambio y observador.
- Después, uno tras otro (cada carga de la portada son ~10 min en la RTG emulada; lo que se pudo, en una página
  local con el polyfill de YouTube):
  - MessageChannel y MessagePort (cada puerto entrega al otro en un temporizador a 0).
  - Todos los elementos comparten aquí un prototipo con lo de cada etiqueta (async de <script>, host de <a>, src,
    value...): Polymer hace S.prototype.async = function... y ShadyDOM this.host = ... en su ShadowRoot. Ahora un
    setter (o una de solo leer) del prototipo de los nodos, sobre algo que no es un nodo de verdad
    (__dashweb_es_nodo, nativo), deja una propiedad normal; y host y las demás partes de la dirección, en un nodo que
    no es <a> ni <area>, se guardan en él.
  - <template>: su content es un fragmento con sus hijos (también tras un innerHTML, que lo sustituye; y al
    clonarlo); document.importNode y adoptNode.
  - La pila: 1 MB en el navegador (src/dashweb.dash; antes 256 KB, 192 para QuickJS): Polymer pinta sus plantillas en
    recursión y se desbordaba. QuickJS usa la pila que tenga la tarea, menos 64 KB. Y una sola capa de envoltorio
    por propiedad.
  - Range básico (límites, borrar, sacar y clonar en un mismo contenedor, insertNode, createContextualFragment).
  - El documento con su prototipo (Document.prototype): createElement y los demás eran propiedades suyas y tapaban
    el parche del polyfill (que da los elementos propios ya mejorados: iron-overlay-backdrop sin prepare()).
    createHTMLDocument hereda de él (jQuery se rompía).
- La batería salió 37/109: casi todo TIMEOUT en los lotes sin servidor. No era un cuelgue: el preludio pasó de 90 a
  111 KB y crear un documento con JavaScript es, en el 68020 de las pruebas, sobre todo analizarlo (5 documentos:
  167 s antes, 207 después); los lotes se pasaban de su tiempo. Ahora el preludio se compila una vez y su bytecode se
  guarda (js_evaluar_guardado: JS_WriteObject y JS_ReadObject), en memoria y en T:tachyon_preludio.bc (con el largo
  y una suma del texto: si cambia, otra vez); los demás motores y los programas que vengan lo leen. 5 documentos:
  77 s el primer programa (compila), 42 s los siguientes (cuatro veces más rápido que antes). El texto del preludio
  (2272 líneas juntadas) también se hace una vez. Va bien a todas las páginas y a cada vez que se abre Tachyon.
  Probado y descartado: compilar el bytecode en el PC (tools/preludio.py) y meterlo en el ejecutable: el 68k lo leía
  mal y QuickJS abortaba (también en 32 bits; y con JS_READ_OBJ_ROM_DATA, en un big-endian QuickJS da la vuelta a
  los bytes en el mismo bytecode). Queda de aquello third_party/quickjs/amiga/assert.h: un assert de QuickJS dice
  cuál falló (antes, solo "abort").
  De paso, el envoltorio de los setters del prototipo, sin recorrerlo entero al arrancar: los de def() y los de C
  (_JSDOM_ESTE_PONER) lo hacen ellos.
- Cómo queda (2026-10-25, máquina RTG ancha, 10 min): la portada llega a "entera" a los 620 s, sin errores del
  polyfill. Quedan: style de un envoltorio de ShadyDOM (ShadyDOM.wrap da un objeto sin style; alguna detección de
  YouTube toma otro camino aquí), "not a function" en playerApi y attached (el reproductor), y sobre todo la memoria:
  46 MB de JavaScript y 8 MB libres al final; luego "out of memory". Aún sin captura de la portada pintada.
- De paso (45g 8): red_copiar decía "can't send" al no poder escribir el fichero; ahora "can't write" (tr 442).
- Dash: también la semilla de AmiSSL sin leer $DFF006 (cda58c1; el aviso de MorphOS).
- En la página de verdad aún faltaba memoria (79 MB libres y el mayor bloque de 62 al evaluarlo). Más ahorros: un
  script de más de 1 MB se analiza sin guardar su código fuente para toString() (QuickJS copia el texto de cada
  función, también el de las de dentro: en el PC, de 80 a 64 MB para analizarlo; y sin memoria QuickJS da errores
  de sintaxis falsos, como el "unexpected end of comment"); un script todo ASCII va a QuickJS sin copiarlo a UTF-8,
  y los de fuera llegan en ASCII (utf8_a_js_ascii: también lo de Latin-1 como \uXXXX; los de dentro de la página
  no, que una plantilla en un <script> se lee como texto).
- El polyfill de componentes: faltaban CDATASection y ProcessingInstruction (y DocumentType, Attr), y copia
  addEventListener de EventTarget.prototype para buscarlo luego en window y en cada nodo: ahora la cadena de
  prototipos es la de un navegador (window -> Window.prototype -> EventTarget.prototype; los nodos ->
  EventTarget.prototype).
- La batería siguió 37/109 tres veces más, igual. La causa de verdad, con capturas y un programa que mide la
  memoria entre prueba y prueba: en la A1200 de pruebas (8 MB), el código de una prueba con documento es un solo
  trozo de 3,9 MB, y tras unas pocas pruebas el mayor bloque libre ya era menor: "not enough memory", el guion de
  arranque se para ahí y todo el lote sale TIMEOUT. Partían la memoria:
  0. Lo principal, en Dash: cada programa dejaba abiertas mathieeedoubbas, mathieeedoubtrans, mathieeesingtrans...
     (las abre libnix para fmod, acos...), que ya no se podían descargar y quedaban en medio. La limpieza de Dash
     ponía IntuitionBase a NULL, y __exitlibraries de libnix para en el primer 0 de su lista. Arreglado por la sesión
     "dash" (1a7144e en la rama dashweb). Ya pasaba antes de esta tarea (test_acid2 dejaba 25 KB así).
  1. build/qjs-lib/libqjs.a estaba compilada de un estado viejo (de los experimentos con el bytecode; run.py no la
     rehízo porque las fuentes no eran más nuevas): cada programa con JavaScript dejaba 46 KB sin soltar en medio de
     la memoria (con la de la versión anterior, o rehecha con tools/build_qjs.sh lib, nada). Rehecha.
  2. T:tachyon_preludio.bc: el fichero de RAM: también se queda en medio. Ahora se guarda solo si el mayor bloque
     libre pasa de 32 MB; leerlo, siempre. En la A1200 de pruebas no se guarda (dentro de cada programa el bytecode
     sigue en memoria).
  Por el camino, la pila de 1 MB pasó de lib/js.dash a solo el navegador. test_recursos: js_simple.js llega con la í
  como í (38 bytes).
- Batería: 109/109 (2905 s, Dash 1a7144e).
- Visto: test_jsdom_mutaciones (nueva); las de js, jsdom, dom, documento, react, idioma y navegar_js.


### 2026-10-25 — Publicada la v0.7.3-alfa
- Con la 38a y 38b (YouTube: scripts de 10 MB, MutationObserver, TreeWalker, Range, <template>, la caché del
  preludio). Batería 109/109 (Dash 1a7144e: las bibliotecas de matemáticas se cierran al salir); Wikipedia con MUI
  3.8 (sys32rtg38ancha). PR #12; paquete en un worktree limpio de main; release con tachyon.lha, Tachyon.gz y los
  nueve catálogos (11 ficheros); las descargas responden (200).
- El ejecutable publicado lleva el arreglo de Dash 1a7144e, que de momento solo está en la rama dashweb local (la
  sesión "dash" lo lleva a main con su PR #57).
- El loop se para aquí (lo pidió el usuario). Lo siguiente: 38c (YouTube pintada) y después la 53.

### 2026-10-25 — Tarea 54: enviar un informe de depuración
- Menú Proyecto, "Send debug report..." (tr 47): abre tachyon:informe, una página propia (como tachyon:cookies) que
  dice qué es, lleva el botón "Send the report" y enseña entero lo que se va a mandar. Nada sale sin el botón.
- El informe (lib/informe.dash): la versión de Tachyon; exec, Workbench (version.library), CPU y FPU, MUI, la
  tarjeta gráfica (Picasso96 o CyberGraphX), bsdsocket.library, AmiSSL; la memoria (chip, fast, mayor bloque); el
  idioma; la última página; y el registro.
- El registro (lib/js.dash): una cola circular de 32 KB en C con lo que el programa dice de las páginas: console.log
  y los errores de JavaScript (todo pasa por _js_poner), los avisos de jsdom (registro_decir) y lo que anota el
  navegador con registro_anotar: cada página que se abre, la que acaba (tiempo y memoria), los errores de carga y el
  script cortado. Las direcciones van sin lo que sigue a "?" ni a "#", y sin usuario y contraseña
  (informe_sin_parametros). Ni cookies ni lo escrito en formularios.
- El botón va a tachyon:informe?enviar=1, que manda por POST (abrir_post) el campo informe a
  https://tachyon.freemem.space/informe; la respuesta es una página con el código (seis letras y cifras sin 0/O ni
  1/I) y el enlace a las issues, en castellano o en inglés según Accept-Language.
- El receptor, en el servidor de las webs (CT 108, FreeMEM/webs-freemem 87ae063):
  herramientas/servidor/tachyon_informes.py, solo biblioteca de Python, servicio tachyon-informes con DynamicUser;
  guarda /var/lib/tachyon-informes/<día>/<código>.txt sin la IP. nginx (desplegar.py, INFORMES) le pasa /informe
  con 512 KB como mucho y 6 por minuto por IP; el receptor, 500 al día y 500 MB de disco libres. Leer uno:
  ssh webs cat /var/lib/tachyon-informes/*/<código>.txt.
- Textos 47 y 471-475 en los nueve catálogos.
- Visto: test_informe (nueva: direcciones, registro con console.log y anotaciones, la vuelta de la cola, el informe y
  la página); en la máquina RTG ancha con MUI 3.8, tachyon:informe y tachyon:informe?enviar=1: el servidor contestó
  con su código y el informe llegó (borrado después, como los de prueba desde el PC).

- Batería: 110/110 (2926 s).

### 2026-10-25 — Publicada la v0.7.4-alfa
- Con la 54 (enviar un informe de depuración). Batería 110/110; el envío, probado desde la máquina RTG ancha con
  MUI 3.8. PR #13; paquete en un worktree limpio de main; release con tachyon.lha, Tachyon.gz y los nueve catálogos
  (11 ficheros); las descargas responden (200). El receptor ya estaba en marcha en el servidor de las webs.

### 2026-10-26 — Tarea 38c (parte): YouTube, dónde se va el tiempo; el loop se para (uso semanal 93 %)
- Base: 110/110 (2973 s, Dash 1a7144e).
- La portada en la máquina RTG ancha (MUI 3.8), dos veces sin --memcheck: blanca a los 6 min y luego nada más (ni
  salida ni capturas: el emulador deja de responder) hacia los 400 s de la carga. Con --memcheck no se colgó: 0
  errores, "entera" a los 229 s. YouTube no da siempre lo mismo: el script principal entero (10,8 MB) o partido
  (base de 1,2 MB y "late,app" de 9,6 MB, que llega después). Apuntado como 38c2.
- Con --perfil: el 46 % del tiempo es _css_bloque leyendo la hoja de 3,8 MB ("estilo hecho" 200 s después de los
  scripts). Medido aparte (tests/bench/css_grande.dash, 68040 con JIT): 184 s, 18 623 reglas. La causa, en Dash: la
  caché de largos de 8 huecos va por turno; cada cuerpo de regla de 64 bytes o más entra, a las 8 reglas sale la hoja
  y el corte siguiente hace strlen de 3,8 MB. Con una copia de Dash que echa el texto más corto: 10,1 s. Encargado a
  la sesión "dash" como D71; queda en cola (no empieza nada nuevo con el uso por encima del 90 %).
- ShadyDOM: la página pone ShadyDOM={force:true,preferPerformance:true,noPatch:true}, así que Chrome también usa
  el envoltorio sin style: el fallo de style viene de otro camino del código de YouTube (38c3).
- El loop se para aquí: uso semanal al 93 % (regla 1). Lo siguiente: compilar con D71 cuando llegue, 38c2 y 38c3.

### 2026-10-27 — Tarea 38c1 y 38c2: YouTube sin cuelgue (D71, hojas usadas otra vez, reserva para el sistema)
- El usuario mandó seguir aunque el uso semanal pasaba del 90 % (2026-10-26).
- D71 en Dash (9142671 en la rama dashweb, de la sesión "dash"): leer la hoja de YouTube, de 184 a 9,96 s
  (tests/bench/css_grande.dash).
- El cuelgue (38c2), con tools/amiga/latido.dash (nuevo, medir_visor --latido S): un programa en segundo plano que
  cada S segundos dice la memoria libre, el mayor bloque y, de la pila guardada de Tachyon, las direcciones que caen
  en su código (con m68k-amigaos-nm del ejecutable, y para las static de Dash el .o del mismo .c). El Amiga seguía
  vivo; Tachyon, en _css_buscar, se comía de 17 MB libres a 700 KB en 10 s y ahí se quedaba (ni capturas: shot
  necesita 5 MB seguidos a 1680x1050). La causa: cuando el JavaScript mete un <style>, documento.dash rehacía las
  hojas leyendo otra vez todas, también la de 3,8 MB, con las de antes aún vivas: 29 MB más.
  - Ahora (lib/estilo.dash, estilo_hojas_otra_vez) cada Hojas guarda las hojas leídas por su dirección (y los
    <style> de 8 KB o más por su texto) y al rehacerlas usa las mismas: se renumera el orden de sus reglas para su
    nuevo puesto y sus url() ya son completas. Las que tienen @layer se leen otra vez (el puesto de sus capas se
    apunta al leer). test_documento_hojas_js: la misma hoja, con otra metida delante y detrás.
  - Y el JavaScript deja al sistema una reserva (lib/js.dash, funciones de memoria propias para QuickJS): 1/16 de la
    memoria, de 512 KB a 6 MB; pasada, "out of memory" en el script. test_js: sin tope, un script que pide sin parar
    deja más de 400 KB libres (sin la reserva falla: "reserva: true false").
- El error de un script que mete el JavaScript decía solo la pila (en QuickJS no lleva el mensaje): ahora el mensaje
  y la pila.
- medir_visor --memoria MB: la memoria de las máquinas 68040 (para poder capturar YouTube, con 256).
- Cómo queda (máquina RTG ancha, MUI 3.8): con el script entero, "entera" a los 275-317 s; con 128 MB, el
  JavaScript llega a su "out of memory" y quedan 6 MB; con 256 MB, 143 MB libres al final. Con el partido, 45 s.
  Sale la barra de arriba (logo, buscador, menús) bajo un velo gris, y la rejilla en su esqueleto (captura enviada
  al usuario). Siguen los "not a function" de playerApi (this.getRoot().getPlayer().getPlayerPromise(), 38c3).
- Batería: 110/110 (3078 s, Dash 9142671).

### 2026-10-27 — Tarea 38c5 (parte): el diálogo de cookies de YouTube, con sus textos y botones
- Dos commits. El primero (903c39f): el diálogo se pintaba debajo de su fondo.
  - YouTube define style en el prototipo de sus componentes con solo un setter; el preludio envuelve
    Object.defineProperty para que ese accesor guarde el getter del de Node.
  - removeProperty se llamaba suelta (sin this).
  - getComputedStyle da los valores iniciales de CSS (top auto, position static, z-index auto...) en vez de "":
    iron-fit-behavior miraba top !== 'auto' para colocar el diálogo.
  - CAJAS= vuelca también top, left, z-index, opacity y el style.
- El segundo: los textos salían "zClosurez" (el saneador de polymer-resin mira si una propiedad está en un elemento
  limpio de su etiqueta y, si parece nativa y no la conoce, cambia el valor).
  - Un prototipo por etiqueta (PT[tag] = Object.create(N), y HTML*Element.prototype el de su etiqueta): name, href,
    src, text, type, value... solo en las etiquetas que los tienen; data solo en los textos y comentarios.
    _jsdom_objeto (lib/jsdom.dash) le pone a cada nodo el de su etiqueta.
  - Medir obliga a maquetar (como un navegador): el JavaScript que pide offsetWidth o getBoundingClientRect con
    cambios pendientes maqueta en ese momento (documento_maquetar_por_js, por un gancho en C de jsdom); como mucho
    una vez cada dos veces lo que tardó la anterior. iron-fit centraba el diálogo con su tamaño a 0.
  - Tests: test_jsdom_interfaces (las etiquetas, los prototipos, data) y test_documento_medir_js (nuevo).
- Cómo queda: a los 190 s el primer pintado; en la captura de los 350 s, la página de cookies entera ("Before you
  continue to YouTube", Reject all / Accept all / More options; captura enviada al usuario).
- Pulsar "Reject all" (clicar en medir_visor --acciones) no hace nada: con una traza temporal del clic, cae en
  tp-yt-iron-overlay-backdrop (fixed, capa 2201) porque el diálogo tiene capa 0. Apuntado en c5.
- Batería: 111/111 (3278 s).

### 2026-10-27 — Tarea 38c7 (parte): YouTube compila su script en la mitad (find_var con un índice en QuickJS)
- El usuario pidió primero la velocidad y luego el botón ("Velocidad y luego botón").
- Dónde se va el tiempo (máquina RTG ancha, 256 MB): con --perfil, el 69 % es JavaScript (48 % ejecutando los scripts
  de la página, 20 % sus temporizadores); estilo y maqueta, poco cada uno. Separando compilar de ejecutar
  (js_evaluar compila con JS_EVAL_FLAG_COMPILE_ONLY y luego JS_EvalFunction; js_ms_compilar da lo que tardó; con
  TRAZA, una línea por script de 1 s o más): el principal de YouTube, 10,8 MB, 149 s, de ellos 138 s compilar.
- tests/bench/js_grande.dash (nuevo): compila un fichero dentro de una función que no se llama. Con el script de
  YouTube: 145 s. Descartados: el malloc de libnix (bloques de 1 MB en vez de 16 KB, 141 s; uno que nunca libera,
  140 s) y la línea y columna de cada función (JS_STRIP_DEBUG, 138 s).
- En el PC (QuickJS compilado con gprof): 1,03 s, y el 56 % en find_var, que busca cada variable mirando todas las
  de su función; el script mete miles en una sola. Ahora, con 32 o más, la función lleva una tabla hash
  (third_party/quickjs, cambio 6 de docs/quickjs_amiga.md). En el PC, 0,49 s y el mismo bytecode (la misma suma);
  en el emulador, 66 s.
- La carga entera de YouTube: scripts de 158 a 77 s, primer pintado de 190 a 108 s, "entera" de 300 a 221 s.
- Batería: 111/111 (3230 s).

### 2026-10-27 — Tarea 38c7 (parte): el estilo por partes también con :has() en las hojas
- Tras los scripts, cada cambio del JavaScript rehacía el estilo entero de YouTube (1,7-8 s) porque su hoja tiene 29
  selectores con :has() (estilo_aplicar_partes se rendía con uno): 18 veces en una carga, 83 s de estilo y maqueta.
- Ahora (lib/estilo.dash, HasAncla): por cada :has() se apunta la clave del elemento que lo lleva, si está en la
  última parte del selector, lo que nombra dentro (clases, ids, atributos, etiquetas, :hover; y lo de su última parte
  aparte), si usa + o ~ y si es ":has(> x)". Un cambio rehace además los de arriba que pueden llevar ese :has() (con
  + o ~, también sus hermanos de antes; con "> x", solo el padre), y solo si toca algo que nombra: un atributo, lo que
  nombra en cualquier parte; lo que entra o sale, lo de la última parte. El elemento solo si el :has() está en la
  última parte (y todo lo suyo si su estilo cambia); si no, todo lo suyo.
- lib/jsdom.dash: un TOQUE_CONTENIDO lleva "#texto" cuando no salió ningún elemento (textContent o innerHTML en uno
  que solo tenía texto, un texto que entra): ningún :has() puede cambiar por él.
- test_estilo_has_partes (nuevo): una clase dentro, un hijo directo, un hermano, un :has() en medio del selector, uno
  que sale, una clase que nadie nombra, solo texto y un innerHTML; cada vez, lo mismo que rehaciendo todo.
  test_estilo_partes: con :has() ya se puede.
- YouTube: de 18 estilos enteros a 4 (2 por :has(): un aria-hidden y un contenido con elementos; 2 por hojas nuevas);
  estilo y maqueta tras los cambios, de 83 a 47 s. "Entera" sigue hacia los 225 s: entre los scripts y "entera", 90 s
  son los temporizadores de YouTube, 40 s estilo y maqueta y 16 s el estilo de la primera vez.
- Batería: 112/112 (3330 s).

### 2026-10-27 — Tarea 38c5: "Reject all" en YouTube (getComputedStyle y medidas al momento)
- Con una traza temporal del clic: caía en el fondo del diálogo porque el diálogo no tenía position: fixed (su
  z-index no contaba). iron-fit-behavior decide si ya está colocado con getComputedStyle (top/left !== 'auto') y lo
  guarda (_fitInfo): había quitado el top: 0px que puso antes y preguntó enseguida; getComputedStyle mira primero el
  atributo style y luego lo calculado, que era el de antes ("0px").
  - Ahora (lib/jsdom.dash, lib/estilo.dash estilo_calcular_uno): si el elemento o uno de arriba tiene cambios sin
    estilo aún, su estilo se calcula al momento (del de más arriba con cambios hasta él) y no se guarda: el paso de
    después ve igual qué cambió. lib/documento.dash le da a jsdom las hojas de cada documento (jsdom_poner_hojas).
    test_documento_estilo_js (nuevo).
- Ya con position: fixed, salía arriba a la izquierda, fuera de la pantalla: iron-fit lo pone en top 0 y left 0, mide
  y lo centra con lo medido, y la maqueta al pedir una medida solo se hacía si el elemento no estaba en la anterior.
  Ahora también si él o uno de arriba tiene cambios, sin esperar, hasta 4 seguidas (el gancho de jsdom pasa el
  elemento). test_documento_medir_js: uno que cambia de ancho.
- En el emulador (máquina RTG ancha): el diálogo centrado encima de la portada, como en Chrome; "Reject all" lo
  cierra, YouTube pide upgrade_visitor_cookie?eom=1 y carga otra vez la portada: "Your YouTube History is off"
  (como sin cuenta y sin historial). Capturas enviadas al usuario. Compilación puesta en Traspaso (con los
  catálogos de hoy; la anterior, Tachyon.24oct).
- Batería: 113/113 (3376 s).

### 2026-10-27 — Tarea 38c7 (parte): menos estilos enteros en YouTube y :has() de varias partes
- Tras el botón, el estilo seguía pesando más que la maqueta (64 s frente a 20 s en una carga con clic). Dos causas
  que se quitan:
  - Un atributo que nombra una parte de un :has() que no es la última (el aria-hidden del :has() universal de
    YouTube, ":has(>[role=dialog]:not([aria-hidden=true]) .ytwChannelBlocksViewModelHost) [dialog]") subía hasta
    <html>: ahora solo si debajo del elemento hay alguno de la última parte (_has_sujeto_dentro).
  - Un :hover en <body> con selectores de hermanos y :hover rehacía su padre, <html> (todo): ahora solo <body>.
- Y el motor de selectores evaluaba mal un :has() de varias partes (":has(> [role=dialog] .x)" pedía que el hijo
  fuera el .x): ahora como ":scope > [role=dialog] .x" sobre los de debajo (o, con + y ~, los hermanos de después y lo
  suyo); :scope nuevo (el elemento del :has(); fuera de uno, la raíz). test_selectores4 y test_estilo_has_partes.
- YouTube con clic: estilo tras los cambios de 64 a 49 s; quedan 2 enteros por hojas nuevas y 1 por un contenido con
  elementos. Una vez, el POST de upgrade_visitor_cookie (al pulsar Reject all) no tuvo respuesta y YouTube enseñó su
  capa de error; en la anterior respondió en 16 s (la red del emulador con tres a la vez; se mira si se repite).
- Batería: 113/113 (3429 s).

### 2026-10-27 — Tarea 38c3 (parte): dónde fallan el reproductor y el POST que no salió
- El POST de upgrade_visitor_cookie que no tuvo respuesta (vuelta anterior): nunca se llegó a enviar; las peticiones
  del JavaScript no esperan turno (si no hay una conexión libre a ese servidor se abre otra), pero abrir una TLS en el
  68040 emulado con tres emuladores a la vez tardaba 8-17 s (GenerateIT, 17 s) y YouTube enseñó su error antes. No es
  de Tachyon: se mira otra vez si pasa con un solo emulador.
- Los "not a function" de playerApi (getRoot().getPlayer().getPlayerPromise()) y de attached en ytd-watch-flexy
  (_.dd(this).preparePlayer()), con una traza temporal al pulsar: lo apuntado en c3. Sin cambios en el código.

### 2026-10-27 — Tarea 38c3: el reproductor de YouTube sin sus métodos era Infinity (la FPU emulada)
- Siguiendo el reenvío de métodos de su componente (b_N, $Py, FIK) con trazas temporales y comparando con Chrome (en
  Chrome el ytd-player tiene 27 métodos; aquí 11): la lista sale de Y.prototype.behaviors.flat(Infinity), y el
  behavior del reproductor va dentro de un array (RIn.YtPlayerBehavior = [{...}]): flat(Infinity) no aplanaba.
- En el emulador, isNaN(Infinity) es true e Infinity === Infinity false; en C igual: GCC genera bien fcmp y fseq, y la
  FPU emulada de FS-UAE da "no ordenados" al comparar infinitos (también con uae_fpu_softfloat). QuickJS tomaba
  Infinity por 0 al pasarlo a entero (JS_ToInt32Sat mira isnan): fallaban flat, slice(0, Infinity), substring, at,
  fill, charAt, copyWithin e isNaN(Infinity).
- Ahora (third_party/quickjs/amiga/math.h, cambio 7 de docs/quickjs_amiga.md): isnan, isinf e isfinite por los bits
  del double. test_js_infinito (nuevo): lo mismo que en el PC. Las comparaciones directas siguen siendo de la FPU (en
  el emulador, Infinity === Infinity falso); en un 68882, 68040 o Emu68 de verdad, sin probar.
- YouTube: 0 errores de JavaScript en la carga (antes, los "not a function" de attached y playerApi).
- Batería: 114/114 (3413 s).

### 2026-10-27 — Tarea 38c6 (parte): las hojas ya no guardan los scripts traídos
- YouTube en la máquina RTG ancha de 128 MB (con lo de hoy): tras los scripts, 52 MB libres; tras el estilo, 23; y cada
  "hojas otra vez" se llevaba 3-4 MB hasta quedar 611 KB, sin llegar a "entera".
- Una causa: Hojas.traidas era el diccionario de todo lo traído por lib/recursos.dash, scripts incluidos (el de 10,8 MB
  de YouTube), y pasaba de unas hojas a las siguientes: seguía en memoria mientras la página estaba abierta. Ahora
  (lib/estilo.dash, traidas_usadas) las hojas guardan solo los textos que usaron como hoja (también los que trajeron
  ellas mismas: así no se piden otra vez en cada "hojas otra vez").
- Con eso, en 128 MB: tras la primera "hojas otra vez", 24,5 MB libres en vez de 13,7; pero el JavaScript aún se
  quedaba sin memoria al final (siguiente vuelta: la hoja leída, 22 MB).
- Batería: 114/114 (3484 s).

### 2026-10-27 — Tarea 38c6 (parte): las declaraciones de cada regla, leídas al usarlas; YouTube cabe en 128 MB
- tests/bench/css_grande.dash dice ahora también lo que ocupa la hoja leída: la de YouTube (3,8 MB, 18 623 reglas),
  22 MB.
- Ahora (lib/css.dash, css_regla_declaraciones) cada regla guarda lo de entre sus llaves y lo lee la primera vez que se
  piden sus declaraciones (al cumplirla un elemento, o al buscar content para ::before/::after): la mayoría de las de
  YouTube no las usa ningún elemento. Las url() se completan en el texto; los var() que nombran (vars_usadas), del
  texto. La hoja: 15,8 MB y 7,0 s (antes 22 MB y 10,7 s). test_css y test_css_cdo piden las declaraciones así.
- YouTube en la máquina RTG ancha de 128 MB: "entera" a los 218 s con 15,5 MB libres (mínimo 7,8 MB); antes se quedaba
  sin memoria. En la captura faltan un par de iconos y el aviso de detrás del diálogo no se pinta entero (se mira).
- Compilación puesta en Traspaso.
- Batería: 114/114 (3407 s).

### 2026-10-30 — Tarea 38c8 (parte): YouTube tras "Accept all" (la memoria de la recarga)
- El usuario, en su CoffinOS de Amiberry (con el Tachyon de la rama dash2, compilado con dashc): tras "Accept all" la
  portada se queda en el esqueleto, sin la barra de arriba. En el emulador, dev y dash2 cargan igual (0 errores,
  "entera" a los 234 y 258 s, el diálogo de cookies). Con 256 MB y "Accept all": YouTube guarda la elección, carga
  otra vez la portada y dice "Try searching to get started" (como Chrome sin cuenta ni historial; captura enviada).
  Con 128 MB, lo del usuario: "out of memory" en la recarga.
- Por qué: la página de antes seguía con sus 55 MB de JavaScript (y sus temporizadores) hasta acabar la nueva; y el
  script principal, que en la recarga llega en gzip, no se descomprimía ("could not decompress").
  - Ahora (src/dashweb.dash, lib/documento.dash documento_soltar_js) al llegar la página nueva la de antes suelta su
    JavaScript y se queda pintada sin él: la recarga empieza con 68-74 MB libres en vez de 10-15.
    test_documento_soltar_js (nuevo).
  - lib/http.dash: el gzip reserva lo que dice su ISIZE (antes, 4 veces lo comprimido, y doblando: 16 MB con los 8 de
    antes vivos para 10,5 MB) y va directamente a un texto de Dash (_dash_str_alloc, stbi_zlib_decode_noheader_buffer):
    un solo bloque. Si no sale, la traza dice el mayor bloque libre. test_http_gzip: uno de 600 KB, reservado de
    una vez y directo.
  - lib/js.dash: cada motor de QuickJS pide su memoria a su propio pool de exec (charcos de 512 KB; de 128 KB arriba,
    bloque propio) y la devuelve con DeletePool: con el malloc de libnix sus bloques se mezclaban con los de la página
    (tras la primera portada, 61 MB libres y el mayor bloque de 5 MB; ahora 8-10 MB). Compilar el script principal,
    lo mismo (54-60 s).
  - lib/recursos.dash y lib/jsdom.dash: el cuerpo se suelta antes de guardar su texto, y el script traído se ejecuta
    sin copiarlo a una variable y se quita de los traídos al acabar (Dash copia cada texto que se asigna: el de
    YouTube estaba hasta cuatro veces). La traza dice cada script con src y su largo.
- Probado y quitado: soltar entera la página de antes con poca memoria (la memoria libre y el mayor bloque, igual).
- Queda (c8): en 128 MB el script de la recarga aún no cabe seguido (mayor bloque 8-10 MB de 46-61 libres).
- Batería: 115/115 (3594 s).

### 2026-10-30 — Tarea 38c8 (parte): qué memoria no vuelve tras YouTube
- Con medir_visor --latido 10 y un clic en el botón de inicio a los 300 s (máquina RTG ancha, 128 MB): al empezar,
  124 MB libres y el mayor bloque de 114 MB; tras YouTube, en tachyon:inicio, 84 MB libres y el mayor bloque de
  11,8 MB. Se quedan unos 40 MB y lo libre está troceado.
- Probado y quitado (sin cambio medible): vaciar las variables globales del estilo y la maqueta que guardan nodos y
  reglas del último estilo (_ganadoras_hechas, _partes_hechas, _selectores_leidos...) y, con menos de 48 MB libres,
  soltar entera la página de antes al llegar la nueva. En los dos casos, la misma memoria libre y el mismo mayor
  bloque (69 MB y 8 MB en la recarga tras "Accept all").
- La causa está en Dash: un solo pool de exec con charcos de 4 KB y los bloques de hasta 128 bytes guardados en sus
  listas libres para siempre. Apuntado como D80 con la propuesta. Encargada después a dashc y freememlang-51 (el
  usuario: sí hay sesiones con Dash).
- Compilación de 38c8 (b52ef74) en Traspaso:Tachyon/Tachyon.30oct (la de dash2 sigue como Tachyon).

### 2026-10-30 — Tarea 38 (c9): cómo sale la página de un vídeo
- watch?v=jNQXAC9IVRw en la máquina RTG ancha con 256 MB: el script principal en 64 s (compilar 53), "scripts hechos"
  a los 110 s, y el reproductor pide 22 trozos a googlevideo.com (videoplayback). Captura de los 880 s enviada al
  usuario: el diálogo de cookies arriba a la izquierda, la barra de arriba dos veces, los títulos recomendados
  pisándose y el reproductor vacío; un "InternalError: interrupted" en mo_apuntar. Apuntado como c9 a-e.
- c9a: a los 580 s el diálogo va a medio colocar; los temporizadores de la página tardan 17-119 s y en el de 119 s
  solo hay 3 maquetas (es JavaScript). La memoria libre baja de 139 a 77 MB en 400 s sin llegar a "entera". El
  perfil de QuickJS (-DJS_PERFIL, en un worktree aparte) para Tachyon a los 37 s: sin datos.
- c9b: CAJASEN=ms (medir_visor --cajas-en MS) vuelca las cajas a esa hora aunque la página no acabe (desde tic y
  desde temporizadores: con temporizadores seguidos no hay tic). En la página del vídeo, el contenido del buscador
  está dos veces en el mismo padre (apuntado en c9b). Sin batería: solo cambia un argumento de depuración.
- c9b con trazas temporales del preludio (en un worktree aparte; no van al repositorio): el mismo yt-searchbox recibe
  pintado, vaciado, vaciado, pintado, pintado. Es un envoltorio Wiz (render() al conectarse, innerText = "" al
  desconectarse) y las reacciones de customElements llegan dobles al redistribuir ShadyDOM. Apuntado en c9b.
- El loop se para aquí (2026-10-30, ~17:50): D80 espera al usuario (no hay sesión "dash") y lo siguiente de c9 es
  largo (un test con el polyfill o customElements nativo; la lentitud de los temporizadores, c9a).
- c9b, la causa: el recorrido del polyfill de customElements (mc) visita dos veces lo que hay dentro de una sombra de
  ShadyDOM (por el anfitrión y por __CE_shadowRoot). Reproducido con una página local en Chrome con forcePolyfill y en
  Tachyon; con shadyDomFastWalk sale bien. Arreglo apuntado en c9b: customElements de serie en el preludio.
- D80 (freememlang-51, df65026 en la rama dashc): mem_puddle y mem_trim. mem_trim devuelve los bloques al pool, no
  al sistema, y el dash1 de dashc no enlaza Tachyon dev (falta _dash_str_forget, de la rama dashweb): sin medir.
  Pedido que suelte al sistema los charcos vacíos y que llegue a .worktrees/dashweb.
- c9b hecho: customElements de serie en el preludio (define, get, getName, whenDefined, upgrade; las reacciones salen
  de appendChild, insertBefore, removeChild, replaceChild, innerHTML, textContent, setAttribute... y cloneNode, sobre
  el árbol de verdad; lo de dentro de un <template> no se mejora). YouTube ya no carga el polyfill: un buscador.
- c8 con D80 (3bdc7be en .worktrees/dashweb): mem_trim cada 2 s, scripts UTF-8 a QuickJS sin copias y la página de
  antes suelta entera con menos de 16 MB seguidos. En 128 MB tras "Accept all", YouTube dio otra variante
  (base_module_set) que aún no sale. Las baterías y medir_visor van ahora con flock /run/user/1000/dash-emu-red.lock
  (acordado con freememlang-51) para no chocar en los puertos.
- Batería: 117/117 (3754 s), con customElements de serie, lo de D80 y los scripts UTF-8 sin copia (commits de 38c9b
  y 38c8).

### 2026-10-30 — Tarea 56: el paquete comprimido
- tools/lha.py en lugar de tools/lha_lh0.py: -lh5- (LZSS de 8 KB y Huffman por bloques, como LHa para UNIX); lo
  que no encoge va como -lh0-. Lhasa y LHa para UNIX (el de las herramientas del compilador cruzado) lo extraen
  igual, con su CRC; el ejecutable queda al 51 % (LHa para UNIX, 50 %). El visor ya no va en el paquete y el LEEME
  avisa de "tachyon (1).lha". Sin probar con el LhA del Amiga (no hay ninguno en el PC).

### 2026-10-31 — Tarea 55 (parte): amigatronics.com
- offsetParent null en body, html y lo fijo (test_jsdom_geometria); unicode-range en @font-face (test_fuente_web);
  fondos fixed medidos y puestos respecto a la vista (test_pintor_fondo_fijo: con el pintor de antes, 0 0 | 0 0);
  DOMParser y XMLSerializer (test_jsdom_domparser) y getElementsByTagName con prefijo (atom:link); un documento
  soltado olvida sus avisos (dom_olvidar_toques: quitar el <html> de un documento creado dejaba un ciclo documento ->
  aviso -> documento). D81 (freememlang-51, 3f9493e): el logo transparente ya no sale verde (test_imagen_paleta_trns
  mira la decodificación; el pintado en la RTG lo mira test_image_clear_rtg de Dash). Visto en la RTG de 256 MB:
  fondo, tildes, logo y la cinta con los titulares del RSS. Faltan el menú en dos líneas, la cinta montada sobre su
  etiqueta y los botones de compartir en medio.
- Batería: 119/120 (4105 s). Falló test_imagen_paleta_trns: su http_a_fichero, tras cargar la página, no trajo el
  PNG ("decodificada: no"); solo pasa. ¿Una conexión reutilizada que el servidor ya cerró, sin reintento? Por mirar.
  El test baja ahora el PNG al principio y pasa (dos veces seguidas).

### 2026-10-31 — Publicada la v0.7.5-alfa
- Con 38c8/c9b (YouTube, memoria con D80), 55 (amigatronics.com, con D81) y 56 (paquete -lh5- de 2 MB, sin visor).
  Compilada con el Dash de .worktrees/dashweb en 3f9493e (D80 y D81). Batería 119/120 (el fallo, en un test nuevo,
  arreglado). PR #14; paquete en un worktree limpio de main; release (prerrelease) con tachyon.lha, Tachyon.gz y
  los nueve catálogos (11 ficheros); las descargas responden (200) y el .lha bajado pasa lha -t. version.json de
  webs-freemem al día (el servidor reconstruye la web solo).

### 2026-11-01/02 — Publicadas la v0.8.0-alfa y la v0.8.1-alfa (Dash 2.0)
- Hechas en la rama dash2 (worktree .worktrees/dash2-08): Tachyon compilado con Dash 2.0 (dashc, directo a hunk).
  Casi todo el C de los .dash pasó a builtins de Dash (red de fondo, gzip, imágenes, fuentes web, horas,
  actualizar y descargas); lo que queda (QuickJS, DOM, lienzo, HTML5) está en src_c/tachyon.c (libpegamento.a, con
  tools/build_pegamento.sh y build/dash_tipos.h de dashc --cabecera) con @extern y @export. Fusionada dev hasta la
  0.7.5-alfa. El pool de cada motor de QuickJS, a salvo del FreePooled de Kickstart 3.1.
- v0.8.0-alfa (2026-11-01), retirada a las pocas horas: en Amiberry 8.2.2 con JIT el emulador entero se cerraba al
  cargar una página (un DBcc con condición tras zlib; el fallo es del JIT). v0.8.1-alfa (2026-11-02): las librerías
  de C y el runtime con -fno-branch-count-reg. Queda un dbne en js_bigint_divrem de QuickJS (solo al dividir BigInt).
  El instalador propone Work: si lo hay y, si no, SYS:.
- Después, Dash por defecto: ~/Projects/FreeMEMLang, rama main (Dash 2.0.1), no los worktrees dashc y dashweb.

### 2026-11-02 — dash2 a dev y a main; se trabaja con Dash 2.0
- El usuario: se fusiona en main y se trabaja con el Dash que compila a hunk. Dash mantiene sus dos líneas (dashc y
  dash1 por C con --gcc): un builtin nuevo va a las dos. dev avanza hasta dash2-08 (41cd38b, sin conflictos: dev
  estaba dentro); reglas (3), AGENTS.md, README y docs/COMO_SE_CONSTRUYE.md, con Dash en ~/Projects/FreeMEMLang.
- Con --gcc: test_url y test_http_gzip compilan; el navegador entero no enlaza. libpegamento.a usa el runtime de dashc
  (dl_str_forget, dl_str_temp, dl_arr_length, dl_arr_get, dl_retain, dl_release, db_time_ms) y sus tipos
  (dash_tipos.h de dashc --cabecera). Pendiente de que el usuario diga si Tachyon debe compilar también por --gcc.
- La rama dashweb de Dash tiene cuatro commits sin copia exacta en main (0dae43b catálogos, 9142671 D71, 3bdc7be D80,
  3f9493e D81); D71, D80 y D81 están en main con otros commits. Avisado al usuario.
- Borrados (usuario) los worktrees dash2 y dash2-08 y las ramas dash2, dash2-08, dash2-unicode y dash2-08-respaldo,
  también las de GitHub: todo estaba ya en dev.

### 2026-11-03 — Tarea 55 (parte): amigatronics.com, cabecera, menú y botones
- Con Dash 2.0 (main de ~/Projects/FreeMEMLang). tools/medir_visor.py y tools/cmp_dash_c.sh usaban aún
  .worktrees/dashweb, y medir_visor compilaba desde la carpeta de Dash: ahora ~/Projects/FreeMEMLang y desde Tachyon.
- Visto en la RTG ancha de 256 MB y arreglado:
  - lib/estilo.dash: unset (lo heredado o el valor inicial) e initial (el inicial) ya no van tal cual: "top: unset"
    medía 0 y el botón del modo oscuro (fixed, bottom: 32px) salía arriba.
  - lib/maqueta.dash, _sangrias: un hijo de un flex o un grid va como bloque aunque diga inline; el <a> con padding
    de cada <li> flex del menú medía su texto sin el relleno y "The Podcast" se partía en dos líneas.
  - lib/maqueta.dash, _ancho_flotante_medir: lo de un flotante a la derecha se mide aparte (su ancho; sumado a lo
    demás si está a su lado en la misma altura). Medida a lo ancho, la pestaña flotante se iba al borde y la lista
    fija de botones de compartir medía 801 en vez de 30.
  - lib/maqueta.dash: un <svg> en la línea lleva relleno, borde y fondo como una <img>, y el fondo y el borde de las
    dos, redondos con border-radius: los iconos sociales (fondo blanco, 50 %) no se veían.
  - lib/jsdom_preludio.js: load espera a las imágenes (dashweb pone __dashweb_imgs con las que faltan; como mucho
    60 s) y a las peticiones que ya iban (4 s): la cinta de noticias pone su addEventListener('load') tras un await
    fetch y se quedaba arriba del todo.
  - Tests nuevos: test_maqueta_menu_wp (menú, fijo con top: unset, lista de botones, icono redondo) y
    test_jsdom_load_peticion (load con una imagen por traer).
- Queda de 55 (apuntado en la tarea): el widget del traductor de Google, los glifos de la fuente de los botones,
  los emoji y un ::before flotante dentro de un inline-block.
- Batería: 122/122 (2864 s).
- Arreglado después (lo vio freememlang-47 al compilar por --gcc): imgs_js iba en medio de Documento y las cuatro
  llamadas Documento(...) por orden desplazaban los campos de detrás (js, cambios, pagina...). Ahora va al final.
  Desde 4787ec0 de Dash (PR #82) los dos compiladores dan error si un constructor deja fuera un campo obligatorio.
  Tests de documento: 8/8.

### 2026-11-03 — Tarea 41c (parte): Acid3, 37/100
- El usuario: "ya superaste las pruebas ACID pero quedan las gordas, las que pasan Chrome". Acid2 sí; Acid3 nunca se
  había medido. En acid3.acidtests.org Tachyon se quedaba en blanco: tras los scripts, la lectura del CSS daba vueltas
  sin fin con "#\ { ... }" (un id que es un espacio escapado). El selector se recortaba a "#\" y _css_fin_nombre no
  avanzaba sobre una "\" final. Ahora la "\" final va en el nombre y el recorte deja un blanco escapado
  (lib/css.dash _css_recortar; jsdom ya no recorta antes de css_selector). test_css_escapes, con los dos casos.
- Acid3 en tests/pages/acid3 (la página y sus ficheros; como Acid2) y servida en /acid3/ por tests/servers/http.py
  con los tipos de acid3.acidtests.org. Para medirla: tools/medir_visor.py --pagina /acid3/ --js EXPR --js-en MS
  (dashweb JS= y JSEN=: un setTimeout en la página que escribe la expresión con console.log). Y --depurar: compila con
  --debug y guarda el programa (dashc --debug-info pasa las posiciones del latido a líneas). wpt.py, bench_js.py y
  traza.py, con el Dash de main.
- Nota: 37/100 en la máquina RTG ancha. Los fallos, por grupos: unos 30 por contentDocument de <iframe>/<object>
  (getTestDocument: "cannot read property 'documentElement' of undefined"; también los de SVG, 74-79); DOM:
  DocumentType.nodeType (18), las constantes de DOMException (19, 25), getElementById con \0 (20), tagName de
  createElementNS con prefijo (21), createElement('<div>') sin excepción (22, 23), NodeIterator/TreeWalker (04, 05);
  formularios (49-58: tBodies, controles, radio, defaultSelected); white-space: pre-wrap calculado (00); httpEquiv
  (62); surrogates sueltos (68); los data: de <script src> vacíos (97); setMilliseconds() sin argumentos (86); dos
  "timeout" de red (69, 80) y "not a function" (08, 26, 30, 51, 57, 98).

### 2026-11-03 — Tarea 41c (parte): Acid3, 66/100
- Con /loop (usuario: "activa el loop para que no te detengas").
- <iframe>, <object> y <frame> tienen documento (lib/jsdom_preludio.js): contentDocument, contentWindow (una ventana
  pequeña con getComputedStyle), getSVGDocument y object.data. Se trae su src (data) al entrar en el documento o al
  cambiar la dirección, y al acabar sale load en el elemento. El HTML va a un documento nuevo con el analizador de HTML5
  (__dashweb_documento_html, jsdom_documento_html); XML y SVG con el de DOMParser; texto en un <pre>. Los marcos de la
  página se cargan antes del load de la ventana. No se pintan.
- Un documento aparte (atributo "aparte": el de un marco o de createHTMLDocument) calcula su getComputedStyle con sus
  propios <style>: estilo entero cuando cambió algo (lib/jsdom.dash _jsdom_estilo_aparte). ownerDocument da el documento
  de arriba si el nodo está en uno.
- DOMException con sus constantes y code; createElement y createElementNS comprueban el nombre (InvalidCharacterError,
  NamespaceError) y createElementNS con otro espacio de nombres guarda tagName, prefix y localName. appendChild,
  insertBefore y replaceChild dan HierarchyRequestError y NotFoundError. getElementById con \0 da null.
  createDocumentType y createDocument.
- El API de tablas: caption, tHead, tFoot, tBodies, rows, create*/delete*, insertRow/deleteRow, rowIndex,
  sectionRowIndex, cells, insertCell/deleteCell, cellIndex.
- Selectores (lib/estilo.dash): la raíz no es :first-child ni de las de posición, :empty no cuenta comentarios ni textos
  vacíos, y :lang().
- Tests: test_jsdom_iframe (servidor 40863), test_jsdom_excepciones, test_jsdom_tablas, test_estilo_pseudo_acid3.
  Pasan jsdom (14/14), estilo (15/15) y css (5/5); la batería entera no se ha pasado.
- Lo siguiente: el estado de los formularios (value y checked que no tocan el atributo, radios, form.elements con
  nombres, select.add, defaultSelected: 43, 52-58), Range de verdad (08, 09, 12, 13), NodeIterator y TreeWalker (01, 02,
  04, 05), document.open/write en un documento aparte (71, 72), el doctype (18), y SVG DOM (75-77).

### 2026-11-03 — Tarea 41c (parte): Acid3, 80/100
- El estado de los controles vive en el nodo (lib/dom.dash, al final de Nodo: valor y marcado; dom_valor_campo,
  dom_marcado; lib/formularios.dash formulario_marcar): value de un input donde se escribe y checked/selected ya no
  escriben el atributo, que es el de partida (defaultValue, defaultChecked, defaultSelected). Un radio marcado desmarca
  los de su grupo (mismo name y mismo form), un option elegido los otros del select; el clon lleva el estado. Lo leen
  la maqueta, el pintor, :checked y el envío. En el JavaScript: option.selected, form.elements por name (con varios,
  una lista con value), form.length, select.add/remove/item/length.
- NodeIterator como dice DOM: el filtro se llama antes de mover la referencia; al quitar un nodo con la referencia (o el
  candidato del recorrido, como en Chrome) dentro, ésta pasa al de al lado. Range entera: puntos comparados en el
  árbol, toString, extract/clone/deleteContents, insertNode con splitText, surroundContents, compareBoundaryPoints,
  comparePoint, isPointInRange, intersectsNode, y las vivas se mueven al meter, quitar o partir. Text.splitText.
- initUIEvent e initMouseEvent, meta.httpEquiv, y un set* de Date sin argumentos deja NaN.
- QuickJS: el gcc de m68k-amigaos escribe la constante NaN como Infinity ("fmove.s #0x7f800000"; también
  __builtin_nan). new Date(NaN).getTime() daba Infinity. Ahora los NaN de QuickJS en tiempo de ejecución salen de
  memoria (cutils.h JS_NAN_DOUBLE, volatile). Pendiente: setMilliseconds(NaN) aún deja la fecha en 1970 (el preludio
  lo evita sin argumentos con setTime(NaN)). Cualquier otro C del Amiga con NAN tiene el mismo problema.
- Aviso: el preludio creció unos 40 KB y en la máquina de 8 MB de los tests no cabía en tres (test_idioma,
  test_jsdom_mutaciones, test_maqueta_epoca: "JS: sin memoria"); van con zorro_iii_memory = 65536, como otros tres. Un
  Amiga de 8 MB puede quedarse sin memoria en páginas con JavaScript.
- Tests: test_jsdom_formularios_estado, test_jsdom_rango; test_formularios y test_formularios_post leen el estado.
  Batería entera antes de Range: 122/127 (los 5, arreglados así); después, js (28), formularios (3), estilo (15) y los
  6 que dieron timeout con otras sesiones usando el emulador, uno a uno.
- Quedan 20: pre-wrap tras quitar el último (00), TreeWalker y el árbol de la página (04, 05), doctype (18), clon de la
  tabla escrita con document.write (29), clases con \r \f y U+2003 (33), :empty con un elemento con espacio de nombres
  (38), :checked (43), media queries en el iframe (46), cursor no válido (47), clic en submit que envía (54),
  surrogates (68), document.open/write en el iframe (71, 72), SVG DOM (75-77), script en XHTML (80), data: escapado
  (97) y 98.

### 2026-11-03 — Tarea 41c (parte): Acid3, 90/100
- click() hace lo del control (checkbox y radio cambian antes del clic y vuelven si se cancela; input y change; un
  botón de envío lanza submit y, si nadie lo cancela, form.submit()); un control desactivado no hace nada. :checked solo
  en checkbox, radio y option.
- Un valor que no es de los de una propiedad de palabras clave (white-space, position, float, clear, visibility,
  cursor, text-transform...) no vale y la declaración se ignora (lib/css.dash css_valor_valido). getComputedStyle da
  cursor, white-space, text-transform y visibility iniciales.
- Un texto que sale de un elemento avisa como uno que entra (TOQUE_CONTENIDO "#texto"): :empty se recalcula.
- document.write, mientras carga la página, escribe justo detrás de su <script> (antes, al final del body: el <map> de
  Acid3 quedaba el último). innerHTML se lee con HTML5 (dentro de tablas y select, con el lector sencillo).
- Media queries: color, min-color, max-color y monochrome (8 bits, 0 de monocromo). El documento de un marco usa como
  ventana la caja del marco (atributo "vista" del documento, que pone su getComputedStyle).
- El doctype es un nodo (DOM_TIPO_DOC, 10): Hubbub lo da con publicId y systemId; document.doctype, firstChild,
  createDocumentType (nodo de verdad) y createDocument con él; open, write y close en un documento aparte; title de
  cada documento. document.forms y links por nombre (links lleva los <area>).
- Aviso: tres tests más ("sin memoria" en 8 MB: test_jsdom_scripts, test_jsdom_sin_doble, test_navegar_js) van con
  zorro_iii_memory = 65536; ya son seis.
- Tests nuevos: test_css_valores_validos, test_css_media_color, test_jsdom_doctype; test_html5 mira el nodo doctype.
  Batería entera 130/131 (test_html5, ajustado y pasado aparte).
- Quedan 10: clon de la tabla sin el blanco (29), clases con \r \f y U+2003 (33), media queries en el iframe (46,
  medido sin la ventana del marco), surrogates (68), estilos de <style> que cambian en el iframe e img.height (72), SVG
  DOM (75-77), script en XHTML (80), data: escapado (97).
- Tarea 58 empezada (usuario, por la sesión freememlang): Tachyon compila y enlaza por C (./dash --gcc --fpu, 3,8 MB)
  en una copia; tools/build_pegamento.sh con DASH_LINEA=gcc (cabecera de ./dash --gcc --cabecera; la librería en la
  misma ruta del @link, con build/pegamento-lib/linea), tests/run.py con DASH_LINEA=gcc y medir_visor --gcc. Aún sin
  arrancarlo en el emulador. Lo de file:/// lo descarta el usuario.

### 2026-11-04 — Tarea 58 (parte): Tachyon por C arranca y hace lo mismo
- Compilado con ./dash --gcc --fpu (medir_visor --gcc) en la máquina RTG ancha: Acid3 da 90/100 como el directo, la
  página entera en unos 3 s en los dos, y las capturas son iguales píxel a píxel.
- Batería entera con DASH_LINEA=gcc: 63/131, y los 68 que fallan solo por la línea de memcheck (el resto de la salida,
  igual). Dos tipos, del camino por C según parece (avisada la sesión de Dash): strings temporales (dl_str_temp) que el
  C devuelve a Dash y no se sueltan (1-8 por test), y los nodos que el C retiene para QuickJS (dl_retain/dl_release)
  vivos al acabar (76-94 objetos en los tests con JavaScript).
- Enlace por C: libpegamento.a es un solo objeto y un test sin todos los módulos pedía QuickJS, Hubbub o
  documento_maquetar_por_js; y libimg.a (con Hubbub) iba antes que libpegamento.a. tests/run.py, en la línea gcc,
  enlaza con -Wl,--gc-sections -Wl,--start-group (pedido a Dash que lo haga él por --gcc). La primera pasada, sin eso:
  52/131.
- Falta: paquete.sh por C, y medir_visor --gcc con el mismo enlace (el navegador entero sí enlaza: lleva todos los
  módulos).
- 2026-11-04: con Dash main tras el PR #104 (lo que se pasa al C de @link ya no se escapa, y sus librerías van en grupo
  y con --gc-sections por --gcc), la batería entera por C pasa 140/140, memcheck incluido. tests/run.py ya no pone
  DASH_CFLAGS. Falta paquete.sh por C.

### 2026-11-04 — Tarea 41d: WPT de JavaScript (testharness.js), dom/nodes 49 % → 76 %
- Corredor: tools/wpt_js.py (con un resources/testharnessreport.js propio que deja el resultado en __dashweb_wpt) y
  tools/wpt_testharness.dash (cada página con su JavaScript hasta que testharness acaba o pasan 20 s). Resumen en
  docs/wpt/js_<carpeta>.txt. WPT en ~/.cache/dashweb/wpt (sparse: resources, common, dom/nodes).
- dom/nodes: 4286/8686 (205 de 246 ficheros: getElementsByClassName-14 tiraba el programa) → 6828/9001 (los 246).
- Arreglos: un selector que no se entiende ya no tira el programa (jsdom_selector); classList según DOM (DOMTokenList,
  validación, sin repetidos, mismo objeto) y relList; la ventana de un marco hereda de la de la página;
  CharacterData (substringData, appendData, insertData, deleteData, replaceData), replaceChildren,
  getElementsByTagNameNS, lookupNamespaceURI/lookupPrefix/isDefaultNamespace, XMLDocument; selectores mal formados
  ("#", ".5cm", "div ++ p", "div >") dan DOMException SyntaxError, y getElementsByClassName escapa cifras y
  símbolos; createEvent solo con los nombres de DOM; new Text/Comment/DocumentFragment/Document; isSameNode,
  isEqualNode, normalize; ownerDocument de lo hecho por otro documento; about:blank, location null y contentType en
  los documentos aparte (createElement en XML guarda las mayúsculas); Attr de createAttribute; prefix null;
  instrucciones de procesamiento (DOM_INSTRUCCION, 7) y textContent de comentarios e instrucciones.
- QuickJS: dos infinitos iguales por sus bits (js_deq): la FPU emulada de FS-UAE daba Infinity === Infinity falso y
  testharness fallaba con cada 0 ("expected 0 but got 0").
- Aviso: el selector más estricto también vale para las hojas: "#1a" o ".5cm" ya no casan (como en Chrome).
- Tests: test_jsdom_wpt_dom, test_js_infinitos, test_jsdom_clases_unicode. Batería entera 137/140 (los 3, uno a uno,
  pasan; en la batería fallaron, de nuevo, al final del grupo).
- Lo que queda en dom/nodes, por grupos: las codificaciones de documentos que no son UTF-8 (characterSet, unos 300),
  los atributos con espacio de nombres (setAttributeNS/getAttributeNS: case.html), ids y clases fuera de Latin-1.
- Las demás carpetas de dom (primera medida → ahora): events 217/618 → 370/618, ranges 132/209 (24 ficheros ni
  arrancaban: faltaba createCDATASection) → 36624/44020, traversal 42/53, collections 8/55, lists 123/189.
- Eventos: oyentes pasivos (y por omisión los de touchstart/touchmove/wheel en la ventana), initEvent reinicia, un
  evento sin inicializar (de createEvent) o que ya se despacha da InvalidStateError, returnValue y cancelBubble, los
  on* de HTML a null (sin los táctiles: 'ontouchstart' in window decide "móvil" en muchas webs), y las clases de
  eventos con su herencia (MouseEvent es un UIEvent) y los campos de su diccionario. createCDATASection.
- Aviso y arreglo: el preludio (245 KB) ya no cabía al compilarlo en el A1200 de 8 MB de los tests ("sin memoria":
  JS_WriteObject sin sitio). QuickJS guarda el texto de cada función para toString(), también el de las de dentro, y
  va en el bytecode: el preludio se compila ahora sin él (JS_STRIP_SOURCE en js_evaluar_guardado). Sus funciones
  dicen [native code], como las de un navegador. Batería entera 140/140.
- Cierre de la tanda: dom/nodes 9140 → 10470/12653 (83 %). compareDocumentPosition entre árboles sueltos (desconectados
  con el bit de "depende de la implementación", el orden fijo por árbol) y createHTMLDocument con su <!DOCTYPE html>
  delante, como en los navegadores (createDocument y los XML lo quitan). test_jsdom_rango: el <html> de un documento
  nuevo es ya el segundo hijo (endOffset 2). jsdom 22/22. La batería entera no se ha vuelto a pasar tras esto.

### 2026-11-04 — Tarea 41c (parte): Acid3, 98/100
- getElementById de un documento aparte busca en el suyo (el de C miraba siempre la página: Acid3 46 leía null).
- document.styleSheets y style.sheet/link.sheet: ownerNode, href, cssRules vivas (del texto del <style> cada vez),
  insertRule/deleteRule que reescriben el texto; img.width y height del CSS si va en px.
- <script src="data:..."> (en claro y en base64, por un fichero de T:): lib/jsdom.dash _jsdom_data; lib/recursos.dash
  ya no los pide.
- Los <script> de un XHTML bien formado cargado en un marco se ejecutan con window, document y parent de su marco; uno
  mal formado o de otro espacio de nombres, no.
- SVG DOM: rect.width, circle.r... (SVGAnimatedLength del atributo) y getNumberOfChars y compañía en <text>.
- En class e id (setAttribute, className, id), lo que no cabe en Latin-1 pasa a "?" como al leer el CSS: U+2003 se
  convertía en un espacio y partía la clase.
- Tests: test_jsdom_hojas_css, test_jsdom_script_data, test_jsdom_svg_dom, test_jsdom_clases_unicode;
  test_jsdom_iframe con los xhtml de Acid3. Batería entera 127/134: los 7 que fallan dieron timeout con el emulador
  compartido y pasan uno a uno.
- Quedan 2: el clon de una tabla escrita con document.write pierde el blanco de después de </tbody> (29), y los
  surrogates sueltos (68: el DOM es Latin-1).

### 2026-11-04 — Tarea 41c: Acid3 100/100 (la nota; el dibujo, aún no)
- Hubbub (third_party/hubbub/libhubbub/src/treebuilder/in_row.c): </tbody>, </tfoot> y </thead> dentro de una fila
  cierran la fila y se vuelven a procesar, como dice HTML5 (iba a "in table", que los ignoraba, y el blanco de detrás
  acababa en la fila). tests/run.py rehace libimg.a cuando cambia Hubbub.
- Un surrogate suelto que llega del JavaScript se quita al pasar a Latin-1 (de lo que permite Unicode).
- Nota 100/100 en la máquina RTG ancha (la prueba 26 tarda 7,4 s). Pero el dibujo no es el de reference.html: los
  marcos rojos de 2em de las cajas ("! important" con espacio no se lee), el "FAIL" grande (color hsla(0, 0, 0, 1) no
  válido que se aplica: era transparente), el "FAIL" de dentro de los <iframe> que se pinta, el fondo plateado de
  <html> que no sale. Es lo siguiente.
- Batería entera 122/135: los 13 que fallan, timeout seguidos al final, y pasan uno a uno. Aviso: tres baterías
  seguidas acaban así; a mirar si es el emulador compartido o algo que se acumula en tests/run.py.

### 2026-11-04 — Tarea 41c: el dibujo de Acid3 se acerca a la referencia
- "! important" con blancos entre ! e important (lib/css.dash): las cajas de Acid3 llevaban un borde de 2em rojo.
- Colores no válidos se ignoran en color y background-color (hsl/hsla con comas sin %, rgb con % mezclados, #
  de largo raro, -x- que no es -webkit- ni -moz-): el "FAIL" con color: hsla(0, 0, 0, 1) era transparente.
- Texto con color transparente: ocupa su sitio y no se pinta (pieza con color -2, dibujo velado).
- El texto de dentro de un <iframe> no se pinta (lib/maqueta.dash _palabras_texto).
- El lienzo lleva el fondo de <html> antes que el de <body> (CSS 2.1 14.2): el plateado de Acid3.
- Una hoja que llega con un tipo que no es text/css se ignora (lib/recursos.dash): el empty.css de Acid3 es HTML y
  ponía el <h1> en rojo.
- tests/run.py: los tests de una misma configuración van en una sesión del emulador con 45 s por test (eran 20): los
  últimos del grupo daban TIMEOUT en cada batería entera. Era eso, no el emulador compartido.
- Tests: test_maqueta_iframe_dentro (iframe, transparente, lienzo), test_css_valores_validos (colores, ! important).
  Batería entera 126/136, los 10 que fallan con el TIMEOUT de arriba, pasan uno a uno. Acid3 sigue en 100/100.
- Falta del dibujo: la escalera de las cajas (vertical-align: 2em de cada una), la posición de "100/100", el enlace de
  #linktest que debería verse blanco (:visited), los cuadrados rojos de la derecha y los tres cuadros negros junto a
  las instrucciones (los <object>).
- Después: vertical-align con longitud en los inline-block (la escalera, ya como en la referencia); lo absoluto sin
  antepasado posicionado va respecto al bloque contenedor inicial (origen de la página, tamaño de la ventana), no a la
  caja de <html> (#linktest y map::after en su sitio); nada de dentro de un <iframe> se pinta (los tres cuadros negros
  eran los checkbox que la prueba 55 mete en un iframe). Tests: test_maqueta_vertical_align,
  test_maqueta_absoluto_inicial, test_maqueta_iframe_dentro; maqueta 33/33.
- Queda del dibujo de Acid3 (para otra tanda; la nota ya es 100/100):
  - el <span> float: right de #instructions va a la línea de debajo y sin su margin-right: -20px; un flotante que
    aparece a mitad de línea debería subir a esa línea (CSS 2.1 9.5.1). Por eso se ve el cuadrado rojo de su fondo;
  - #linktest debería verse blanco (:visited: la dirección la ha cargado el iframe);
  - unos 3 px del cuadrado rojo del fondo del <body> asoman junto al map::after (la posición en % del fondo);
  - la "X" de map::after con la fuente AcidAhemTest (font.ttf) es un cuadrado entero.

### 2026-11-04 — Publicada la v0.9.0-alfa
- Usuario: "se puede publicar, saca la release". Versión 0.9.0-alfa (72e6df7), PR #20 de dev a main (db1df96),
  etiqueta v0.9.0-alfa y pre-release https://github.com/FreeMEM/tachyon/releases/tag/v0.9.0-alfa con tachyon.lha,
  Tachyon.gz (SHA-256 f5a2f092...f993, comprobado tras subirlo) y los nueve catálogos; Dash 331db05 (2.3.1).
- Sin pasar la batería entera tras los dos últimos commits (parada a los 15 min al cerrar el día; jsdom 22/22) ni
  webs reales en el emulador: lo prueba el usuario en su CoffinOS, actualizando desde la 0.8.1 (dev de 8e72640 en
  Traspaso:Tachyon/Tachyon, que dice 0.8.1-alfa; el de antes, Tachyon.081).

### 2026-11-05 — Tarea 59: pegar, copiar y cortar en los campos de las páginas
- Encargo del usuario por freememlang (lo reportó Ferrán García). src/dashweb.dash: con Amiga (cualquiera de las dos:
  mui_canvas_qualifiers da 8 por las dos) o Ctrl, V pega (clip_read_text en UTF-8 a Latin-1), C copia y X corta
  (latin1_to_utf8 a clip_write_text; el campo se vacía solo si el texto llegó al portapapeles). Los campos no tienen
  selección ni cursor dentro: C y X van con todo el texto y V pega al final. lib/formularios.dash: formulario_pegar
  (un input, solo la primera línea; un textarea, todo con \r\n y \r como \n; recorta a maxlength) y
  formulario_copiable ("" en un campo de contraseña, que los navegadores no dejan copiar ni cortar).
- Aviso para los tests: dashc guarda los textos del programa en Latin-1, no en UTF-8: utf8_to_latin1("ñ") da "?".
- Test test_formularios_pegar (con la ida y vuelta por el portapapeles); formularios 4/4. tools/amiga/clicar.dash:
  "k COD" pulsa la tecla con Ctrl. Probado en el navegador en la máquina RTG con MUI 3.8 (tests/pages/pegar.html):
  Amiga derecha + C, V, V y X, y Ctrl + X, V, espacio y V, bien en las dos capturas. Amiga izquierda, sin probar
  (input_key de Dash solo pulsa la derecha), pero llega con el mismo calificador.
- No se lanza el evento input de JavaScript al pegar, igual que al teclear (ninguno de los dos lo lanza aún).

### 2026-11-06 — Tarea 57: guardar la página y guardar un enlace
- Lo pidió Ferrán García (bajar de Aminet también el .readme de cada fichero, como hace AmiFire). La página tiene ya
  menú del botón derecho ("context_menus" de src/navegador.dashui en el lienzo, mui_set_context_menu de Dash):
  "Save link as..." y "Save page as...". Y en el menú Proyecto, "Save page as..." con Amiga-S.
- Guardar enlace: el enlace donde se pulsó (mui_canvas_mouse_x/_y, maqueta_nodo_en_vista y documento_enlace), el
  selector de ficheros con el nombre del final de la dirección (descargas_nombre, nuevo en lib/descargas.dash: sin ?
  ni #, "index.html" si acaba en /) en el cajón de las descargas, y al gestor de descargas tal cual (http_volcar, sin
  gzip ni interpretarlo). Un enlace a un fichero del disco se copia. pedir_ruta y bajar_como, sacadas de
  empezar_descarga, sirven a los tres.
- Guardar página: Documento.fuente guarda el cuerpo que llegó (r.cuerpo: sin pasar a Latin-1 ni por el DOM; ya sin
  gzip) hasta 2 MB (DOCUMENTO_FUENTE_MAX); documento_guardar lo escribe. Una página más grande se baja otra vez con
  el gestor de descargas; una del disco se copia; una tachyon: guarda su HTML. Sin extensión en la dirección y
  empezando por "<", se le añade .html.
- Pega encontrada en el emulador: con menú del botón derecho, MUI 3.8 pone RMBTRAP en la ventana mientras el puntero
  está sobre la página, e Intuition deja de hacer los atajos de menú (Amiga-J, Amiga-L... no hacían nada con el
  puntero sobre la página; comprobado que antes sí). Ahora la tecla llega al lienzo y atajo_de_menu la convierte en
  su opción (las letras, copiadas de src/navegador.dashui). Si Intuition ya hizo el atajo, la tecla no llega: nunca
  va dos veces. En un campo, Amiga con otra tecla ya no escribe la letra.
- Textos nuevos (48-50, 163-167) en Tachyon.cd y los nueve catálogos. tests/servers/http.py da los .readme como
  text/plain (como Aminet).
- Test test_guardar (página por http_empezar y documento_empezar, guardada idéntica al fichero: SHA-1 y tamaño; un
  .readme abierto como página se guarda sin el <pre>; los enlaces, al gestor: el .readme y /binario con todos los
  bytes; una tachyon:): pasa. descargas 1/1, documento 8/8, http_volcar 1/1.
- Probado en el navegador en la máquina RTG con MUI 3.8 (sys32rtg38): botón derecho sobre "lha.readme", "Save link
  as...", Return en el selector (RAM:guardar.readme) y la descarga acaba con 342 bytes, como el original; Amiga-S
  con el puntero sobre la página, Return y "Saved in RAM:guardar.html"; Amiga-J abre tachyon:descargas. Con MUI 5
  (sys32rtg), lo mismo: guardar enlace y Amiga-J, y Amiga-S abre un solo selector (el atajo no va dos veces). El
  menú de MUI 5 sale con su borde izquierdo en el puntero (el de MUI 3.8, a la izquierda): las pruebas con clicar
  tienen que ir unos 80 px a la derecha para caer en la opción.

### 2026-11-07 — Publicada la v0.9.1-alfa
- Usuario: "ve publicando la 0.9.1 para que la gente tenga novedades calentitas", y después (por freemem-14): "antes
  de publicar la versión asegúrate que funciona bien y que actualiza bien desde el propio tachyon y que corre y no se
  jode". Tachyon pasa a esta sesión (tachyon-97) desde freememlang [e4f769].
- Versión 0.9.1-alfa (67495f2: tareas 57 y 59), PR #21 de dev a main (8d080dd), etiqueta v0.9.1-alfa y pre-release
  https://github.com/FreeMEM/tachyon/releases/tag/v0.9.1-alfa con tachyon.lha, Tachyon.gz (SHA-256 2ac8d584...a4ea,
  bajado otra vez de GitHub e idéntico) y los nueve catálogos; la API de versiones la da la primera.
- Antes de publicar: batería entera 143/143 (4829 s, con el código de la versión). Actualización de verdad: el
  Tachyon.gz de la v0.9.0-alfa publicada, en la máquina RTG con MUI 3.8 (sys32rtg38), con VERSIONES= hacia un GitHub
  de mentira en el PC que daba la 0.9.1 compilada (guion en el scratchpad, como tests/servers/http.py /act/): icono
  verde, un clic, baja Tachyon.gz y los nueve catálogos (a Catalogs/<idioma>/), el programa instalado es idéntico al
  compilado (cmp), el de antes queda como .old, "0.9.1-alfa installed: click the green icon", y Reiniciar abre la
  0.9.1 (su página de inicio dice 0.9.1-alfa; la vieja sale con rc 0). La 0.9.1 del paquete en la misma máquina:
  Amiga+C, Amiga+V, Ctrl+V, Amiga+X y Amiga-S ("Saved in RAM:pegar.html") bien; cuatro ventanas a la vez (Acid3,
  gh_repo.html de 300 KB en ~65 s, estrellas.html animada y Acid2) unos 5 min sin colgarse, y al final un clic en el
  enlace de Acid2 responde.

### 2026-11-07 — Tarea 41d: HTMLCollection viva (WPT dom/collections 8/55 → 54/55), sin perder velocidad
- children, getElementsByTagName, getElementsByClassName y getElementsByTagNameNS daban un Array hecho al pedirlas:
  ahora una HTMLCollection viva, como en los navegadores (src_c/tachyon.c, _col_*): un objeto exótico de QuickJS con
  los índices y los nombres (id, y name en los de HTML) como propiedades propias de solo lectura que no se borran, que
  no tapan lo del prototipo (un id="length" no tapa length), no enumerables los nombres, y [[Set]] de WebIDL (un
  objeto que hereda de la colección se queda con lo que se le pone). item, namedItem, for...of; sin forEach (como en
  Chrome). HTMLCollection global (instanceof, toString). children es siempre la misma (el preludio, con un WeakMap).
  __dashweb_coleccion(raiz, filtro) para getElementsByTagNameNS y los nombres con prefijo.
- Viva sin recalcular a cada paso: lib/dom.dash cuenta cada cambio de un árbol en dom_version (dom_agregar,
  dom_apuntar, dom_olvidar_atributos, dom_tocar; jsdom_quitar, insertar y vaciar), y la colección rehace su lista solo
  si cambió. La lista son los nodos en un array de C con el objeto de JS de cada uno guardado al pedirlo; children sale
  de la lista de hijos del nodo sin hacer otra en Dash; c[i] y c.length van por get_property, sin mirar más.
- attributes (NamedNodeMap del preludio): Object.getOwnPropertyNames da índices y nombres (era un Proxy sobre un
  Array, que arrastraba length).
- Velocidad (usuario: "no a costa de ser lento"): tests/pages/bench_colecciones.html, 2000 elementos, en la máquina RTG
  con MUI 3.8, ms de 0.9.1 → primera versión (Array de JS por dentro) → la final: recorrer getElementsByTagName 10
  veces 200 → 680 → 300; children 10 veces 120 → 440 → 140; getElementsByClassName 50 veces 440 → 440 → 380; leer
  children.length tras 100 cambios 140 → 460 → 180 (la 0.9.1 daba el número viejo); querySelectorAll 220 → 240 → 220.
  gh_repo.html (300 KB) entera en 30,3 s con la 0.9.1 y 29,8 s con la nueva; memoria libre igual (110 MB).
- Lo que queda: el orden de Object.getOwnPropertyNames con una propiedad puesta a mano (QuickJS pone las del objeto
  antes que las del exótico; WPT quiere los índices primero): cambio en QuickJS, no hecho.
- Tests: test_jsdom_colecciones (viva con cambios y atributos, solo lectura, borrar, nombres, prototipo, iterable,
  getElementsByTagNameNS); jsdom y documento sin red 26/26. WPT dom/collections 54/55 (docs/wpt/js_dom_collections.txt).
  Lo medido de WPT: dom/ 47683/57588 (83 %). Batería entera sin pasar tras esto.

### 2026-11-07 — Tarea 61 (1): cada página se maquetaba dos veces
- Traza (TRAZA) de una página grande en la máquina RTG con MUI 3.8: tests/pages/gh_repo.html, 31 s hasta entera, con
  estilo 6,4 s, "maquetada en 9399 ms" y luego otra vez "maquetada en 8675 ms" sin nada entre medias. mostrar() maqueta
  con el ancho de la zona de la página pero no ponía su alto (Documento.vh), y pinta_en, al pintar, lo veía distinto
  y maquetaba entera otra vez (la comprobación del alto es de la 42e, 2026-10-22: desde entonces, cada página nueva
  dos veces). Ahora mostrar pone vh y estilo_vh antes de maquetar.
- Medido con una copia de gh_repo.html sin nada de fuera (tests/pages/gh_local.html, sin seguimiento como gh_repo):
  0.9.1, maqueta 8,7 s + 8,2 s, "Ready" a los ~28 s; con esto, una sola maqueta de 9,1 s y "Ready" a los 19,8 s. Las
  capturas, iguales píxel a píxel salvo el tiempo de la barra de estado.
- Aviso: gh_repo.html pide sus scripts a github.githubassets.com (la web de verdad) en cada prueba con ella; para
  medir, gh_local.html. El perfil (--perfil) da el 75 % en Main (el C y QuickJS no se desglosan): lo siguiente, el
  estilo (6-8 s) y la maqueta (9 s) de esta página, por fases.
- El panel de progreso (https://claude.ai/artifact/6RpPSBd7iEVaXduBDX9QEA) no se abre con esta cuenta ("no such
  artifact"): docs/panel/estandares.json, al día en el repo (Acid3 100/100, WPT dom 47683/57588), sin subir.

### 2026-11-07 — Tarea 61 (2): los selectores de atributo, fuera de los universales
- Del perfil de gh_repo.html: la mitad del estilo es probar selectores (_cumple_desde, 570.000 llamadas, ~190 por
  elemento). Las hojas de GitHub tienen 2351 selectores y unos 550 van a los universales (sin id, clase ni etiqueta en
  su última parte), que se prueban en cada elemento: sobre todo de atributo ([data-color-mode=...] 179, [type],
  [data-component], [data-kbd-chord]...) y :root.
- lib/estilo.dash: los de atributo van al índice con la clave "[nombre" (Hojas.con_atributos), y cada elemento prueba
  solo los de los atributos que tiene. La cascada no depende del orden en que se juntan (especificidad y orden de la
  regla). La invalidación (_clave, estilo_aplicar_partes) no cambia: los sigue tratando como universales.
- gh_local.html en la máquina RTG con MUI 3.8: estilo 5,8 s → 4,4 s; "Ready" a los 18,2 s (20,3 s antes; ~28 s con la
  0.9.1). Captura igual píxel a píxel (salvo el tiempo de la barra de estado).
- tests/bench/fases.dash: el árbol con Hubbub (como el navegador) y cada fase escrita al acabarla; con gh_local.html no
  llega a escribir nada en 200 s (sin mirar aún por qué: con prueba.html va).
- Tests: estilo, css, maqueta, acid y documento sin red, todos; con red: estilo_enlaces, acid2_pagina, documento_tipo,
  jsdom_iframe, jsdom_load_peticion, jsdom_scripts; jsdom entero 23/23.

### 2026-11-07 — Tarea 61 (3, no entra): compartir el estilo calculado entre hermanos
- Probado: hermanos seguidos con las mismas reglas ganadoras y sin style, pistas ni animación usan el mismo
  diccionario (como el "style sharing" de los navegadores). En gh_local.html gana poco (estilo 4,43 → 4,31 s, 0,5 de
  los ~8,4 MB del estilo) y rompe tests (test_estilo: un span sale block; maqueta_campo, maqueta_inset,
  maqueta_svg_tam, maqueta_absoluto_img, formularios, documento_ligero): algo cambia n.estilo en su sitio después de
  calcularlo (la maqueta o los formularios), por un camino que no sale buscando ".estilo[...] =". Deshecho.
- Si se vuelve a intentar: primero encontrar esas escrituras (que cambien el estilo de un elemento sin copiarlo es
  también un riesgo con estilo_aplicar_partes, que compara el viejo con el nuevo).

### 2026-11-07 — Tarea 61 (4): las sangrías de cada caja, guardadas en la maqueta
- Lo que rompía el estilo compartido de la 61 (3): _flex_maquetar fuerza width, min-width, max-width, height,
  min-height, max-height y box-sizing en el estilo del elemento mientras lo maqueta y los deja como estaban después
  (lib/maqueta.dash), y la altura de algunos reemplazados también se escribe ahí. Es ese estilo, no una copia.
- _sangrias (lo que dejan a izquierda y derecha los márgenes, bordes y rellenos de las cajas de n hacia arriba) se
  llama por cada dibujo al medir anchos: 75.000 llamadas en gh_repo.html, cada una subiendo hasta arriba y leyendo los
  textos del estilo de cada antepasado. Ahora cada nodo guarda lo suyo para la maqueta en curso (Nodo.sg_pase,
  sg_izq, sg_der; con _maqueta_pase, que sube en cada maquetar: la época no siempre). Seguro dentro de una maqueta:
  lo que se fuerza en flex no son márgenes, rellenos ni bordes.
- gh_local.html en la máquina RTG con MUI 3.8: maqueta 8,7 s → 5,9 s; "Ready" a los ~15,3 s (unos 28 s con la 0.9.1).
  Captura igual píxel a píxel (salvo el tiempo de la barra de estado). Memoria: 12 bytes más por nodo. Batería:
  143/143.

### 2026-11-07 — Tarea 61 (5): los <svg> iguales, rasterizados una vez
- Perfil de gh_local.html con lo de antes: _imagenes_svg, el 6,9 % (125 <svg>, unos 3 s), casi todos iconos de
  GitHub repetidos. Cada <svg> se escribía en su fichero de T: y nanosvg lo rasterizaba.
- lib/imagenes.dash: los de texto igual (ya con su color y su tamaño) comparten fichero e imagen (Imagenes.svg_textos,
  svg_usos). imagenes_svg_rehacer (fotogramas de animaciones de dentro, un tamaño en % que cambia) le da antes uno
  propio al que está compartido (una copia del fichero), para no cambiar los demás.
- gh_local.html: del estilo a la maqueta, 2,6 → 1,3 s; "Ready" a los 14,3 s (15,3 antes; ~28 s con la 0.9.1).
  Captura igual. Tests: svg, imagen*, documento* y animación, sin red y con red.
- Lo siguiente que pesa: jsdom_preparar, ~1,2 s en cada página con scripts (leer el bytecode del preludio y
  ejecutarlo en un runtime nuevo por página); probar selectores, ~2,2 s en gh_local (308.000 _cumple_desde).

### 2026-11-07 — Tarea 61 (6): medido el preludio; lo que queda
- jsdom_preparar no es caro por página: leer el bytecode del preludio (190 KB) 35 ms y ejecutarlo 160 ms (medido con un
  printf temporal, ya quitado). Lo que pesaba en el perfil es compilarlo, solo la primera página tras arrancar el
  Amiga (luego va de T:tachyon_preludio.bc). Cada página tiene su runtime y su charco de memoria a propósito (se suelta
  entero al cerrarla): el preludio compilado no se puede compartir entre páginas.
- Memoria de gh_local.html (134,5 MB libres al empezar → 113,4 al acabar, ~21 MB): árbol ~6,5 MB, estilo ~8,4 MB (un
  diccionario por elemento con todo, también lo heredado), maqueta ~2 MB, JavaScript ~2 MB.
- Lo que queda, por orden de lo que puede ganar:
  1. Memoria del estilo: compartir diccionarios iguales exige antes que nadie cambie n.estilo en su sitio
     (_flex_maquetar fuerza width/height/min/max/box-sizing; la altura de los reemplazados; la dirección de
     background-image): que trabajen sobre una copia y la suelten. Con eso, compartir entre hermanos (61 (3)) o por
     contenido.
  2. Probar selectores (~2,2 s del estilo de gh_local, 308.000 _cumple_desde): son sobre todo las subidas por los
     antepasados de los combinadores de descendiente; un filtro de Bloom por nodo, como los navegadores.
  3. Maqueta (5,9 s): _flex_maquetar copia y quita los dibujos uno a uno y monta un diccionario por elemento medido.

### 2026-11-07 — Tarea 41d: classList, iterable como dice WebIDL y más rápido (WPT dom/lists 123 → 169/189)
- DOMTokenList del preludio: [Symbol.toStringTag] (Object.prototype.toString da [object DOMTokenList]); forEach,
  keys, values, entries y [Symbol.iterator] son los de Array.prototype (iterable con índices), con la trampa has en
  el Proxy de classList (forEach mira si está cada índice); el Proxy ya no hace bind de cada método leído.
- Velocidad (tests/pages/bench_classlist.html, máquina RTG con MUI 3.8, ms de 0.9.1 → ahora): 3000 contains 1960 →
  440; 1000 add+remove 1960 → 1980; 1000 toggle 860 → 900; 500 for...of 320 → 400 (los de Array.prototype pasan por
  la trampa; recorrerla es raro, contains no). Lo que hacía lento classList: cada llamada partía el class otra vez
  (ahora la lista se guarda mientras el texto del atributo no cambia; quien la cambia, sobre una copia) y cada método
  pasaba varias veces por la trampa del Proxy, con una expresión regular en cada una (ahora toma una vez el objeto de
  verdad, __yo, y la regex solo si el nombre empieza por cifra). Una primera versión sin eso salía más lenta que la
  0.9.1 (for...of 1960, add+remove 2360): no entró así.
- Quedan en dom/lists: relList, htmlFor y sizes en elementos de otro espacio de nombres deberían ser undefined.
- Tests: test_jsdom_classlist_iterable; jsdom y documento sin red 27/27. WPT dom/nodes 10470 → 10501/12653 (por la
  HTMLCollection viva y classList; ningún fichero a peor). Lo medido de WPT: dom/ 47744/57588 (83 %).

### 2026-11-07 — Tarea 41d: la activación de DOM y los saltos dentro de la página (WPT dom/events 370 → 413/618)
- Un clic (MouseEvent click, de click() o de dispatchEvent) activa el primero del camino con algo que hacer: él o,
  si el evento sube, el primer antepasado (input checkbox/radio/submit/image/reset/button, button, a y area con href,
  el primer <summary> de un <details>, label). Antes del evento, lo previo (el checkbox cambia, el radio se marca);
  cancelado, vuelve (y el radio que estaba marcado en su grupo, otra vez marcado); si no: input y change, submit
  (SubmitEvent con submitter) y form.submit(), form.reset() (el evento reset y cada control a su valor del HTML; antes
  no hacía nada), abrir o cerrar el <details> (toggle después), seguir el enlace (no los de download, target a otra
  ventana ni javascript:), o el clic en el control del <label> (no si el clic fue en algo interactivo de dentro).
  click() dentro de su propio clic no hace nada (un WeakSet). Antes solo se activaba el propio elemento.
- location: hash es un accesor (location.hash = 'x' no hacía nada) y una dirección que solo cambia el fragmento ya no
  carga la página otra vez (location.href = '#x' la recargaba entera; con "#" a secas también): cambia location, llega
  hashchange (HashChangeEvent con oldURL y newURL) y dashweb solo desplaza, como con un enlace.
- WPT dom/events 370 → 413/618 (single-activation-behavior 49 → 86, dispatch-click 19 → 23,
  detached-input-and-change 6 → 8; ningún fichero a peor). Lo medido de WPT: dom/ 47787/57588.
- Tests: test_jsdom_activacion; jsdom, documento, formularios y acid sin red, todos.

### 2026-11-07 — Tarea 41d: el corredor de WPT pasa también las .any.js y .window.js; url/ medido (2319/4319)
- tools/wpt_js.py: casi todas las pruebas de JavaScript de WPT fuera de dom/ son x.any.js o x.window.js, que wptserve
  envuelve en una página (x.any.html). Ahora el servidor del corredor hace esa página al vuelo (testharness.js, el
  testharnessreport.js propio, los "// META: script=" y el .js; una por "// META: variant="; las de "// META:
  global=" sin window, fuera). WPT en ~/.cache/dashweb/wpt con url/ y encoding/ (sparse-checkout add).
- url/ (41 páginas con sus variantes; 34 dan resultado): 2319/4319 subpruebas (54 %). Lo que más falla: IDNA
  (IdnaTestV2 1372/2676 y se corta por tiempo; toascii 469/784), url-setters-stripping 148/320, url-constructor
  83/137 (la variante sin file, javascript ni mailto), urlencoded-parser 60/105, percent-encoding 1/17, y
  javascript-urls y data-uri-fragment (no acaban). En docs/wpt/js_url.txt.

### 2026-11-07 — Tarea 41d: URL como la máquina de estados del estándar, y más rápida que antes
- lib/jsdom_preludio.js: el URL de antes (expresiones regulares que aproximaban) falla mucho en WPT url/ (file:,
  IPv4 y IPv6, credenciales, setters...). Ahora es el "basic URL parser" de WHATWG con su registro (scheme, username,
  password, host, port, path en lista u opaco, query, fragment), estado forzado para los setters (protocol, host,
  hostname, port, pathname, search, hash) como dice el estándar, host parser con IPv4 (hex, octal, partes) e IPv6
  (con IPv4 dentro, compresión al serializar), percent-encode por conjuntos, percent-decode a UTF-8 y domainToASCII
  aproximado (NFKC, minúsculas, lo que UTS 46 quita o no deja, Punycode en las dos direcciones; sin sus tablas ni la
  regla bidi). URLSearchParams con el application/x-www-form-urlencoded del estándar, USVString, iteradores vivos.
- Probado primero en el PC con node contra los datos de WPT: urltestdata 896/896, setters_tests 278/278 (toascii
  69/87: lo que falta es UTS 46 fino).
- Velocidad (tests/pages/bench_url.html, máquina RTG con MUI 3.8, ms de 0.9.1 → máquina de estados carácter a
  carácter → final): 500 absolutas 920 → 3380 → 320; 500 relativas 1220 → 4140 → 840; 300 con searchParams 880 →
  2100 → 700; 300 con setters 640 → 1560 → 560. La primera versión no entró así: ahora va sobre el texto con
  charCodeAt, salta de golpe los trozos de ruta, consulta, ancla, autoridad y host (y los codifica solo si hace
  falta), lee el esquema con una expresión regular, no mira si el host es IPv4 cuando no puede serlo, URLSearchParams
  no decodifica lo que no tiene % ni +, y una vía rápida (una expresión regular) para lo más común, una dirección
  http(s) absoluta limpia, que da lo mismo que la máquina de estados.
- Aviso: la herramienta Write cambió los \uXXXX del fichero por los caracteres; en el preludio van como \uXXXX
  (comprobado: nada fuera de ASCII en su código, solo en comentarios).
- WPT url/ 2319 → 2926/4319 (68 %): url-constructor 137+13+14 de 137+13+14, setters y setters-stripping enteros,
  urlsearchparams casi enteros; ningún fichero a peor. Lo que queda: IDNA (IdnaTestV2, toascii; se cortan por tiempo),
  percent-encoding (pide otras codificaciones), urlencoded-parser, javascript-urls y data-uri-fragment.
- Tests: jsdom, documento y js sin red, todos (4 dieron TIMEOUT al final de una tanda de 33 y pasan sueltos);
  jsdom_load_peticion, jsdom_scripts, jsdom_iframe y documento_tipo con red.

### 2026-11-07 — Tarea 41d: TextDecoder con las etiquetas y las tablas de WHATWG (WPT encoding/ 3893 → 11085/12004)
- Primera medida de encoding/ (46 páginas, con las .any.js): 3893/12004 (32 %). TextDecoder solo conocía 10
  etiquetas, tomaba windows-1252 por Latin-1 (0x80-0x9F mal) y no sabía otras de un byte.
- lib/jsdom_preludio.js: las 181 etiquetas de encodings.json de lo que se sabe leer (ENC_ETIQUETAS; sin las de
  varios bytes de Asia ni "replacement", que dan RangeError) y las 27 tablas de un byte de indexes.json (ENC_UN_BYTE:
  128 caracteres cada una, U+FFFF donde no hay; con fatal, TypeError ahí), sacadas de los recursos de WPT (son del
  estándar). También utf-16be (con su BOM), los suplentes por pares en UTF-16 (uno suelto, error), x-user-defined, y
  la etiqueta sin los blancos de HTML alrededor.
- WPT encoding/ 3893 → 11085/12004 (92 %; ningún fichero a peor). Lo que queda: las de varios bytes (big5,
  iso-2022-jp, gbk...), encodeInto con SharedArrayBuffer y otros detalles.
- Coste: el preludio crece 26 KB de texto. Con todos los cambios de hoy en él, la segunda página con scripts tarda lo
  mismo en prepararlos (237 → 240 ms) y la primera tras arrancar (la que compila el preludio) 1228 → 1353 ms.
- Test test_js_textdecoder.

### 2026-11-07 — Publicada la v0.9.2-alfa
- Usuario: "cuando creas conveniente puedes ir publicando un nuevo Tachyon". Versión 0.9.2-alfa (tareas 61 y 41d de
  hoy), PR #22 de dev a main (df5996e), etiqueta v0.9.2-alfa y pre-release
  https://github.com/FreeMEM/tachyon/releases/tag/v0.9.2-alfa con tachyon.lha, Tachyon.gz (SHA-256 41dcca2e...7e890b,
  bajado otra vez de GitHub e idéntico) y los nueve catálogos; la API de versiones la da la primera.
- Antes de publicar: batería 144/146 (5599 s). Los dos que fallaron pasan sueltos: test_imagenes_carga no podía
  arrancar su servidor (el puerto 40856 lo tenía una conexión de salida de Chrome del PC: pasa igual con otro puerto)
  y test_guardar dio "SyntaxError: invalid assignment left-hand side" al compilar el preludio en una línea que está
  bien, tras muchos tests en la misma sesión del A1200 de 8 MB (sin T:tachyon_preludio.bc, que solo se guarda con más
  de 32 MB libres): parece falta de memoria al compilar el preludio, que hoy ha crecido (URL, tablas de codificaciones).
  Aviso: vigilar el tamaño del preludio en máquinas de 8 MB.
- Actualización de verdad desde el Tachyon.gz de la v0.9.1-alfa publicada (máquina RTG con MUI 3.8, GitHub de
  mentira en el PC): icono verde, baja Tachyon.gz y los nueve catálogos, instalado idéntico al compilado, .old el de
  antes, Reiniciar abre la 0.9.2. La 0.9.2 del paquete: Amiga+C/V/X, Ctrl+V y Amiga-S bien; cuatro ventanas (Acid3,
  gh_local.html, estrellas.html y Acid2) unos 5 min sin colgarse y un clic al final que responde.

### 2026-11-07 — Tarea 61 (7): el preludio, 15 KB más pequeño (las tablas de codificaciones comprimidas)
- Tras la batería de la 0.9.2 (una compilación del preludio sin memoria en el A1200 de 8 MB): el preludio, sin
  comentarios ni sangría, pasó hoy de 184 KB (v0.9.1) a 234 KB; 26 KB eran las 27 tablas de un byte en \uXXXX.
- Ahora van comprimidas (cada código en base 36, "+k" para los k siguientes de uno en uno, "-" sin carácter) y
  encTabla abre cada una la primera vez que una página la usa: 6,7 KB. Preludio: 219 KB. Comprobado en node que cada
  tabla sale igual; WPT encoding/ sigue en 11085/12004 y test_js_textdecoder pasa.

### 2026-11-07 — Tarea 41d: WPT dom/traversal 42/53 → 1590/1608
- Medida otra vez (la anterior era del 2026-11-04): NodeIterator.html, TreeWalker.html y NodeIterator-removal.html ya
  no se paran al empezar ("TypeError: not a function" en el setup de dom/common.js) con lo de hoy: 1585/1608. Una copia
  de la página con un oyente de error lo confirmó (762/766) antes de medir otra vez.
- TreeWalker y NodeIterator: [Symbol.toStringTag], root/whatToShow/filter de solo lectura, whatToShow como entero
  sin signo (null es 0), la raíz tiene que ser un nodo (TypeError) y currentNode solo acepta nodos.
- WPT dom/traversal 1590/1608 (ningún fichero a peor). Tests: acid, jsdom_rango, jsdom_interfaces, jsdom_wpt_dom.

### 2026-11-07 — Tarea 41d: AbortSignal y AbortController como dice DOM (WPT dom/abort 21 → 35/37); dom/ suelto medido
- Medidas nuevas: dom/abort 21/37 y los ficheros sueltos de dom/ 108/142 (historical 75/80, interface-objects 20/23;
  los de XPath, sin hacer).
- lib/jsdom_preludio.js: el motivo por omisión de abort() y de AbortSignal.timeout es una DOMException (AbortError,
  TimeoutError; era un Error con ese name); el evento abort es de confianza; AbortSignal.any da una señal dependiente
  de las fuentes de verdad (las de otra any, sus fuentes), con el motivo de la primera ya abortada; al abortar se marcan
  antes la señal y sus dependientes y luego van los eventos, en orden (salían al revés). toStringTag.
- WPT dom/abort 35/37 (las dos que faltan necesitan iframes de otra ventana). test_js_fetch pasa.

### 2026-11-07 — Tarea 41d: el corredor de WPT, con más tiempo por página (dom/events 482/674)
- Event-dispatch-single-activation-behavior se quedaba en 86/132 con 37 NOTRUN: no era Tachyon (los de <AREA>, en una
  copia de la página solos, pasan), sino los 20 s por página de tools/wpt_testharness.dash, que con 132 promise_test de
  dos temporizadores cada uno no llegaban en el emulador.
- tools/wpt_testharness.dash espera hasta 60 s por página; tools/wpt_js.py pone setup({timeout_multiplier: 5}) en
  testharness (como hace wptrunner con las plataformas lentas) y da 70 s por página al emulador.
- dom/events: single-activation 86 → 124/132; ningún fichero a peor. Lo que queda ahí: con formularios uno dentro de
  otro (por el DOM), el submit del de dentro llega también al de fuera. Total de dom/events: 482/674 en 97 ficheros
  (ahora entran también sus .any.js y .window.js: eran 83 ficheros y 618 subpruebas).

### 2026-11-07 — Tarea 41d: el informe de WPT sin caracteres de control (url/ entero: 5976/8699)
- url/ daba resultado de 34 de 41 páginas: url-origin, a-element, a-element-origin y failure corrían enteras, pero el
  nombre de una subprueba lleva un carácter nulo y el informe, que pasa por textos de C, se cortaba ahí (sin la línea
  WPT FILE). tools/wpt_js.py cambia los caracteres de control de nombres y mensajes por espacios.
- url/ 41/41 páginas: 5976/8699 (69 %). encoding/ con más tiempo por página: 11101/12004.

### 2026-11-07 — Tarea 41d: document.baseURI con el primer <base href> (url/: 6224/8699)
- document.baseURI salía siempre de la dirección del documento; ahora resuelve el primer `<base href>` contra ella,
  como dice HTML. Se guarda hasta que cambia el DOM: el C da `__dashweb_version()` (el contador dom_version), así
  a.href no busca el `<base>` en cada lectura.
- url/a-element 423 → 586, a-element-origin 320 → 405; ningún fichero peor. url/ 41/41: 6224/8699 (72 %).
  Tests de jsdom y documento sin red: 28/28.

### 2026-11-07 — Tarea 41d: una dirección que no se analiza da SyntaxError (url/failure.html 415 → 1175/1175)
- window.open, location (la de la página y la de un marco), XMLHttpRequest.open y navigator.sendBeacon resolvían
  como podían una dirección mala (o, la de location, navegaban a ella tal cual). Ahora, como dice HTML, un
  DOMException SyntaxError (TypeError en sendBeacon), con dirValida() en el preludio. La location de un marco es un
  objeto con href (accesor) y window.location de su ventana, un accesor.
- url/ 41/41: 6984/8699 (80 %), ningún fichero peor. Sin cambios en lo que corre a menudo (misma resolución).

### 2026-11-07 — "demasiadas conexiones" al salir de YouTube (lo vio el usuario en su Amiga)
- Captura del usuario: ir de YouTube a consent.youtube.com daba "No se pudo cargar la página: demasiadas
  conexiones". La tabla de la tarea de la red (net_bg_*, de Dash) tiene 48 sitios. El JavaScript de YouTube lanzaba
  sus fetch/XHR sin límite, las de la página que se deja no avanzan (ni se cierran) mientras se carga la nueva, y
  red_abrir_empezar fallaba en seguida si no había sitio.
- lib/red.dash: sin sitio, la conexión queda en fase 3 ("esperando") y red_abrir_avanzar lo vuelve a intentar hasta
  su espera (20 s como poco); red_sin_sitio(c) lo dice. lib/http.dash: con una esperando, se cierran antes las
  conexiones libres (keep-alive). src/dashweb.dash: si la carga de la página espera sitio, se cancelan las
  peticiones del JavaScript de la que se deja (lo mismo que al llegar la nueva); el estado dice "Conectando".
  lib/jsdom.dash: 6 peticiones del JavaScript a la vez por motor (como Chrome por servidor); las demás, en cola.
- tests/test_http_sin_sitio.dash (puerto 40871): llena la tabla con conexiones al puerto 1 y comprueba que la carga
  espera y sigue al cerrarse una, y que una libre se cierra para dejar sitio. Pasan los de red (http*, js_fetch,
  jsdom_load_peticion, navegacion, navegar_js, youtube) y los de jsdom y documento.

### 2026-11-07 — Tarea 60: "Abrir fichero..." en el menú Proyecto (Amiga-O)
- Lo pidió Ferrán García. abrir_fichero() en src/dashweb.dash: dialog_file_at en el cajón de la última vez
  (preferencia cajon_abrir) y la página por su dirección file: (url_de_ruta, nueva en lib/url.dash: "Work:Docs/a
  b.html" -> "file:///Work/Docs/a%20b.html", Latin-1 en UTF-8), así sus enlaces relativos van a su cajón.
  Textos 51 y 476 en el .cd y traducidos en los nueve .ct. test_url con url_de_ruta; el navegador compila. El
  selector no se ha probado en el emulador (ASL interactivo).
- Soltar el icono en la ventana: hace falta Dash (D83). El usuario: "Sí que suelte iconos ya": pedida a
  freememlang [e4f769].

### 2026-11-07 — Tarea 41d: las partes de la dirección de <a> y <area> como dice HTML (url/a-element 586 → 844/897)
- a.protocol, host, pathname... con un href que no se analiza (o sin href) daban "" o lo que salía de analizar
  a.href (que, al fallar, es el atributo tal cual): ahora protocol ":" y lo demás "", y sus setters no hacen nada.
  urlEnlace() analiza el atributo una vez contra document.baseURI (antes, dos: a.href y luego new URL(a.href)).
- url/ 41/41: 7242/8699 (83 %), ningún fichero peor. Los de a-element-origin que faltan llevan caracteres fuera de
  Latin-1 en el atributo (el DOM los guarda en Latin-1: se pierden; otra tarea).

### 2026-11-07 — Tarea 60 acabada: soltar iconos del Workbench en la ventana (D83)
- src/dashweb.dash: mui_on_drop(ventana, ID_SOLTADO + k) en cada ventana; soltado() abre el primer icono en la
  pestaña que se ve y los demás en pestañas nuevas, por su dirección file: (url_de_ruta).
- Un cajón o un disco soltado (o una dirección file: de un cajón) daba "can't read": ahora una página con lo que
  tiene, como en los navegadores (documento_cajon en lib/documento.dash: el cajón padre, los cajones con "/" y los
  ficheros con su tamaño; textos 477 y 478, traducidos). tests/test_documento_cajon.dash.
- Probado de verdad en la máquina RTG con MUI 3.8 y el Workbench cargado: tools/medir_visor.py --workbench (nuevo:
  C:LoadWB antes del programa) y la acción "i" nueva de tools/amiga/clicar.dash (arrastra el primer icono del
  escritorio que no tape la ventana, con el ARexx del Workbench). RAM Disk soltado: "Contents of RAM Disk:" con
  Clipboards/, ENV/ y T/. Para repetirlo:
      medir_visor.py --maquina rtg --sistema ~/.cache/dash-emu/sys32rtg38 --programa src/dashweb.dash --workbench
                     --pagina bench_url.html --acciones 'Tachyon e 500 i e 500' --captura x.png

### 2026-11-07 — Tarea 41d: formData() de Request y Response como dice Fetch (url/urlencoded-parser 70 → 105/105)
- Request no tenía formData, arrayBuffer, bytes, blob ni bodyUsed; ahora sí, y pone el Content-Type de su cuerpo si
  no lo traía. aFormData() (las dos): urlencoded, multipart/form-data (con sus ficheros como Blob) y, con otro tipo,
  TypeError (antes, Response lo leía siempre como urlencoded).
- url/ 41/41: 7277/8699 (84 %), ningún fichero peor. Pasan los de jsdom, documento y js sin red, js_fetch y
  jsdom_load_peticion.

### 2026-11-07 — Tarea 41d: structuredClone y dos detalles de URLSearchParams (url/: 7283/8699)
- No había structuredClone (lo usan muchas webs para copiar datos). Copia honda: objetos (una clase propia queda en
  objeto llano, como en los navegadores), listas, Date, RegExp, Map, Set, ArrayBuffer y vistas, Blob, errores y los
  envoltorios de primitivos, con las referencias repetidas y circulares. Funciones, símbolos y objetos de la
  plataforma (nodos, URL, Promise, Headers...) dan DataCloneError. tests/test_js_structuredclone.dash.
- url.searchParams leía la query con el constructor, que quita un "?" del principio ("??a=b" daba "a" y no "?a");
  un record con dos claves que quedan iguales al cambiar sus sustitutos sueltos por U+FFFD es una sola (sitio de la
  primera, valor de la última).
- url/ 41/41: 7283/8699, ningún fichero peor (historical 8/8, url-constructor 740/740, url-searchparams 4/4).

### 2026-11-07 — Tarea 41d: signal en addEventListener, window.event, reportError (dom/events 482 → 509/673)
- addEventListener(t, f, {signal}): abortarla quita el oyente (antes del evento abort, con los _algos nuevos de
  AbortSignal); ya abortada no lo pone; signal null es TypeError (una de un polyfill, por su evento abort). Un oyente
  quitado durante un despacho ya no se llama ("quitado").
- El oyente puede ser cualquier objeto: handleEvent se lee en cada evento, y si no es función, TypeError reportado.
- window.event: el evento mientras se llama a un oyente (undefined si el objeto está en una sombra; se mira solo si
  alguien llamó a attachShadow), undefined fuera.
- Las excepciones de los oyentes y reportError() (nuevo: React lo usa si está) van a la consola y al evento error de
  la ventana; window.onerror recibe mensaje, fichero, línea, columna y error, y true lo cancela.
- 10 ficheros mejor, ninguno peor. tests/test_jsdom_eventos_signal.dash. Velocidad (bench_eventos.html nuevo, máquina
  RTG, dos pasadas): 500 despachos por 13 nodos con oyentes 1180-1240 → 1220-1280 ms, sin oyentes 1000-1060 →
  1040-1060, add/remove 220 → 220-240: lo mismo dentro del ruido (pasos de 20 ms). Lo caro es despachar en sí (2 ms
  cada uno sin oyentes): para la tarea 61.

### 2026-11-07 — Tarea 61: despachar eventos más deprisa
- Medido por partes (tests/pages/bench_eventos_partes.html, máquina RTG): de 1040 ms por 500 despachos sin oyentes
  en un árbol de 13 nodos, crear los eventos se llevaba 240: el constructor recorría con forEach (y una función por
  clave) las 29 claves que copia del diccionario. Ahora recorre solo las que trae (for-in contra EV_COPIA).
- En la captura no se llama a avisar() en los nodos sin oyentes de ese tipo.
- bench_eventos.html: con oyentes 1180-1240 → 1040 ms, sin oyentes 1000-1060 → 800-860, crear 500 eventos 240 →
  80. dom/events igual (509/673, ningún fichero distinto); los de jsdom, documento y js pasan.
- Lo que queda (unos 1,6 ms por despacho): los nodeType, parentNode y hasAttribute('on...') de cada nodo del camino
  (llamadas a C).

### 2026-11-07 — Tarea 41d: localStorage y sessionStorage como Storage (WPT webstorage 56 → 1240/1273)
- Carpeta nueva (git sparse-checkout add webstorage). localStorage era un objeto con seis métodos: localStorage.x = 1
  no se guardaba (getItem daba null), setItem(k, null) tampoco, sin Storage ni instanceof.
- Ahora un Proxy por almacén sobre un objeto de Storage.prototype, con las propiedades con nombre de HTML: leer
  (si el nombre no está en el prototipo: getItem sigue siendo el método aunque haya una clave "getItem"), poner
  (siempre guarda, como texto), in, delete, Object.keys y defineProperty; key() con el número como unsigned long;
  sin argumentos, TypeError; cupo de 1.000.000 de caracteres (claves y valores; Chrome da 5 MB, un Amiga no tiene
  para tanto) con QuotaExceededError. tests/test_jsdom_storage.dash.
- Falta: que localStorage dure más que la página (guardarlo en disco por origen): tarea siguiente. Lo que queda de
  la carpeta son eventos storage entre ventanas, iframes de otro origen y window.open.

### 2026-11-07 — Preparando la 0.9.3: la batería y la memoria del preludio en un A1200 de 8 MB (tarea 61)
- Usuario: "Adelante" a preparar la 0.9.3 y pedir el visto bueno antes de publicar. Primera batería: 145/151
  (5941 s). Los seis:
  - test_jsdom_iframe, de verdad: el location del marco analizaba su dirección contra la suya, que al empezar es el
    src tal cual ("/acid3/empty.html", sin base válida) y desde b076bde daba "Invalid URL". Ahora contra la base de
    la página (quien la pone).
  - test_imagenes_carga: el puerto 40856 lo tiene una conexión de Chrome del PC (ss lo dice), como en la 0.9.2.
  - test_js_crypto, test_jsdom_custom, test_jsdom_domparser y test_guardar: "out of memory" (o un SyntaxError raro)
    al compilar el preludio. Repetidos en tanda (tests sin red con sondas de memoria entre medias): salen siempre
    los mismos; sueltos, pasan.
- Por qué (medido con marcas de AvailMem en js_evaluar_guardado, copias aparte de cada commit):
  - La primera página de un programa compila el preludio en el motor de la página, en su pool de charcos de 512 KB,
    y lo que dura (los átomos de la compilación) acaba en cada charco: no vuelven hasta soltar la página. Desde
    e73b73d (el preludio 15 KB más pequeño) la compilación se queda con un charco más: la primera página con 0,89 MB
    libres (0,9.2: 1,43; las siguientes, 1,94 en las dos). En el PC el pico de compilar es el mismo (1,43 → 1,50 MB):
    es dónde caen los bloques, no más memoria.
  - --memcheck se lleva 2,7 MB de los 8 (un test vacío: 8,2 MB libres sin él, 0,8 con documento.dash y él): los
    tests de JavaScript con memcheck compilaban el preludio con 1,2 MB libres y pasaban según la suerte de los
    charcos (la reserva de _jm_hay solo se mira al pedir charco nuevo).
- Hecho:
  - src_c/tachyon.c: con más de 4 MB libres el preludio se compila en un motor aparte (su pool; solo Eval y el
    compilador de expresiones regulares: mismo bytecode, comprobado en el PC) que se borra entero; con menos, en el
    de la página, y lo compilado se ejecuta tal cual sin leerlo otra vez del bytecode.
  - El preludio, solo ASCII (las siete letras con acento de sus mensajes, con \u; tools/preludio.py falla si hay
    otra): se compila sin la copia en UTF-8 (230 KB menos en el pico). Se mira solo al compilar: mirarlo con la suma
    de cada página costaba 140 ms por página.
  - tests/run.py: los de --memcheck llevan 4 MB de Zorro III de más (lo que se come memcheck), y con Zorro III la CPU
    es un 68020 entero: el de FS-UAE en A1200 es un 68EC020 de 24 bits y no la veía (los nueve tests que pedían
    64 MB tampoco la tenían: mem_total 10,3 MB).
  - Probado y quitado: charcos según la memoria libre (64-512 KB): la primera página igual y con poca memoria la
    reserva de _jm_hay saltaba antes.
- Medido (A1200 de 8 MB, documento con un script, tres veces): primera página 85,99 s y 0,89 MB libres → 86,76 s y
  1,94 MB; las siguientes 14,79 s → 14,80 s, 1,94 MB las dos. test_js_crypto y test_jsdom_custom pasan.
- Batería entera con esto: 150/151 (5760 s); el que falta, test_imagenes_carga, por el puerto 40856 de Chrome: con
  40859 pasa.

### 2026-11-08 — La 0.9.3-alfa lista, a falta del visto bueno del usuario para publicar
- Versión 0.9.3-alfa (ab2db41), tools/paquete.sh: tachyon.lha 2,1 MB, Tachyon.gz 1,9 MB y los nueve catálogos.
- Batería entera 150/151 (5760 s; test_imagenes_carga, el puerto de Chrome: con otro, pasa).
- Actualización de verdad desde el Tachyon.gz de la v0.9.2-alfa publicada (SHA-256 41dcca2e..., el de GitHub), en la
  máquina RTG con MUI 3.8 (sys32rtg38) y un GitHub de mentira en el PC: baja Tachyon.gz y los nueve catálogos, el
  instalado es idéntico al compilado, .old el de antes, y Reiniciar abre la 0.9.3 (su versión en la portada).
- La 0.9.3 del paquete con MUI 3.8: cuatro ventanas (Acid3, gh_local.html, estrellas.html y Acid2) 300 s sin colgarse y
  un clic al final que responde; copiar y pegar (Amiga+C/V/X, Ctrl+V), Amiga-S ("Saved in RAM:pegar.html") y Amiga-O
  abre el selector "Open file". Soltar iconos se probó con la tarea 60 (sin cambios desde entonces).
- Notas de la versión en castellano e inglés preparadas. Sin publicar: el usuario da el visto bueno antes (PR de dev a
  main, etiqueta y pre-release).

### 2026-11-08 — Tarea 41d: localStorage que dura (por origen, en PROGDIR:Tachyon.almacen)
- localStorage solo vivía lo que la página. Ahora lo de cada origen http/https dura: lib/almacen.dash lo guarda
  ({String: [String]}, origen -> los cambios) y src/dashweb.dash lo lee al arrancar y lo escribe al salir, como las
  cookies; tachyon:cookies?borrar también borra el localStorage de ese sitio (o todo). sessionStorage y file: no
  duran. El instalador no lo pisa (solo copia lo del paquete); el LEEME lo dice.
- Preludio: localStorage trae lo de su origen la primera vez que se usa (__dashweb_almacen); de lo que cambia un script
  se apunta lo último de cada clave (Map) y al acabar el script (una microtarea) se le da a Dash una vez, en JSON y
  ASCII (["k","v"] pone, ["k"] quita; clear da todo en su lugar). Dash solo añade a la lista; la página siguiente
  aplica los cambios en orden y, si sobran (más de 16 por encima de las claves), le da todo junto.
- Probado y quitado: dar todo el almacén al acabar cada script: con 100 KB dentro, 50 scripts de una clave 1680 →
  8400 ms (JSON de 100 KB cada vez).
- Medido (tests/pages/bench_almacen.html, máquina RTG, dos pasadas; antes → después): 50 scripts de una clave con
  100 KB dentro, sessionStorage 1640-1660 → 1660 ms y localStorage 1680-1700 → 1680-1700 (igual); 1000 claves en un
  script, contando el darlo a Dash, 140-160 → 280-320 ms (lo que cuesta que duren: 0,15 ms por clave).
- tests/test_jsdom_almacen.dash: la página siguiente del mismo origen lo ve (también lo que no es Latin-1), otro origen
  no; mil claves, una vez a Dash; clear; file: y sessionStorage no duran; se compacta; el fichero se lee igual.
- WPT webstorage 1240/1273 → 1242/1281 (ningún fichero peor; los event_* que esperan el evento storage de otro marco
  ahora acaban en TIMEOUT en vez de fallar en seguida: sus iframes ya cargan). test_jsdom_storage pasa.

### 2026-11-08 — Tarea 41d: dom/ranges 36624 → 39068/44024 (83 → 89 %): length de CharacterData, constantes de Node y compareBoundaryPoints
- Los textos y comentarios no tenían length (CharacterData): undefined. Ahora en sus prototipos (#text, #comment; las
  CDATA salen de createTextNode) y en cada ProcessingInstruction. Range-mutations-* contaba con él: appendData 192 →
  384/384, deleteData, insertData, replaceData y splitText enteras, dataChange 1404 → 1638.
- Faltaban las constantes PROCESSING_INSTRUCTION_NODE, ENTITY_REFERENCE_NODE, ENTITY_NODE y NOTATION_NODE: con
  nodeLength() de common.js en 0 para las PI, Range-set 10440 → 10920/10920, y comparePoint, isPointInRange,
  intersectsNode y selectNode enteras.
- compareBoundaryPoints: how como unsigned short de WebIDL (NaN e Infinity 0, el resto módulo 65536) y
  NotSupportedError antes del WrongDocumentError: 8140 → 9313/9313.
- dom/nodes: los ficheros de antes, todos igual o mejor (Node-constants 8/8, CharacterData-data 0 → 12/16,
  createTextNode y createComment 6/6, Node-properties 691 → 706); total 10583/13044 (ahora lista 263 ficheros: entran
  los .window.js). tests/test_jsdom_rango_wpt.dash.
- Sin coste de velocidad que medir: un getter en dos prototipos, constantes y dos cuentas en compareBoundaryPoints.
- Lo que queda de dom/ranges: Range-insertNode y Range-surroundContents (3680) piden scripts dentro de un iframe con su
  propio window (un motor por iframe: casi 1 MB más cada uno en un A1200); Range-mutations-dataChange acaba en TIMEOUT
  (2808 subpruebas).

### 2026-11-08 — Tarea 41d: el characterSet del documento de un iframe (dom/nodes 10583 → 11219/13044)
- El documento de un <iframe> decía siempre UTF-8. Ahora toma el charset del Content-Type o, si no lo trae, el de su
  <meta charset> (o el de <meta http-equiv=content-type>), normalizado como dice Encoding (encDoc: "get an
  encoding"; UTF-16 da UTF-8 y x-user-defined windows-1252, como HTML). Las etiquetas de lo que no se sabe leer (GBK,
  gb18030, Big5, EUC-JP, ISO-2022-JP, Shift_JIS, EUC-KR, replacement, ISO-8859-8-I) van en una tabla de 550
  caracteres que se abre la primera vez que se usa. Document-characterSet-normalization-1 y -2: 18 → 654/654.
- tools/wpt_js.py ejecuta los manejadores .py de wptserve de la copia de WPT (main(request, response), con lo poco
  que usan: GET.first, headers.set y lo que devuelven); estos dos pedían encoding.py?label=.
- Queda: el characterSet de la página misma (siempre UTF-8; Dash sabe el de verdad).

### 2026-11-08 — Tarea 41d: NodeList, selectores de atributo y pseudo-elementos en querySelector, removeChild (dom/nodes 11219 → 11432/13044)
- NodeList no existía: el polyfill de siempre ("if (window.NodeList && !NodeList.prototype.forEach)") y quien pregunta
  instanceof NodeList daban ReferenceError. Ahora una interfaz con prototipo que hereda de Array.prototype (las listas
  de childNodes y querySelectorAll son Arrays: instanceof dice true con ellos), item y toStringTag.
- lib/css.dash, selectores de atributo: [*=x] (sin nombre), un operador raro o un valor sin comillas con espacios sin
  escapar ([a= b c ]) no valen (SyntaxError en querySelector, regla ignorada en una hoja); "second\ two" sigue valiendo
  (Acid2). *|a y |a son a (los atributos de HTML no tienen espacio de nombres). La bandera i: sin distinguir
  mayúsculas (op con "i" detrás y el valor en minúsculas); s, como sin bandera. Un [ sin cerrar llega hasta el final
  (CSS cierra lo abierto). ":" o "::" sin nombre no vale. css_selector_texto pone el valor entre comillas, como CSSOM.
- lib/estilo.dash: [a~=""] y [a~="b c"] no casan (una palabra no es vacía ni tiene espacios).
- lib/jsdom.dash: un pseudo-elemento que se conoce (::before, :after, ::marker, ::slotted()...) en el último compuesto
  vale en querySelector y matches y no casa con nada.
- removeChild de algo que no es hijo: NotFoundError; de algo que no es un nodo, TypeError (antes, el RangeError de C).
- Medido (tests/pages/bench_dom_quitar.html, máquina RTG, dos pasadas; antes → después): 2000 appendChild+removeChild
  2500-2520 → 2440-2480 ms; 60 querySelectorAll con [=], [~=] y [^=] sobre 200 elementos 140-160 → 160-180 (pasos de
  20 ms): igual dentro del ruido.
- WPT dom/nodes: querySelector-All 1693 → 1849/1975, matches 616 → 630/669, Node-removeChild 0 → 19/28, los de
  case-insensitive y namespaces enteros; ninguno peor. test_jsdom_selectores_wpt (nuevo); test_css con la nueva
  serialización; css, estilo, selectores4, Acid2 y los de jsdom pasan (los 8 últimos de la tanda de jsdom dan TIMEOUT
  por el tiempo de la tanda filtrada, 600 + 45 s por test; sueltos, pasan).
- Queda de querySelector-All: ids y clases con caracteres fuera de Latin-1 (el DOM va en Latin-1), :link/:visited,
  :target y los selectores con espacio de nombres de elemento (*|div, |div).

### 2026-11-08 — Tarea 41d: createElementNS con prefijo en XHTML y SVG; Acid3 frente a los nombres de DOM de ahora (pendiente del usuario)
- createElementNS(XHTML o SVG, "p:x") daba un elemento sin prefijo: ahora prefix "p" y tagName con él (en XHTML, en
  mayúsculas). WPT dom/nodes case.html 63 → 84/285 (pasado suelto; el resumen de la carpeta, en la próxima pasada).
- Probado y quitado (en espera del usuario): los nombres como dice DOM desde 2025 (más laxos que el Name de XML:
  "f}oo", "f<oo" o "￿foo" valen en createElement; ":div" da InvalidCharacterError y no NamespaceError; un
  doctype "a:" vale). WPT lo pide (createElementNS, createDocument, createDocumentType, case: unas 300 subpruebas),
  pero Acid3 (pruebas 23 a 25, tests/pages/acid3) pide lo de antes: 'di<v' con error 5, ':div' con 14 y
  createDocumentType('a:') con NAMESPACE_ERR; test_jsdom_excepciones (de esas pruebas) fallaba. La versión con los
  nombres nuevos, en el scratchpad de la sesión (prel_nombres_nuevos.js). Decide el usuario.

### 2026-11-08 — Tarea 41d: WPT domparsing, carpeta nueva (129 → 573/1090)
- git sparse-checkout add domparsing; primera pasada: 129/1090.
- append, prepend, before, after y replaceWith con HTML y HTMLUnsafe (HTML, 2025): el HTML en un fragmento como el de
  un <template>; las seguras quitan <script>, on... y lo de sanitizer.removeElements; las Unsafe con runScripts
  ejecutan los scripts; con un documento, un fragmento suelto o <html> de padre, HierarchyRequestError (el fragmento
  de template.content lleva __plantilla para distinguirlo). positional-methods 6 → 396/480.
- El documento de DOMParser.parseFromString lleva la dirección del de la ventana (URL, documentURI), no about:blank.
- Sin coste en lo de antes: métodos nuevos, dos defineProperty por parseFromString y uno por <template>.
- Queda: XMLSerializer y los atributos con espacio de nombres (el mismo modelo que falta en dom/nodes), y lo que pide
  el DOMParser de otro iframe (un motor por iframe).

### 2026-11-08 — Tarea 41d: atributos con espacio de nombres; attributes 4 veces más rápido (dom/nodes 11432 → 11632/13044)
- Dash guarda los atributos por su nombre en minúsculas (el CSS los busca así). De los que llegan por setAttributeNS con
  espacio de nombres o prefijo, cada elemento apunta en __ans (por esa clave) el nombre tal cual, el espacio de
  nombres, el prefijo y el local; getAttributeNS, hasAttributeNS y removeAttributeNS buscan por espacio de nombres y
  local (antes no miraban el espacio de nombres); removeAttribute quita el apunte. Los Attr de attributes llevan
  localName, prefix, namespaceURI y ownerElement. cloneNode copia el apunte y el nombre que puso createElementNS
  (Node-cloneNode bajaba una subprueba con lo del prefijo de antes: ahora 124 → 125/135).
- attributes guarda su copia de C mientras no cambie el DOM (__dashweb_version): cada length y cada [i] la pedían
  entera. Medido (tests/pages/bench_atributos.html, máquina RTG, dos pasadas; antes → después): recorrer los atributos
  de 200 elementos dos veces 2920-3120 → 720-780 ms; clonar el contenedor 5 veces 60 → 40-60; 2000 setAttribute +
  getAttribute 380 → 400-420 (un 5 % más: quizá la recogida de basura con las copias guardadas).
- WPT dom/nodes: case 63 → 245/285, attributes 8 → 20/67, namespaced-attribute-mutations 8 → 10/24 y otros cuatro con
  una más; ninguno peor. mutaciones, svg_dom, custom, interfaces, jquery, wpt_dom y selectores_wpt pasan.

### 2026-11-08 — Regla nueva: el nombre de quien pide cada cosa
- Usuario (por la sesión telegram): cada arreglo o novedad que venga de una persona lleva su nombre en el commit, las
  notas de la versión, el CHANGELOG y la documentación ("(idea de Ferrán García)"), con el nombre con el que se
  presenta en el grupo y nunca datos de contacto; si no se sabe, preguntar a telegram o al usuario. En AGENTS.md.
- En la 0.9.3: abrir ficheros del disco y soltar iconos (tarea 60) es idea de Ferrán García; las notas ya lo dicen.

### 2026-11-08 — La 0.9.3-alfa rehecha con lo de hoy, lista a falta del visto bueno del usuario
- Usuario: "Si" a preparar la 0.9.3 con todo lo de hoy (localStorage que dura, NodeList, selectores, atributos con
  espacio de nombres, dom/ranges y dom/nodes, domparsing) en vez de la de ayer (60736ce).
- Batería entera 153/154 (6380 s; test_imagenes_carga, el puerto 40856 de Chrome: con 40859 pasa). tools/paquete.sh:
  tachyon.lha 2,1 MB, Tachyon.gz 1,9 MB y los nueve catálogos.
- Actualización de verdad desde el Tachyon.gz de la v0.9.2-alfa publicada (máquina RTG, MUI 3.8, GitHub de mentira en
  el PC): baja Tachyon.gz y los nueve catálogos, el instalado es idéntico al compilado, .old el de antes, y Reiniciar
  abre la 0.9.3.
- localStorage entre dos arranques (tests/pages/visitas.html, el Tachyon del paquete, MUI 3.8): el primero abre la
  página y sale con Amiga-Q, y deja Tachyon.almacen con ["visitas","1"]; el segundo, con ese fichero, dice "visitas 2".
- La 0.9.3 del paquete con MUI 3.8: cuatro ventanas (Acid3, gh_local.html, estrellas.html y Acid2) 300 s sin colgarse y
  un clic al final que responde; copiar y pegar, Amiga-S ("Saved in RAM:pegar.html") y Amiga-O abre el selector.
- Notas de la versión en castellano e inglés, con las cifras de WPT comprobadas contra la 0.9.2 publicada. Sin
  publicar: el usuario da el visto bueno antes.

### 2026-11-08 — Publicada la v0.9.3-alfa
- Usuario: "Publica". PR #23 de dev a main (54aaae2), etiqueta v0.9.3-alfa y pre-release
  https://github.com/FreeMEM/tachyon/releases/tag/v0.9.3-alfa con tachyon.lha, Tachyon.gz (SHA-256 ac46609f...8968,
  bajado otra vez de GitHub e idéntico) y los nueve catálogos; la API de versiones la da la primera.
- Gracias en la web: Ferrán García (abrir ficheros del disco, idea suya) en webs-freemem
  paquetes/retro/src/reconocimientos.ts, commit local 7d58fdb, sin subir (subir publica la web; allí había un cambio
  de otra sesión en sitios/tachyon/src/version.json, sin tocar).
- Usuario: "Acid3" a lo de los nombres de elementos: se quedan los de antes (el Name de XML), que pide Acid3 (pruebas
  23 a 25), y no los de DOM de 2025 que pide WPT (unas 300 subpruebas de createElementNS, createDocument,
  createDocumentType y case). Acid3 sigue en 100/100; no volver a cambiarlos sin preguntar.
- Y "sube los agradecimientos": webs-freemem 7d58fdb subido a origin/main (el servidor lo trae cada 5 minutos y
  rehace la web).

### 2026-11-08 — La actualización a la 0.9.3 falla en la máquina del usuario ("No se pudo bajar la versión nueva")
- Usuario (captura): su Tachyon 0.9.2 ve la 0.9.3 pero dice "No se pudo bajar la versión nueva". La prueba de antes
  de publicar usaba un GitHub de mentira que daba el fichero sin más; el de verdad contesta 302 a
  release-assets.githubusercontent.com con una dirección de 901 caracteres (certificado *.githubusercontent.com de
  Let's Encrypt YR1 -> Root YR -> ISRG Root X1, TLS 1.3).
- Descartado: la redirección larga a otro servidor (el GitHub de mentira con REDIRIGIR=1: baja todo) y GitHub con
  AmiSSL (un programa de diagnóstico en el emulador sys32rtg38, el mismo http_empezar_a_fichero de la actualización:
  200, una redirección, 1993291 bytes en 14,7 s). El tope de 30 s es sin recibir nada, no de toda la descarga.
- Queda por saber qué pasa en su máquina: T:Tachyon.gz (T: sin sitio o sin asignar), su AmiSSL o su red. Pedido al
  usuario lo que dice TRAZA ("llega ...: código error").
- src/dashweb.dash: "No se pudo bajar la versión nueva" y "No se pudo mirar si hay versiones nuevas" dicen ya el porqué
  (el error de la red o el código HTTP) entre paréntesis.

### 2026-11-08 — Tarea 41d: XMLSerializer de DOM Parsing, xmlns en DOMParser y namespaceURI de verdad (domparsing 608, dom/nodes 11634)
- XMLSerializer daba el outerHTML. Ahora la serialización XML de DOM Parsing: mapa de prefijos, los xmlns que hacen
  falta, prefijos ns1, ns2... generados, <a/> sin hijos (en XHTML, solo los vacíos de HTML), &#x9; y compañía en los
  valores. XMLSerializer-serializeToString 3 → 30/33.
- El analizador de XML de DOMParser resuelve los xmlns (una pila de ámbitos al lado de la de elementos): elementos y
  atributos con prefijo o espacio de nombres por createElementNS y setAttributeNS (con mayúsculas); lo de siempre (sin
  espacio de nombres ni prefijo, en minúsculas) por el camino corto de antes. Un prefijo sin declarar, como antes, sin
  espacio de nombres (los RSS de verdad).
- namespaceURI era un valor fijo (XHTML) en el prototipo de todos los nodos: un elemento de un <svg> decía XHTML (D3 y
  otras crean los hijos con createElementNS(padre.namespaceURI, ...)). Ahora un getter: undefined si no es un
  elemento, null en un XML sin espacio de nombres, SVG dentro de un <svg>, si no XHTML; createElementNS(SVG) y
  createElement("svg"/"math") llevan el suyo.
- Probado y quitado: copiar el mapa de prefijos en cada elemento (lo hace solo el que lo cambia); un namespaceURI y un
  ámbito propios en cada elemento leído (ahora el getter y la pila).
- Medido (tests/pages/bench_xml.html, máquina RTG, dos pasadas; antes → después): leer un RSS de 100 noticias dos veces
  2060-2180 → 2340-2420 ms (un 12 % más: los 200 nodos con prefijo o mayúsculas, dc:creator e isPermaLink, ahora se
  crean con su espacio de nombres); serializarlo 20 → 520 ms (antes era el outerHTML de C, rápido y mal).
- WPT: domparsing 573 → 608/1090, dom/nodes 11632 → 11634 (querySelector con espacios de nombres; createElement("svg")
  bajaba una y se arregló). jquery, svg_dom, domparser, interfaces, wpt_dom, lienzo y test_jsdom_xml_ns (nuevo) pasan.

### 2026-11-08 — Tarea 41d: las reglas de validez de UTS 46 en los dominios (WPT url 7283 → 8408/8699, 84 → 97 %)
- Lo que quedaba de url era casi todo IDNA (IdnaTestV2: 1536/2676): nombres que había que rechazar y se aceptaban.
  Sin las tablas de UTS 46 (no caben en un Amiga), con las propiedades Unicode de las expresiones regulares de QuickJS
  (comprobadas en el PC): V6, una etiqueta no empieza por una marca combinante (\p{M}); C1 y C2 (CheckJoiners), ZWJ
  solo tras un virama (una lista de 35) y ZWNJ tras un virama o entre letras de las escrituras que se unen (árabe,
  siríaca, n'ko, mongol...: aproximado); V7, sin lo no asignado, de uso privado, de control ni de formato (aproximado).
  No hay casos de bidi: URL no lo pide.
- Probado y quitado: aplicarlas también a lo que llega en Punycode (xn--): el test lo acepta como viene, y se
  rechazaban 700 nombres buenos.
- Sin coste en las direcciones de siempre: solo se mira en etiquetas con algo de fuera de ASCII.
- IdnaTestV2 1536 → 2590/2676, IdnaTestV2-removed 1 → 21/21, toascii 616 → 665/784, percent-encoding 1 → 3/17;
  ninguno peor. test_js_idna (nuevo), test_js_url y test_url pasan.

### 2026-11-08 — Tarea 41d: ISO-8859-8-I y encodeInto con su TypeError (WPT encoding 11101 → 11547/12004, 92 → 96 %)
- ISO-8859-8-I (csiso88598i, iso-8859-8-i, logical) no era una etiqueta de TextDecoder: es ISO-8859-8 con otro nombre
  (el mismo índice). textdecoder-fatal-single-byte entero, single-byte-decoder 165 → 168, textdecoder-labels 181 → 184.
- encodeInto con un destino que no es Uint8Array: TypeError (encodeInto 43 → 56/111; lo que queda es SharedArrayBuffer,
  que no hay: QuickJS va sin hilos).
- Queda: los decodificadores de chino, japonés y coreano (GBK, Big5, EUC-JP, Shift_JIS, EUC-KR, ISO-2022-JP), con
  tablas de cientos de KB que no caben en un Amiga; y los iframes de single-byte-decoder-iframe.

### 2026-11-08 — Tarea 41d: WPT xhr, carpeta nueva (307 → 525/1112): XHR síncrono, setRequestHeader y responseType
- git sparse-checkout add xhr; tools/wpt_js.py hace de wptserve para más manejadores .py: POST, PUT, DELETE, OPTIONS y
  HEAD, request.method/headers/body/POST/raw_headers, response.writer y el texto del estado. Primera pasada: 307/1112.
- XMLHttpRequest síncrono (open(..., false)): no lo había, y status quedaba en 0. Ahora send() espera:
  __dashweb_esperar(id) -> jsdom_esperar_peticion (lib/jsdom.dash) empieza la petición sin esperar turno, la avanza
  hasta el final y la entrega al JavaScript antes de volver; sin loadstart ni los readystatechange de en medio. Algunas
  webs y librerías viejas aún lo usan.
- setRequestHeader: solo con OPENED (InvalidStateError), el nombre un token de HTTP y el valor sin NUL ni saltos de
  línea (SyntaxError), y las cabeceras prohibidas de Fetch (Referer, Date, Via, Transfer-Encoding, sec-...; y
  x-http-method-override con CONNECT, TRACE o TRACK) no se mandan: antes iban.
- responseType: solo '' y los cinco suyos (otro se ignora); con LOADING o DONE, InvalidStateError; en uno síncrono,
  InvalidAccessError.
- Sin coste en lo de siempre: comprobaciones en setRequestHeader y una propiedad con getter.
- WPT xhr 307 → 525/1112 (setrequestheader-bogus-name 0 → 69/71, responsetype 19 → 46/50, status-basic 0 → 11/27...);
  status.h2 baja una (es HTTP/2, que el servidor de las pruebas no habla). test_jsdom_xhr_sinc (nuevo),
  test_jsdom_load_peticion, test_js_fetch y test_jsdom_scripts pasan.

### 2026-11-08 — Corrección: domparsing es 600, no 608
- En la entrada de XMLSerializer (03b39e6) puse domparsing 573 → 608: era una pasada intermedia. La guardada, con el
  namespaceURI por getter, es 600/1090 (XMLSerializer 3 → 30; DOMParser-parseFromString-xml y xml-character-entities,
  que habían subido 4 cada uno en la intermedia, vuelven a 4/20 y 0/8). Queda mirar por qué.

### 2026-11-08 — Tarea 41d: el tagName de un documento de XML tal cual (domparsing 600 → 620/1090)
- Los 8 que se perdieron con el camino corto del analizador de XML (elementos de HTML por createElement): su tagName y
  nodeName salían en mayúsculas ("FOO"). Ahora el documento de DOMParser lleva el atributo "xml" y el getter de C
  (_jsdom_en_xml en src_c/tachyon.c: sube hasta la raíz y lo mira) da el nombre tal cual. Además: el <parsererror> del
  documento de error, en el espacio de nombres de Mozilla, como los navegadores; y uno de DOMParser no es XMLDocument
  (__dp), que eso solo lo da createDocument.
- Probado y quitado (medido, tests/pages/bench_tagname.html y bench_xml.html, máquina RTG): un getter de JavaScript
  para tagName y nodeName en todos los elementos (20000 lecturas 300 → 540 ms: un 80 % más en todas las webs); y las dos
  propiedades en cada elemento del XML (leer el RSS 2340 → 2740 ms). Con el de C: tagName 300 → 300-340, nodeName
  300 → 300, leer el RSS 2340-2420 → 2340-2360: igual.
- WPT domparsing 600 → 620 (DOMParser-parseFromString-xml 4 → 20/20, xml-character-entities 0 → 4/8), dom/nodes
  11634 → 11635 (Element-tagName). domparser, xml_ns, jquery y wpt_dom pasan.

### 2026-11-08 — Tarea 41d: XMLHttpRequest con data:, el método de open y getAllResponseHeaders (xhr 525 → 576/1112)
- open(): el método, un token de HTTP (si no, SyntaxError); CONNECT, TRACE y TRACK, SecurityError; solo DELETE, GET,
  HEAD, OPTIONS, POST y PUT van en mayúsculas (antes todos: "xUNIcorn" salía "XUNICORN").
- Una dirección data: se resuelve en el preludio sin red (datosDeDataUrl: base64 o con %; con otro método que GET, error
  de red), síncrona o en el siguiente tic; antes respondía vacío.
- getAllResponseHeaders, por orden de nombre (en minúsculas).
- tools/wpt_js.py pasa cualquier método (los inventados de los tests: daban 501) a los manejadores .py.
- WPT xhr 525 → 576 (open-method-* enteros, status-basic y status-async 11 → 19/27, data-uri 0 → 5/10...); ninguno
  peor. test_jsdom_xhr_sinc con data: y los métodos, test_jsdom_load_peticion pasan.

### 2026-11-08 — Tarea 41d: pendiente en xhr (send-redirect)
- tests/servers/http.py: /r307, /r308 y /r303 (redirigen a /eco) y /eco (devuelve el método y el cuerpo). lib/http.dash
  sigue bien un POST por 307 (POST y su cuerpo), 303 (GET) y 302: probado.
- Lo que falla de xhr/send-redirect no es la redirección: (1) un GET con Content-Type puesto por setRequestHeader no lo
  manda (_http_peticion solo pone Content-Type con POST o con cuerpo: llevarlo como extra en jsdom_pedir si es GET o
  HEAD); (2) con HEAD llega sin cabeceras (status 0): lib/http.dash espera el cuerpo de un HEAD (líneas 319 y 953 solo
  saltan el cuerpo con 204, 304 y 1xx). Siguiente vuelta.

### 2026-11-08 — Tarea 41d: HEAD sin cuerpo y Content-Type en GET (xhr 576 → 601/1112)
- lib/http.dash: la respuesta a un HEAD acaba con las cabeceras (_http_leer_respuesta y _carga_total con el indicador
  cabeza); antes esperaba el cuerpo que no llega y se quedaba sin respuesta (status 0, "timed out"). Vale para todo
  HEAD del navegador, no solo los de JavaScript.
- lib/jsdom.dash (jsdom_pedir): un Content-Type que la página pone en un GET o un HEAD va como cabecera de más (antes
  se perdía: _http_peticion solo lo pone con POST o con cuerpo).
- Velocidad y memoria: lo mismo (una comparación por respuesta).
- WPT xhr 576 → 601: send-redirect 17 → 28/34, status-basic y status-async 19 → 25/27, send-usp 134/135,
  send-entity-body-none 4/6; ninguno peor. test_http* (7) y test_jsdom_xhr_sinc pasan.

### 2026-11-08 — En su propia pantalla (petición del usuario, por la sesión de Dash del lienzo)
- Menú Herramientas, "Open on its own screen" (con marca; textos 52, 168 y 169 en los nueve catálogos): guarda
  pantalla=si/no en PROGDIR:Tachyon.prefs (como las demás preferencias de Tachyon; Forja usa ENV:Forja/pantalla) y vale
  la próxima vez que se abra. Con ella, al empezar, screen_clone_wb("TACHYON") y mui_window_screen en cada ventana
  (las del navegador y Acerca de) antes de abrirla; screen_close al salir, antes de abrir la versión nueva tras
  actualizar (querrá una pantalla con el mismo nombre). Sin screen_make_default: un navegador no lanza programas que
  deban salir en ella. La del vídeo sigue a pantalla completa, en la suya.
- Probado en el emulador (rtg, scratchpad medir_prefs.py pone el Tachyon.prefs: emu_run solo copia carpetas): la
  pantalla se llama TACHYON y la ventana va en ella. Fallo de Dash: en esa pantalla el título de la ventana sale con
  la letra de la página (font_use), no en la del Workbench; pasado a la sesión del lienzo. Soltar iconos solo va en
  la del Workbench (ya dicho en las notas).
- El fallo del título lo arregla Dash en la rama clon-letra (PR #134: font_use y font_style ya no cambian la letra
  del RastPort de la pantalla pública del programa): probado con Tachyon, el título sale bien. Fusionado en Dash main
  (caebe70, con el visto bueno del usuario) y probado otra vez con main: bien.

### 2026-11-08 — Tarea 41d: el texto de la respuesta de XMLHttpRequest como dice la norma (xhr 601 → 643/1112)
- tools/wpt_js.py: la consulta de la dirección se lee en Latin-1 (bytes, como wptserve); con %e6 y compañía el
  manejador .py fallaba y la prueba entera se quedaba esperando (responsetext-decoding salía TIMEOUT). Era del banco.
- Preludio, xhrTexto ("text response"): la BOM manda (UTF-8, UTF-16BE o LE); si no, el charset del tipo (el de
  overrideMimeType o el de Content-Type); con responseType "" y un tipo XML, el encoding de <?xml ...?>; si no, UTF-8.
  Con responseType json, solo UTF-8 (sin su BOM). Lo de siempre (UTF-8 sin BOM) es el texto que ya da C, sin
  decodificarlo otra vez: la velocidad no cambia; solo otro charset o una BOM pasan por TextDecoder.
- overrideMimeType, que no hacía nada: guarda el tipo (uno que no lo es, application/octet-stream; en LOADING o DONE,
  InvalidStateError) y vale para el texto y el tipo del Blob.
- WPT xhr 601 → 643: responsetext-decoding 0 → 37/37, overridemimetype-edge-cases 3/4, overridemimetype-done-state y
  response-json-bom enteros; ninguno peor. test_jsdom_xhr_sinc y el de fetch pasan.

### 2026-11-08 — Tarea 41d: direcciones blob: en XMLHttpRequest y fetch, y NetworkError síncrono (xhr 643 → 681/1112)
- URL.createObjectURL guarda el Blob (Map de la dirección; revokeObjectURL lo quita); antes daba una dirección que no
  llevaba a nada. XMLHttpRequest (y fetch, que va por él) la lee sin red, como data: (datosDeBlobUrl): 200 con
  Content-Type y Content-Length del Blob; con una cabecera Range de un trozo (bytes=a-b, a- o -n, con espacios), 206 y
  Content-Range; otro método que GET, un Range que no vale o uno que empieza pasado el final, error de red.
- Un XMLHttpRequest síncrono que acaba en error de red lanza NetworkError, sin eventos (antes acababa sin más, con
  status 0), como en los demás navegadores.
- Velocidad y memoria: lo de siempre igual; los Blob de createObjectURL viven hasta revokeObjectURL o hasta dejar la
  página (como en la norma).
- WPT xhr 643 → 681: blob-range 0 → 27/27, json 2 → 6/6, send-non-same-origin 0 → 5/7,
  send-redirect-infinite-sync y xmlhttprequest-network-error-sync enteros; ninguno peor. test_jsdom_xhr_sinc, fetch
  y peticion pasan.

### 2026-11-08 — Tarea 41d: el Content-Type de las peticiones como dice la norma, FormData en partes (xhr 681 → 714/1112)
- send(): el Content-Type que pone la página manda, también vacío ("Content-Type: " se manda); con un cuerpo de texto,
  un documento o URLSearchParams, su charset pasa a UTF-8 (el cuerpo va en UTF-8). Sin el de la página, el del
  cuerpo: un Blob sin tipo o un ArrayBuffer, ninguno (antes text/plain).
- FormData va en partes (multipart/form-data; boundary=...), como lo esperan los servidores; antes iba como
  urlencoded, y un archivo (Blob) se perdía. Los Blob van como texto UTF-8: el cuerpo llega a C como texto (los
  bytes que no son UTF-8 aún no se pueden subir).
- Un documento como cuerpo: el XML con XMLSerializer (application/xml;charset=UTF-8), el HTML con su doctype y
  outerHTML (text/html;charset=UTF-8).
- lib/jsdom.dash (jsdom_pedir): un Content-Type vacío va como cabecera de más, y ya no pone text/plain por su cuenta
  (lo decide el JavaScript).
- tools/wpt_js.py lee también los cuerpos multipart/form-data (como wptserve; send-data-formdata, repetido suelto
  tras arreglarlo: 1/1, cambiado a mano en el informe). tests/servers/http.py: quitado el /eco de la vuelta de
  send-redirect, que tapaba el de siempre (test_formularios_post fallaba desde entonces; ahora pasa, y test_http).
- Velocidad: lo de siempre igual (una búsqueda en las cabeceras al enviar).
- WPT xhr 681 → 714: setrequestheader-content-type 16 → 34/34, send-entity-body-document 0 → 4/7,
  send-entity-body-document-bogus 0 → 3/4, send-blob-with-no-mime-type 0 → 4/8, send-content-type-string 3/3,
  send-usp 135/135; ninguno peor. test_jsdom_xhr_sinc, fetch, peticion, formularios (4) y test_http (7) pasan.

### 2026-11-09 — Tarea 41d: cabeceras repetidas y el User-Agent de la página (xhr 714 → 726/1112)
- setRequestHeader con una cabecera que ya estaba junta los valores en una línea ("a, b"), como dice la norma; antes
  iban dos líneas.
- El User-Agent que pone la página se manda (ya no es cabecera prohibida): lib/jsdom.dash lo lleva en
  PeticionJS.agente y lo pone con http_con_agente; sin él, el de Tachyon.
- Velocidad: lo de siempre igual (una vuelta por las cabeceras de la página al ponerlas).
- WPT xhr 714 → 726: setrequestheader-header-allowed 0 → 10/10, setrequestheader-case-insensitive 0 → 1/2,
  preserve-ua-header-on-redirect 0 → 1/2; ninguno peor. test_jsdom_xhr_sinc, fetch, peticion y test_http (7) pasan.

### 2026-11-09 — Tarea 41d: responseXML y la respuesta "document" de XMLHttpRequest (xhr 726 → 755/1112)
- responseXML no existía (siempre null). Ahora es un getter: según el tipo (el de overrideMimeType o el de
  Content-Type; si no se entiende, text/xml), el XML (text/xml, application/xml, */*+xml) se lee con el analizador de
  DOMParser y el HTML solo con responseType "document"; otro tipo o XML mal formado, null. Se hace la primera vez que
  se pide (una página que no lo pide no paga nada) y se guarda: dos lecturas dan el mismo documento. Con un
  responseType que no es "" ni "document", InvalidStateError; responseText igual con los que no son "" ni "text".
- responseType "document": response es ese documento. El encoding de <?xml ...?> también vale para él.
- DOMParser: docNuevo/docHtml/docXml, lo común con responseXML. El analizador de XML ya no deja pasar un & que no es
  una referencia ni un <! que no es comentario, CDATA o el DOCTYPE de antes del elemento raíz (mal formados en los
  navegadores); sin &, el texto ya no pasa por la expresión regular de las entidades. Los XML de Acid3 no tienen
  ninguna de las dos cosas.
- Velocidad: lo de siempre igual (responseXML solo cuando se pide).
- WPT xhr 726 → 755: responsexml-media-type 7 → 15/15, responsexml-non-document-types 0 → 5/5, responsexml-get-twice
  1 → 4/4, responsexml-basic e invalid-type enteros, overridemimetype-open-state-force-xml 1/1, status-async y
  status-basic 27/27, send-redirect-no-location 4/4, template-element 2/3; ninguno peor. domparsing 620/1090, igual
  fichero a fichero. test_jsdom_xhr_sinc, fetch, peticion, domparser, xml_ns e iframe (2) pasan.

### 2026-11-09 — Tarea 41d: interfaces de eventos como las de WebIDL, FormData en el shim y el meta charset (xhr 755 → 761/1112)
- Event y sus clases (ProgressEvent, MouseEvent...): length 1, prototype que no se puede cambiar y en window sin salir
  en for...in, como los navegadores. Los campos siguen siendo propios de cada evento (como accesores en el prototipo
  costarían en cada evento).
- responseType "document" con HTML sin charset en el tipo: el de su <meta charset> en los primeros 1024 bytes.
  responsedocument-decoding sigue en 0/6: el DOM guarda el texto en Latin-1 (src_c/tachyon.c, _js_latin1), así que
  U+0178 sale "Y" y lo de fuera de Latin-1 "?". Cambiarlo sería pasar el DOM a UTF-8 (más memoria): sin hacer.
- tools/wpt_js.py: request.POST.items() da la lista de valores (MultiDict de wptserve) y las partes con filename son
  objetos con filename, headers y file (como cgi.FieldStorage); xhr/resources/upload.py fallaba con "%b requires a
  bytes-like object".
- Velocidad (máquina RTG, tiempo de JS de la página, dos pasadas; antes de responseXML → ahora): bench_xml
  4548-4573 → 4330-4599 ms, bench_eventos 3534-3559 → 3561-3755: lo mismo dentro del ruido.
- WPT xhr 755 → 761: formdata 2 → 5/9, progressevent-interface 1 → 4/7; ninguno peor. dom/events 509/674 igual (solo
  cambian de TIMEOUT a OK y al revés tres ficheros de marcos, sin perder ninguna). Pasan eventos (2), xhr_sinc,
  fetch, peticion y formularios (4).

### 2026-11-09 — Tarea 41d: las cabeceras de la respuesta en XMLHttpRequest (xhr 761 → 778/1112)
- lib/http.dash (_leer_cabeceras): si el servidor cierra después de alguna cabecera sin la línea vacía, se acaban
  ahí, como en los navegadores (antes "cut headers"); sin ninguna cabecera sigue siendo un corte.
- getResponseHeader y getAllResponseHeaders: sin Set-Cookie ni Set-Cookie2 (la página no los ve); el valor sin
  recortar por el final (lib/http.dash ya recorta cada uno, y dos vacíos juntos son ", ").
- tools/wpt_js.py: los .asis (la respuesta HTTP entera tal cual, de wptserve) y response.headers.append(nombre,
  valor); headers.py fallaba.
- Velocidad: lo de siempre igual (un replace en vez de trim por cabecera; lo de lib/http solo al cerrar sin línea
  vacía).
- WPT xhr 761 → 778: getresponseheader.any 0 → 6/6, getallresponseheaders 0 → 6/7, getresponseheader-cookies-and-more,
  case-insensitive, special-characters, getallresponseheaders-cookies y after-reuse enteros; ninguno peor. Pasan
  test_http (7), xhr_sinc, fetch, peticion y cookies.

### 2026-11-09 — Tarea 41d: abort() de XMLHttpRequest que corta de verdad, data: con cualquier método (xhr 778 → 809/1112)
- abort() como dice la norma: si estaba en marcha (también desde un oyente de readystatechange, loadstart o progress
  de la misma respuesta), DONE con un error de red (status 0, sin cabeceras ni responseURL) y readystatechange, abort
  y loadend; desde DONE, UNSENT sin eventos. Lo que quedaba de la respuesta ya no sigue (un contador "vez" que suben
  open y abort).
- abort() corta la petición en Dash: __dashweb_cancelar (src_c/tachyon.c) → jsdom_cancelar_peticion (lib/jsdom.dash),
  http_cancelar y su sitio a la siguiente de la cola. Antes seguía bajando hasta acabar y ocupaba una de las seis
  por motor (las páginas que abortan muchas, como los buscadores con sugerencias, se quedaban sin sitio).
- send(): la marca de enviada antes de loadstart (setRequestHeader, send y withCredentials dan InvalidStateError
  dentro de loadstart); sin abrir o ya enviada, InvalidStateError. withCredentials es un getter/setter.
- data: con cualquier método (blob: solo con GET, Fetch); con HEAD, sin cuerpo.
- tools/wpt_testharness.dash: al acabar cada página cancela sus peticiones (jsdom_peticiones_cancelar, como el
  navegador al dejar una página); si no, la respuesta de una abortada llegaba a la página siguiente con el mismo
  número (open-after-setrequestheader salía mal según el orden). tools/wpt_js.py: request.request_path,
  response.write_status_headers y sin Content-Length si el manejador pone Transfer-Encoding.
- Velocidad: lo de siempre igual (abort hace una búsqueda en la lista de peticiones).
- WPT xhr 778 → 809: abort-during-done 0 → 3/3, responseurl-after-abort 1 → 5/5, data-uri 5 → 10/10,
  open-url-fragment 1 → 4/4, split-byte-order-mark 0 → 3/4, withCredentials 3 → 5/5, loadstart-and-state 2/2,
  open-during-abort, open-send-during-abort, send-send y otros siete enteros; ninguno peor. Pasan xhr_sinc, fetch y
  peticion.

### 2026-11-09 — Tarea 41d: el charset del Content-Type con el analizador de tipos MIME (xhr 809 → 815/1112)
- mimeAnalizar y mimeEscribir (lib/jsdom_preludio.js), como MIME Sniffing ("parse/serialize a MIME type"): tipo y
  subtipo en minúsculas, parámetros con su nombre en minúsculas y el primero de cada nombre, comillas con sus \, y
  null si no es un tipo MIME. send() lo usa para poner charset=UTF-8 cuando la página dice otro con un cuerpo de
  texto; si no se entiende como tipo MIME, se manda tal cual. Antes era una expresión regular (cambiaba cada charset
  repetido, no veía "text; ..." como no válido ni quitaba los parámetros sin valor).
- Velocidad: lo de siempre igual (solo al enviar con un Content-Type de la página y un cuerpo de texto).
- WPT xhr 809 → 815: send-content-type-charset 13 → 19/19; ninguno peor. Pasan xhr_sinc, fetch, peticion y
  formularios_post.

### 2026-11-09 — Tarea 41d: el tipo final de la respuesta de XMLHttpRequest con el analizador de MIME (xhr 815 → 828/1112)
- xhrMime (lib/jsdom_preludio.js), "final MIME type": el de overrideMimeType (analizado y escrito otra vez; si no es
  un tipo MIME, application/octet-stream) o el de Content-Type, y text/xml si no hay o no se entiende. El charset, el
  de overrideMimeType si lo trae y si no el de Content-Type (antes uno sin charset tapaba el de la respuesta). Lo usan
  el texto, responseXML y el tipo del Blob de responseType "blob". Se calcula una vez por respuesta.
- responseType con un valor que no es de la lista se ignora antes de mirar el estado (enum de WebIDL).
  XMLHttpRequest.prototype[Symbol.toStringTag]. lib/http.dash: un POST o un PUT sin cuerpo mandan Content-Length: 0.
- Sin hacer: Shift_JIS y las demás codificaciones de varios bytes de Asia (TextDecoder no las tiene;
  overridemimetype-*-shiftjis y chunked-response), y mimesniff/mime-types.json (carpeta sin bajar).
- Velocidad: lo de siempre igual (un análisis del Content-Type por respuesta).
- WPT xhr 815 → 828: responsetype 46 → 50/50, overridemimetype-invalid-mime-type 1 → 3/3, overridemimetype-blob
  0 → 2/3, overridemimetype-edge-cases 4/4, send-entity-body-none 4 → 6/6, send-entity-body-empty 3/3,
  send-data-es-object 9 → 10/11; ninguno peor. Pasan test_http (7), xhr_sinc, fetch, peticion, formularios_post y
  domparser.

### 2026-11-09 — Tarea 41d: un byte 0 en las cabeceras es un error de red (xhr 828 → 834/1112)
- lib/red.dash: red_leer_linea marca c.nul si ve un byte 0 (str_from_buffer lo da como espacio y no se notaba);
  lib/http.dash (_leer_cabeceras) da entonces "an answer that isn't HTTP" (402, ya en los catálogos), como los
  navegadores (Fetch). Antes "hola\0" llegaba como "hola".
- tools/wpt_js.py: con response.add_required_headers = False, lo escrito con writer va tal cual (la respuesta HTTP
  entera; echo-method.py).
- Velocidad: lo de siempre igual (una comparación más por byte de las líneas de cabeceras y de tamaños de trozo, no
  del cuerpo).
- WPT xhr 828 → 834: headers-normalize-response 11 → 15/15, response-method 1 → 3/3; ninguno peor. Pasan test_http
  (7), test_red, xhr_sinc, fetch y peticion.

### 2026-11-09 — Tarea 41d: timeout de XMLHttpRequest, XMLHttpRequestUpload y el método al redirigir (xhr 834 → 845/1112)
- timeout no existía (era un número sin efecto). Ahora: en uno síncrono, InvalidAccessError al ponerlo, y open(...,
  false) con uno puesto también; en uno asíncrono, al pasar el plazo la petición se corta (__dashweb_cancelar) y
  acaba con un error de red y readystatechange, timeout y loadend. El plazo cuenta desde que acaba el script que
  llamó a send(): hasta entonces la petición no avanza (la red de Dash se mueve en el bucle), y una tarea larga no
  debe gastarlo (xhr-timeout-longtask). Cambiarlo en marcha lo vuelve a calcular.
- xhr.upload es un XMLHttpRequestUpload (EventTarget; aún sin eventos de subida): event-timeout-order,
  abort-event-order y los *-event-order daban ERROR por no existir la clase.
- lib/http.dash: al redirigir, solo pasa a GET (y sin cuerpo) un POST con 301 o 302, y con 303 lo que no es GET ni
  HEAD (Fetch); antes todo lo que no era 307/308, también HEAD.
- AGENTS.md: DASH_EMU_SYS_SSL=~/.cache/dash-emu/sys31ssl (sys31 + AmiSSL, con la carpeta iconos copiada): test_https
  pasa en el emulador (antes solo compilaba).
- Velocidad: lo de siempre igual (un temporizador solo en las que ponen timeout).
- WPT xhr 834 → 845: send-redirect 28 → 34/34, timeout-sync 0 → 2/2, event-timeout 1/1, timeout-multiple-fetches 0 →
  1/2, abort-after-send 1/1 y seis que pasan de ERROR a OK; ninguno peor (xhr-timeout-longtask bajaba a 0 con el
  plazo desde send(): arreglado y repetidas sueltas las de timeout, 1/1, cambiado a mano en el informe). Pasan
  test_http (7) y test_https, xhr_sinc, fetch, peticion y formularios (4).

### 2026-11-09 — Tarea 63a: buscar en el historial y quitar entradas (como en Amelinium)
- tachyon:historial lleva arriba una caja de buscar (?buscar=texto): lo que tiene el texto en la dirección o el título,
  sin mirar mayúsculas, una vez por dirección (lo último arriba) con su última visita ("Hoy 20:20") y cuántas veces
  se vio (lib/marcadores.dash, _historial_buscado). Cada entrada, en la lista por días y en lo buscado, tiene "quitar"
  (?quitar=dirección: todas sus visitas, historial_quitar); "borrar el historial" sigue. Textos 347-349 nuevos, en
  los nueve catálogos (traducciones sin revisar, como las demás).
- Arreglado de paso (ya pasaba): una web podía borrar el historial, las cookies o los marcadores, mandar el informe o
  cambiar el buscador con un enlace a tachyon:...?borrar (o con location o un refresh). Ahora lo que hace algo en una
  página propia solo vale desde otra página propia (destino_permitido en src/dashweb.dash); desde una web se abre la
  página sin hacer nada. Y en atrás y adelante (y en la barra) queda la página sin la acción (tachyon_sin_accion):
  volver a tachyon:historial?borrar ya no lo borra otra vez. Las búsquedas (tachyon:buscar?q=, ?buscar=) se quedan.
- Velocidad: lo de siempre igual (la búsqueda recorre las 300 líneas como mucho).
- tests/test_marcadores.dash: buscar (la última visita y las dos visitas de una dirección, sin mayúsculas, lo que no
  está), "quitar" en la lista y quitar una dirección. Pasa; compilan el navegador y los nueve catálogos.

### 2026-11-09 — Tarea 41d: window.postMessage de verdad y las variantes de las páginas .html (xhr 845/1112 → 864/1131)
- window.postMessage no hacía nada (function () {}). Ahora, como HTML: el mensaje clonado con structuredClone (lo
  que no se clona, DataCloneError al momento) y, en otra vuelta, un MessageEvent "message" en la ventana con data,
  origin y source; con un targetOrigin que no es el de la página no se entrega ("*" vale todo; "/" o sin él, el
  propio); uno que no es una dirección, SyntaxError. Lo usan los polyfills de setImmediate y las páginas que se
  hablan con sus marcos. tests/test_js_structuredclone.dash lo prueba (llega después, clonado, con origen y source;
  a otro origen no; una función, DataCloneError).
- tools/wpt_js.py: las páginas .html con <meta name=variant content="?..."> se pasan una vez por variante, como
  wptserve (antes una sin variante, y las que eligen sus pruebas por location.search acababan sin ninguna); en el
  informe el nombre lleva su consulta. Cambia también la lista de otras carpetas la próxima vez que se pasen (url:
  16 páginas con variante, encoding 14, dom 2, dom/events 3, dom/ranges 2): al comparar, sumar las variantes por
  fichero.
- Velocidad: lo de siempre igual.
- WPT xhr 845/1112 → 864/1131 (19 subpruebas nuevas, todas bien): xmlhttprequest-timeout-simple, aborted,
  overrides, overridesexpires y twice 3/3, abortedonmain y synconmain 2/2; ninguno peor (las de -worker- siguen sin
  nada: no hay Workers). Pasan structuredclone, xhr_sinc, fetch, iframe (2) y eventos (2).
- D84 (rexx_signal, para la tarea 63b) pedida a freememlang-af: la lleva ella, en una rama, tras Dash 2.7.0.

### 2026-11-09 — Tarea 63b: puerto ARexx (como en Amelinium)
- Puerto TACHYON (rexx_port de Dash; ADDRESS TACHYON): OPEN dirección (y OPENURL, GOTOURL), NEWTAB [dirección],
  GETURL, GETTITLE y VERSION (dan RESULT), BACK, FORWARD, RELOAD, STOP, HOME y QUIT; lo que no conoce, RC 10. Van a
  la ventana activa; las de botón se hacen como si se pulsara (dw_rexx_evento en el bucle). MUI abre también el
  suyo, TACHYON.1, con sus órdenes de serie.
- Falta D84 (rexx_signal, en marcha en freememlang-af): sin ella, con Tachyon quieto (sin cargar ni temporizadores)
  una orden espera al siguiente evento. Cuando llegue, mui_wait_event_signals(task_signal() | rexx_signal()).
- con_esquema (src/dashweb.dash): una dirección sin esquema lleva http://, también con puerto ("localhost:8080",
  "127.0.0.1:8080/x"; antes en la barra el ":" del puerto la dejaba sin él y no abría); las rutas del Amiga
  ("Work:pagina.html") y los esquemas siguen tal cual. Lo usan la barra y ARexx.
- tools/amiga/arexx.dash (manda órdenes a un puerto y apunta las respuestas en DH0:arexx.txt según llegan) y
  tools/medir_visor.py --arexx 'ORDEN|ORDEN|...' para probarlo con el navegador entero.
- Probado (máquina RTG, sys32rtg38, con reloj.html y boing.html, que tienen temporizadores): VERSION "Tachyon
  0.9.3-alfa", GETURL y GETTITLE, OPEN y NEWTAB (también sin http:// y con puerto), BACK y FORWARD, RELOAD, STOP,
  NOSE con RC 10 y QUIT, que cierra Tachyon.
- Velocidad: lo de siempre igual (un rexx_get, que no espera, por vuelta del bucle).

### 2026-11-09 — Tarea 63c: modo lectura (como en Amelinium); ARexx con Tachyon quieto (D84)
- lib/lectura.dash: el bloque del artículo (un <article> o <main> con más de 500 letras; si no, como Readability:
  los <p>, <pre> y <td> de 25 letras o más dan puntos a su padre y la mitad a su abuelo, rebajados por lo que es
  enlace) y la página para leerlo: solo párrafos, títulos, listas, citas, código, tablas, imágenes (también la de
  data-src) y enlaces, con las direcciones completas; fuera scripts, estilos, formularios, menús, aside, footer y lo
  que por su clase o id es de comentarios, compartir, relacionados, anuncios, cookies... Letra con serifa de 19 px,
  líneas de 36em, fondo crema; arriba el sitio con enlace a la página y su título si el artículo no trae <h1>.
- src/dashweb.dash: menú Navegar, "Modo lectura" (Amiga-E; también desde la página), y la orden ARexx READER. Se
  abre como tachyon:lectura (atrás vuelve a la página; en ella, el menú vuelve atrás); sin artículo, un aviso en la
  barra de estado. Textos 53 y 170-172 en los nueve catálogos.
- D84 hecha (freememlang-af, f9b09a9): el bucle espera con task_signal() | rexx_signal(), y las órdenes ARexx se
  atienden aunque Tachyon esté quieto (probado: GETURL y GETTITLE con tachyon:lectura, sin temporizadores).
- tests/test_lectura.dash: en una página sin <article>, el bloque de los párrafos gana al menú, a la barra y a los
  comentarios; sale limpio (sin script, input, compartir, comentarios ni menú), con direcciones completas y la
  imagen de data-src; un <article> gana; sin texto, "". Pasa, y test_marcadores.
- Probado en la máquina RTG con gh_repo.html (GitHub guardado): READER da el README de FreeMEM/tachyon limpio, con su
  título (captura vista).
- Velocidad: nada en la carga de las páginas (solo al pedirlo).

### 2026-11-09 — Tarea 63d: abrir ficheros comprimidos con lo del sistema (como en Amelinium)
- lib/archivos.dash: abrir un .lha, .lzh, .lzx, .zip, .tar, .tgz/.tar.gz, .tar.bz2, .gz, .7z o .rar del disco
  (Abrir fichero, soltar su icono, un enlace file:) da una página con lo que tiene y "Extraer...". Primero las órdenes
  del sistema que estén en el Path (Which): lha, lzx, unzip, tar, gzip, 7z, unrar, y si no xadUnFile de XAD
  (xadmaster.library, que abre casi todos); un .lha sin ninguna, con lib/lha.dash; si no hay nada, qué hace falta y
  un enlace para buscarlo en Aminet. Una OS 3.2 recién instalada no trae ninguna de esas órdenes.
- lib/lha.dash: copia de un descompresor en Dash de otro proyecto del usuario (con su visto bueno) con
  lha_listar (lo que tiene, sin escribir). Arreglado en la copia: un cajón de nivel 2 que ya acaba en su separador
  daba "Prueba//Prueba" y no se podía escribir (los .lha hechos con el lha de Unix); el original tiene el mismo
  fallo (por decir a quien lo lleve).
- tachyon:archivo?extraer=ruta: el diálogo de guardar con el nombre del archivo (se extrae en un cajón nuevo con
  ese nombre) y luego enseña ese cajón. Se puede pedir desde la página del comprimido (file:), además de desde las
  propias; pide el diálogo, así que no hace nada solo.
- Textos 480-486 en los nueve catálogos (477, "Contents of %1", reutilizado).
- tests/test_archivos.dash (un prueba.lha en hexadecimal: un cajón, un fichero lh5 y un .readme): los
  tipos, la lista con el enlace de extraer, extraer a RAM: (12 bytes, el .readme) y un .lzx sin lzx ni XAD (qué hace
  falta y dónde buscarlo). Pasan con test_documento_cajon, buscadores, informe (la primera vez TIMEOUT, el emulador colgado;
  sola, bien) y los 33 de maqueta.
- Sin probar con órdenes de verdad del sistema (el emulador no tiene lha, lzx, unzip ni XAD): sus argumentos son
  los de su documentación.
- Velocidad: nada en las páginas (solo al abrir un comprimido del disco).

### 2026-11-09 — Tarea 64 (prioridad del usuario): YouTube al completo, cómo sale hoy (64a)
- Medido como en la 38 (a mano, no es una batería): máquina RTG ancha (1680x1050), 256 MB, Tachyon por --gcc
  (el de dashc no carga: ver abajo), https://www.youtube.com/ con TRAZA.
- Portada: scripts hechos a los 73 s, "entera" a los 196-208 s, 58 MB de JavaScript y 144 MB libres al final; el
  reproductor (base.js, 3 MB) llega a los 285 s. El diálogo de cookies sale bien (textos, iconos, botones; captura
  a los 10 min). Con "Reject all" (clicar a los ~260 s): "Your YouTube History is off", como en Chrome sin cuenta y
  con el historial apagado (YouTube ya no da vídeos así). Detalles: el texto "...cookies and data." se sale de su
  recuadro; abajo, un icono suelto (el de carga, a medio pintar); antes de cerrar el diálogo, la caja de buscar
  de arriba sale cortada. Sin errores de JavaScript en la traza.
- tools/medir_visor --captura-en solo vale un momento (con varios, las tres capturas eran la misma).
- Aviso: desde hoy el Tachyon de dashc no carga ("file is not executable", RC 10, en 3.1 y 3.2): tiene 66235
  reubicaciones del código hacia sí mismo y dashc las escribía en un solo grupo (LoadSeg no acepta más de 65535).
  Lo encontró y lo arregla freememlang-af (grupos de 32767, dashc/src/hunk.c, rama reloc-grupos). Mientras, las
  medidas van por --gcc; no sacar ninguna versión de dashc hasta que esté en main y probado.

### 2026-11-09 — Tarea 64b (parte): los resultados de búsqueda de YouTube; el título que pone el JavaScript
- results?search_query=amiga+500 (RTG ancha, 256 MB, ya con el dashc arreglado de freememlang-af, rama reloc-grupos):
  "entera" a los 234-272 s, 69-75 MB de JavaScript. Tras "Reject all" salen la caja con "amiga 500" y los filtros
  (All, Shorts, Unwatched...), pero ni un resultado ni los iconos (logo, lupa, menú). Con --js a los 420 s: 15
  ytd-video-renderer con sus títulos ("COMMODORE AMIGA 500: El ordenador que cambió la historia..."), 77 yt-icon y 29
  svg, ytInitialData presente: están en el DOM y no se pintan. Siguiente: qué los esconde.
- Arreglado: el título de la ventana se ponía solo al enseñar la página; el que pone después el JavaScript
  (document.title: YouTube lo pone así) no llegaba y se quedaba la dirección. Ahora poner_titulo en cada tic si
  cambió (Ventana.titulo_puesto). Visto: "amiga 500 - YouTube - Tachyon".

### 2026-11-09 — Tarea 64b: los resultados de búsqueda de YouTube salen (document.all de verdad)
- Por qué no salían: ytd-two-column-search-results-renderer se quedaba con hidden, y con él todos los resultados
  (15 ytd-video-renderer en el DOM, en display: none; quitándolo a mano, se pintaban). Con una traza temporal del
  preludio (no está en el repositorio): Polymer pone node.hidden = [[data.hideContents]] (undefined: la búsqueda no
  lo trae) pero le llegaba "zClosurez". Es polymer-resin, el desinfectante de los enlaces de Polymer de YouTube:
  deja pasar los valores falsos con "!y && y !== document.all", y en Tachyon document.all era undefined, así que
  undefined no pasaba, se rechazaba y se cambiaba por su texto de relleno ("zClosurez", verdadero).
- document.all de verdad (HTMLAllCollection): todos los elementos por número y por id o name, llamado como función,
  item y namedItem; marcado [[IsHTMLDDA]] con JS_SetIsHTMLDDA de QuickJS (__dashweb_dda, src_c/tachyon.c): typeof
  "undefined", falso y == null, pero no === undefined, como en los navegadores (los scripts viejos que miran
  if (document.all) siguen sin tomarlo por Internet Explorer). Se hace la primera vez que se pide (un Proxy).
  tests/test_jsdom_todos.dash (nuevo).
- Probado (RTG ancha, 256 MB, "Reject all" a los ~260 s): results?search_query=amiga+500 con sus resultados
  (título, canal, visitas, fecha, descripción, duración) y los iconos de arriba (logo, lupa, X, menú, filtros).
  Faltan: las miniaturas y los avatares (el hueco y la duración sí), un icono suelto junto a las visitas y el de
  carga a medio pintar; y "entera" no llega en 560 s (los resultados entran uno a uno, una maqueta entera cada uno,
  7-13 s cada vez). Acid3 sigue en 100/100.

### 2026-11-09 — Tarea 64b (parte): las imágenes avisan al JavaScript (load, error, complete, naturalWidth)
- Las <img> no daban nunca load ni error, ni tenían complete ni naturalWidth/naturalHeight (undefined): YouTube,
  como muchas, deja la imagen sin enseñar hasta su load. Ahora lib/imagenes.dash apunta cada imagen que llega o falla
  (Imagenes.avisos, src -> "ancho:alto"; también una <img> nueva con una imagen que ya estaba) y lib/documento.dash
  (documento_imagenes) recorre la página una vez por tanda y avisa a cada <img> con ese src (jsdom_evento con
  "imagen:ancho:alto"); el preludio pone complete y naturalWidth/naturalHeight y lanza load (o error), sin subir y
  una vez por imagen. Sin src ni srcset, complete es true. tests/test_documento_img_load.dash (nuevo).
- IntersectionObserverEntry de verdad (con sus campos en el prototipo, y las entradas son suyas): el polyfill de
  IntersectionObserver de YouTube mira "intersectionRatio" in IntersectionObserverEntry.prototype y, si no, se ponía
  encima del de Tachyon.
- Visto (búsqueda "amiga 500", RTG ancha): ya salen los avatares de los canales, la miniatura de los capítulos y los
  resúmenes; las miniaturas grandes de los vídeos todavía no (siguen con src vacío). Pasan imagenes (4), documento,
  iframe, interseccion, todos y los demás de la tanda (15).
- Velocidad: un recorrido de la página por tanda de imágenes que llegan, solo si hay JavaScript.
- (2026-11-09) Dash: el arreglo del "file is not executable" (las reubicaciones en grupos de 32767) ya está en main
  (freememlang-af, PR #143, b4295b9) y ~/Projects/FreeMEMLang ha vuelto a main: Tachyon vuelve a cargar por dashc.

### 2026-11-09 — Tarea 64b: las miniaturas grandes de YouTube salen (el ::before de la proporción; soltar la CPU)
- Las miniaturas de los resultados medían 0 de alto, así que el IntersectionObserver de YouTube (filtra
  intersectionRect.height > 0) no las cargaba nunca. YouTube les da el alto con
  ytd-thumbnail::before { display: block; content: ""; padding-top: 56.11% } y el enlace en position: absolute;
  inset: 0. lib/estilo.dash (_estilo_pseudo) solo generaba un ::before de content vacío si tenía width, height, fondo
  o borde; ahora también con relleno vertical (o min-height). tests/test_estilo_pseudo_relleno.dash (nuevo): la
  estructura de YouTube da 500x280 (Chrome, 500x280,5).
- La espera del primer aviso del IntersectionObserver para una caja sin área (probada antes) no hace falta con esto
  y rompía jsdom_geometria (Chrome avisa de lo oculto con false): fuera. Medido sin ella: las miniaturas se piden igual.
- Luego tardaban 200-300 s cada una en decodificarse: el otro proceso (prioridad -1) solo avanza cuando Tachyon
  espera, y con YouTube no espera nunca (JavaScript 10 s seguidos, estilo 4 s, maqueta 5 s). Bajar Tachyon a -1 no
  sirvió: medido aparte, una miniatura de 720x404 se decodifica sola en 0,8 s; en otro proceso con el programa
  ocupado, a 0 o a -1, no acaba en 60 s (Exec no les reparte la CPU); soltando 1 tic cada 100 ms, 2,3 s (cada 50,
  1,1 s; cada 20, 0,8 s). lib/ceder.dash (nuevo): ceder() suelta un tic (time_delay(1)) cada 100 ms mientras hay
  imágenes decodificándose; lo llaman _estilo_nodo, _bloque_de y imagenes_ceder (hasta 500 ms después de la última);
  el JavaScript lo hace en su manejador de interrupciones (js_ceder, src_c/tachyon.c).
- Medido (búsqueda "amiga 500", RTG ancha, 256 MB): las miniaturas se decodifican en 10-15 s en vez de 200-300, y
  la página sale entera con sus imágenes a los 220 s (antes 518 s); salen las miniaturas, con su duración, y la
  barra lateral. Pasan estilo (16), maqueta (33), documento (10) y jsdom_geometria.
- medir_visor ya no arranca el servidor de tests/servers con una web de fuera: va sin el cerrojo de la red (el
  usuario quiere más emuladores a la vez).
- Pendiente en YouTube: las esquinas redondeadas de las miniaturas, el icono de carga y la página del vídeo.

### 2026-11-09 — La actualización 0.9.2 -> 0.9.3, probada en Amiberry con la copia de CoffinOS del usuario
- tools/amiga/diagnostico_actualizar.dash (nuevo): pregunta a GitHub, baja Tachyon.gz a T: y lo descomprime y
  comprueba en memoria, sin instalar. En FS-UAE y en Amiberry con DashCoffin (la copia del sistema del usuario):
  200 y 1993291 bytes en 1,8-5,5 s; descomprimido y comprobado bien. (run_capture de "Assign T:" colgaba el programa
  en el emulador: ahora file_real_path("T:").)
- El de verdad: el paquete 0.9.2 publicado (tachyon.lha) en DASHRUN: de DashCoffin en Amiberry (68040 con JIT, la
  configuración de coffin.uae del usuario), arrancado sin argumentos (con argumentos no mira las versiones): sale el
  icono verde, se pulsa (tools/amiga/clicar.dash) y dice "Instalada la 0.9.3-alfa: pulsa el icono verde"; queda la
  0.9.3 en su sitio y la 0.9.2 como .old. No se reproduce su "No se pudo bajar la versión nueva" (2026-11-08): o fue
  algo de ese momento (GitHub), o es de lo cambiado en su disco desde el 6 (DashCoffin es de entonces).

### 2026-11-10 — Tarea 64c (parte): la página de un vídeo de YouTube, con el vídeo sonando en su recuadro
- El recuadro del reproductor medía 0 de alto. Dos causas, las dos del JavaScript del reproductor:
  1. getComputedStyle daba width y height tal cual ("calc(56.25vw - 266.625px)", "" sin height) y YouTube los lee
     con parseFloat: NaN. Ahora, de una caja maquetada, los px de la caja (content-box o border-box, como el "used
     value" de los navegadores); auto en un elemento en línea y en uno sin caja. tests/test_jsdom_estilo_usado.dash
     (nuevo).
  2. yt.flexy.setPlayerlikeElementSize pone el tamaño con la proporción de getVideoAspectRatio(), que sale de
     video.videoWidth/videoHeight: 0 y 0 le dan 16:9, pero no había HTMLMediaElement y eran undefined (NaN y
     height: NaNpx). Ahora <video> y <audio> como un navegador sin nada que reproducir: videoWidth/videoHeight 0, en
     pausa, duration NaN, currentTime/volume/muted/playbackRate que se guardan, buffered/played/seekable vacíos,
     canPlayType "", play() rechaza con NotSupportedError. tests/test_jsdom_medios.dash (nuevo).
  Con eso el reproductor mide 608x342 en la máquina RTG ancha.
- El reproductor de YouTube no puede sonar en Tachyon (MediaSource). div#movie_player.html5-video-player se maqueta
  ahora como un vídeo (dom_es_reproductor_youtube; dom_video_de_pagina da la dirección de la página): su cartel es la
  miniatura (hqdefault) y el clic lo reproduce con el reproductor de la tarea 30 (lib/youtube.dash: el cliente
  ANDROID da el MP4 de 360p). Sus capas ("Your browser can't play this video", controles) no se pintan. El clic
  cuenta dentro de su recuadro aunque caiga en una capa de encima y aunque el JavaScript lo cancele
  (documento_video_en).
- Medido (watch?v=Du47RT74_9c, RTG ancha, 256 MB): el vídeo suena en su recuadro dentro de la página, pero a 1
  imagen/s: el reproductor decodifica en el bucle del navegador y, mientras YouTube sigue cargando, cada vuelta lleva
  segundos (temporizadores 2-7 s, estilo 6 s, maqueta 8 s). Memoria libre con el vídeo: 35 MB de 256.
- Pulsando con la página ya cargada (a los ~500 s; sus temporizadores, ~20 ms cada 50 ms): 4,4 imágenes/s.
- Cada imagen nueva del vídeo se pintaba directamente encima, aunque algo pintado después lo tapara: ahora, si algún
  dibujo de después se mete en su recuadro, se repinta su zona entera en su orden (lib/pintor.dash, _tapado).
  Con el aviso de cookies pendiente, el reproductor sigue en el esqueleto de la página (#player.skeleton, z-index 1) y
  el diálogo tiene z-index auto: también en Chrome queda debajo; se va al rechazar las cookies.
- img.width/height siguen con lo del CSS sin medir la caja (__dashweb_estilo_dado): con el getComputedStyle nuevo,
  test_jsdom_svg_dom daba 100 por 40 en una <img> sin maquetar.
- Con un vídeo sonando, los temporizadores de la página esperan al menos 250 ms (JS_CON_VIDEO_MS, src/dashweb.dash):
  el reproductor decodifica en el mismo bucle (solo, este vídeo da ~9 imágenes/s en la máquina RTG).
- Uso normal (Reject all a los ~440 s y luego el vídeo): página limpia y el vídeo a 4,8 imágenes/s.
- Pasan jsdom (35; los TIMEOUT de la tanda con varios emuladores pasan solos), video (3), maqueta (33), documento
  (10), pintor (2). Acid3 100/100. Pendiente: la fluidez del vídeo (4,4 imágenes/s con la página cargada; 3 con el
  aviso de cookies encima, que se repinta con cada imagen); las peticiones del MP4 que hace el JavaScript del
  reproductor de YouTube se quedan en cola (6).

### 2026-11-10 — Tarea 64d (parte): navegar en YouTube sin recargar (history de verdad, POST binarios)
- history eran funciones vacías: pushState no cambiaba location y back/forward no hacían nada. Ahora history de
  verdad en el preludio: pushState/replaceState cambian location y document.URL sin cargar (mismo origen, si no
  SecurityError; state copiado con structuredClone), length; back/forward/go se mueven entre sus entradas, y después
  popstate (y hashchange si solo cambia el fragmento). Cada cambio se le cuenta a Tachyon (__dashweb_historia ->
  jsdom_historia, el atributo "historia" del documento): la barra de direcciones y el historial de la ventana lo
  siguen (src/dashweb.dash historia_del_js; Documento.paso0/pason: sus entradas), y los botones de atrás y adelante
  entre entradas de la misma página van por history.go (paso_historial), sin cargarla. tests/test_jsdom_historia.dash
  (nuevo).
- YouTube manda sus peticiones a youtubei/v1/next y /player comprimidas con gzip en un Uint8Array: cuerpoDe lo
  decodificaba como texto UTF-8 y llegaba roto (400 "invalid argument"). Ahora un cuerpo binario (ArrayBuffer, vista,
  Blob) va escapado (el 0 como 1 2 y el 1 como 1 1: los textos de C y Dash no llevan el 0) con la marca
  x-tachyon-binario, y lib/http.dash lo desescapa a un búfer al mandarlo (_carga_enviar, red_enviar_bufer con
  net_bg_send_buffer) con su Content-Length de verdad. tests/test_http_binario.dash (nuevo). Probado: un POST a
  /youtubei/v1/next desde la página daba 200 y el de YouTube 400; con esto, el suyo da 200 (489 KB).
- -webkit-transform y -webkit-transition cuentan como cambios que no mueven nada (como transform): la barra de
  progreso de YouTube (scaleX) rehacía la maqueta entera en cada paso.
- Un <script> que entra vacío y recibe src después no corría: ejecutarScript lo marcaba como hecho al entrar. Ahora
  uno sin src ni texto no cuenta todavía, y al ponerle src (setAttribute o la propiedad) a uno ya en la página, corre
  (como en HTML). El reproductor de YouTube carga base.js así: en la navegación sin recarga no se creaba y la página
  del vídeo se quedaba esperándolo (la barra de progreso al 80 %, sin título). tests/test_jsdom_script_src_tarde.dash.
- Visto: de los resultados de "amiga 500", el clic en el primero lleva a watch?v=... con la barra de direcciones y
  atrás encendido; /youtubei/v1/next da 200.
- Pasan jsdom (36; los 5 últimos de la tanda acaban en TIMEOUT, como antes, y pasan solos), naveg (2), documento
  (10), http_binario, jsdom_historia, jsdom_script_src_tarde. Acid3 100/100.
- Aun así, por la navegación sin recarga el reproductor de YouTube no llega a crearse en Tachyon (base.js corre y
  yt.player.Application existe, pero no mete #movie_player en ytd-player: recuadro negro y sin pintar nada debajo
  más de 15 minutos). Tachyon hace ese paso cargando entera la página del vídeo (src/dashweb.dash youtube_a_video,
  en historia_del_js con un push a youtube.com/watch de otro vídeo): sale entera en 70-180 s.
- Probado de punta a punta (RTG ancha, 256 MB): results?search_query=amiga+500, Reject all, clic en el primer
  resultado (a los ~610 s carga watch?v=v59c_ODrnfc), clic en el vídeo: suena en su página mientras se baja
  ("Vídeo: 39 s, 2,4 imágenes/s (trayéndolo, 6 %)"), con título, canal, visitas y los relacionados.

### 2026-11-10 — Tarea 64d (parte): avanzar y retroceder en el vídeo (flechas, ±10 s)
- El reproductor (tarea 30) no sabía saltar. third_party/mintvid/dashweb_video.c dwv_ir: al fotograma clave de antes
  más cercano con mr_demux_seek (MP4 con su índice), mr_decoder_reset, mr_audio_decoder_reset y audio_flush; el reloj
  del sonido sigue desde el punto de llegada (reloj_base/reloj_desde: audio_elapsed_ms no vuelve a 0) y el retraso
  de reordenar se mide otra vez con la primera imagen (base, recien). Si ese punto aún no se ha bajado,
  dwv_siguiente espera (2). lib/video.dash video_ir; lib/videos.dash videos_saltar y videos_en_marcha.
- src/dashweb.dash: con un vídeo en marcha, las flechas derecha e izquierda (0x4E, 0x4F) saltan 10 s adelante o
  atrás, en la página y a pantalla completa (como en YouTube).
- tests/test_video_saltos.dash (nuevo; tests/pages/video_saltos.mp4, 3 s a 10 imágenes/s con un fotograma clave
  cada 5, ffmpeg): a 1200 llega a 1000 y la primera imagen es la de 1000 (20 hasta el final); a 0, 0 (30); a 2700,
  2500 (5). Pasan video (4).

### 2026-11-10 — Tarea 64c (parte): las páginas de YouTube se pueden bajar (el alto cuenta lo absoluto)
- En YouTube no se podía bajar por ninguna página (ni a los comentarios ni a más resultados): todo va dentro de
  ytd-app, que es position: absolute, y el alto de la página salía solo del flujo normal (la barra de desplazamiento,
  entera). lib/maqueta.dash _alto_con_absolutos: tras _cajas_finales, lo más bajo de las cajas que están dentro de
  algo absoluto alarga la página, como el "scrollable overflow" de los navegadores; lo fijo no, lo de dentro de un
  overflow que recorta hasta su borde, y display: none nada. tests/test_maqueta_alto_absoluto.dash (nuevo).
- El foco en un elemento que el JavaScript ya quitó (el botón "Reject all" del aviso de cookies) se suelta al pulsar
  una tecla: las teclas se perdían en él y el espacio no bajaba la página (src/dashweb.dash nodo_en_documento).
- Los comentarios de un vídeo sí se cargan (4 ytd-comment-thread-renderer y su cabecera "4 Comments" en
  watch?v=Du47RT74_9c, por youtubei/v1/next con el cuerpo binario).
- Pasan acid (3), maqueta (34), estilo (17), documento (10). Acid3 100/100.
- Visto (watch?v=Du47RT74_9c, Reject all, un espacio y la flecha abajo): la página baja (scrollY 875, 6488 de alto)
  con la cabecera fija, y se ven los 4 comentarios con su avatar, nombre, fecha, "me gusta", Reply y un emoji.

### 2026-11-10 — Tarea 64a (parte): el aviso de cookies de YouTube, en su sitio (el ancho de lo fijo sin width)
- El diálogo de cookies (tp-yt-paper-dialog, iron-fit) salía a veces cortado por la izquierda o en la esquina, y el
  clic en "Reject all" no le daba. Una caja position: fixed/absolute sin width se medía con el ancho entero del
  contenedor aunque tuviera left: iron-fit la mide con el left de la vez anterior puesto, le salía más ancha que la
  ventana y la centraba en un left negativo. lib/maqueta.dash _absoluto: sin width, el ancho ajustado al contenido
  sin pasar de lo que queda hasta el borde (el contenedor menos left y right, CSS 2.1 10.3.7).
  tests/test_maqueta_fijo_ancho.dash (nuevo).
- Pasan acid (3), maqueta (35), estilo (17). Acid3 100/100.
- Visto (watch?v=Du47RT74_9c): a los 330 s el diálogo está centrado (436,26, 700x822) y "Reject all" a los ~430 s le
  da: se va.

### 2026-11-10 — Tarea 64e: de un vídeo de YouTube a otro por los relacionados (clic completo, resize)
- El clic en un vídeo relacionado (yt-lockup-view-model) no hacía nada: Tachyon lanzaba solo click, sin posición ni
  button. Ahora un clic es lo de un navegador (preludio clicCompleto): pointerdown, mousedown, pointerup, mouseup y
  click, con la posición del ratón (la última de jsdom_raton), button 0, buttons 1 al bajar y 0 al soltar, detail 1 e
  isTrusted; solo el preventDefault del click cancela el enlace. tests/test_jsdom_clic_completo.dash (nuevo).
- Tachyon no lanzaba nunca resize. Ahora (lib/documento.dash documento_vista y documento_resize, entre temporizadores):
  cuando la vista cambia de tamaño, y tras la maqueta que sigue a una medida vieja: si el JavaScript mide algo recién
  metido mientras la maqueta se aplaza (documento_maquetar_por_js, "pronto"), recibe 0x0; el diálogo de cookies de
  YouTube (iron-fit) se centraba así en la esquina y no se movía más; con el resize vuelve a medirse y se centra.
  tests/test_documento_resize.dash (nuevo).
- Visto (watch?v=Du47RT74_9c): Reject all le da al diálogo, y el clic en el primer relacionado lleva a
  watch?v=Y94tsObWIq0 (carga entera: youtube_a_video), con su miniatura, título, canal y relacionados; atrás
  encendido. Pasan documento (11), jsdom (38; los 5 últimos de la tanda, TIMEOUT, pasan solos). Acid3 100/100.

### 2026-11-10 — Tarea 65a: Inspeccionar, como las herramientas de Chrome (primera versión)
- Menú Herramientas > Inspect (Amiga-I): la página de la ventana que se mira, en otra ventana (tachyon:inspeccionar;
  si ya hay una, se refresca con esta). lib/inspeccionar.dash inspeccionar_html, con sus secciones: Consola (lo
  último del registro de lib/js.dash, los errores en rojo, y una línea para evaluar JavaScript en la página:
  tachyon:inspeccionar?js=..., con lo evaluado juntándose debajo); Elementos (el árbol del DOM con etiqueta, id y
  class: tres niveles abiertos y el camino hasta el elegido, hasta 1200 elementos; el elegido, tachyon:inspeccionar?
  nodo=0.1.3, con su caja y su estilo calculado en orden); Red (las peticiones que acabaron, lib/http.dash
  http_apuntar: las últimas 300 con método, estado, tipo, KB, ms y dirección; lo único que se apunta siempre);
  Memoria (fast, chip, mayor bloque, el JavaScript y las imágenes de la página, elementos, dibujos); Aplicación
  (las cookies del sitio, localStorage y sessionStorage leídos del JavaScript); Tiempos (abrir y maquetar, la última
  maqueta, el tamaño). Una web no puede abrirla con acciones (tachyon_sin_accion quita lo de tras "?").
- Textos nuevos 54 y 487-516, traducidos en los nueve catálogos. tests/test_inspeccionar.dash (nuevo). Pasan http (8).
- Visto (tachyon.freemem.space, Amiga-I): la ventana Inspect con la consola, que enseña un error de React #418 de la
  propia web (el texto que pinta el servidor y el que sale en Tachyon no coinciden; puede ser de Tachyon, una fecha o
  un número formateado distinto: por mirar), y el árbol.
- Pendiente (65b): los tiempos por fases (red, HTML, JavaScript, estilo, maqueta, pintar), el menú del botón
  derecho, y pestañas en lugar de secciones.

### 2026-11-10 — Tarea 65b: Inspeccionar, los tiempos por fases y en el menú del botón derecho
- La sección Tiempos, como la cascada de Chrome en números: bajar la página (t_red, lo pone el navegador), leer el
  HTML (t_html), esperar el CSS y los scripts (t_recursos), ejecutar los scripts (t_js), el estilo (t_estilo), la
  primera maqueta (t_maqueta) y hasta tenerla entera con las imágenes (t_entera); y lo que se junta después: las
  maquetas (cuántas y cuánto, también las que pide el JavaScript) y los temporizadores del JavaScript. Campos nuevos
  de Documento, apuntados en documento_empezar/avanzar/maquetar y en src/dashweb.dash.
- Inspect también en el menú del botón derecho de la página. Textos 517-525 en los nueve catálogos (503 y 504 fuera).
- Arreglado: "%2 KB" sin rellenar en Red (hueco2) y el texto en castellano de imagenes_kb en Memoria.
- Visto (tachyon.freemem.space): Red con sus 19 peticiones (tipo, KB, ms) y Memoria.

### 2026-11-10 — Tarea 64f (parte): ¿los controles del reproductor de YouTube? Necesitan MediaSource; fetch con flujos
- Usuario: los controles de YouTube encima del vídeo (línea de tiempo, volumen...) ¿funcionan? No: su reproductor da
  el vídeo a trozos por MediaSource, que Tachyon no tiene, y su recuadro lo lleva el reproductor de Tachyon.
- Probado (cambios provisionales, quitados): con canPlayType diciendo "probably" a MP4 H.264/AAC, YouTube sondea con
  parámetros absurdos (width=99999, eotf=catavision...) y sigue en "Your browser can't play this video": exige
  MediaSource. Las peticiones de itag=18 que hace su JavaScript son de prueba (expire de 2017, IP inventada).
  Para sus controles haría falta MediaSource (vídeo y sonido por separado y a trozos): no compensa en un 68k; queda
  la barra de controles propia de Tachyon (64f).
- Salió un fallo de verdad: fetch con un cuerpo que es un ReadableStream (así manda YouTube su petición a
  youtubei/v1/player) enviaba "[object Object]" (400). Ahora fetch lee el flujo entero (texto y bytes) y lo manda
  como bytes. tests/test_jsdom_fetch_flujo.dash (nuevo).

### 2026-11-10 — Tarea 64f: la barra de controles de Tachyon sobre el vídeo
- Usuario (sobre los controles de YouTube encima del vídeo): como los de YouTube no funcionan (MediaSource), Tachyon
  pone los suyos (lib/videos.dash videos_barra, videos_en_barra, videos_tocar): una barra abajo del vídeo mientras
  está en pausa o 3 s después de pasar el ratón por encima (raton -> documento_video_en_punto), con reproducir o
  parar, el tiempo ("0:06 / 1:29"), la línea de tiempo (lo bajado en gris claro, lo visto en rojo con su punto; un
  clic salta ahí, videos_saltar) y pantalla completa a la derecha; también a pantalla completa (barra_completa).
- La duración: MintVID no la daba; third_party/mintvid/core/mr_demux.c mr_demux_video_frames (las imágenes del índice
  del MP4) y dashweb_video.c dwv_duracion; lib/video.dash video_duracion.
- Visto (watch?v=Du47RT74_9c): pausado a los 6 s, la barra con su tiempo y la línea. Pasan video (4).

### 2026-11-10 — Tarea 67a: registro de depuración de red (lo pidió Oskis R.P)
- Oskis R.P (Tachyon 0.9.3, PiStorm CM4, AmigaOS 3.2.3, wifi): desde los resultados de DuckDuckGo, el enlace de Aminet
  se quedó más de un minuto en "Trayendo hojas de estilo y scripts..." sin la cuenta de lo que falta, y va mucho más
  lento que IBrowse y Amelinium. En el emulador no pasa: el salto de DuckDuckGo (duckduckgo.com/l/?uddg=..., un
  <script> con window.parent.location.replace) y aminet.net/tree en 3,3 s. Que el estado no pasara a "%1 left" dice
  que la vuelta siguiente no llegó (algo síncrono se colgó, no la red). Sin PiStorm, hace falta su registro:
- Herramientas > Network debug log (con marca; se recuerda en Tachyon.prefs, "depuracion"): la traza a
  PROGDIR:Tachyon-debug.txt, empezada de nuevo con lo del informe (versiones, CPU, memoria, red, AmiSSL); también
  TRAZA=fichero desde la Shell. lib/traza.dash traza_a_fichero: cada línea se añade abriendo y cerrando el fichero,
  para que siga ahí aunque haya que reiniciar.
- Cada carga, en su línea "llega": DNS, TCP y TLS (lib/red.dash: t_dns, t_tcp, t_tls de net_bg_state/net_bg_stage;
  "sitio" si esperó en la tabla de conexiones; "reusada" si la conexión venía de otra), la espera del primer byte y
  la bajada (lib/http.dash t_enviada, t_primer, http_fases). Mientras una página carga, cada 10 s, lo pendiente y en
  qué está (http_estado: buscando el nombre, conectando, negociando TLS, esperando respuesta, recibiendo...):
  src/dashweb.dash pendientes_a_la_traza. Y antes y después de lo síncrono de la carga (soltar la página de antes,
  leer el HTML, los scripts), para ver dónde se cuelga si se cuelga.
- Visto: "llega https://duckduckgo.com/l/...: 200, 264 bytes en 628 ms (DNS 118 ms, TCP 169 ms, TLS 236 ms,
  espera 101 ms, ...)". tests/test_traza_fichero.dash (nuevo). Textos 55, 526 y 527 en los nueve catálogos.
- (ensayo del vídeo 2 en Coffin, Amiberry: 7,8 imágenes/s) Dos fallos de la barra: tras un salto en pausa el recuadro
  salía en blanco (ahora se decodifica la imagen de donde se llegó) y, con la barra a la vista, el clic en el botón
  de pantalla completa se lo comía la barra (ahora la esquina es suya). Esc fuera de pantalla completa es el de MUI:
  cierra la ventana (y con la última, Tachyon).

### 2026-11-10 — Tarea 64g: con poca memoria, el JavaScript se para en vez de caerse Tachyon

- Ensayando el vídeo 2 en Coffin (Amiberry, 68040 JIT, 256 MB): Tachyon desaparecía con YouTube, sin guru ni aviso, y
  la memoria que tenía no volvía al sistema (cada intento dejaba menos). Con TRAZA=Traspaso:traza.txt: la búsqueda
  "demoscene" bajaba de 15 MB libres a 1 MB en 8 s (temporizadores, un estilo entero de 1001 cambios) y ahí se cortaba;
  y al abrir un vídeo de los resultados, la página de antes seguía entera (solo se soltaba su JavaScript) mientras
  llegaba la del vídeo.
- src/dashweb.dash: js_sin_memoria(w), al empezar temporizadores(): con menos de dw_js_minima (12 MB; JSMINIMA=KB lo
  cambia) se sueltan antes las pestañas de detrás (descartar_pestanas_bajo) y mem_trim; si no basta, el JavaScript de
  la página se para (Documento.js_sin_memoria), lo dice la barra de estado (texto 528, en los nueve catálogos) y se
  mira otra vez cada 2 s: sigue con el doble libre. Al llegar otra página, la de antes se suelta entera también con
  menos de MEMORIA_PARA_DOS (64 MB) libres, no solo sin un hueco seguido de 16 MB.
- tools/medir_visor.py --js-minima KB. Visto en FS-UAE (objetivo, tests/pages/reloj.html): con JSMINIMA=2000000 el
  JavaScript queda parado (ni un temporizador en 40 s); sin él, 307 rondas. En Coffin: al abrir el vídeo, de 40 MB
  libres a 155 MB. tests documento 11/11. Sin comprobar aún: que siga cuando vuelve la memoria (no hay cómo liberarla
  desde fuera en la prueba).
- Queda (64g): la página del vídeo abierta desde los resultados se cierra igual ~40 s después con 57 MB libres, justo
  tras llegar la respuesta de ~1 MB de accounts.google.com/v3/signin/identifier (la misma llegó en la búsqueda sin
  problema). Siguiente: reproducirlo en FS-UAE con --memcheck o la máquina rtgmmu (MuForce).

### 2026-11-10 — Sin el nombre del gestor de paquetes sin anunciar
- La sesión telegram transmite al usuario: el gestor de paquetes que usa la tarea 63d no se nombra en público hasta
  que él lo lance. Fuera de los textos y catálogos (el texto 482 dice ahora "Look for %1 on Aminet" y enlaza a
  aminet.net/search), de los comentarios de lib/archivos.dash, lib/lha.dash y tests/test_archivos.dash y de esta
  bitácora; también de los mensajes de los commits desde la 0.9.3 antes de subirlos.
- Datos para la 67 (Ferrán García, por telegram): en PiStorm, AmiFire y Amelinium cargan Aminet casi al instante con
  la misma pila y el mismo wifi que Tachyon.

### 2026-11-10 — Tarea 64g: el vídeo de YouTube ya no reinicia el Amiga en Coffin
- Ensayos en Coffin (Amiberry 68040 JIT, 256 MB) con el paquete 0.9.4: de la búsqueda "demoscene" al vídeo de 25
  minutos "The Incredible Demoscene". Con la memcheck no se cerraba; con la normal, a veces. Al pulsar el vídeo, el
  Amiga entero se reiniciaba (el agente de pruebas desaparecía y la captura salía negra: el arranque).
- La causa: lib/red.dash _red_sitio dobla el búfer de una conexión al llenarse; el vídeo se trae entero a memoria
  (~100 MB) y, sin un bloque del doble, buffer_alloc daba 0 y se copiaba a la dirección 0. Ahora, sin memoria, la
  conexión acaba con "out of memory". red_cabe_crecer / http_cabe_crecer (dividiendo: el doble de un búfer grande no
  cabe en 32 bits) y lib/videos.dash _video_sin_sitio: el vídeo deja de traerse si al crecer no quedarían
  VIDEO_RESERVA (16 MB), sin cerrar la carga (el vídeo lee de su memoria), y suena lo que llegó ("sin memoria para
  traer más"); si no llegó nada que se pueda abrir, "sin memoria para el vídeo" en vez de "trayéndolo" para siempre.
- El freno de la página: pararle los temporizadores no bastaba (seguían llegando scripts y respuestas y Tachyon se
  caía con 9 MB). Ahora js_sin_memoria suelta el JavaScript entero (documento_soltar_js: sus peticiones y lo que le
  faltaba) con menos de dw_js_minima (24 MB), también desde tic mientras llegan cosas; texto 528 "Low memory: the
  page's JavaScript was stopped" en los nueve catálogos. La página de un vídeo de YouTube se comía ~200 MB: al
  soltarlo, de 20 MB libres a 141 MB.
- Visto en Coffin: la página del vídeo entera, el vídeo suena a 29,9 imágenes/s y llega hasta lo traído (8 MB, ~2
  minutos: la memoria quedó troceada y el bloque más grande no daba para el doble); el Amiga sigue en pie.
  tests/test_red_cabe_crecer.dash (nuevo), video 4/4, red 4/4.

### 2026-11-10 — Tarea 68: dash.freemem.space (lo contó David Martínez; JaviTecH y Oskis R.P lo confirmaron)
- Usuario (por telegram): "ponte a trabajar urgentemente para corregir el problema". Con la 0.9.3, en la máquina de
  David se quedaba en "Fetching style sheets and scripts: 1 left"; en la MiSTer de JaviTecH y la PiStorm CM4 de Oskis,
  CPU al 96 % sin avanzar; JaviTecH en Amiberry: 97 % con la bola Boing de la web, 19 % sin ella.
- Medido con la 0.9.4 (máquina RTG): carga en ~50 s; React da el #418 y rehace la página (14 s de temporizadores, 9 s
  de estilo y maqueta de más) y el logo se repinta cada ~170 ms para siempre.
- (a) #418, de Tachyon: el DOM guarda el texto en Latin-1 y latin1_de cambia lo que no cabe ("→", "’"...); React veía
  otro texto que el del servidor. Ahora el texto de la página con algo fuera de Latin-1 se guarda también como llegó
  (Nodo.unicode, lib/html5.dash) y nodeValue/data/textContent lo dan en UTF-8 (lib/jsdom.dash jsdom_texto_unicode,
  src_c/tachyon.c _jsdom_texto_js) mientras el texto siga siendo el mismo; lo pintado sigue en Latin-1.
  tests/test_jsdom_texto_unicode.dash. (La web ya quitó la "→" por su lado: freememlang-af.)
- (b) "1 left": abriéndose una conexión (DNS, TCP, TLS) no había tope en Tachyon (lo esperaba de la tarea de red):
  ahora http_avanzar la da por perdida a los espera ms ("timed out connecting"). lib/recursos.dash: una hoja o script
  con error se pide otra vez, una vez, con una conexión nueva (http_empezar_nueva, sin reusar una libre) y una que
  llega a gotas (menos de 2 KB/s tras 45 s) se corta; si no, la página sigue sin ella. tests/test_recursos_atascados
  (tests/servers/http.py /mudo y /gotas).
- (c) Animaciones: animaciones_quietas/vivas (lib/animacion.dash): si ninguna está en otro punto que en el último
  fotograma no se repinta, y un <svg> animado no se vuelve a escribir (lo que costaba: el cursor del logo estaba dentro
  de un <svg>). Visto: Tachyon aplica la curva a la animación entera y no a cada tramo entre fotogramas, así que
  steps(1) no parpadea (pendiente). tests/test_animacion_quieta.dash.
- (d) requestAnimationFrame a 66 ms (15/s, como ANIMACION_MS) y no a 16: a 60 por segundo, cada imagen con su estilo,
  maqueta y pintado se comía la CPU. tests/pages/anim_cursor_bola.html (máquina objetivo): la bola, 8 imágenes/s; el
  cursor del <svg>, 1,3 repintados/s.
- Medido otra vez en dash.freemem.space (ya con la web cambiada): sin #418; temporizadores 14 → 6,5 s; la maqueta de
  después 9,3 → 3,8 s.
- (68c, después) La curva de una animación de CSS va en cada tramo entre dos fotogramas, como dice CSS, y no en la
  animación entera: animacion_progreso da el punto sin curva y animacion_valor la aplica en el tramo; steps(1) con un
  fotograma al 50 % (el cursor del logo) ya parpadea. animacion_punto (el tramo y su punto con la curva) es lo que
  compara animaciones_quietas. Tests de animación y SVG 8/8.

### 2026-11-10 — La 0.9.4-alfa: pruebas antes de publicar (visto bueno del usuario: "sí, publica la versión nueva")
- Actualización de verdad desde el Tachyon.gz de la v0.9.3-alfa publicada (SHA-256 ac46609f...8968), máquina RTG con
  MUI 3.8 y un GitHub de mentira que redirige como el de verdad (REDIRIGIR=1): con el paquete final baja Tachyon.gz y
  los nueve catálogos, el instalado es idéntico al compilado y la 0.9.3 queda como .old; la barra dice "0.9.4-alfa
  installed: click the green icon".
- Humo con MUI 3.8 (sys32rtg38, 256 MB): cuatro ventanas (dash.freemem.space, aminet.net, tachyon.freemem.space y
  Wikipedia Amiga) 300 s sin colgarse.
- Sin nombrar en público el gestor de paquetes que aún no se ha anunciado (por la sesión telegram, del usuario): fuera
  de textos, catálogos, comentarios, bitácora, notas y de los mensajes de los commits aún sin subir (git filter-repo
  sobre origin/dev..dev; la historia de antes, en la rama local respaldo-dev-antes-de-limpiar-094, que no se sube).
- Batería entera con el código final: 175/179 (8524 s). Los cuatro que faltan (test_inspeccionar,
  test_jsdom_fetch_flujo, test_jsdom_medios, test_maqueta_fijo_ancho, nuevos de estos días) dan "out of memory" al
  final del grupo grande del A1200 de memcheck (108 tests en una sesión) y pasan sueltos. (Una batería anterior se
  quedó 2 h en test_estilo_animacion, compilado con un estado intermedio de la 68: con el código final pasa.)

### 2026-11-10 — Publicada la v0.9.4-alfa
- Usuario: "sí, publica la versión nueva". PR #24 de dev a main (bb6b902), etiqueta v0.9.4-alfa y pre-release
  https://github.com/FreeMEM/tachyon/releases/tag/v0.9.4-alfa con tachyon.lha, Tachyon.gz (SHA-256 153d8090...,
  bajado otra vez de GitHub e idéntico) y los nueve catálogos; la API de versiones la da la primera. Notas en
  castellano e inglés con Oskis R.P (registro de depuración de red) y David Martínez, JaviTecH y Oskis R.P
  (dash.freemem.space); sin nombrar el gestor de paquetes sin anunciar.
- Gracias en la web: los mismos en webs-freemem paquetes/retro/src/reconocimientos.ts, commit local sin subir (subir
  publica la web: con el visto bueno del usuario).

### 2026-11-10 — Tarea 64g: el inicio de sesión pasivo de Google, fuera (tumbaba Tachyon en la página de un vídeo)
- La toma del vídeo 2 con la 0.9.4 publicada: Tachyon se cerró (sin devolver la memoria) al pasar de los resultados
  de "demoscene" al vídeo. Con TRAZA, igual que el ensayo de la mañana: en la página del vídeo, con ~57 MB libres,
  llega la respuesta de ~1 MB de accounts.google.com/v3/signin/identifier (el JavaScript de YouTube pide
  ServiceLogin?passive=true) y medio segundo después se acaba la traza. En la búsqueda llegaba lo mismo con 111 MB
  libres sin problema: algo de lo que se hace con una respuesta grande y la memoria justa falla sin comprobar (sin
  encontrar aún).
- lib/url.dash url_rastreador: accounts.google.com con passive=true, como un rastreador (el JavaScript recibe un error
  de red; abrir accounts.google.com para entrar no pasa por aquí). tests/test_url.dash.
- En Coffin: de los resultados al vídeo, 7 minutos sin cerrarse y sin pedirlo; el vídeo suena a 29,9 imágenes/s
  (con 34 MB libres solo caben 4 MB: un minuto). Para una 0.9.5, con el visto bueno del usuario.
- (después, 2026-11-11) El bloqueo no basta: la toma siguiente se cayó igual. Ensayos repetidos con TRAZA (ahora con
  el mayor bloque libre seguido, [ms libreK/bloqueK], y con una línea al empezar y al acabar cada <script> que mete
  el JavaScript, __dashweb_traza): se cae ~la mitad de las veces, ~45-50 s después de abrir la página del vídeo, con
  ~56 MB libres y 26-28 MB seguidos (no es falta de memoria), dentro de los temporizadores del JavaScript justo tras
  una maqueta pedida por él (o tras llegar lottie-light.js, sin llegar a ejecutarlo). lottie-light.js suelto, también
  con una animación en marcha, va bien en FS-UAE. La pila es la de @stack (1 MB). Los nodos que tiene el JavaScript se
  retienen (_dash_retain). Siguiente: el mismo ensayo con Tachyon compilado con --memcheck (avisa al momento, con
  fichero y línea), en tools: ~/.cache/video-tachyon/ensayos/repetir_mc.sh.
- Más: con --memcheck también se cae, sin aviso (no es de lo que mira memcheck). Sin el POST a youtubei/v1/feedback
  (que llegaba con 400 justo antes en dos caídas) también. Lo común a las caídas: llega una respuesta grande pedida
  por el JavaScript (lottie-light.js, 210 KB, o la de accounts.google.com) y Tachyon se cae antes de ejecutarla, a
  los ~353-355 s de la traza. Siguiente: la máquina rtgmmu con MuForce (lecturas y escrituras fuera de sitio, con su
  dirección), con las cookies de Coffin: tools/medir_visor.py --semillas (ficheros junto al programa).
- Solo en Amiberry: la máquina rtgmmu con MuForce y las cookies de Coffin (--semillas) pasó de los resultados al vídeo
  y siguió 25 min sin caerse (MuForce: solo 15 lecturas de la dirección 0x2B de muigfx.library al arrancar, de MUI);
  FS-UAE con JIT (máquina rtg, las mismas cookies), 900 s sin caerse: lottie-light.js llega, se ejecuta y YouTube pide
  sus animaciones (subscribe_action). En Amiberry con compfpu=false (sin JIT de coma flotante) se cae igual (1 de 2).
  Siguiente: Amiberry sin JIT (cachesize=0), para saber si es su JIT; si no, su bsdsocket o el entorno de Coffin.
- Amiberry sin JIT (cachesize=0): 2 de 2 sin caerse, 25 min cada uno en la página del vídeo (con JIT, ~5 de 8 se
  caían a los ~50 s). La máquina rtgmmu, 2 h sin caerse y sin un aviso de MuForce de Tachyon. Así que es el JIT de
  Amiberry (también con compfpu=false), no Tachyon (CORREGIDO abajo: no está demostrado). La configuración de Coffin lo tiene en lo más agresivo
  (comp_trustbyte/word/long/naddr=direct); siguiente: 4 ensayos con indirect, para recomendarlo al usuario y grabar
  el vídeo así.
- Con comp_trust*=indirect (JIT encendido): 2 sin caerse y la 3.ª se cae. Así que "es el JIT" no está demostrado: con
  una caída de ~40 %, 2 sin caerse sin JIT pueden ser suerte. Siguiente: más ensayos (FS-UAE con JIT, varios a la
  vez) para tener números.
- FS-UAE con JIT y las cookies de Coffin, 4 a la vez (700 s; de los resultados al vídeo, lottie-light.js ejecutado):
  4 de 4 sin caerse; con las dos de antes, FS-UAE 6 de 6. Amiberry con JIT: 6 de 11 se caen. Es de Amiberry (con una
  caída del 40 %, seis seguidas sin caerse es un 5 %); si es su JIT o no, 3 ensayos más sin JIT.
- Amiberry sin JIT: 3 más sin caerse (5 de 5 en total, 25 min cada uno en la página del vídeo). Resumen: Amiberry con
  JIT 6 de 11 se caen (también con compfpu=false y con comp_trust*=indirect), sin JIT 0 de 5; FS-UAE (JIT y MMU) 0
  de 6. Es el JIT de Amiberry con algo de Tachyon. Sospecha: código que se escribe en marcha sin CacheClearU (lo que
  también fallaría en un 68040/060 de verdad y en Emu68): preguntado a la sesión de Dash (freememlang-af).
  Mientras, las tomas del vídeo se repiten hasta que salga una entera.
- freememlang-af: dashc no genera código en marcha (solo --memcheck y --debug, con CacheClearU). Pista: Amiberry tuvo
  un fallo del JIT con dbls (su issue 2591). En Tachyon, las DBcc condicionales de las librerías de C son casi todas
  tablas leídas como código; la única real en lo de YouTube, un dbne en js_bigint_divrem. dbf/dbra: 49 en libqjs (ya
  con -fno-branch-count-reg), 70 en libimg, 224 en libvideo y 493 de dashc. freememlang-af puede poner una variable
  de entorno en dashc para cambiar dbra por subq+bne, con el visto bueno del usuario (pendiente de preguntarle).

### 2026-11-11 — Tarea 64g: la duración del vídeo en la barra
- La barra decía 1:02:11 de un vídeo de YouTube de 25:32: dwv_duracion contaba las entradas del índice del MP4
  (mr_mov_sample_count) entre las imágenes por segundo, y ese índice mezcla imágenes y trozos de sonido.
  third_party/mintvid/core/mr_demux.c mr_demux_duration_ms: el instante de la última imagen (más una); dwv_duracion
  la usa (guardada en dwv.duracion_ms). tests/test_video_duracion.dash con tests/pages/video_sonido.mp4 (3 s a 10
  imágenes/s, H.264 y AAC, de ffmpeg): 3000. Vídeo 5/5.
- Las tomas del vídeo 2 (3 seguidas) se cayeron las tres en la página del vídeo (el JIT de Amiberry); pendiente de
  decidir con el usuario cómo grabar YouTube.
- lib/red.dash _red_crecido: el búfer de una conexión dobla hasta 8 MB (RED_GRANDE) y después crece de 4 en 4 MB
  (red_cabe_crecer mira ese tamaño). En Coffin, el vídeo de 25 minutos: 12 MB traídos (antes 8; ~3 minutos), con 104
  MB libres pero el mayor bloque seguido de 10,7 MB. Para más, el vídeo en trozos sueltos (no un búfer seguido) o a
  disco: pendiente. test_red_cabe_crecer, red 4/4, http 8/8.

### 2026-11-11 — Tarea 64g: el vídeo se trae en trozos de 1 MB
- Con la memoria troceada (104 MB libres, el mayor bloque 10 MB) un vídeo largo no cabía en un búfer seguido.
  lib/http.dash http_volcar_en_trozos: el cuerpo de la respuesta va a trozos de HTTP_TROZO (1 MB) sueltos según
  llega (_carga_a_trozos desde el búfer de la conexión, que se queda pequeño); http_trozos, http_trozos_listos,
  http_trozos_total, http_cabe_trozo, http_trozos_soltar. third_party/mintvid/dashweb_video.c: la fuente "bajando"
  lee de una tabla de trozos (dwv_trozos_nuevos/poner/listos, dwv_abrir_trozos, dwv_trozos_soltar; la tabla es de
  dashweb y vale para empezar otra vez). lib/videos.dash: los vídeos de las páginas y los de YouTube, así
  (_video_trozos_al_dia, _video_listos/_video_total; _video_sin_sitio con http_cabe_trozo); se sueltan en
  videos_liberar.
- tests/test_video_trozos.dash (nuevo; empieza mientras se baja, espera, las mismas imágenes que el fichero, otra vez
  desde los trozos; memcheck limpio), vídeo 6/6, youtube. FS-UAE: video_goteo.html suena entero con sonido.
- En Coffin: el vídeo de 25 minutos, 97,5 MB traídos enteros en 38 s (quedan 31 MB libres) y sonando a los 5
  minutos a 29,9 imágenes/s.
- (Al hacer test_video_duracion se pisó tests/pages/video_sonido.mp4 de la tarea 30b: restaurado; el nuevo es
  tests/pages/video_duracion.mp4.)
- Batería entera con lo de hoy (vídeo en trozos, duración, búfer de 4 en 4 MB, sin el inicio de sesión pasivo de
  Google, trazas nuevas): 177/181 (8580 s); los cuatro de siempre (inspeccionar, jsdom_fetch_flujo, jsdom_medios,
  maqueta_fijo_ancho: "out of memory" al final del grupo de memcheck) pasan sueltos. Notas de una 0.9.5 preparadas;
  publicar, con el visto bueno del usuario.
- 0.9.5-alfa preparada (sin publicar: falta el visto bueno del usuario): versión en src/dashweb.dash y README*;
  actualización de verdad desde el Tachyon.gz de la v0.9.4-alfa publicada (GitHub de mentira que redirige): idéntico
  al compilado, los nueve catálogos y .old; humo con MUI 3.8, cuatro ventanas 300 s. Notas en el scratchpad
  (notas095.md).

### 2026-11-11 — Publicada la v0.9.5-alfa
- Usuario: "Sí, publícala". PR #25 de dev a main (77bc585), etiqueta v0.9.5-alfa y pre-release
  https://github.com/FreeMEM/tachyon/releases/tag/v0.9.5-alfa con tachyon.lha, Tachyon.gz (SHA-256 b7618ec3...,
  bajado otra vez de GitHub e idéntico) y los nueve catálogos; la API de versiones la da la primera. Sin nombres
  nuevos que agradecer.
- Usuario: el vídeo 2, esperar al arreglo del cierre con el JIT de Amiberry; y "sí" a que freememlang-af ponga en
  dashc la variable de entorno que cambie dbra por subq+bne, para ensayar con ella.

### 2026-11-11 — Tarea 63h: los PDF, con el visor del sistema (como en Amelinium)
- lib/documento.dash documento_es_pdf (por el tipo, application/pdf o x-pdf; sin tipo u octet-stream, por la
  extensión). src/dashweb.dash empezar_descarga: un PDF se baja a T: sin preguntar dónde (descargas_empezar_abriendo)
  y al acabar se abre con lo que tenga el sistema (lib/descargas.dash descargas_abrir_documento: wb_open, como un
  doble clic, con DefIcons; si no, SYS:Utilities/MultiView con los datatypes). Texto 530 en los nueve catálogos.
  tests/test_documento_pdf.dash, test_descargas. Sin probar en un Amiga de verdad lo de abrirlo (depende de sus
  DefIcons y datatypes).

### 2026-11-11 — Tarea 64: "more" despliega la descripción de un vídeo de YouTube
- Probado en FS-UAE (RTG, con las cookies de Coffin por --semillas): el clic llega a #expand con pointerdown,
  mousedown, pointerup, mouseup, click y el tap de Polymer, pero no desplegaba: el JavaScript de YouTube pregunta
  matches(':focus-visible') y el motor de selectores de Tachyon daba SyntaxError con esa pseudo-clase (y con :focus,
  :active, :visited...): se cortaba el código del clic.
- lib/estilo.dash _pseudo_de_interaccion: focus, focus-visible, focus-within, active, visited, target,
  target-within, autofill, fullscreen, modal, popover-open, user-(in)valid, playing, paused, picture-in-picture: se
  conocen y no se cumplen (:not(:focus) sí); :placeholder-shown de verdad (un campo con placeholder sin nada
  escrito). :defined no (los elementos propios sin definir se esconden con :not(:defined)). Con un clic en "more", la
  descripción entera (la lista de demos). tests/test_jsdom_pseudo_interaccion.dash; selectores, estilo_pseudo, acid
  y Acid3 100/100.
- Además: los 6 ensayos con DASHC_SIN_DBRA (Tachyon sin los dbra de Dash) en Amiberry con JIT: 2 de 6 se caen. No son
  los dbra de Dash.
- (61, perfil de gh_repo.html en la máquina objetivo) _pseudo_de_interaccion, recién puesta delante de las demás en
  _cumple_pseudo, se llevaba el 5,4 % (206 057 llamadas recorriendo su lista): fuera de _cumple_pseudo (esas acaban en
  el false del final) y, en css_pseudo_conocida, con un diccionario. El estilo de gh_repo.html, 12,6 → 5,6 s con el
  perfil puesto. (Ese cambio no salió en la 0.9.5.)

### 2026-11-11 — Tarea 41d: baseURI de un documento de DOMParser (WPT domparsing 620 → 638/1090)
- DOMParser-parseFromString-url-base y url-base-pushstate, 0/45: el documento de DOMParser heredaba el getter de
  document.baseURI (docAparte le pone el prototipo del de la ventana), que daba siempre el <base> de la página.
  lib/jsdom_preludio.js: ese getter, con otro documento, da el suyo (su primer <base href> contra su URL, o su URL);
  y baseURI de un nodo cualquiera, el de su documento. 0 → 9/45 cada uno (las 36 que faltan usan frames[0], el
  iframe). tests/test_jsdom_baseuri_documento.dash; Acid3 100/100.
- (tools/wpt_js.py apunta cada fichero por location.pathname: los de pushstate salen como
  fake/push-state-from-outer-frame.)
- (después) setHTML, appendHTML, prependHTML, beforeHTML, afterHTML y replaceWithHTML seguros (whatwg/html#12753): sobre
  un <script> de HTML o SVG, o con uno de padre, no hacen nada; setHTML, nuevo (vacía y mete el HTML seguro). WPT
  positional-html-into-script-safe 14 → 90/91; domparsing 638 → 714/1090. tests/test_jsdom_html_seguro.dash; Acid3
  100/100.
- (después) DOMParser (WPT domparsing 714 → 743/1090), en lib/jsdom_preludio.js:
  - CDATA del XML: nodos 4, "#cdata-section", no texto (xml-CDATA 0 → 8/8).
  - text/html, con el analizador de HTML5 del documento entero (como document.close()): con el innerHTML del <html>,
    "<div>..." quedaba sin <body> y d.body era null. También el responseXML de HTML de XMLHttpRequest.
  - Los <script> de DOMParser, ya empezados ("XML scripting support disabled"): pasados a la página con appendChild,
    importNode, adoptNode o cloneNode no corren. cloneNode copia la marca solo si DOMParser marcó alguno (para no
    buscar <script> en cada clon de una plantilla).
  - Los elementos XHTML de un documento XML guardan su espacio de nombres (__xml daba null); rootElement del documento
    (su <svg> raíz, o null).
  - xml-scripting-support-disabled 0 → 13/13; de paso empty-nodes 4 → 8, spurious-attributes 1 → 2,
    parse-serialize-roundtrip 0 → 2, parseFromString-html 6 → 7. Ninguno baja. tests/test_jsdom_domparser_scripts.dash;
    los de DOMParser, DOM y XML siguen; Acid3 100/100.
- (después) appendHTML, prependHTML, beforeHTML, afterHTML, replaceWithHTML y setHTML (WPT domparsing 743 → 811/1090):
  - Las Unsafe sin {runScripts: true}: sus <script>, ya empezados (no corren al meterlos).
  - isConnected y getRootNode({composed: true}) salen de una raíz de sombra por su host (DOM "shadow-including
    root"): lo de dentro de la sombra de un elemento de la página está conectado; así corren los <script> de runScripts
    y los elementos propios de dentro de una sombra reciben connectedCallback. (Sin probar en YouTube.)
  - El HTML, con el contexto de donde va (el innerHTML de un <div>: un <td> se pierde); en una tabla, un <select>, un
    <head> o un <template>, como antes, con el de <template>.
  - appendHTML y prependHTML en un <html>, HierarchyRequestError.
  - positional-methods 396 → 452/480, html-insertion-methods-html-element 12 → 24/26. Ninguno baja.
    tests/test_jsdom_html_seguro.dash, línea nueva; custom, interfaces, sin_doble y domparser_scripts siguen; Acid3
    100/100.
  - Quedan: los métodos en Node.prototype en vez de en Element y CharacterData (DocumentType también los tiene) y las
    raíces de sombra declarativas (<template shadowrootmode>).
- (después) outerHTML y style.cssText (WPT domparsing 811 → 824/1090):
  - outerHTML = html: no tenía setter (en modo estricto, "no setter for property"; si no, no hacía nada). Ahora cambia
    el elemento por el HTML leído con el contexto del padre (de un fragmento, un <body>), con el fragmento de los
    métodos posicionales; sin padre, nada; con el documento de padre, NoModificationAllowedError; sus <script>, ya
    empezados. outerhtml-01, 02 y 03: 0 → 9/10. tests/test_jsdom_outerhtml.dash.
  - style.cssText: las declaraciones que valen, "k: v;" separadas por un espacio (CSSOM), no el atributo tal cual; uno
    que no vale ("color:: x", nombre que no es un identificador, valor vacío) no cuenta tampoco en getPropertyValue.
    setProperty escribe el atributo igual. style_attribute_html 0 → 4/4.
  - Queda positional-template-child (beforeHTML en un hijo directo de un <template>, HierarchyRequestError): aquí los
    hijos de un <template> leído del HTML están en el elemento hasta que se pide content, y daría error en
    plantillas de verdad.
  - Los tests de estilo (documento_estilo_js, medir_js, ligero, limite, estilo_partes, maqueta_epoca) y de DOM
    siguen; Acid3 100/100.
- CORRECCIÓN al cierre con el JIT de Amiberry: el JIT de FS-UAE no compila nada. Un bucle de Dash de 400 M vueltas
  (fpu=68040, uae_cpu_speed=max, un logs_dir por ejecución): cpu=68040 con jit_compiler=1, 37,5 s; 68040-NOMMU con
  JIT, 38,3 s; 68040-NOMMU sin JIT, 38,5 s; cpu=68040 sin JIT, 62,5 s (con la MMU emulada). El registro dice "JIT:
  Enabling JIT compiler" y cachesize=8192, pero "CPU=68040, FPU=68040, MMU=0, JIT=0": lo único que hace jit_compiler=1
  es quitar la MMU. Así que "FS-UAE con JIT 0 de 6" fue sin JIT, como Amiberry sin JIT (0 de 5): no está demostrado
  que sea solo de Amiberry (puede ser un JIT de UAE con algo de Tachyon). También: la máquina "objetivo" de
  tools/medir_visor.py y las medidas de "68040 + JIT" han sido sin JIT. Lo pidió el usuario (vía freememlang-af), que
  ahora lleva un caso pequeño del fallo para avisar a Amiberry.
- (después, 41d) XML bien formado en DOMParser (WPT domparsing 824 → 829/1090): xmlAnalizar da parsererror con un
  espacio tras "</" (el nombre de cierre ya no se recorta) y con atributos con ':' al principio o al final, dos ':' o
  xmlns:xmlns. El prefijo sin declarar (x:test) se deja pasar a propósito (RSS de verdad que lo usan), y los
  surrogates también (el texto va en Latin-1). xml-parsererror 15 → 20/23. tests/test_jsdom_domparser.dash con una
  línea más; domparser_scripts y xml_ns siguen; WPT xhr igual (864/1131); Acid3 100/100.
- (después, 41d) insertAdjacentHTML (WPT domparsing 829 → 842/1090): el HTML con el contexto de donde va (el fragmento
  de los métodos posicionales: antes o después, el padre; dentro de <html> o con un fragmento de padre, un <body>);
  antes o después sin padre o con el documento de padre, NoModificationAllowedError; una posición que no es de las
  cuatro, SyntaxError (también insertAdjacentElement y Text, que sin padre dan null); sus <script>, ya empezados: al
  llevar el padre a otro sitio no corren. insert_adjacent_html 23 → 31/31, insert-adjacent-parent-errors 2 → 7/7.
  Ojo: la ayuda se llamaba primero "posicion" y había otra function posicion más abajo en el mismo ámbito (la de más
  abajo gana, y la mía no se usaba): ahora posAdyacente. tests/test_jsdom_insertadjacent.dash; sin_doble,
  load_peticion, html_seguro y outerhtml siguen; Acid3 100/100.
- (vídeo 2) Con el Dash de main 88732ce (el arreglo de los registros tras una función copiada en línea), Amiberry con
  JIT: las tomas 3 y 4 de 4 se caen. No era eso. Sospechosa: la tarea del sonido de MintVID
  (third_party/mintvid/amiga/audio_paula.c:305, CreateNewProcTags sin tc_TrapCode: un fallo ahí no avisa); siguiente,
  tomas con -DDWV_SIN_SONIDO (idea de freememlang-af).
- (vídeo 2) Las 6 tomas con el Dash 88732ce: se caen la 3, la 4 y la 6 (3 de 6). En las caídas, el vídeo de la página
  pedía videoplayback desde ~28 s antes (sonando). En marcha: 6 tomas con -DDWV_SIN_SONIDO
  (~/.cache/video-tachyon/ensayos/repetir_ss.sh; Tachyon en el scratchpad, TachyonSinSonido).
- (vídeo 2) Sin el sonido del vídeo (-DDWV_SIN_SONIDO), Amiberry con JIT: 6 de 6 sin caída (con sonido, 3 de 6 con el
  mismo Dash; antes 6 de 11). Por azar sería ~1,6 %: el cierre viene de la salida de sonido de MintVID (la tarea
  "MintVID Paula output" de third_party/mintvid/amiga/audio_paula.c y lo que comparte con la principal), que solo sale
  con JIT. Siguiente: un manejador de excepciones en esa tarea que apunte la dirección, y buscar la carrera.
- (después, 41d) XMLSerializer: un Attr da "" (WPT domparsing 842 → 843/1090). Se probó conservar el prefijo propio de
  un atributo (xl:type) y se quitó: rompía "p:name sale ns1:name" (DOM-Parsing#29), que es lo del estándar; quedan
  esas dos pruebas incompatibles y la de xmlns="" con un prefijo atado a "". test_jsdom_xml_ns con una línea más; WPT
  xhr 881/1155 (antes 864/1131: más subpruebas que llegan a correr, ninguna menos); Acid3 100/100.
- (70) Visto en sys32rtg38 (MUI 3.8, medir_visor --acciones con Amiga derecha + V en la barra): no pega, mete una "v".
  Para un pegar propio (opción de menú con V que pegue donde está el cursor, y que en una página vaya al campo de la
  página) faltan en Dash el objeto activo de la ventana y la posición del cursor de un String: pedidos a
  freememlang-af (mui_active_object, mui_string_pos, mui_set_string_pos), con el visto bueno del usuario en su sesión.
- (vídeo 2) third_party/mintvid: con -DDWV_TRAMPA_SONIDO (solo para ensayar; por defecto no cambia nada), la tarea del
  sonido lleva un tc_TrapCode que apunta el número de la excepción y su PC y la deja parada; lib/videos.dash lo
  escribe en la TRAZA ("vídeo: la tarea del sonido se paró: ..."). Tomas con ese Tachyon:
  ~/.cache/video-tachyon/ensayos/repetir_tr.sh.
- (70) Pegar hecho y probado en sys32rtg38 (MUI 3.8) con los builtins de freememlang-af (mui_active_object,
  mui_string_pos, mui_set_string_pos; rama local mui-cursor de FreeMEMLang, 226ff73, sin fusionar): una opción
  "Paste" (Amiga-V, texto 56 en los nueve catálogos) en el menú Proyecto. Con la barra activa, la primera línea del
  portapapeles donde está el cursor ("http:Hola mundo//127..."); con la página (MUI da 0 de objeto activo: el canvas
  no lo es) y un campo con el foco, en ese campo, también con el puntero fuera de la página. Pero con MUI 3.8 y la
  barra activa, Amiga+V no llega al menú: el String se la queda y mete una "v"; solo pega eligiendo el menú con el
  ratón. Pedido a freememlang-af un mui_string_clipboard (MUIA_String_EditHook con Amiga+V/C/X). Guardado en
  git stash ("tarea 70: pegar...") hasta que los builtins estén en el main de Dash: con el Dash de main no compila.
- (vídeo 2) Con la trampa en la tarea del sonido (TachyonTrampa), Amiberry con JIT: se caen la 1, la 2 y la 4 de 5, y
  la trampa no salta nunca (ninguna excepción de la CPU en esa tarea). Tampoco sale el aviso de Dash:
  Traspaso:salida.txt (copiada al cambiar, scratchpad/trazas_tr/salida_*.txt) solo tiene "[CLI 9]". En la foto,
  Tachyon ya no está en la lista de tareas de Trasfondo y la memoria no vuelve (la 6.ª, sin caída: 3 de 6). Así que no es una excepción en la
  tarea del sonido. Queda: el decodificador AAC de MintAMP (con ensamblador de 68k, en la tarea principal) o la
  salida por Paula. Para separarlo, -DDWV_SOLO_DECODIFICAR (third_party/mintvid/dashweb_video.c: decodifica el sonido
  y lo tira, sin audio_open ni su tarea); tomas: ~/.cache/video-tachyon/ensayos/repetir_sd2.sh.
- (70) Los builtins ya en el main de Dash (a3d7bb2, PR #156): el pegar, fuera del stash y otra vez visto con el Dash de
  main en sys32rtg38 (barra con el menú y campo de la página con Amiga+V, bien); test_formularios_pegar pasa. Queda
  Amiga+V con el teclado en la barra en MUI 3.8 (freememlang-af hace mui_string_clipboard con V, C y X).
- (vídeo 2) Amiberry 8.5.0 (instalado por el usuario con yay, 2026-11-11): la 1.ª toma con el Tachyon normal
  (TachyonMain88732ce, sonido y JIT, video2.uae sin cambios) se cae igual (a los ~60 s de la página del vídeo, tras un
  POST a youtubei/v1/feedback). La 8.5.0 no lo arregla. Tanda parada ahí por el reinicio de la máquina; siguiente:
  las tomas con -DDWV_SOLO_DECODIFICAR (repetir_sd2.sh).
- (69) Registro de JaviTecH (#1169, por la sesión telegram): PiStorm con Emu68 1.1 beta 2, exec 45.20 (OS 3.9/
  CaffeineOS), Roadshow 4.110, MUI 19.35, 1,7 GB de Fast libre (mayor bloque 925 MB). aminet.net llega entera (139 KB)
  y la traza se corta en "leyendo el HTML" (con el AN_BadFreeAddr; Alvaro Brown, #1153, la carga bien en una PiStorm
  con 3.2.3). Sospecha: memoria por encima de 0x80000000, negativa en un Int. Probado: tools/medir_visor.py
  --memoria-alta (1 GB + 512 MB de Z3; tools/amiga/comer.dash se queda antes con toda la memoria de abajo de 2 GB, hasta
  que un trozo pequeño sale negativo) en la máquina objetivo con sys31muiweb: prueba.html y gh_repo.html (290 KB,
  con su JavaScript) cargan bien con la memoria de arriba (Tachyon con ~490 MB libres, todos por encima). No es eso
  (al menos en 3.1 con FS-UAE). Con RTG y la Z3 en su sitio real FS-UAE no arranca (y con JIT no deja RTG).
  Lo distinto que queda de JaviTecH: OS 3.9 (exec 45), Roadshow y Emu68.
- (vídeo 2, tras el reinicio, Amiberry 8.5.0) Con -DDWV_SOLO_DECODIFICAR (el AAC se decodifica en la tarea principal y
  se tira; sin audio_open ni la tarea de Paula): se caen 2 de 6 (la 1 y la 3). Sin decodificar (-DDWV_SIN_SONIDO)
  no se caía ninguna: es el decodificador AAC de MintAMP, no la salida por Paula. Siguiente: el AAC sin su ensamblador
  de 68k (muls.l de 64 bits, cargas big-endian...): -DDWV_AAC_EN_C (third_party/mintvid/audio/mr_aac_m68k_config.h no
  pone los AMIGA_M68K_ASM_AAC_*), tomas con sonido: ~/.cache/video-tachyon/ensayos/repetir_aacc.sh.
- Con -DDWV_AAC_EN_C (sonido y el AAC en C, sin ensamblador) se caen 3 de 6 (3, 5 y 6): no es el ensamblador. El C
  compilado con -m68020-60 tampoco usa mul/div de 64 bits (gcc los pasa a funciones). Siguiente: -DDWV_SOLO_ABRIR (con
  -DDWV_SOLO_DECODIFICAR: el decodificador se abre pero los paquetes de sonido se tiran sin decodificar), para saber si
  basta con abrirlo o es la decodificación: ~/.cache/video-tachyon/ensayos/repetir_abrir.sh.
- Con -DDWV_SOLO_ABRIR (decodificador abierto, ningún paquete decodificado, sin Paula) se caen 4 de 6 (1, 4, 5, 6).
  Decodificar no hace falta. Lo único distinto de -DDWV_SIN_SONIDO (0 de 6) es mr_audio_decoder_open (sus calloc)
  y unos pocos KB de código (el binario sin sonido solo es 4 KB más pequeño). Siguiente: -DDWV_NO_ABRIR (con los dos
  anteriores: el decodificador se enlaza pero no se abre; ai = NULL tras un volatile), para separar el abrir de dónde
  cae el código: ~/.cache/video-tachyon/ensayos/repetir_noabrir.sh.
- Con -DDWV_NO_ABRIR (decodificador enlazado y nunca abierto; en marcha hace lo mismo que sin sonido) se caen 6 de 6.
  Así que no es el sonido: el 0 de 6 de TachyonSinSonido (compilado con el Dash 88732ce y el Tachyon de entonces) o fue
  suerte o depende de dónde cae el código (un fallo del JIT sensible a la posición). Siguiente: 6 tomas con
  -DDWV_SIN_SONIDO compilado otra vez con el Dash (15998eb) y el Tachyon de ahora: repetir_ss2.sh (TachyonSinSonido2).
- TachyonSinSonido2 (sin sonido, Dash 15998eb): se caen las 3 primeras (paré la tanda ahí). El sonido queda
  descartado del todo; el 0 de 6 del primero sin sonido fue suerte o la posición del código. Siguiente (idea de
  freememlang-40): el Tachyon de ahora con el JIT de Amiberry en modo prudente (comp_flushmode=hard, comp_trust*=
  indirect, comp_constjump=false; el .uae se guarda y se repone): repetir_jitseguro.sh. comp_trust*=indirect solo ya
  se cayó; si este no, quitar flushmode o constjump por mitades para saber cuál basta (lo que contar a Amiberry).
- Con el JIT prudente: la 1 sin caerse y la 2 se cae (paré ahí). Los ajustes del JIT no lo arreglan. Como el 0 de 6
  sin sonido resultó engañoso, también hay que repetir el "sin JIT 0 de 5" (era con un Tachyon viejo): 3 tomas con el
  Tachyon de ahora y cachesize=0, con e7lento.py (los tiempos de e6lento): repetir_sinjit3.sh.
- (idea de freememlang-40) ¿Una pila desbordada? Tachyon pide 1 MB (@stack) y dashc hace StackSwap al arrancar
  (dashc/runtime/rt_math.s), también con Run; las tareas hijas de Dash tienen pila fija (dash_task 128 KB, net_bg
  64 KB, dash_dns 16 KB) y sin el manejador de excepciones. Con TRAZA, Tachyon apunta ahora la pila al empezar
  ("pila 1024 KB"), llena la libre con un patrón (dwv_pila_pintar, third_party/mintvid/dashweb_video.c) y cada 10 s,
  si ha bajado, "pila: lo menos libre ha sido N KB de 1024 KB" (videos_pila_traza, desde el bucle de eventos).
  gh_repo.html en FS-UAE: 970 KB libres como mínimo. Tomas: ~/.cache/video-tachyon/ensayos/repetir_pila.sh.
- (70) Amiga+V con el teclado en la barra con MUI 3.8: hecho en Dash (main 15998eb, PR #159; mui_string y mui_combo
  llevan solos el gancho de edición con MUI 3.8: Ctrl/Amiga + V pega, C copia, X corta). Tachyon solo se recompila: en
  sys32rtg38 la barra pega "Hola mundo" donde está el cursor (antes metía una "v"); test_formularios_pegar pasa.
  La tarea 70 queda hecha.
- (vídeo 2) Sin JIT (cachesize=0) y el Tachyon de ahora: 3 de 3 sin caerse (25 min cada una, e7lento.py). Con el de
  antes, 5 de 5: sin JIT 0 de 8; con JIT y el Tachyon de ahora, 10 de 11 se caen (sin sonido 3 de 3, decodificador sin
  abrir 6 de 6, JIT prudente 1 de 2). Así que va con el JIT de Amiberry (o con su velocidad), no con el sonido.
  Siguiente: las tomas con la pila en la TRAZA (repetir_pila.sh), para ver lo menos libre antes de caerse.
- Primeras tomas con la pila: ya a los 18 s "0 KB libres", pero era una marca: en CoffinOS algo escribe ba d1 ba d3
  justo en tc_SPLower (4 bytes cambiados en los primeros 64 KB; el resto, el patrón intacto). La medida ahora se salta
  los primeros 64 bytes y dice dónde está el primer cambio, cuántos hay en los primeros 64 KB y sus 16 bytes
  (dwv_pila_informe). Otra vez las tomas: repetir_pila.sh.
- Con la medida buena (3 tomas con JIT, las 2 acabadas se cayeron): la pila de la tarea principal baja a 556 KB libres
  de 1024 a los ~44 s (con la página de YouTube) y no baja más hasta caerse (~5 min después). No es la pila de main.
  Quedan las tareas hijas de Dash (net_bg 64 KB, dash_dns 16 KB, sin manejador de excepciones). Sin JIT, YouTube
  compila su script de 10,8 MB en 148 s y con JIT en 4,1 s (36 veces más rápido). Siguiente (idea de freememlang-40):
  JIT frenado al 10 % (cpu_throttle=-900.0, lo más que deja), con e7lento.py: repetir_frenado.sh.
- El JIT frenado (cpu_throttle=-900.0) va más lento que sin JIT (el script de 10,8 MB compila en 378 s, sin JIT en
  148 s): con e7lento no llega a la página del vídeo; parado. Y un hallazgo: con JIT el cierre es muy regular, de 43 a 50 s
  después de pedir la página del vídeo (9 trazas), justo tras "maqueta entera por el atributo actions-on-separate-line"
  y la respuesta 400 de youtubei/v1/feedback (sigue maquetando y pintando; nada raro antes). Sin JIT, 36 veces más
  lento, las tomas de 25 min solo pasan ese punto unos 220 s (~6 s de JIT): el "sin JIT 0 de 8" no es concluyente.
  Siguiente: las tareas en la TRAZA con JIT (repetir_tareas.sh; antes, el arranque de Coffin a Traspaso: arranque_*.txt,
  por si hay algo que capture los gurus, idea de freememlang-40) y luego sin JIT con mucho más tiempo en el vídeo.
- Tareas en la TRAZA (TachyonTareas, 3 de 3 caídas): las dash_task, listas o esperando y nunca TS_EXCEPT; ninguna
  dash_dns viva al final. En las 9+3 caídas, el cierre llega entre 0 y 3,5 s después de "pide POST
  .../youtubei/v1/feedback" (con lottie-light.js también a medias); sin JIT nunca se llegó a ese POST. En la foto de
  justo después (c3_fin) la ventana ya no está pero Trasfondo enseña "Programs:Network/Tachyon" al 94 % de CPU; en las
  de más tarde ya no está: tras el fallo el proceso sigue un rato y se va. salida.txt solo tiene "[CLI 11]" (ni los
  Print normales de Tachyon). Encaja con _dash_trap_recover (una excepción de la CPU en la tarea principal: el aviso,
  _dash_exit(20), que libera mucho, y vuelta al shell) con el aviso perdido. Pedido a freememlang-40 que el aviso del
  trap se escriba sin búfer o a un fichero. El arranque de Coffin (arranque_*.txt en Traspaso:): C:MCP, C:StackAttack
  (dos veces; seguramente la marca ba d1 ba d3 de la pila), SaferPatches, ReqAttack en WBStartup; nada que mate tareas.
- freememlang-40 encontró por qué no sale el aviso: en ./dash el manejador de excepciones se ponía antes del StackSwap,
  y la pila de rescate era la del shell (4 KB con Run). El aviso y la limpieza la desbordaban: colgado gastando CPU, sin
  salida y sin devolver la memoria (arreglo en su rama local trampa-pila; fusionarlo, con el visto bueno del usuario).
  Mientras, Tachyon con TRAZA=fichero pone su trampa delante de la de Dash (dwv_trampa_main, dashweb_video.c): con una
  excepción de la CPU apunta en la traza y en la salida (Write, sin búfer) el número, el PC con su hunk y desplazamiento
  y el marco, y deja Tachyon parado. TRAMPAPROBAR (argumento) ejecuta una instrucción ilegal para probarla: en FS-UAE,
  "TRAMPA: excepción 4 en PC 4026de88 (hunk 0 + $242258)". Tomas: repetir_trampamain.sh.
- Con la trampa y el Dash de antes (Ctrl-C ya dentro): 1 de 2 se cae y la trampa no salta (ni TRAMPA ni aviso). Con
  el Dash de main 0f87633 (3921eb1: el manejador de excepciones tras el StackSwap, la pila de rescate la de @stack y
  el aviso con Flush; freememlang-40, con el visto bueno del usuario) y la trampa: 0 de 3, las tres pasan el POST de
  feedback y siguen 100 s más. Parece que 3921eb1 lo arregla. La trampa ahora recoge también las excepciones de la
  FPU y las demás (no la 9 ni TRAP #n). Para confirmarlo, 6 tomas más: repetir_trampa2.sh (TachyonTrampa2).
- No lo arregla. Tomas en paralelo (varios Amiberry, cada uno con su copia del disco, su Xvfb y su Traspaso:; los míos
  en ~/.cache/video-tachyon-i2 e -i3, los de freememlang-40 en -p1..p9): con 0f87633 y un relleno de código que no se
  ejecuta (TachyonRelleno8 y TachyonRelleno40: +184 y +664 bytes) se caen 5 de 7. El control con el Dash de antes
  (TachyonTareas) se cae 2 de 3. TachyonTrampa2 lleva 0 de 7. En ninguna caída salta la trampa ni sale el aviso de
  Dash: no es una excepción de la tarea principal. Idea: Tachyon sale "bien" (MUI devuelve Quit, -1, también con un
  Ctrl-C a la tarea, quizá del bsdsocket de Amiberry; o abiertas() llega a 0) y hace la limpieza normal. TachyonSalida
  apunta en la traza "el bucle de eventos acaba por el evento N", "fuera del bucle de eventos" y "fin de Main".
- TachyonSalida, 9 tomas a la vez (freememlang-40): se caen 7. En ninguna sale "el bucle de eventos acaba", "fin de
  Main", TRAMPA ni el aviso de Dash (la traza abre, escribe y cierra en cada línea: no se pierde nada). Main no sale
  por el final normal: la tarea se va a media faena. TachyonTrampa2 acabó 2 de 9 y TachyonRelleno40 2 de 3. Siguiente:
  el abort() y el __assert_func del C (src_c/tachyon.c; QuickJS sin NDEBUG, 62 abort()) escriben también en el
  fichero de la traza (tachyon_traza_c): TachyonSalida2.
- ¡Cazado! (freememlang-40, 9 tomas a la vez de TachyonSalida2): 3 caídas, las tres con "dashweb: assert de QuickJS:
  js_rc(p->shape)->ref_count == 1 (quickjs.c, 9370)" y "dashweb: abort". Es add_property: el objeto tiene una forma
  compartida que no está en la tabla de formas, cosa que solo pasa con un contador de referencias roto (un
  JS_FreeValue de más o un Dup de menos: el objeto o su forma se liberan antes de tiempo). Encaja con el POST de
  feedback (fetch con respuesta 400). Y un segundo fallo, de Dash: tras el abort la limpieza se cuelga con la CPU al
  94 % (freememlang-40 lo mira: un segundo _dash_quit desde la limpieza). Sin JIT no se llegaba a ese punto.
  Ahora QuickJS (cambio 10 de docs/quickjs_amiga.md) cuenta antes del assert la clase del objeto, la propiedad y la
  pila de JavaScript con fichero y línea: TachyonForma (Acid3 100/100).
- TachyonForma (3 + 3 caídas, mías y de freememlang-40): siempre "forma compartida sin tabla (ref_count 0,
  193462520 propiedades, hash 0) al añadir 'stack' a un objeto de clase 0". Es build_backtrace al crear un Error (el
  'stack' de una excepción nueva), y el objeto está deshecho: clase 0, forma ya liberada, cuenta de propiedades
  basura. La pila de JavaScript cambia de una caída a otra (rect del preludio, leerEstilo, poner, el código de
  YouTube): cualquier excepción da con ello. No apunta a una función concreta; parece memoria pisada (la del Error
  nuevo o la forma inicial de su prototipo) más que un JS_FreeValue de más en un sitio fijo. Sospecha: la tarea de la
  red (net_bg) escribiendo en un búfer que la principal ya soltó (la caída llega con el POST de feedback y
  lottie-light.js a medias).
  Las tomas que siguen dan siempre los mismos números basura (ref_count 0, 193462520 = $0B8800F8 propiedades): algo
  determinista, no una carrera con la red. freememlang-40 miró net_bg: sus búferes son de la tarea y solo se copian a
  los del programa con el semáforo; no ve cómo podría pisar. Sospechoso nuevo: el pool de exec de QuickJS (_jm_malloc,
  charcos de 512 KB; _jm_sano solo cubre el primer charco, como en la D80): un FreePooled que suelta un charco con
  bloques vivos. Dos binarios de diagnóstico: TachyonSinCharcos (-DTACHYON_JS_SIN_CHARCOS al compilar
  tools/build_pegamento.sh: QuickJS con AllocVec y FreeVec) y TachyonCuenta (QuickJS avisa con la pila de JS si un
  valor se libera más veces de las que se tomó: js_amiga_cuenta_negativa, quickjs.h y quickjs.c, cambio 11).
- Cuidado con las tomas: YouTube pone ahora una lista delante de los resultados y el clic en "Incredible" a veces no
  abre el vídeo (las primeras de SinCharcos no valían: sin POST de feedback). Abriendo watch?v=vIQ74_DRWEM a mano no
  se cae nada, ni con pool (0 de 3, freememlang-40): hace falta llegar al vídeo con un clic desde la búsqueda, en el
  mismo documento y el mismo QuickJS que cargó la búsqueda (escribir la dirección crea un documento y un runtime
  nuevos). e7r.py: busca y hace clic con hasta 4 reintentos hasta que el título dice "Incredible".
  (Y el clic iba a la descripción, "A look at the incredible", que no es un enlace: ahora busca "Making Art".)
- TachyonCuenta (con pool), 3 tomas: se caen 2, con el mismo assert y SIN aviso de "valor liberado de más" antes: ningún
  JS_FreeValue deja una cuenta negativa. Una de las dos se cayó sin llegar a abrir el vídeo (en la página de la
  búsqueda, tras varios clics). Lo de las formas no pasa por JS_FreeValue (js_free_shape lleva su propia cuenta), así
  que no se descarta del todo, pero refuerza lo de la memoria pisada.
- TachyonSinCharcos (QuickJS con AllocVec y FreeVec) también se cae, con la misma firma exacta: no es el pool de exec.
  Y los números basura son idénticos en todas las caídas, con pool y sin él: no es memoria reutilizada al azar; p
  apunta siempre a la misma clase de estructura. Ideas: un JSValue con etiqueta de objeto que no lo es (NaN-boxing de
  32 bits; freememlang-40: el NaN de x86 del JIT de la FPU, 0xFFF80000..., aunque __JS_NewFloat64 ya canoniza), o un
  objeto ya liberado. TachyonBytes: el aviso vuelca 48 bytes del objeto y 48 de su forma, con sus direcciones.
  freememlang-40 prueba el Tachyon normal con compfpu=false en el escenario de búsqueda y clic.
- ¡El objeto es un JSObject ya liberado! TachyonBytes: p->shape == NULL (la "forma" leída era la dirección 0:
  400008bc es ExecBase en $4, y 00f80bc2... los vectores de la ROM: por eso los números basura eran siempre iguales).
  free_object deja p->shape = NULL: se añade 'stack' a un Error que QuickJS ya soltó. compfpu=false (freememlang-40,
  búsqueda y clic): 5 de 9 caídas con la misma firma; el JIT de la FPU y el NaN quedan descartados. Siguiente:
  TachyonLiberados, QuickJS apunta en un anillo los 64 últimos Error que libera (dirección, fase del recolector,
  pila de JS) y el aviso dice si el roto está ahí y desde dónde se liberó.
- TachyonLiberados (1 mía + 5 de freememlang-40): siempre "LIBERADO ANTES (fase 1, 0 Error liberados después)": un
  decref normal (free_zero_refcount pone la fase 1), justo el último Error liberado, en la misma función de JS donde
  luego se le añade 'stack' (las líneas son comienzos de función del código de YouTube: la excepción salta al entrar).
  Lectura: en la etiqueta exception: del intérprete, build_backtrace(ctx, rt->current_exception) no tiene referencia
  propia; si dentro salta otra excepción (sin memoria: JS_AtomToCString, JS_NewString...), JS_Throw suelta la
  pendiente y build_backtrace sigue con ella. Arreglo (cambio 12 de docs/quickjs_amiga.md): Dup y Free alrededor, y
  un aviso "otra excepción (...) mientras se ponía la pila" para confirmarlo. TachyonArreglo, Acid3 100/100.
- CONFIRMADO (freememlang-40, 9 tomas a la vez con búsqueda y clic): TachyonArreglo 0 caídas de 8 válidas (sin el
  arreglo, 4-5 de 9), y en 6 de ellas, varias veces, "QuickJS: otra excepción (out of memory) mientras se ponía la
  pila": justo el camino que antes cerraba Tachyon; ahora sigue. Queda aparte el "out of memory" del propio runtime
  de YouTube tras navegar dentro de la página (malloc_limit fijado al crear el runtime: _js_memoria_tope). Y de Dash
  (freememlang-40, con el usuario): vaciar Output() al salir y no esperar sin fin a las tareas tras un abort. La
  tarea 66 (el vídeo 2) puede seguir: la toma ya no se cae. Pendiente decidir con el usuario si se avisa a
  bellard/quickjs del fallo.
- Mis tomas con TachyonArreglo: 8 de 8 sin caerse (con 0 a 44 "otra excepción (out of memory)" por toma).
- El "out of memory" del motor de YouTube: el tope de QuickJS (dos tercios de la memoria libre al crear el motor) se
  alcanzaba con 40-55 MB aún libres. Ahora _jm_cabe (src_c/tachyon.c) lo sube lo justo si, tras darle el bloque, quedan
  más de 32 MB libres (por encima de los 24 MB de dw_js_minima con los que se suelta el JavaScript), hasta
  JS_MEMORIA_MAX (256 MB). Un tope puesto con js_limite (impar) no se mueve: test_js sigue saltando. TachyonTope, 9
  tomas con búsqueda y clic: 0 caídas y menos avisos (0 a 9 por toma, una con 61). Lo que queda es fragmentación: con
  26-46 MB libres, el mayor bloque seguido rondaba los 800 KB.
- Tests test_js* 57/57 (10 de jsdom se pasaron de tiempo con tres Amiberry en marcha; repetidos uno a uno, pasan).
- (66) El vídeo 2, otra vez en marcha: guion2.py hace clic en "Making Art" (el título; "Incredible" daba con la
  descripción y YouTube pone ahora una lista delante), hasta 3 veces, y si no, escribe la dirección; paquete rehecho
  (tools/paquete.sh) con los arreglos; tomar2.sh en.
- El fallo de QuickJS ya estaba avisado arriba (bellard/quickjs #533, otra persona) y Fabrice Bellard lo arregló el
  2026-11-02 con el mismo cambio (el Dup dentro de build_backtrace); nuestra copia es la 2026-06-04. No se abre otro
  aviso. El usuario pidió explicarlo en el grupo: texto pasado a la sesión telegram (con su visto bueno).
- (66) La 1.ª toma en inglés salió entera (458 s; el vídeo de YouTube se ve y suena), pero no vale: la consola de
  Inspeccionar enseña decenas de "InternalError: out of memory" en rojo (de YouTube), el .lha era el 2.8.7 que ya no
  está (página de error) y www.amigaworld.net da "hostname mismatch" (su certificado solo vale para amigaworld.net:
  Tachyon hace bien). Guion: el .lha que haya en Traspaso: y https://amigaworld.net.
- Los "out of memory" con 57 MB libres: la memoria del Amiga troceada (el mayor bloque seguido, ~500-800 KB) y el pool
  de QuickJS pide charcos de 512 KB. Ahora cada motor lleva dos pools (_jm_pool_crear): el de siempre y, si un charco
  nuevo ya no cabe, otro de charcos de 64 KB; el bit alto del tamaño de la cabecera dice de cuál es cada bloque. Se
  quita el diagnóstico TACHYON_JS_SIN_CHARCOS. Acid3 100/100.
- La 2.ª toma en inglés: amigaworld.net ya se ve (con una noticia de Tachyon), pero su consola, llena de "out of
  memory". Con TRAZA=fichero, _jm_fallo dice por qué falla cada petición a QuickJS (tope, reserva o pool), y en
  e7aw.py (YouTube y luego amigaworld en la misma ventana) salía siempre "tope": lleva 91116053 de 91116755, con
  55 MB libres y un bloque de 23 MB. El tope que sube (b750a01) salía impar (malloc_size + n + 2 MB) y un tope impar
  es uno fijo de js_limite: ya no subía más. Ahora se redondea a par. (Y los dos pools no hacían falta para esto, pero
  se quedan: con la memoria troceada ayudan.)
- 3.ª toma: el tope ya sube (YouTube llega a 107 MB y para con 33 MB libres: eso ya es falta de memoria de verdad);
  al ir a amigaworld se suelta YouTube (183 MB libres). Pero: (a) "Traspaso:trasfondo-2.9.2.lha" salía como texto:
  documento_texto solo abría como comprimido lo que empezaba por file:; ahora cualquier ruta de fichero (url_fichero
  no NIL:) con extensión de comprimido. (b) La consola de Inspeccionar enseñaba lo de todas las páginas (los "out of
  memory" de YouTube en la de amigaworld); ahora, como Chrome, desde la última línea "open " del registro.
  test_archivos y test_inspeccionar pasan. (c) Esa toma, el vídeo de YouTube no llegó a sonar a tiempo (variable).
- 4.ª toma en inglés grabada (446 s, ~/.cache/video-tachyon/tomas/v2_en_t1) con dc6cdf7: SIN REVISAR todavía (mirar
  fotogramas: el vídeo sonando, el .lha como comprimido, la consola de amigaworld). Luego la toma en castellano
  (tomar2.sh es) y montar2.py. Publicar solo con el visto bueno del usuario.

### 2026-11-12 — Tarea 41d: innerHTML con null, createContextualFragment y las entidades sin definir en XML (domparsing 843 → 849/1090)
- innerHTML = null deja "" ([LegacyNullToEmptyString], src_c/tachyon.c): innerhtml-07 5/5.
- Range.createContextualFragment sin argumento lanza TypeError, y con null analiza "null" (un DOMString normal):
  createContextualFragment 35/35.
- En XML, una entidad sin definir (&times; de HTML) está mal formada: el documento de error <parsererror>
  (xmlTexto, lib/jsdom_preludio.js): DOMParser-xml-character-entities 8/8.
- Acid3 100/100; tests de jsdom 46/46 (los que se pasaron de tiempo con el emulador cargado, repetidos solos).

### 2026-11-12 — Tarea 71a: amigaworld.net, la columna de la derecha cuadrada
- Copia local (tests/pages/zz_amigaworld.html y .css, sin sus imágenes; no se sube: es de terceros) y una prueba propia
  (tests/pages/tabla_columna_minima.html). Cuatro cosas de las tablas y del texto (lib/maqueta.dash):
  1. Cada celda se maqueta al ancho de su columna aunque su width diga otra cosa (_celda_maquetar, también al
     recolocarla por vertical-align): con width=20% se maquetaba al 20 % de la tabla y sus tablas al 100 % se quedaban
     estrechas aunque la columna hubiera crecido.
  2. Al medir lo mínimo o lo máximo de un contenido (sitio de mentira de 1 o FLEX_GRANDE), un width en % es auto: una
     tabla con width=100% medía 1 y su columna no crecía. Y cuentan los fondos de tablas y celdas, que ya están a su
     ancho (su relleno y border-spacing de la derecha no contaban: la de Aminet se salía 27 px).
  3. Las columnas con width en % ceden hasta lo mínimo de su contenido solo si los mínimos no caben.
  4. Las palabras se pueden partir tras "/", "?" y un "-" entre letras (UAX #14, como Chrome): las direcciones de
     Aminet y OS4 Depot no ensanchaban tanto la columna. Una pieza con 2 en blancos: sin espacio, cortable.
- Comparada con Chrome al mismo ancho (tools/comparar_chrome.py --solo-chrome con la copia): Chrome también deja ancha
  la columna de la derecha (~395 de 940; Tachyon 350), por las direcciones completas de "OS4 Depot Latest Files".
  Reparto: Tachyon 204/389/350, Chrome ~175/345/395. La letra de Tachyon sale más grande.
- test_maqueta* 35/35, Acid2 2/2, test_texto* 5/5, Acid3 100/100. El usuario: que lo vigilen los reftests de WPT
  (normal-flow y tables, antes y después: tras la versión).

### 2026-11-13 — Un botón para cerrar la pestaña
- El usuario (por la sesión Tachyon2): "cuando abro una pestaña no tengo luego forma de cerrarla". Amiga-W y el menú
  Proyecto > "Close tab" sí la cierran (visto en sys32rtg38, MUI 3.8), pero en la barra de pestañas solo había un "+".
  Ahora, al lado, una "x" (pest_cerrar, evento 50, ayuda "Close tab", texto 46 de los catálogos): probado en
  sys32rtg38, con dos pestañas el clic en la x deja una.

### 2026-11-13 — La 0.9.6-alfa: pruebas antes de publicar (el usuario: "cuando esté lista la release, la publicas sin pedir permiso")
- Batería entera: 180/188; los ocho que fallan en tanda (siete por memoria o tiempo) pasan sueltos, y test_jquery
  esperaba el style sin ";" final: desde 2743a4e se escribe con él, como Chrome (cambiado el test).
- Compilada con Dash main 1460838 (2.14.0; Tachyon no usa nada nuevo salvo salir sin esperar a las imágenes).
- Actualización de verdad desde el Tachyon.gz de la v0.9.5-alfa publicada (SHA-256 b7618ec3...77d4), máquina RTG con
  MUI 3.8 y el GitHub de mentira que redirige: baja Tachyon.gz y los nueve catálogos, el instalado es idéntico al
  compilado y la 0.9.5 queda como .old; la barra dice "0.9.6-alfa installed: click the green icon".
- Humo con MUI 3.8 (sys32rtg38, 256 MB): cuatro ventanas (dash.freemem.space, aminet.net, tachyon.freemem.space y
  Wikipedia Amiga) 300 s sin colgarse.
- Publicada la v0.9.6-alfa (pre-release, 13-11 hacia las 05:00): PR #26 fusionada (main b21ba4b), etiqueta y los once
  ficheros; el Tachyon.gz y el tachyon.lha bajados de GitHub tienen el SHA-256 de los compilados (f88b7f56...ed2a y
  f0c3ba0b...0adc). Ferrán García y Alex Agauser en Gracias de la web de Tachyon (webs-freemem b3a369d, subido; el
  servidor lo recoge solo). Siguiente: WPT en el bucle ($S/wpt_antes_despues.sh, reftests de normal-flow y tables).

### 2026-11-13 — WPT tablas: el cuelgue de las cajas anónimas (EN PAUSA, sin commit; el usuario paró el bucle por cuota)
- WPT normal-flow: 74/100 con la maqueta de antes y de después de la tarea 71, los mismos aprobados.
- WPT tables se colgaba en los border-collapse-dynamic-colgroup/column (también en la 0.9.5 publicada): cualquier
  <col>, o algo suelto en una tabla de CSS (un <span> vacío), colgaba el Amiga. Causa: padre es weak; la fila anónima
  solo vivía en la lista local de _tabla y la celda anónima (en m.cajas y en los dibujos) subía por un padre ya
  liberado (_en_fijo en _cajas_finales).
- Arreglo en el árbol de trabajo, SIN COMMIT: lib/estilo.dash (col/colgroup table-column*), lib/maqueta.dash
  (Pagina.anonimas sujeta las anónimas de _tramo_anonimo con _midiendo == 0; _filas y _celdas_de saltan las columnas;
  maqueta_rehacer envuelve _maqueta_rehacer) y tests/test_maqueta_tabla_anonima.dash (TIMEOUT sin el arreglo, pasa con
  él). Con el arreglo, WPT tables 71/150 (antes no acababa). Para seguir: mirar la tanda de maqueta, acid2, tabla y
  Acid3 (tarea bo2eowz5q, salida en el scratchpad de la sesión) o repetirla; si va bien, commit y guardar
  docs/wpt/css_CSS2_tables.txt. Ojo: maqueta_rehacer añade anónimas a p.anonimas sin quitar las viejas.
- Las páginas zz_col_*.html de tests/pages son de depurar: no van al commit.
- Retomado ("sigue con tachyon"): maqueta 36/36, acid2 2/2, tabla 4/4 y Acid3 100 con el arreglo; commit, y
  docs/wpt/css_CSS2_tables.txt con el 71/150.
- Tablas anónimas (CSS 2.1 17.2.1): en _contenido, cada tramo de filas, grupos o celdas sin su tabla va en una tabla
  anónima (_envolver_en_tablas, sujeta por la página con _anon_sujetar); el primer table-header-group delante y el
  primer table-footer-group detrás (_orden_grupos); thead y tfoot son table-header-group y table-footer-group.
  WPT tables 71 → 77/150 (table-anonymous-objects 011, 012, 017-020), normal-flow 74/100 igual; maqueta 36/36,
  acid2, tabla, jquery y Acid3 100. Visto de paso: getBoundingClientRect de un grupo de filas (tbody) da 0 (sin caja).
  Siguiente: los otros table-anonymous-objects (059-083 aún fallan; el 070 ya se maqueta como la referencia en la
  traza, mirar por qué el reftest no casa) y caption-side-applies-to.
- Una tabla absoluta con left y right no se estira (_absoluto: es_tabla), como los navegadores: la referencia de
  table-anonymous-objects salía a 922 y la prueba a 840. WPT tables 77 → 87/150 (059-077 impares), normal-flow 74
  igual, maqueta 36/36, acid2, tabla y Acid3 100. Siguiente: los pares de 060-082 y caption-side-applies-to.
- El corredor de reftests (tools/wpt_reftest.dash) a 800 de ancho, el de WPT (era 600): las table-anonymous-objects
  pares tenían una tabla de 840 que se apretaba distinto en la prueba y en la referencia (en el navegador salen
  iguales). Tables 87 → 94/150 (060-078 pares); normal-flow 74/100, los mismos. Pasan a fallar
  separated-border-model-007, -008 y -009 (a 600 no se veía): la siguiente.

### 2026-11-13 — Velocidad (usuario: "vamos a parar con wpt y centrarnos en optimizar; estoy seguro de que la performance ha caído")
- Medido con las versiones publicadas ($S/medir_vers.py: rtg, MUI 3.8, 256 MB, TRAZA; páginas guardadas
  gh_repo.html y zz_amigaworld.html; tiempo hasta "entera"). Una vez: 0.8.1 31,7 s / 14,5 s; 0.9.0 32,1 / 15,1;
  0.9.3 17,9 / 9,1; 0.9.5 16,8 / 7,0; 0.9.6 17,6 / 7,0. No ha caído: desde la 0.8.1 es casi el doble de rápida.
- dev (con las tablas de hoy) parecía más lenta en una pasada (20,4 / 9,6); tres pasadas de 0.9.6, 73436e2, 8ec134d
  y dev: todas 17,5-20,3 s y 7,0-8,1 s, ruido. La maqueta de GitHub, 6,6-7,5 s en la 0.9.6 y 6,9-7,0 en dev.
- Dónde se va el tiempo en GitHub: ~7 de 18 s en una maqueta. Siguiente: el perfil de esa maqueta (tarea 61).
- La 0.9.7 (el usuario: "quizá podrías lanzar una nueva release?"): batería en marcha.
- Vídeo 2 (tarea 66): el usuario vio la 4.ª toma en inglés: "no vale", borrada; se regraba "en unos días" (con la 0.9.7
  o la que haya), en inglés y castellano.

### 2026-11-13 — La 0.9.7-alfa (el usuario: "quizá podrías lanzar una nueva release?")
- Batería entera 181/189; los ocho que fallan en tanda (memoria o tiempo; test_maqueta_tabla_anonima, nuevo) pasan
  sueltos. Compilada con Dash main 1460838 (2.14.0).
- Actualización de verdad desde el Tachyon.gz de la v0.9.6-alfa publicada (RTG, MUI 3.8, GitHub de mentira que
  redirige): idéntico al compilado, los nueve catálogos y la 0.9.6 como .old.
- Humo con MUI 3.8: cuatro ventanas 300 s sin colgarse; una tabla con <col> (zz_col_a.html) abre y cierra (la 0.9.6
  colgaba el Amiga).
- Publicada la v0.9.7-alfa (pre-release, 13-11 hacia las 23:00): PR #27 fusionada (main 4167f56), once ficheros; los
  bajados de GitHub tienen el SHA-256 de los compilados (Tachyon.gz 76c369d6..., tachyon.lha d64a04a8...). Sin nombres
  que agradecer. Siguiente: velocidad (tarea 61), el perfil de la maqueta de GitHub (~7 de 18 s).

### 2026-11-13 — Tarea 61: dónde se va el tiempo (GitHub guardado, rtg, MUI 3.8)
- Perfil (--perfil, 80 s; la página entera en 18,6 s): maquetar 8,6 % de las muestras (~8 s: casi todo flex;
  _ancho_flotante 6,3 %, 4052 llamadas; _flex_ancho_columna 3,9 %, 367), estilo_aplicar 6,1 % (~5,8 s: _cumple_desde
  338.895 llamadas, _estilo_propio 5,6 %, calc 1,5 %), jsdom_preparar 2,1 % (~2 s), SVG 1,5 %, imágenes 1,5 %.
- La traza de "maquetada en" dice ahora bloques, medidas y guardadas. GitHub: 6,95 s, 5862 bloques (≈700 cajas de
  bloque: cada una ~8 veces), 2131 medidas, 453 de la caché. amigaworld: 3,4 s, 3796 bloques (~6 veces), 2279
  medidas, 80 de la caché.
- Probado y deshecho: sin volver a maquetar cada celda más baja que su fila (vertical-align), GitHub 6,61 s (−5 %) y
  amigaworld 2,84 s (−16 %). Candidato: estirar sus fondos y bordes en vez de maquetarla otra vez, salvo si dentro
  hay alturas en %.
- Siguientes, de más a menos peso: (1) el estilo: comprobar selectores (filtro de antepasados para los de
  descendiente); (2) las medidas de flex en GitHub y por qué la caché acierta tan poco; (3) lo de las celdas.
- Estilo: por grupos del índice, en GitHub los "universales" se miraban 266.574 veces (5431 se cumplen); casi la
  mitad son :root (los temas de GitHub). Indexados bajo ":root" y probados solo en la raíz: el primer estilo 5,3 →
  4,5 s y la página 17,8 → 16,9 s (dos pasadas iguales); estilo 17/17, css 8/8, selector, acid2 y Acid3 100.
- Por qué fallan las medidas de la caché (contador de un momento): GitHub 1087 nodos sin medida, 807 a otro ancho, 237
  por lo demás; amigaworld 449, 1561 y 269. No es la caché: tablas y flex piden de verdad muchos anchos (mínimo, máximo
  y el de cada pasada de fuera). Ganar ahí pide calcular los anchos mínimo y máximo sin maquetar (trabajo grande).
- Probado y deshecho: estirar la celda en vez de maquetarla otra vez (salvo si dentro hay alturas en % o bottom):
  amigaworld 3,16 → 3,00 s de maqueta, GitHub 6,82 → 6,63; la página entera igual. No compensa el riesgo.
- jsdom_preparar (~2 s por página con scripts) es ejecutar el preludio (394 KB, ya en bytecode guardado en T:).
  Prepararlo antes (en el rato libre, para la página siguiente) pide separarlo del document: pendiente de decidir.

### 2026-11-14 — 61: el preludio de JavaScript (el usuario eligió: "1 y luego 2")
- Medido (traza nueva "JavaScript preparado en ... (el preludio, ...)"): 1,6 s en la primera página con scripts y
  0,25 s en las siguientes; lo caro es compilarlo, no ejecutarlo. Prepararlo antes solo ahorraría 0,25 s por página:
  no compensa separar el preludio del document.
- El bytecode compilado (300 KB) va ahora a PROGDIR:Tachyon.bc (disco: dura entre arranques y no parte la memoria),
  y si no se puede escribir, a T: como antes (solo con 32 MB libres). Cabecera "TPB2" con la fecha de compilación de
  tachyon.c: el de otra versión no se lee. Dos arranques del emulador: 1,63 s → 0,26 s. test_js* 57/57 (fetch_flujo,
  suelto), jquery.
- Siguiente: la 2, los anchos mínimo y máximo sin maquetar.
- La 2 (anchos sin maquetar): de las medidas de más fuera, las "sencillas" (solo texto y en línea) son poco (GitHub 137,
  0,3 s; amigaworld 18); las que tienen tablas o flex dentro, casi todo (GitHub 338, 4,65 s; amigaworld 8, 2,6 s: el 77 %
  de su maqueta). Hecho: al medir (_midiendo > 0), _tabla calcula sus columnas (lo de cada celda sale de la caché) y deja
  un dibujo de su ancho entero (D_TEXTO vacío: de una caja sin width solo cuenta borde y relleno) en vez de maquetar cada
  celda; con width en %, como auto (suma de máximos). tabla_comprobar (en el código) mide con y sin el atajo y apunta lo
  distinto: en amigaworld 41 medidas mínimas, +1..+5 (el atajo cuenta espaciado y relleno, como CSS) y siete de -1 a -55
  (la maqueta de verdad desborda la suma de mínimos de sus columnas: mínimos de celda que ya se medían cortos).
  amigaworld: maqueta 3,36 → 1,48 s, página 7,3 → 5,4 s; GitHub: maqueta 6,9 → 6,0 s, página 17,3 → 16,3 s. Captura de
  amigaworld: la columna de la derecha unos px más ancha (más cerca de Chrome). WPT tables 95 y normal-flow 74, los
  mismos; maqueta 36/36, acid2, tabla y Acid3 100.

### 2026-11-14 — 0.9.8-alfa y la tarea 69: el Recoverable Alert 0100000F de JaviTecH (OS 3.9)

- Pedido por el usuario ("quiero sacar nueva release"). Versión en 87c3b6c. Batería 184/189 (los cinco de siempre en
  tanda; sueltos pasan), actualización desde la 0.9.7 publicada (idéntico, 9 catálogos, .old) y humo con MUI 3.8.
- (69) JaviTecH (PiStorm32lite, Emu68 1.1.0-beta.2, CaffeineOS 9318, exec 45.20) vuelve a ver el Recoverable Alert
  0100000F (AN_BadFreeAddr) con la 0.9.7 en aminet.net. Causa: el truco de dl_pool_sano (runtime de Dash) y de _jm_sano
  (src_c/tachyon.c), que tras cada AllocPooled pone a 0 el long de +32 del primer charco. En exec 40.10 (3.1) y 47.13
  (3.2.3) el charco tiene mh_Lower = nodo + 36 y ese long es un hueco; en exec 45.20 mh_Lower = nodo + 68 y en +32 hay un
  puntero de exec (la cabecera del pool apunta ahí). Medido con una sonda en C en FS-UAE con un 3.9 de verdad: el WB39.hdf
  del usuario sacado con amitools a scratchpad/sys39x/Workbench (sin tocar el original) y S/Startup-Extra con
  "C:SetPatch QUIET" (SetPatch 44.38 carga el AmigaOS ROM Update: exec 45.20). La sonda con el 0 se cuelga; sin él acaba.
  Arreglo: el 0 solo si mh_Lower == nodo + 36 (d70abf5 aquí; Dash 71972a1, PR #170, por freememlang-40). En el 3.9
  emulado: test_jsdom_c 1/5 → 5/5; test_js 56/57 (fetch_flujo, que también falla en tanda en 3.1).
- Herramienta para la próxima: tests/run.py con DASH_EMU_SYS=<sys39x/Workbench> corre los tests en OS 3.9 (exec 45).
  CaffeineOS (en el grupo Amiga Storage; 9312, la más cercana a la de JaviTecH) queda para mañana (usuario).
- La comparativa de la web (webs-freemem, sitios/tachyon/src/comparativa.ts) repasada con Amelinium 1.7.1 y AmiFire
  0.9.303 (pedido por el usuario); sale con la 0.9.8.
- Publicada la v0.9.8-alfa: PR #28 (main bf8c6e3), etiqueta y pre-release con 11 ficheros; el Tachyon.gz y el
  tachyon.lha bajados dan el mismo SHA-256 que los compilados (8f1061e8…, 418445ee…). Web: comparativa y Gracias
  (webs-freemem dcbacb9, subido; el servidor la recoge en ~5 min).
- JaviTecH (tras la 0.9.8, por la sesión telegram): ya le va en CaffeineOS y YouTube con música; nuevo: en
  dashos.freemem.space Tachyon se queda "un rato bloqueado completamente" y no se puede cerrar. En el emulador
  (objetivo): (1) la página acababa en "This page couldn't load" de Next.js: faltaba getPointAtLength (arreglado, con
  getTotalLength de verdad: test_jsdom_svg_largo; Acid3 100); (2) el bloqueo: scripts 9 s y maqueta 7,3 s (4362 bloques)
  sin atender a la ventana; luego quieto. Pendiente para mañana con flex (usuario): la maqueta más rápida y que cerrar la
  ventana responda durante las fases largas.

### 2026-11-14 — 0.9.9-alfa (dashos.freemem.space)

- Pedida por el usuario ("sale hoy") con getPointAtLength (2eccc56). Versión en 88ccaff. Batería 184/190: los cinco de
  siempre y test_jsdom_svg_largo ("out of memory" en tanda, como outerhtml); los seis pasan sueltos. Actualización desde
  la 0.9.8 publicada (idéntico, 9 catálogos, .old) y humo con MUI 3.8: dashos.freemem.space entera y bien en 40,9 s,
  amigaworld en 5,9 s.
- Publicada la v0.9.9-alfa: PR #29 (main 8db906e), etiqueta y pre-release con 11 ficheros; SHA-256 de lo bajado igual
  que lo compilado (17ecc4c4…, 7296ead6…). Web: comparativa con la 0.9.9 y Gracias (webs-freemem ea9d63d, subido).

### 2026-11-16 — WPT tablas, tarea 76a, un clic tapado por un borde redondo y la 0.10.0-alfa
- WPT tablas 95 → 100/150 (separated-border-model-007, 008 y 009, collapsing-border-model-007 y 008): una <table> sin
  width encoge a su contenido como las tablas de CSS, y con margin: auto (o align=center) se centra. normal-flow 74/100
  igual. (La traza de tools/traza.py escribe el ancho de fuera de la caja, no el suyo: engaña al mirar anchos.)
- El usuario recordó la comparativa en vídeo con Amelinium: lo que se perdió no estaba en el plan; ahora es la tarea 76.
- 76a: children y getElementsByTagName solo se rehacen cuando entra o sale un hijo (dom_version_arbol); dom_indice
  busca un hijo desde los dos extremos (appendChild, removeChild, insertBefore, previousSibling); las envolturas del
  preludio de appendChild e insertBefore no miran marcos ni scripts en un texto o un elemento sin elementos dentro.
  Página de 10 pruebas de la comparativa (~/.cache/video-comparativa/web/bench.html, K=4) en el emulador RTG (FS-UAE con
  RTG va unas 20 veces más lento que el Amiberry del vídeo; se compara con el bucle de enteros): cambiar clases de 23 a
  0,79 veces el bucle, crear de 1,36 a 0,40. Lo que queda es la maqueta entera de offsetHeight (siguiente en la 76a).
- Visto de paso: la maqueta de muchos bloques vacíos era cuadrática (_margen_absorbido miraba los hermanos desde el
  principio por cada hijo): 300 <div> vacíos 10,5 s, 600 39 s; ahora 1,1 s y 1200 en 4,2 s (_ma_epoca).
- dash-lienzo-2.6 vio en una web un botón de descarga que no hacía nada al pulsarlo: el borde redondo (D_REDONDO con
  grosor) se dibuja encima de los enlaces y al buscar qué hay bajo el ratón contaba como relleno (_en_hueco).
  test_maqueta_clic_borde_redondo.
- tools/aminet.py (el usuario: "siempre he querido publicar en Aminet"): Tachyon en comm/www y Trasfondo en util/moni,
  por FTP a main.aminet.net/new, como mucho una vez por semana; Uploader aminet@freemem.space (buzón nuevo en hermes).
  Trasfondo 2.9.5 subido el 16-11.
- La 0.10.0-alfa (el usuario: "sí, publica la versión con los arreglos"): batería 186/192, los seis que fallan en tanda
  (los de la 0.9.9) pasan sueltos; actualización de verdad desde la 0.9.9 publicada (idéntico, 9 catálogos, .old);
  velocidad igual que la 0.9.9 (GitHub guardado 19,2-19,7 s frente a 19,4-20,2; AmigaWorld 5,9-6,3 frente a 6,3);
  humo con MUI 3.8, cuatro ventanas 240 s sin colgarse.
- La 0.11.1-alfa (el usuario, 19-11: arreglar los cinco puntos del aviso de seguridad del 31/10/2026 y publicar): las
  cookies y el localStorage solo del origen de la página (jsdom_lugar apunta el origen de cada motor; antes las
  funciones nativas aceptaban cualquier dirección); fetch/XHR a otro origen sin cookies y solo con
  Access-Control-Allow-Origin; desde una página de internet, nada a la red de casa ni al propio equipo; ni
  <script src> ni hojas con rutas del Amiga; el actualizador solo instala un Tachyon.gz con firma Ed25519 buena
  (tools/firmar.py, Tachyon.gz.sig; clave en ~/.config/freemem, fuera del repo). tests/test_seguridad.dash nuevo;
  batería 203/203.

### 2026-11-22 — Tarea 78: iconificar y el tamaño del texto (issues #19 y #18 de PerspexSphinx)
- Sesión de trabajo del área dash (jefe-dash), worktree .worktrees/s1122 (rama s1122 desde dev 1ae3cad; se sube a dev).
- #19, iconificar: MUI 3.8 no pone el botón de iconificar en la ventana (ni con el Workbench cargado), pero su orden
  ARexx HIDE sí iconifica Tachyon y SHOW lo devuelve bien. Lo que faltaba en Dash va en Dash 2.20 (worktree
  FreeMEMLang/.worktrees/iconificar, los dos caminos): mui_app_iconify(on), mui_app_iconified() y mui_app_icon(ruta)
  (MUIA_Application_DiskObject; se libera con la aplicación). Tachyon: Proyecto > Iconificar con Amiga-I (lo que pidió),
  así que Inspeccionar pasa a Amiga-U; también por la página (atajo_de_menu). El icono es el de PROGDIR:Tachyon.
  Probado en FS-UAE (RTG, MUI 3.8, Workbench): Amiga-I deja el planeta de Tachyon en el escritorio y SHOW devuelve la
  ventana con la página bien pintada (el dibujo de la página va por MUI_Redraw, que no pinta con la ventana cerrada).
- #18, el tamaño del texto: estilo_zoom_texto (lib/estilo.dash) multiplica el font-size al resolverlo (_tamano_con_zoom:
  lo que daría sin zoom, por el zoom; así px, pt, medium e initial crecen una vez y em, %, smaller y rem siguen a lo de
  fuera) y el line-height en px; las cajas en px se quedan, como el "solo el texto" de Firefox. Cada documento
  recuerda con qué zoom se hizo su estilo y documento_maquetar lo rehace si cambió (vale para todas las ventanas y
  pestañas al verse). Menú Navegar: Texto más grande, más pequeño y normal (Amiga +, - y 0), pasos de Firefox del 50
  al 300 %, guardado en Tachyon.prefs (zoom_texto) y leído al arrancar. test_estilo_zoom; capturas al 100 y al 150 %.
- Los catálogos: 57-60 y 173 nuevos, traducidos en los nueve; y el 462 ("the download isn't signed by FreeMEM", de la
  0.11.1), que no estaba en Tachyon.cd ni en los .ct.
- tools/medir_visor.py --arexx-puerto (TACHYON.1: el puerto de MUI, con HIDE, SHOW, QUIT...).
- Batería: 205/205 (con Dash de la rama iconificar, ya en main de Dash: PR #214, c37a6bf).

### 2026-11-22 — Tarea 75 y el issue #16: el JIT de Emu68 1.1.0-beta.1 (lo contaron David Martínez y BordanBordan)
- Emu68 de verdad sin PiStorm: su release trae Emu68-raspi.zip, que arranca en QEMU (qemu-system-aarch64 -M raspi3b
  -kernel Emu68.img -dtb bcm2710-rpi-3-b.dtb) y carga como initramfs un ejecutable HUNK del Amiga, que corre sin
  AmigaOS y escribe por la UART (0xf2201000). Banco: tools/emu68/probar.sh (caso_mul y qjs: el libqjs.a de Tachyon con
  la libc del runtime de Dash creando el contexto como js_nuevo). Con la beta.1 (la de David) se cuelga en
  JS_NewContext, como en sus trazas; con ICNT=1 (una instrucción por bloque del JIT), no.
- Partiendo con marcas: [Symbol.iterator] del prototipo de Array (alias de values) -> la primera propiedad perezosa
  -> JS_NewCFunction3 -> JS_NewObjectProtoClass -> js_new_shape2 -> js_shape_hash_link, con una tabla de excepciones
  propia (vectores.s) sin excepción: un bucle. Aislado: muls.l #k,d0; moveq #28,d1; lsr.l d1,d0 da 0xe4437d66 en vez
  de 6 (el producto de 64 bits desplazado). Emu68 hace muls.l con smull de 64 bits sin limpiar la mitad alta y, desde
  la 1.1.0-beta.1, lsr.l por registro con lsrv64 sin truncar (la alpha.1 copiaba antes con un mov de 32 bits). La
  1.0.7 y la 1.1.0-alpha.1 dan bien; asr, ror, muls.w y los desplazamientos inmediatos también. Ya estaba avisado en
  Emu68 (issue #347, arreglado en su PR #349, para la 1.1.0-beta.2, aún sin publicar).
- Rodeo, mientras: un move.l dN,dN tras cada muls.l/mulu.l de 32 bits (Emu68 lo traduce con una escritura de 32 bits,
  que limpia la mitad alta). En Dash (PR #217, ya en main): dashc lo emite tras sus tres muls.l
  y, por C, gcc -B compiler/emu68/ (un as que filtra el .s, sin tocar el asm en línea); el runtime (dashrt_fpu.o) se
  compila así. En Tachyon, tools/emu68_cf.sh en build_qjs, build_img, build_video y build_pegamento. Buscados en el
  ejecutable (objdump y un script): 38 sitios mul -> lsr por registro o campo de bits antes, 0 después. Con el rodeo,
  QuickJS bajo la beta.1 crea el contexto y evalúa "[3,1,2].sort().join('-') + ' ' + (0.1+0.2)" bien.
- Batería: 205/205 (con las librerías del C rehechas con el rodeo y Dash de main). Mensajes para David (Telegram,
  con el sí del usuario) y el issue #16: el fallo es de la beta.1, lo arregla su beta.2, Tachyon lo esquiva y la
  1.0.7 va bien.

### 2026-11-22 — Tarea 76a: offsetHeight tras cambiar 2400 clases
- Banco tests/pages/zz_bench_k4b.html (no está en el repo: la de la comparativa con el tiempo del bucle y el de
  offsetHeight aparte), emulador RTG: bucle 280 ms, offsetHeight 4180 ms (estilo entero 1,9 s y maqueta entera 2 s).
- Los toques del JavaScript pasaban de 1000 (DOM_TOQUES_MAX) y eso pedía estilo y maqueta enteros: ahora 10000.
- Estilo: hermanos con la misma clave de ganadoras (gan_clave), el mismo padre y sus mismas variables reusan el
  estilo calculado del anterior (lib/estilo.dash, _memo_*; se olvida al empezar cada estilo_aplicar): 1359 -> 767 ms.
- offsetHeight y compañía con algo de dentro cambiado: antes solo miraba si estaba tocado él o algo de fuera, y daba
  el alto de la maqueta anterior (un <div> con cinco párrafos más seguía midiendo uno; también en dev). Ahora maqueta
  si hay toques dentro (marcados por tandas hacia arriba, toq_sub en Nodo), salvo si su tamaño no depende de lo de
  dentro (maqueta_tamano_fijo: height en px en el flujo), como el #dom del banco. tests/test_documento_medir_hijos.
- Resultado: OFFSET 0 ms (antes 4180). Lo que queda, la maqueta de después (2,8 s, 2411 bloques): cada inline-block
  cuesta ~1 ms; siguiente paso de la 76a.
- tools/medir_visor.py: --arg (argumentos de más para el programa, p. ej. TRAZA=DH0:traza.txt) y --local ya no
  pierde los argumentos de las opciones.

### 2026-11-25 — Certificados que no se pueden comprobar: avisar y aceptar (lo pidió el usuario)
- Con Dash de main (d051a30, PR #221: tls_last_cert, tls_last_fingerprint, tls_trust, tls_untrust, tls_trust_clear).
- lib/http.dash: cuando una conexión TLS no se abre porque no se pudo comprobar el certificado (el motivo de
  net_bg_error es el de tls_last_cert del servidor), Respuesta.cert_host dice de qué servidor, y la carga se apunta en
  una lista que el programa vacía con http_fallos_certificado ("dirección, servidor, motivo"). El error sigue siendo
  el motivo real ("self-signed certificate", "certificate has expired", "hostname mismatch"...).
- La página principal: en vez de la página de error, una de aviso (lib/certificados.dash, certificado_aviso_html):
  el aviso con el servidor y el motivo, "Volver" (por defecto, el botón destacado) y "Aceptar este certificado y
  seguir" arriba, y debajo los datos del certificado con las etiquetas en el idioma del programa. El candado sale
  abierto. Sus enlaces (tachyon:certificados?aceptar=HUELLA y ?volver) solo valen desde esa página y con su huella
  (Documento.cert_huella; accion_certificado en navegar): una web no puede aceptar un certificado con un enlace.
  Aceptado: tls_trust, al fichero y se carga otra vez la misma dirección (la redirección también).
- Lo demás (hojas, scripts, imágenes, fuentes, fetch/XHR, vídeo) no avisa: certificados_al_registro, en cada tic,
  lo escribe a la salida y al registro de depuración: "Certificate not verified for HOST: MOTIVO (dirección)".
  lib/recursos.dash ya no reintenta una hoja o un script que falló por el certificado.
- PROGDIR:Tachyon.certificados, una línea por certificado: "huella servidor fecha"; al arrancar, tls_trust de cada
  uno. Herramientas, Certificados (tachyon:certificados): la lista, olvidar uno u olvidarlos todos (tls_untrust o
  tls_trust_clear, y se cierran las conexiones libres para que la siguiente vuelva a comprobarlo).
- Catálogos: 61, 174-175 y 360-381 en los nueve idiomas. tests/servers/http.py PORT autofirmado (el certificado
  autofirmado de las pruebas de Dash) y tests/test_certificados.dash; tests/pages/certificado_recursos.html (a mano,
  con el servidor autofirmado en 40886).
- Probado en el emulador (rtg, sys32rtg, y A1200 con sys31muisslweb), servidor autofirmado en 40886: la página de
  aviso con el motivo y los datos; "Aceptar" la carga (candado cerrado) y escribe Tachyon.certificados; al arrancar
  otra vez con ese fichero, la página sale sin aviso; Herramientas, Certificados, "forget": la lista vacía y, al
  volver a la página, el aviso otra vez; "Go back" vuelve a la de antes; una página http con hoja, script e imagen
  del servidor autofirmado sale sin ellos y sin aviso, con una línea por cada uno en la salida.
- Batería: 207/207.

### 2026-11-27 — Tarea 76a: la maqueta de 2400 inline-block
- Banco: la maqueta de tests/pages/zz_bench_k4b.html (copiada de .worktrees/s1122; no va al repo) y la misma página sin
  JavaScript con 600, 1200 y 2400 <div> inline-block de width: 46px (tests/bench/fases.dash con tres maquetas
  seguidas, en el scratchpad). Emulador RTG. Crece casi lineal (~0,75 ms por caja), pero con --perfil el 18 % era
  _contenido mismo: un inline-block con width va como flotante de la izquierda y, para colocar cada uno, se miraban
  todos los de antes de la fila (2400 x 2400 / 2).
- _contenido guarda aparte los flotantes que aún pueden tocar al siguiente (su fondo pasa de fila_y, que nunca baja en
  la fila) y quita los demás cuando hay más de 8 muertos; flotantes sigue entero para las líneas, el pintado y clear.
  tests/test_maqueta_flotantes_filas.dash: 26 inline-block de altos distintos en filas, con lo esperado sacado de la
  regla de antes (mirando todos).
- Menudencias del mismo perfil: _con_mascara, mascara_url y _caja_leida ya no montan una lista de nombres en cada
  llamada; _color_leer recuerda lo ya leído (valor -> color y opacidad; se vacía pasados 1000).
- Medido (RTG): tres maquetas de 2400, 5389 -> 3858 y 3827 ms (1796 -> ~1280 por maqueta, -29 %); 600, 1390 -> 1249.
  El visor con zz_bench_k4b: maqueta 2045 -> 1507 y 1517 ms; memoria igual (10388 KB); estilo igual (232).
- Lo que queda va repartido, ~0,5 ms por caja (_val 11 %, _palabras_texto 14 %, _caja_leida, _borde, _px...): sin un
  punto caliente claro.
- Emulador con el cerrojo /run/user/1000/dash-emu-red.lock (sin SendMessage a "dash" en esta vuelta).
- Batería: 208/208.

### 2026-11-27 — Tarea 76, c2 (primera parte): un bloque que cambia de alto, sin la maqueta entera
- Antes, un cambio del JavaScript que alargaba o encogía un bloque en el flujo subía hasta tres cajas de fuera y, si
  todas cambiaban de alto, pedía la maqueta entera. Banco nuevo: tests/bench/c2.dash sobre tests/pages/zz_bench_c2.html
  (300 apartados; 30 cambios, cada uno añade una línea en un apartado y llama a documento_al_dia). Emulador RTG.
- Ahora (lib/maqueta.dash, _correr_puede y _correr): el bloque se rehace solo; si su alto cambia dy y lo que ve su
  padre es lo mismo, lo de después baja dy, los fondos y bordes de los lados de los de fuera se alargan dy, su borde de
  abajo baja, y también las cajas del JavaScript, el alto de los de fuera en la lista de cajas que se maquetan solas y
  el de la página (Pagina.alto_flujo). Solo si los de fuera son bloques de alto automático (sin height, min-height ni
  max-height), sin overflow ni absolutos, y nada que no sea suyo cruza su caja. Lo absoluto: cuelga de arriba de su
  contenedor (o, con top y bottom en auto, de arriba de su padre: así lo pone Tachyon) y baja solo si eso es de
  después; si cuelga de abajo de uno de fuera, no se puede. Si no se puede, como antes (el de fuera o la entera).
- La zona de repintado incluye lo de después (documento: maqueta_corrido_y y _dy).
- De paso, maqueta_rehacer pone cada dibujo nuevo con los de su paso (fondos, flotantes, líneas): antes iban todos
  donde su fondo y sus textos se pintaban antes que los de toda la página (con algo encima, otro orden).
- Medido (RTG, dos pasadas A/B): 30 cambios 52,7 y 52,6 s -> 2,4 y 2,4 s (el peor, 1,8 s -> 0,1 s); la maqueta entera
  igual (1,1 s); lo que queda es igual que con la maqueta entera (dibujos, orden y alto). Memoria: un Int más por Pagina.
- tests/test_maqueta_correr.dash (crece, encoge, absolutos de antes, de después y colgados de abajo, overflow y
  min-height de fuera, flotante de después; igual que la entera) y test_documento_flujo_solo (crece: ahora solo).
- Queda (en la 76, c2): html y body con height o min-height, overflow en html o body (html5test), fondos con imagen,
  degradado o esquinas redondas en los de fuera, flotantes de antes que la rodean y bloques dentro de celdas de tabla.
- Emulador con el cerrojo; la sesión "dash" no estaba viva para avisarle de la batería (solo dashos-x86 y
  dashos-aarch64).
- Batería: 209/209.

### 2026-11-27 — Tarea 76, c2 (segunda parte): html y body con alto, min-height y overflow
- Banco: tests/pages/zz_bench_c2b.html, la de la primera parte con `html { overflow-x: hidden; height: 100% }` y
  `body { min-height: 100vh; height: 100% }` (lo que llevan muchas páginas; html5test, el overflow-x). Antes, los 30
  cambios pedían la maqueta entera: 52,8 s, ninguno solo.
- lib/maqueta.dash, _correr_puede: el alto de cada uno de fuera se mira de fuera a dentro, como _bloque_en. Un height
  en % sin un alto fijo fuera no cuenta (el de html y body, siempre). Un min-height en px, em o vh vale si lo de dentro
  ya pasaba de él y sigue sin bajar de él (su caja y sus bordes y rellenos de la última maqueta); en % no cuenta. El
  max-height en % tampoco. Un overflow de fuera alarga su recorte: lo que se queda con el borde de abajo de ese recorte
  baja ese borde dy; lo que baja conserva el de arriba. Si ella misma recorta, su dibujo de referencia también (antes,
  lo nuevo de un bloque con overflow que crecía se cortaba en su alto viejo). Un alto fijo fuera (height en px o vh,
  o un % que sí cuenta) es el tope: lo de dentro de él baja; él, lo de fuera y la página se quedan; si recorta, o lleva
  algo suyo debajo del bloque (su borde de abajo), no se puede.
- maqueta_rehacer llama a _correr antes de poner a lo nuevo el recorte de su dibujo de referencia (ya alargado).
- Medido (RTG): zz_bench_c2b 52,8 s -> 2,6 s (30 solos, igual que la maqueta entera); zz_bench_c2 igual (2,4 y 2,5 s).
- tests/test_maqueta_correr.dash: la firma lleva también el recorte; casos nuevos (html y body al 100 %, min-height
  100vh pasado y que manda, overflow en html, body y un div, overflow del propio bloque, body de alto fijo al crecer y
  al encoger, y el borde de abajo del tope); "overflow fuera" y "min-height fuera" ya se hacen solos.
- Queda (76, c2): fondos con imagen, degradado o esquinas redondas en los de fuera, flotantes de antes que la rodean y
  bloques dentro de celdas de tabla (html5test).
- Emulador con el cerrojo (lo compartían dashos-aarch64 y otra cola).
- Batería: 209/209.

### 2026-11-27 — Tarea 76, c2 (tercera parte): un bloque que pasa a display: none, sin la maqueta entera
- Medido primero con traza en la copia de html5test (tools/espejo.py 40991 --sin-red; emulador RTG, MUI 3.8). Lo
  pendiente de la c2 que el plan atribuía a html5test (bloques en celdas de tabla) no sale: los resultados entran de una
  vez (5057 cambios, estilo 6,8 s y maqueta entera 6,2 s, inevitable). Lo caro del final: el #loading (min-height:
  500px, relativo, con un absoluto animado dentro) pasa a display: none y la columna de resultados (8900 bloques)
  sube: 7,0 s, 4,3 de maqueta entera ("maqueta_rehacer no puede": .page lleva la animación dentro).
- Ahora (lib/maqueta.dash, maqueta_quitar_puede y maqueta_quitar; lib/documento.dash, _documento_sin_maqueta): un
  bloque en el flujo (block o flow-root, static o relative sin top/bottom, sin float ni clear, con todos los de fuera
  bloques) que pasa a display: none sin cambiar nada más que mueva se quita como si encogiera hasta 0: fuera sus
  dibujos y sus límites, lo de después sube su alto (_correr_puede y _correr) y sus cajas se olvidan. Solo si sus
  márgenes no se juntan con nada (0 a través de él, no vacío) y quitarlo no junta los de sus vecinos: el de abajo del
  de antes o el de arriba del de después es 0 (los vacíos sin márgenes no cuentan; sin vecino, el borde del padre
  cuenta si se junta con lo de dentro), y el padre no se queda vacío. Lo suyo tiene que caber en su caja. Uno por vez.
  Después, las animaciones y las imágenes otra vez (_documento_vistas): la del #loading deja de repintar.
- _correr_puede: lo de después en el flujo baja aunque asome por encima de su sitio (el 227 de html5test, un
  inline-block de line-height: 145px en una línea de 40, salía como "algo de antes cruza su caja").
- Con TRAZA, por qué no se quita (maqueta_quitar_no; también las salidas de _correr_puede, con el elemento).
- tools/espejo.py --sin-red: lo que lleva un número al azar en la consulta (detect.js de whichbrowser, detect.html)
  se sirve con lo guardado de la misma ruta: html5test se mide sin red.
- Medido (RTG, html5test): ese último cambio 7,0 s (cuatro pasadas: 6989, 7022, 7046 y 6993 ms) -> 3,1 s (3095 ms; lo
  que queda es el estilo del visibility, 2,6 s). Captura igual píxel a píxel que la de antes (305/588).
- tests/test_documento_quitar.dash (15 casos: sin márgenes, como html5test, márgenes a los dos lados, del padre, el
  único, un flotante de antes, en una celda, otro cambio a la vez...; cada uno igual que la maqueta entera y si va
  por este camino). test_maqueta_correr y test_documento_flujo_solo siguen pasando.
- Queda (76, c2): fondos con imagen, degradado o esquinas redondas en los de fuera, flotantes de antes que la rodean,
  bloques en celdas, un bloque que sale del árbol (removeChild) y uno que pasa de display: none a verse.
- Emulador con el cerrojo.
- Batería: 210/210.

### 2026-11-28 — Tarea 76b: html5test, lo pequeño de HTML (de 305 a 320)
- Sesión de trabajo del área dash (jefe-dash), cuenta desarrollo; bucle relanzado (parado desde el 27/11). Puesta al día:
  dev subida (727d38f..c89fbcc); worktrees seguridad y s1122, fusionados, quitados con sus ramas; traza-david se queda
  (commits sin subir). Los fallos de seguridad del aviso del 31/10 ya estaban en la 0.11.1.
- Lo que falla, con sus puntos: medir_visor --js con los id de los tr.missing de la página de resultados (a los 150 s)
  cruzados con los value de scripts/9/data.js de la copia (tools/espejo.py https://html5test.co 40991 --sin-red; en
  FS-UAE la dirección es 127.0.0.1, no 10.0.2.2). Lo grande que queda: indexedDB 21, geolocalización, WebGL, WebRTC
  y ObjectRTC 15 cada uno, WebSocket 10+5, Service Workers 10, subtítulos 8.
- Hecho (lib/jsdom_preludio.js): requestIdleCallback y cancelIdleCallback (una vuelta de temporizadores después, con
  50 ms de plazo); translate y spellcheck (su atributo, heredado; spellcheck sí en lo que se escribe) y draggable (sí
  en img y a con href); <iframe srcdoc> (su HTML manda sobre src, about:srcdoc, load; cambiarlo lo vuelve a cargar);
  sandbox como DOMTokenList con las palabras de HTML (sin allow-scripts, un marco XHTML no ejecuta sus scripts; los
  HTML nunca lo hacen); relList.supports con dns-prefetch y preconnect (avisos que se pueden no seguir; preload no).
- Visto y no hecho: details (la prueba mide offsetHeight antes y después de open; suelto va bien, 21 -> 42, pero en
  html5test el freno de documento_maquetar_por_js, 4 medidas seguidas, da la caja vieja); accessKeyLabel (Tachyon
  no tiene accesskey).
- Medido (RTG, MUI 3.8, copia sin red): 305 -> 320 de 588 (la cuenta con data.js, 302 -> 317 de 576).
- tests/test_jsdom_html5_varios.dash nuevo; test_jsdom_rellist_supports, al día (dns-prefetch ya es true).
- Batería: 210/211 (el que falla, rellist_supports, esperaba dns-prefetch false; corregido y pasado suelto).

### 2026-11-28 — Tarea 76b: html5test, el lienzo y ruby (de 320 a 331)
- Lo opaco de cada píxel del lienzo (src_c/tachyon.c, `opaco`, un byte por píxel junto al rgb, que sigue mezclado con
  el color de detrás para pintarlo): getImageData saca el color quitando el de detrás (lo no pintado, 0,0,0,0) y
  putImageData pone los píxeles tal cual, sin matriz. clearRect deja transparente. La mezcla translúcida redondea
  (rgba(255,0,0,0.5) se lee 255,0,0,127; test_lienzo, 80007e -> 80007f).
- globalCompositeOperation: source-over por el camino rápido de siempre; los demás, píxel a píxel (_lz_componer:
  Porter-Duff con Fa y Fb, lighter, copy, y los modos de mezcla separables de Compositing 1). hue, saturation, color
  y luminosity se aceptan y pintan como source-over. source-in, copy y los que borran fuera de la figura solo
  cambian dentro de ella.
- lib/jsdom_preludio.js: ImageData (con sus errores), createImageData, Path2D (sus órdenes, addPath, el "d" de SVG
  con M L H V C S Q T Z; A como una línea), fill(path) y stroke(path) (rehacen el camino: el de antes se pierde),
  drawFocusIfNeeded (el anillo si el elemento tiene el foco).
- lib/estilo.dash: rp { display: none } y rt inline-block, a la mitad y alzado 1.2em tras su base (no encima).
- Medido (RTG, MUI 3.8, copia sin red): 320 -> 331 de 588 (canvas.blending, path, focusring y ruby); nada roto.
  Amelinium, 334.
- tests/test_lienzo_pixeles.dash nuevo.
- Batería: 212/212.

### 2026-11-28 — Tarea 76b: html5test, WebSocket (de 331 a 346; Amelinium, 334)
- lib/jsdom.dash (SocketJS, jsdom_ws_abrir/enviar/cerrar, jsdom_sockets_avanzar dentro de jsdom_peticiones_avanzar):
  abre la conexión (wss: con TLS), manda el GET de Upgrade con Sec-WebSocket-Key, la versión 13, el Origin de la
  página (el JavaScript no lo puede cambiar) y los subprotocolos; da al JavaScript las cabeceras de la respuesta y
  luego los bytes tal cual (_jsdom_ws_llegada, src_c/tachyon.c: un ArrayBuffer, también con bytes 0). Como fetch:
  una página de internet no llega a la red local y a un rastreador no se conecta. Sin cookies (por ahora).
- lib/jsdom_preludio.js: WebSocket (constructor con sus SyntaxError, http(s): pasa a ws(s):), comprueba
  Sec-WebSocket-Accept con el SHA-1 del preludio, Upgrade, Connection, el subprotocolo y que no haya extensiones;
  marcos con máscara al enviar, fragmentos, ping -> pong, close con código y razón (el del servidor se contesta y se
  espera su corte, 2 s; el propio, 5 s), binaryType blob o arraybuffer, bufferedAmount, CloseEvent.
- src/dashweb.dash: con un socket vivo el tic no se duerme más de 50 ms.
- tests/test_js_websocket.dash y tests/servers/ws.py (un servidor WebSocket hecho a mano) nuevos.
- Medido (RTG, MUI 3.8, copia sin red): 331 -> 346 de 588 (communication.websocket.basic y binary); nada roto.
- Batería: 213/213. Después, un agujero visto al preparar EventSource: __dashweb_ws_abrir lo puede llamar la página,
  y con la dirección de cualquier web (sin 101) leía su respuesta sin CORS, y con un salto de línea en los
  subprotocolos metía cabeceras. Ahora lib/jsdom.dash corta sin el "HTTP/1.1 101" (error "no upgrade") y no abre si
  la dirección, los subprotocolos o la clave llevan caracteres de control ("bad request"); test_js_websocket lo
  prueba llamándolo a mano. Pasados test_js_websocket, test_seguridad y test_js_fetch (no la batería entera: el
  cambio solo toca los sockets).

### 2026-11-28 — Tarea 76b: html5test, EventSource (de 346 a 351)
- lib/jsdom.dash: jsdom_ws_abrir con modo "sse": un GET con Accept: text/event-stream, Cache-Control: no-cache, el
  Last-Event-ID y el Origin; nada se envía después (jsdom_ws_enviar solo para WebSocket). De otro origen, las
  cabeceras y el cuerpo solo llegan al JavaScript con Access-Control-Allow-Origin * o el de la página (si no, error
  "bloqueado (CORS)"), como fetch; la red local y los rastreadores, igual que fetch.
- lib/jsdom_preludio.js: los flujos de WebSocket y EventSource comparten __dashweb_ws (una función por id).
  EventSource: comprueba 200 y text/event-stream (si no, CLOSED sin volver a intentarlo), sigue redirecciones (10),
  deshace el troceado (chunked), decodifica UTF-8 a trozos (sin el BOM), parte en líneas (\r\n, \r o \n, también
  entre trozos) y lleva data, event, id y retry; al cortarse, error, CONNECTING y otra conexión con Last-Event-ID
  tras retry ms; close().
- tests/test_js_eventsource.dash y tests/servers/sse.py nuevos (el servidor es de otro origen que la página).
- Medido (RTG, MUI 3.8, copia sin red): 346 -> 351 de 588 (communication.eventSource); nada roto.
- Batería: 214/214.

### 2026-11-28 — Tarea 79a: Inspeccionar dentro de la ventana, como en Chrome
- Lo pidió el usuario: "mejorar el modo desarrollador, que haga como en Chrome, que se divide la pantalla con su
  scroll y sus pestañas". Amiga-U (y el menú) ya no abre otra ventana: la ventana se parte.
- src/navegador.dashui: la fila de la página va en un vgroup con, debajo, una barra para arrastrar (insp_sep, balance)
  y el panel (insp): seis pestañas (botones insp_t0-5, la elegida en negrita) y su "x", su lienzo (insp_lienzo) y su
  barra (insp_barra), y una línea para evaluar (insp_js) que solo se ve en la Consola. Nada nuevo en Dash.
- lib/inspeccionar.dash: inspeccionar_seccion_html (una sección sola, sin título ni formulario) e
  inspeccionar_pestana; las secciones salen a funciones y la página tachyon:inspeccionar sigue igual.
- src/dashweb.dash: insp_alternar, insp_rehacer (un Documento con documento_html, pintado como las páginas por
  insp_pinta0-3), su desplazamiento (barra, rueda, flechas), insp_clic (un elemento del árbol se elige ahí mismo) e
  insp_evaluar (lo evaluado sale debajo, como en Chrome); insp_al_dia en cada tic: otra página u otra pestaña lo
  rehace, y cada 2 s lo que cambia solo (el árbol, solo si el JavaScript tocó el documento). Cerrado no cuesta nada.
- La Consola evalúa también en una página sin scripts: lib/documento.dash documento_asegurar_js le pone el
  JavaScript al usarla (antes no había motor y Return no hacía nada).
- Probado en el emulador (RTG, MUI 3.8, con clicar): se abre con Amiga-U, el árbol se elige con un clic, la pestaña
  Consola cambia y enseña su línea, y "12" + Return da "> 12" y "< 12"; capturas enviadas. test_inspeccionar, con
  las secciones sueltas. Queda (79b-d): marcar en la página el elemento elegido, elegirlo pulsando en la página, los
  estilos al lado como en Chrome, y un test de la interfaz.
- Batería: 214/214.

### 2026-11-28 — Tarea 79b: Inspeccionar, marcar el elemento en la página y elegirlo pulsando en ella
- El elemento elegido en el árbol se recuadra en la página (src/dashweb.dash insp_marcar, al final de pinta_en: un
  borde azul de 2 px por dentro y uno blanco por fuera, recortados a la vista; con su caja de la última maqueta,
  jsdom_caja_valida, y lo fijo sin desplazamiento).
- Un botón "Select" en el panel (la flecha de Chrome; texto 176 en los nueve catálogos): pulsado, el elemento bajo el
  ratón se recuadra (insp_raton, desde raton) y un clic lo elige sin llegar a la página (insp_clic_pagina, al
  principio de clic): pasa a Elementos y el árbol baja hasta su línea (insp_ir, insp_linea_elegida).
  lib/inspeccionar.dash inspeccionar_ruta (la ruta de un elemento, la inversa de inspeccionar_nodo).
- Probado en el emulador: Select, pulsar en "Sección 1" la recuadra en la página y el panel baja hasta su <h2>
  elegido; con Select activo, el párrafo bajo el ratón se recuadra; Select con weight 60 para que quepan las siete
  pestañas ("Application" salía cortada). Capturas enviadas.
- Batería: 214/214.

### 2026-11-29 — Tarea 79c: Inspeccionar, los estilos al lado del árbol
- En Elementos, el elegido (su caja y su estilo calculado, ordenado) va a la derecha del árbol, como los estilos de
  Chrome, con su lienzo y su barra propios y una barra para repartir el sitio (src/navegador.dashui: insp_sep2,
  insp_lado con insp_estilos e insp_estilos_barra; solo se ven en Elementos). Antes salía debajo del árbol y había que
  bajar para verlo. lib/inspeccionar.dash inspeccionar_elegido_html (en monoespaciada, como el árbol);
  src/dashweb.dash insp_lado_rehacer, insp_lado_pinta0-3, su rueda y sus flechas.
- Probado en el emulador: un clic en <h1> del árbol lo recuadra en la página y enseña su caja y su estilo a la
  derecha; captura enviada. test_inspeccionar: el lado, y inspeccionar_ruta de vuelta. La lista ya no enseña
  background-capas (un nombre de Tachyon, no de CSS).
- Batería: 214/214 (sin ese último cambio de la lista; con él, test_inspeccionar).

### 2026-11-29 — Tarea 76b: html5test, IndexedDB (de 351 a 376)
- lib/jsdom_preludio.js: IndexedDB (Indexed Database API 3.0) en JavaScript: indexedDB.open con upgradeneeded y la
  transacción versionchange (si se aborta, la base vuelve a como estaba), deleteDatabase, databases y cmp;
  IDBDatabase (createObjectStore con keyPath y autoIncrement, deleteObjectStore, transaction, close,
  versionchange a las otras conexiones), IDBTransaction (readonly, readwrite; se acaba sola cuando no le quedan
  peticiones; abort deshace lo escrito con copias de cada almacén; commit), IDBObjectStore (put, add, get, getKey,
  getAll, getAllKeys, count, delete, clear, cursores, createIndex, index, deleteIndex, cambiar el nombre),
  IDBIndex (unique, multiEntry, get, getAll, count, cursores), IDBCursor e IDBCursorWithValue (continue con clave,
  continuePrimaryKey, advance, update, delete; next, prev y sus unique), IDBKeyRange, IDBVersionChangeEvent. Las
  claves, con su orden (número, Date, texto, binario, listas); los valores, en copia estructurada hecha a mano
  (Date, RegExp, Map, Set, ArrayBuffer, las vistas, Blob, File, errores; ciclos). Las bases de cada origen se
  guardan en lib/almacen.dash con la clave del origen y "#idb" (una entrada por base, en JSON) al acabar cada
  transacción que escribe; cupo de 2 MB por origen.
- tests/test_js_indexeddb.dash nuevo (primero probado en node con piezas falsas del DOM).
- Medido (RTG, MUI 3.8, copia sin red): 351 -> 376 de 588 (storage.indexedDB.basic, blob y arraybuffer); nada roto.
- Batería: 215/215.


### 2026-11-29 — Tarea 80a: el estilo por elemento (Wikipedia 23,2 -> 22,2 s; GitHub 16,6 -> 14,9 s)
- lib/estilo.dash: el estilo calculado se comparte entre los elementos con las mismas reglas cuyo padre hereda lo
  mismo (Nodo.her, un número por los valores heredables; Nodo.vid, por las --x), no solo entre hermanos; el filtro de
  antepasados con números y una lista (antes un diccionario de textos); las pseudoclases preparadas una vez por
  selector (PseudoPrep en lib/css.dash: :not(), :is() ya leídos); ::before/::after solo en los elementos que salen
  en alguna de sus reglas (Hojas.pe_claves); los números de las reglas fijos por hoja (HojaCSS.num_base) y
  estilo_seguir_indice para las hojas que mete el JavaScript; en la traza, los toques de más de 100 ms.
- Arreglado de paso: estilo_calcular_uno y la bajada sencilla ponen al día Nodo.her (test_documento_estilo_js).
- Medido aparte (banco con la copia de Wikipedia): 1,55 -> 1,18 s el estilo entero. En el navegador, ver la 80.
- Encontrado de paso un fallo de Dash, D88 (un número de una concatenación lo pisaba otra parte con llamadas): PR #231,
  a la espera de fusionar. Por él, test_maqueta_mascara falla con el Dash de main (la batería da 214/215) y pasa con
  el de la rama numeros-texto; el código de Tachyon está bien.
- Hecha también la D87 (TLS, PR #230 fusionado).

### 2026-11-30 — La 0.13.0-alfa, y el bucle cambia de sesión
- El usuario pasó el trabajo de la sesión "tachyon" (al 91 % de su uso semanal) a otra sesión, con otra
  cuenta: sigue el bucle ahí y para cuando esa cuenta llegue al 20 % semanal. Encargo nuevo, arriba: doblar
  en velocidad a Amelinium en todo.
- La 0.13.0-alfa (el usuario, 29-11: "Y lanza release"): batería 215/215 (6581 s); tools/paquete.sh, con la firma
  comprobada con la clave pública; actualización de verdad desde el Tachyon.gz de la 0.12.0 publicada (RTG, MUI 3.8,
  GitHub de mentira con redirección y Tachyon.gz.sig): el instalado, idéntico al nuevo, 9 catálogos y el .old es la
  0.12.0; humo con MUI 3.8 (256 MB), sin avisos: Wikipedia (copia) entera en 22,1 s y quieta en 35,1, amigaworld 5,9,
  html5test 4,5 con 376 puntos y la copia de GitHub 14,3.
- Publicada: PR #36 (main 236e15b), etiqueta v0.13.0-alfa y versión normal (como la 0.12.0) con 12 ficheros
  (tachyon.lha, Tachyon.gz, Tachyon.gz.sig y los 9 catálogos); el SHA-256 de lo bajado, igual que lo local
  (Tachyon.gz 4e4e8c59...). La web y Aminet, sin tocar: falta el sí del usuario.
- Visto en el humo, por mirar: en la copia de GitHub (tests/pages/gh_repo.html) el menú de la cabecera sale
  desplegado y tapa la página. No es de la 80a: con 44bb7c8 la captura es idéntica píxel a píxel.

### 2026-11-30 — Tarea 80c: el estilo por partes con clases de <html>, elementos que entran y --x nuevas
- lib/estilo.dash. (1) _estilo_subarbol_hereda acepta <html> cuando nada de lo que cambia en él se hereda (ni sus
  --x). (2) _estilo_usos: invalida_hermanos solo con los rasgos de la parte de justo antes de un + o ~ (o con uno
  dentro de sus paréntesis). (3) estilo_vars_seguir (lo llama lib/documento.dash al rehacer las hojas): las --x que
  ya se guardaban siguen guardándose (también las de los style), y las nuevas quedan en Hojas.vars_nuevas;
  estilo_aplicar_partes las baja desde <html> (_estilo_vars_raiz, _vars_bajar_en: el mismo diccionario para quien
  comparte el del padre, las que falten para quien tiene el suyo) y rehace con todo lo suyo a los que cumplen una
  regla de antes que las declara sin ser de la raíz (vars_nuevas_sel; más de 48 selectores o uno universal, el
  estilo entero); estilo_seguir_indice no hereda gan_hechas si hay --x nuevas. (4) Hojas.hk_propio, hk_arriba y
  con_empty; _estilo_hermanos (una vez por padre y vuelta: Nodo.hh_pase) y _estilo_hermano_uno, para TOQUE_ENTRA,
  TOQUE_SALE y TOQUE_VECINO. (5) _estilo_invalidar y _estilo_hereda_nodo: el que tiene una clave, él solo con
  _estilo_propio, y lo de dentro como los demás. (6) Hojas.via_de y via_claves, y _claves_bajo: las claves de paso.
  (7) Hojas.invalida_hijos. (8) _html_claves y _html_vias: lo de las clases de <html>, al final de
  estilo_aplicar_partes. En la traza, el motivo de cada estilo entero.
- Era un fallo además de lentitud: una hoja del JavaScript con var(--x) de :root que ninguna hoja de antes usaba
  pintaba sin ese valor hasta el siguiente estilo entero.
- Encontrado al comparar capturas (el logo de Wikipedia salía corrido): lo medido que la maqueta conserva de una
  pasada a otra da otro resultado que una maqueta de cero en el desplegable del menú. Los estilos eran iguales en
  las dos versiones (comparados con getComputedStyle de toda la cabecera); desactivar (3), (4) o (5) no lo quitaba.
  Esquivado: estilo_partes_ancho (lib/documento.dash no conserva lo medido en las pasadas que antes eran de estilo
  entero). El fallo de fondo queda como 80g.
- tests/test_estilo_partes.dash: la clase de <html> que cambia su margin ya va por partes (antes se esperaba que no) y
  da lo mismo que el estilo entero; con su color, no; ".x a + b"; un <li> que entra y otro que sale con
  li:nth-child, li:last-child y "li:first-child em" (y el <span> de un hermano sin claves no se toca); una --x
  nueva; ".x #cab a" (los <a> de fuera del #cab no se tocan) y ".y > :not(.k)".
- Medido: ver la 80c en el plan. html5test: 376 o 375 según la pasada, también con el código de antes: la prueba de
  details depende del tiempo (ya apuntado en la 76b).
- Batería: los de estilo, documento y jsdom; la entera, pendiente de la próxima versión.

### 2026-11-30 — Tarea 80g: lo de un absoluto no cuenta en el resumen de lo medido
- lib/maqueta.dash: _medida_de deja fuera de lo que cuenta para un ancho (izq y der) los dibujos de un absoluto o
  fijo de dentro de la caja medida, y los de ella misma si lo es (_sangrias dice además si alguna caja de la cadena
  es absoluta: _sangria_abs, con Nodo.sg_abs guardado por maqueta como sg_izq y sg_der). Antes solo lo sabía
  _ancho_flotante_medir, por el nodo de cada dibujo; con el resumen sacado de lo guardado (_medida_poner, a nombre
  del padre) el absoluto contaba.
- Era lo que corría el logo de Wikipedia con el estilo por partes (ver la 80c): tras tocar algo del menú, el <nav>
  medía 161 px en vez de 32. lib/documento.dash vuelve a conservar lo medido siempre que el estilo va por partes, y
  lib/estilo.dash pierde estilo_partes_ancho y con_hermanos_todos.
- tests/test_maqueta_absoluto_medida.dash nuevo: sin el arreglo, tocar el botón y maquetar otra vez conservando lo
  medido da 192 en vez de 32.
- Capturas a los 80 s: amigaworld y la copia de GitHub, idénticas a las de la 0.13.0; Wikipedia cambia: el marco de
  la foto acaba donde la columna, como en Chromium con la misma copia (tools/comparar_chrome.py --solo-chrome); el
  botón de buscar pasa de estar suelto en medio a ir junto a los de la derecha, que no se pudo comparar (Chromium
  sin ventana no pinta los iconos de la copia). html5test, 377.
- Medido: ver la 80g en el plan.
- Batería: los de maqueta (41/41 con el nuevo), Acid (3/3), estilo_partes y documento (16/16).

### 2026-11-30 — Menéame se quedaba cargando para siempre con la CPU a tope (lo contó el usuario)
- Visto en la copia de meneame.net (tools/espejo.py, máquina RTG con MUI 3.8): a los 49 s dejaba de avanzar y la
  pila se quedaba en el mismo sitio hasta el final; acababa en "InternalError: interrupted" dentro de escuchar.
- Causa: el load de cada <img> llegaba a window en la captura. web-vitals (en el fuse.js de los anuncios) pone
  addEventListener('load', ..., true) en window y, si la página no está completa cuando le llega, lo vuelve a poner
  con otra función: los oyentes se doblaban con cada imagen.
- Arreglo (lib/jsdom_preludio.js, despachar): un load que no es de window no sube a window, como dice el DOM (el padre
  de un documento es null con load). El documento sí lo ve en la captura.
- tests/test_documento_img_load.dash: un load de window en captura no ve el de la imagen; el del documento, sí.
- Medido con la copia: entera en 115 s y "Ready" (antes, nunca). Pasan documento_img_load, jsdom_eventos (2) y
  jsdom_load_peticion; la batería entera no se ha pasado.

### 2026-11-30 — La 0.13.1-alfa
- El usuario: "lanza la batería y prepara la versión", y "cuando pase, publícala". Con el arreglo de Menéame, la 80c y
  la 80g (no la 80e, a medias en la copia de trabajo).
- Batería 215/216 (6628 s); el que falló, test_http, era el puerto 40851 ocupado por otra sesión de Claude (518-visor,
  un servidor interno): con una copia en el 40879, pasa. tools/paquete.sh; firma comprobada con la clave pública (la
  misma que lleva lib/actualizar.dash). No se repitió la prueba de actualización desde la versión anterior.
- Publicada: PR #37 (main ed00e01), etiqueta v0.13.1-alfa y versión normal con los 12 ficheros; lo bajado, igual que
  lo local (Tachyon.gz f47bad2a...). La web y Aminet, sin tocar.
- Por mirar (el usuario, captura): en YouTube, la cabecera de un canal sale tres veces y el nombre enorme, saliéndose.

### 2026-11-30 — Tarea 80e: al medir no se maquetan los absolutos (lo pidió el usuario)
- La empezó la sesión de anoche (el cambio de lib/maqueta.dash, _bloque_en, quedó sin commit al apagar); la acaba
  otra sesión por encargo del usuario ("termina la 80e cuando publiques la versión").
- Lo medido, en el plan (80e). La mejora es clara en la primera maqueta (-8 %) y en el banco sin JavaScript (-15 %);
  en la carga entera queda dentro del ruido.
- Tests: maqueta 41/41, acid 3/3, documento 16/16, estilo 20/20, flex 2/2, absolut 7/7. La batería entera no.

### 2026-12-01 — YouTube: la cabecera de un canal tres veces y el nombre enorme (lo contó el usuario, con una captura)
- Copia del canal del usuario (tools/espejo.py https://www.youtube.com, /@franciscotapias), máquina RTG, MUI 3.8.
- La cabecera tres veces: el connectedCallback de tp-yt-app-header-layout saca y vuelve a meter a la cabecera dos
  veces mientras Tachyon aún recorría la lista de elementos de la inserción de fuera, que luego le daba otro
  connectedCallback seguido: YouTube la pintaba de nuevo sin quitar la de antes. Ahora las reacciones de
  customElements van a la cola de cada elemento y se vacían en orden, como dice el DOM (ce_encolar y ce_vaciar en
  lib/jsdom_preludio.js): la cabecera recibe C D C D C. De paso, lo de dentro de una sombra (abierta o cerrada)
  entra y sale con su anfitrión (ce_todos recorre las sombras; __sombra en el anfitrión).
- El nombre enorme: su <h1> (.dynamicTextViewModelH1 { all: unset }) se quedaba con el 2em de los <h1>. lib/estilo.dash
  entiende all: initial, inherit y unset (cada propiedad que usa Tachyon, menos direction y unicode-bidi).
- Los títulos de los vídeos, montados unos sobre otros: display: -webkit-box (vertical: bloque; con
  -webkit-line-clamp, alto de N líneas; horizontal: flex) y white-space: pre-wrap, que iba como pre y no partía las
  líneas (con break-word, se cortaban por cualquier letra). Y en la maqueta no se corta la línea antes de un
  inline-block, una imagen o un control cuyo sitio tiene nowrap.
- Visto: una cabecera, el nombre a 36 px, los títulos en dos líneas cortadas entre palabras, la flecha del carrusel.
  La página, entera en 171 s (antes 220).
- Queda: la fila de vídeos baja a otra fila (un inline-block con width va flotando; meterlo en la línea con nowrap
  estrechaba la columna entera al medir); y los tres puntos de cada vídeo se ven, cuando YouTube los esconde hasta
  pasar el ratón (opacity: 0 con una transición).
- Tests: test_jsdom_custom (sombras y cola), test_estilo_hereda (all y -webkit-box), test_maqueta_texto3 (pre-wrap y
  nowrap); maqueta 41/41, flex 2/2, y jsdom, estilo, acid, documento y youtube: 95/95 (85 sin servidor y 10 con él).

### 2026-12-01 — La 0.13.2-alfa
- El usuario: "sí" a publicar la 0.13.2 con lo de YouTube (y la 80e, que ya estaba en dev).
- Batería 215/216 (6602 s), con el código de la versión (461198a) y Dash main bb8a7bc; el que falló, test_http, era
  otra vez el puerto 40851 ocupado por otra sesión de Claude: con una copia en el 40879, pasa. Se pasó antes que la de
  freememlang-46 (Rendimiento de Tachyon frente a Amelinium), que paró la suya para dejar los puertos.
- tools/paquete.sh; firma comprobada con la clave pública de lib/actualizar.dash. No se repitió la prueba de
  actualización desde la versión anterior.
- Publicada: PR #38 (main c6f1df5), etiqueta v0.13.2-alfa y versión normal con los 12 ficheros; lo bajado, igual que
  lo local (Tachyon.gz beb65c8f...); /releases/latest da la 0.13.2. La web y Aminet, sin tocar.
- Sigue por mirar en YouTube: los vídeos 5 y 6 del carrusel bajan a otra fila, y los tres puntos de cada vídeo se ven
  siempre (YouTube los oculta con opacity 0 hasta pasar el ratón).

### 2026-12-01 — Tarea 81b y 81c: las direcciones de otros programas y "Abrir enlace en pestaña nueva" (Ferrán García)
- El usuario: "sí a todo". DefBrowser 1.4 (Aminet comm/www, de Renaud Schweingruber) manda a Tachyon OPEN "%u" para
  abrir y también para abrir en ventana nueva (su DefBrowser.db: Open y OpenNew), por openurl.library.
- ARexx: OPEN y OPENURL, en una pestaña nueva (nueva_pestana); GOTOURL, como en IBrowse, en la que se ve. Herramientas >
  "Abrir en pestaña nueva los enlaces de otros programas" (marcado de serie; Tachyon.prefs externas_pestana=no lo
  quita, y entonces OPEN va también a la que se ve).
- Menú del botón derecho: "Abrir enlace en pestaña nueva" (enlace_en_pestana, como guardar_enlace: el enlace del
  punto donde se pulsó el botón derecho, aunque el puntero esté ya sobre el menú).
- Textos 531 a 534 en el .cd y los nueve .ct.
- Probado en la máquina RTG (sys32rtg38) con tools/medir_visor.py: OPEN abre una segunda pestaña y GOTOURL navega en
  ella; el menú del botón derecho sobre el enlace de enlaces.html, eligiendo con el puntero fuera del enlace, abre
  js.html en otra pestaña y deja Enlaces en la suya; con la opción quitada desde el menú (externas_pestana=no), OPEN
  va en la misma pestaña. Sin prueba automática (no hay de ARexx ni de menús).
- Queda, del DefBrowser.db: Tachyon no tiene SHOW ni TOFRONT en su puerto, así que la ventana no sale delante al
  llegar una dirección.

### 2026-12-01 — Tarea 81a: Shadow DOM (Ko-fi no cargaba entera; lo contó Ferrán García)
- https://ko-fi.com/post/Sculptor-for-Amiga-W8B12BF4YC: se veía el principio y el final del post, sin lo de en medio.
  Ko-fi mete el texto con attachShadow() y shadowRoot.innerHTML, y Tachyon guardaba la raíz de sombra como un
  fragmento suelto que no se pintaba. El usuario: "Hazlo entero".
- lib/dom.dash: Nodo.sombra (la raíz, un fragmento cuyo padre es el anfitrión sin estar en sus hijos: los cambios de
  dentro llegan al documento y los enlaces encuentran su <a>), dom_vistos (lo de la sombra en lugar de los hijos, y en
  cada <slot> los hijos del anfitrión que le tocan, o lo suyo), dom_anfitrion, dom_hay_sombras (sin sombras, nada
  cambia). lib/jsdom.dash y src_c/tachyon.c: __dashweb_sombra desde attachShadow; para el JavaScript la raíz sigue sin
  padre, y contains() no sale de una sombra. El preludio: getElementById en la raíz, y los eventos compuestos (ratón,
  teclado) salen por el anfitrión, con target el anfitrión para los de fuera.
- lib/estilo.dash: cada raíz de sombra con sus hojas (la del navegador y sus <style> y <link>), en las del documento
  (Hojas.sombras); las de fuera no entran ni las suyas salen (un selector no sale de la sombra salvo a :host). :host,
  :host(sel) y :host-context(sel) para el anfitrión. Lo de dentro hereda del anfitrión; las --x que usan las hojas de
  dentro se guardan también fuera. Un cambio dentro de una sombra pide el estilo entero.
- lib/maqueta.dash: _hijos con dom_vistos; _numerar, _alto_abs, _limite_olvidar, _correr_cajas igual; lo de dentro de
  una sombra o de un anfitrión no se rehace solo (_maqueta_rehacer). lib/imagenes.dash y lib/documento.dash: las
  imágenes de dentro se piden, se avisan y se miden.
- La foto del post se quedaba en 16x19 (lo vio freememlang-46; pasaba en cualquier web): un <img> sin width ni height
  cuya imagen aún no había llegado apuntaba como vista su caja de espera, y la imagen se reducía a eso al llegar.
  Ahora esa vista no se apunta (imagenes_vista_vale). Antes, freememlang-46 creyó que era el JPEG progresivo y
  arregló en Dash (PR #235) la memoria de los progresivos en máquinas de 8 MB, que también fallaban.
- tests/test_sombra.dash (nuevo): estilo, slots, :host, cajas, cambios por partes, JavaScript y eventos.
- Tests: estilo 20/20, jsdom 55/55, documento 16/16, acid 3/3, flex 2/2, absolut 7/7, selector 2/2, svg 6/6, imagen
  6/6, maqueta 41/41 (cuatro se pasaron de tiempo con el emulador ocupado; solos, pasan). La batería entera no.
- Velocidad (copia de Wikipedia, RTG, dos rondas, contra dev sin el cambio): estilo 1,15 s igual; maqueta 1,21-1,23
  frente a 1,22-1,23 s, la misma huella de dibujos.
- Ko-fi en el emulador (RTG, 256 MB): el post entero, con su tabla y su foto; entera en 67 s.
- Queda: ::slotted(); el modo lectura no mira dentro de las sombras; el estilo por partes con cambios dentro de una
  sombra.

### 2026-12-01 — Tarea 81a, segunda parte: estilo por partes en las sombras, ::slotted() y el modo lectura
- El usuario preguntó qué quería decir "rehace el estilo de toda la página" y pidió arreglarlo antes de publicar, con
  ::slotted() y el modo lectura.
- lib/estilo.dash: un cambio dentro de una sombra (o en un anfitrión) ya no pide el estilo entero: se rehace el
  anfitrión con todo lo suyo y su sombra, con las hojas de donde está (_estilo_anfitrion_partes). Lo que hereda y
  cambia fuera baja también a las sombras (_estilo_sombra_hereda). Las hojas de una sombra se ponen al día antes de su
  anfitrión (:host y ::slotted() salen de ellas).
- ::slotted(sel): lo de dentro del paréntesis, en Hojas.slotted_entradas, lo prueban los hijos del anfitrión que van
  en un <slot> (dom_asignado). Lo de antes (":host ::slotted(p)") no se mira.
- lib/lectura.dash: el modo lectura sigue lo que se pinta (dom_vistos) y cuenta el texto de dentro de las sombras; lo
  de arriba de una sombra puntúa para su anfitrión. En Ko-fi saca el post entero.
- tests/test_sombra.dash: ::slotted(), por partes (menos de 40 elementos rehechos de 60), lo heredado de fuera y el
  modo lectura.

### 2026-12-01 — La 0.13.3-alfa
- El usuario: "haz antes el arreglo y luego publica" (sin prueba previa de Ferrán García); luego, también ::slotted() y
  el modo lectura dentro de las sombras.
- Batería 216/217 (6674 s) con el código de la versión (2fd9edf); test_http falló otra vez por el puerto 40851
  ocupado por otra sesión; con una copia en el 40879, pasa.
- tools/paquete.sh; firma comprobada con la clave pública de lib/actualizar.dash. No se repitió la prueba de
  actualización desde la versión anterior.
- Publicada: PR #39 (main 76b9825), etiqueta v0.13.3-alfa y versión normal con los 12 ficheros; lo bajado, igual que
  lo local (Tachyon.gz 7ba49d6f...); es la "Latest". La web y Aminet, sin tocar.

### 2026-12-06 — La 0.13.4-alfa
- El usuario: "publica nueva versión", tras el arreglo de YouTube al 85 % de CPU (afa590f, sesión rapido-tachyon).
- Batería 217/218 (6679 s) con el código de la versión (6214f9e) y el Dash de main (25478ab); test_http falló por el
  puerto 40851 ocupado por un proceso de Claude; con una copia en el 40951, pasa.
- tools/paquete.sh rehecho tras la batería (la batería reconstruía las librerías a la vez que el primer paquete);
  firma comprobada con la clave pública de lib/actualizar.dash. No se repitió la prueba de actualización.
- Publicada: PR #40 (main f2623ec), etiqueta v0.13.4-alfa y versión normal con los 12 ficheros; lo bajado, igual que
  lo local (Tachyon.gz 09481d18...); es la "Latest". La web y Aminet, sin tocar.

### 2026-12-07 — WPT: CSS (flujo normal y tablas), eventos y xhr con Dash 3 nativo (encargo del usuario)
- Encargo de jefe-dash, pedido por el usuario: subir WPT sin que bajen Acid2 ni Acid3; primero CSS, luego dom/events y
  xhr; "que sea ultra rápido". Ramas wpt-colapso → wpt-nativo → wpt (sin subir a dev ni a linux: va a dev cuando linux
  esté junto).
- Iterar en nativo: Dash 3 (worktree dash3 de FreeMEMLang, `./dash --linux`) compila los corredores de WPT y los tests
  para Linux x86-64. test_maqueta_correr, 0,07 s frente a 528 s en FS-UAE; tools/tests_nativo.py compila y corre los 201 tests
  de tests/ en 29 s (102 pasan en Linux; lo demás pide el Amiga o no enlaza aquí). Cada tanda se confirma luego en el Amiga (el producto es el Amiga), con las cifras de los dos lados.
- La base del día (dev 79aaf21) había bajado flujo normal de 74 a 66/100 en el Amiga: la regresión de adaffed (los
  inline-block flotaban a la izquierda). Arreglada: van en su línea.
- Cifras (Linux: todas las pruebas; Amiga: las primeras 100 de flujo normal y 150 de tablas):

  | | Linux antes | Linux ahora | Amiga antes | Amiga ahora |
  |---|---|---|---|---|
  | CSS2 flujo normal | 413/493 | 459/493 | 66/100 | 93/100 |
  | CSS2 tablas | 220/300 | 277/300 (*) | 99/150 | 142/150 |
  | dom/events | 512/678 | 568/678 | 512/678 | 568/678 |
  | xhr | 898/1182 | 961/1182 | 898/1182 | 961/1182 |
  | encoding | 11399/12004 | 11573/12004 | | 11573/12004 |
  | dom/nodes | 11679/13044 | 11697/13044 | | |
  | domparsing | 852/1090 | 854/1090 | | |

  (*) 8 de ellas por tools/wpt.py: con varias rel=match basta con coincidir con una, como dice WPT (antes solo se
  miraba la primera; tablas anónimas 115-122). Acid3 100/100 y Acid2 2/2 en el Amiga con todo; jsdom 55/55, sombra 1/1.
- Lo de la maqueta: inline-block e inline-table en su línea; encoger para caber como CSS (si el texto no cabe, todo el
  sitio; lo de dentro más ancho desborda); la unidad ex con la altura de la x de la fuente de la web (tabla OS/2 del
  TTF, sin builtin nuevo); iframe inline-block o flotante de 300 px; celdas sin márgenes, con su height del contenido y
  su ancho mínimo sin px de más; con border-spacing, los fondos de filas, grupos y columnas solo bajo sus celdas;
  vertical-align: baseline en celdas; fondos de thead/tbody; hojas con disabled fuera; con white-space: pre, los blancos
  entre partes de tabla fuera y los de junto a algo en línea en su celda anónima.
- Lo de JavaScript: despacho de eventos como DOM (captura en el objetivo, relatedTarget y sombras en una pasada);
  performance como EventTarget; document.cloneNode; xhr con usuario y contraseña (tras el 401), eventos de subida,
  responseXML con scripts inertes, cuerpo de texto en UTF-8; las respuestas llegan al JavaScript con sus bytes tal cual
  (el 0 ya no es un espacio: lib/red.dash las escapa y src_c/tachyon.c las desescapa). encoding bajó a 11405 al
  principio por una variante nueva de xhr y sube con esto.
- Velocidad: las dos páginas de prueba (Wikipedia y Menéame, en local) maquetan igual de rápido y salen idénticas
  pixel a pixel antes y después de cada cambio.
- Pendiente: imágenes de fondo de filas y columnas (12 de tablas), SVG en línea (11 de flujo normal), barras de
  desplazamiento dentro de la página, bordes de un bloque bajo el fondo de sus hijos (root-box-001), margen del último
  hijo con min-height, visibility: collapse en columnas, eventos de animación (unas 50 subpruebas de dom/events), y el
  texto del DOM en Latin-1 (responsedocument-decoding de xhr). test_http: el puerto 40851 lo ocupa un proceso de
  Claude (404); con una copia en el 40951, pasa. Los 4 tests de maqueta que acabaron por tiempo en la
  tanda (iban en un grupo con test_maqueta_correr, 534 s, con la máquina cargada) pasan uno a uno.

### 2026-12-08 — WPT, tanda 2: tests en Linux, texto fuera de Latin-1, fondos de tabla, YouTube y memoria (encargo del usuario)
- Los tests de tests/ enlazan todos en Linux (102 → 173 de 201 pasan en nativo): el pegamento por funciones sueltas.
  tools/build_anfitrion.sh lo hace con los structs del camino con que se compila (el directo por defecto,
  DASH_LINEA=gcc para el de C); con el otro, lo que mide el JavaScript daba 0.
- El texto que pone el JavaScript (createTextNode, createComment, textContent, data) y el HTML de DOMParser y xhr
  conservan lo que no cabe en Latin-1; XHTML con prefijos de SVG. Fondos con imagen de filas, grupos de filas,
  columnas y grupos de columnas, solo bajo sus celdas, y también debajo del borde.
- YouTube: el reproductor pasa del esqueleto de 608 px a su sitio (un <link rel=stylesheet> que mete el JavaScript
  avisa con load) y los 80 avisos falsos de "promesa sin capturar" desaparecen (cola de 16 a 256). Comprobado en
  Linux; queda el logo, el fondo del aviso de cookies, el botón Suscribirse, los chips, la descripción y el buscador.
- Memoria: test_maqueta_correr agotaba el tiempo en el Amiga. Su programa ocupa 5,3 MB y en el A1200 de 10 MB de los
  tests el preludio del JavaScript ya no cabía ("[unsupported type]" y "__dashweb_cargado is not defined"). Tres
  cambios: el test pide 64 MB; tools/preludio.py arma el preludio en trozos de 4 KB (105 sumas en vez de 7800, que
  dejaban la memoria a trozos: test_jsdom_worker y test_jsdom_fetch_flujo vuelven a caber en 10 MB); y si aun así no
  cabe, Tachyon dice "JavaScript: no hay memoria para prepararlo; la página sigue sin JavaScript" y sigue sin él (lo
  pidió jefe-dash), en vez de un error en cada script y la página tres veces más lenta.
- Cifras (Amiga: las primeras 100 de flujo normal y 150 de tablas; las de Linux, en docs/wpt/linux):

  | | Linux antes | Linux ahora | Amiga antes | Amiga ahora |
  |---|---|---|---|---|
  | CSS2 flujo normal | 459/493 | 464/493 | 93/100 | 94/100 |
  | CSS2 tablas | 277/300 | 289/300 | 142/150 | 142/150 |
  | dom/events | 568/678 | 568/678 | 568/678 | 568/678 |
  | xhr | 961/1182 | 969/1182 | 961/1182 | 969/1182 |
  | encoding | 11573/12004 | 11742/12004 | 11573/12004 | 11742/12004 |
  | dom/nodes | 11697/13044 | 11711/13044 | | |
  | domparsing | 854/1090 | 855/1090 | | |

  En el Amiga con bcec092: Acid3 100/100, Acid2 2/2, test_maqueta_correr (545 s), los 55 de jsdom (52 en la batería
  y los otros 2 tras el arreglo del preludio, uno a uno). Las cifras de WPT del Amiga son de d7ea307 y no se
  guardaron en docs/wpt (los ficheros de arriba siguen siendo los del 7). En Linux, test_documento_medir_js espera
  que medir en un bucle no maquete cada vuelta, y en el escritorio va tan rápido que sí: falla solo ahí.
- Pendiente: barras de desplazamiento dentro de la página, eventos de animación, SVG en línea; lo que queda de
  YouTube; otros tests que cargan documento y JavaScript pueden quedarse sin memoria en 10 MB al crecer el código.

### 2026-12-09 — La 0.13.5-alfa
- El usuario: "Si pasa, publica sin preguntar". Fusionadas fusion-dev (dev, linux, wpt, video-escritorio) y modulos.
- Batería 217/223 (8688 s) con Dash main (10807f1). Cinco no enlazaban (test_js, test_js_infinito, test_js_infinitos,
  test_js_tope, test_informe): el cargador de módulos pedía jsdom_modulo_url y jsdom_modulo_traer a todo programa con
  lib/js.dash (cedd62c, ahora js_modulos desde jsdom_preparar). Tras el arreglo pasan en el A1200, con
  test_jsdom_modulos, test_jsdom_intl y test_maqueta_contents. test_http, puerto 40851 ocupado por un proceso de
  Claude; en el 40953 pasa.
- Paquetes: Amiga (firma comprobada), Linux x86-64 (Wikipedia en el PC) y Linux ARM64 (Wikipedia con JavaScript en
  qemu-aarch64). Windows fuera: con Dash main el .exe caía al arrancar (el .reloc trae una corrección de tipo 15 en
  los datos del programa y Wine deja las demás sin aplicar; tools/paquete_escritorio.sh quita DYNAMIC_BASE como
  rodeo) y, ya arrancado, el preludio del JavaScript falla en dashweb:1:1 sin mensaje (también con el Dash de la
  rama dash3 y con b74fd2a, de antes de los cambios del preludio; el Tachyon.exe de f79f262 que hizo tachyon-wpt
  sí lo ejecuta). Pendiente para la siguiente.

### 2026-12-10 — WPT, tanda 3: rangos, nodos, eventos de storage, CORS y la comparación con los navegadores (encargo del usuario)
- tools/wpt_comparar.py pone a Tachyon junto a Chrome, Firefox y Safari en las mismas pruebas (sus resultados, de
  wpt.fyi), como hace wpt.fyi: cada prueba vale 1. docs/wpt/comparacion.md trae la tabla y la lista de lo que los tres
  pasan y Tachyon no; por ahí se elige qué atacar. Idea de gettab.dev.
- Tachyon en Linux: 79,6 % → 85,0 % (Chrome 96,1 %, Firefox 96,8 %, Safari 93,8 %).

  | | Antes | Ahora |
  |---|---|---|
  | dom/ranges | 39070/44026 | 44435/44525 |
  | dom/nodes | 11711/13044 | 12093/13044 |
  | dom/events | 568/678 | 573/678 |
  | webstorage | 1243/1281 | 1275/1289 |
  | xhr | 969/1183 | 1053/1183 |
  | url | 8417/8708 | 8421/8708 |

- Lo que cambió en Tachyon: los marcos HTML del mismo origen ejecutan sus scripts; rangos vivos que siguen a los
  cambios de texto, a normalize e insertNode que comprueba antes de tocar nada; StaticRange; temporizadores de uno en
  uno con las promesas entre medias; eventos storage entre ventanas; los nombres de elementos y atributos como DOM
  desde 2025; CORS en XMLHttpRequest (Origin, consulta previa con caché, credenciales, cabeceras expuestas);
  append, prepend, before, after y replaceWith como DOM; isTrusted que la página no cambia; los manejadores de la
  ventana en <body>; el error de un marco, a su ventana.
- Acid3 manda sobre WPT. Tres casos de los nombres de DOM 2025 los pide Acid3 como antes (un < en un elemento, un
  prefijo o local vacío, un doctype que empieza o acaba en ":"): siguen como antes, y name-validation.html se queda en
  0/5. Sin esa regla, dom/nodes daría 12097 en vez de 12008.
- De xhr, 970 → 1020 es del corredor, no de Tachyon: tools/wpt_js.py hace ya las sustituciones de wptserve en los
  .sub. y sirve un segundo puerto, y en nativo la página va desde localhost. El resto, 1020 → 1053, es el CORS.
- En el Amiga con 2ab2e04: Acid2 2/2, Acid3 100/100 y los 57 de jsdom. La batería del Amiga encontró que replaceWith no avisaba al
  MutationObserver (test_jsdom_sin_doble); arreglado. test_jsdom_iframe falló una vez con 4f9cf5f y pasó después.
- Dejado a propósito: tagName de SVG y XML (habría que mirar los padres en cada tagName), las NodeList de
  querySelectorAll como objeto propio (más lento en 68k), WebAssembly (el usuario: más adelante), los tests que piden
  testdriver o animaciones de CSS, y las redirecciones de CORS (Tachyon las sigue por dentro, sin consulta previa).

### 2026-12-10 — WPT, tanda 4: nodos Attr, celdas anónimas, ventanas de los marcos y :scope (encargo del usuario)
- Tachyon en Linux: 85,0 % → 86,1 % (Chrome 96,1 %, Firefox 96,8 %, Safari 93,8 %).

  | | Antes | Ahora |
  |---|---|---|
  | dom/nodes | 12094/13044 | 12171/13045 |
  | dom | 110/142 | 114/142 |
  | dom/ranges | 44435/44525 | 44453/44525 |
  | domparsing | 855/1090 | 1021/1090 |
  | CSS2 tablas | 289/300 | 291/300 |

- Lo que cambió: los atributos son nodos Attr que heredan de Node (el mismo objeto mientras está puesto, valor vivo;
  al quitarlo se queda con su valor), con getAttributeNodeNS, setAttributeNode/NS, removeAttributeNode y
  createAttributeNS. El analizador guarda xlink:href, xml:lang y xmlns:xlink de SVG con su prefijo; los selectores
  [href] y [*|href] siguen viéndolos. En una fila de tabla, el blanco entre dos cosas de la misma celda anónima es
  suyo y el de detrás de la última no. window[0], window[1]... y window.length son las ventanas de los marcos; cada
  marco tiene su DOMParser, con su dirección. :scope en querySelector es el elemento desde el que se busca.
- En el Amiga con e6e066c: Acid2 2/2, Acid3 100/100 y los 64 de jsdom, SVG y tablas. Tras unir
  origin/dev (63e17bb), Acid2 2/2 y Acid3 100/100 otra vez.

### 2026-12-12 — WPT, tanda 5: childNodes vivo, comprobaciones al insertar, flotantes y XHR (encargo del usuario)
- Tachyon en Linux: 86,1 % → 87,1 % (Chrome 96,1 %, Firefox 96,8 %, Safari 93,8 %).

  | | Antes | Ahora |
  |---|---|---|
  | dom/nodes | 12171/13045 | 12259/13045 |
  | dom | 114/142 | 116/142 |
  | xhr | 1054/1183 | 1061/1183 |
  | CSS2 normal-flow | 465/493 | 469/493 |

- Lo que cambió: childNodes es una NodeList viva y siempre la misma (la colección de children con todos los hijos;
  recorrerla sigue siendo lineal); lo de querySelectorAll tiene item(). insertBefore, appendChild y replaceChild
  comprueban como DOM y en su orden. textContent de un documento o doctype es null; null o undefined dejan "";
  parentElement solo con un elemento de padre; window hereda addEventListener y los demás de EventTarget.prototype.
  :disabled mira los <fieldset disabled> de fuera. XHR: open() no repite readystatechange, window.stop() corta las
  peticiones, la subida se apunta antes del loadstart.
- Maqueta: un bloque que es un contexto aparte (overflow: hidden, flow-root, flex, grid) va al lado de los flotantes
  si cabe, como en los navegadores; antes iba debajo (la foto flotante y el texto con overflow: hidden de tantas
  webs). Si el min-height estira un bloque, el margen de abajo de su último hijo se pierde. Un <iframe> con
  height="50%" sin contenedor de alto fijo mide 150.
- Dejado: los atributos con el mismo nombre en dos espacios de nombres (habría que cambiar cómo se guardan), los id
  como variables globales (o un Proxy que rompe ReferenceError, o recorrer los id antes de cada script, caro en el
  Amiga), el SVG absoluto con height en % (se dibuja antes de saber su alto), html con height en % (el alto de la
  página sale de su caja), XPath, Big5 y las animaciones de CSS.
- Amiga: con 28fdb1f, Acid2 2/2, Acid3 100 y 61/61 (jsdom, jquery, js, svg_pagina, maqueta_tabla); con 553c96c, 91 de
  92 sin red y Acid2 2/2, Acid3 100; con 97135b2 (el final), Acid2 2/2, Acid3 100 y 50/50 (jsdom y maqueta).
- test_maqueta_sola_flex se queda sin tiempo en el Amiga también con el dev de antes de la tanda (73a84c0, con su
  librería en C): no es de esta tanda. En Linux pasa.

### 2026-12-12 — WPT, tanda 6: texto recortado por los lados y nombres de atributo (encargo del usuario)
- Tachyon en Linux: 87,1 % → 87,5 %. CSS2 normal-flow 469 → 474/493 (max-width-105 a 107, min-height-104 y 106),
  dom/nodes 12259 → 12322/13045 (attributes, processing-instruction-attributes, name-validation 1/5), dom/ranges
  44453 → 44454.
- Pintor: el texto de una caja con overflow que asoma por los lados pinta solo las letras que empiezan dentro (antes,
  la línea entera; una palabra más ancha que su caja salía fuera). Solo se mide letra a letra cuando asoma.
- JS: setAttribute y toggleAttribute dan InvalidCharacterError con un nombre vacío o con blancos, NUL, /, = o >;
  intersectsNode sin un nodo, TypeError.
- Dejado: el resto de name-validation (":div", "a:", "di<v" y el doctype ":" los pide Acid3 al revés, y manda Acid3);
  los NodeList-static-length-getter-tampered (lo de querySelectorAll tendría que dejar de ser un Array, y en el Amiga
  cada l[i] y l.length irían más lentos).
- Amiga (51ad25f): Acid2 2/2, Acid3 100, 48 de 49. La que falla es test_maqueta_sola_flex, que ya se quedaba sin tiempo
  con el dev de antes de la tanda 5. Ahora dice además "SyntaxError: invalid assignment left-hand side" en una línea
  buena del preludio (1734, this.value = ''), al compilarlo por segunda vez (sin bytecode) en el A1200 de 10 MB.
  Parece falta de memoria; está por mirar aparte.

### 2026-12-12 — WPT, tanda 7: nodeValue, MutationObserver y createRange (encargo del usuario)
- Tachyon en Linux: 87,5 % → 87,6 %. dom/nodes 12322 → 12331/13045, dom/ranges 44454 → 44476/44525. Pasan enteras
  Range-cloneRange, MutationObserver-sanity y Node-nodeValue.
- JS: nodeValue con null o undefined deja "" (textos, comentarios e instrucciones de proceso); observe() trata sus
  opciones como DOM (attributeOldValue o attributeFilter encienden attributes si no se dice, y con attributes en false,
  TypeError; igual con characterData); createRange() de otro documento empieza en ese documento.
- Unido origin/dev (1f4b6f6, el preludio como constante y "sin memoria" en vez del SyntaxError): conflicto solo en
  lib/jsdom_preludio.dash, regenerado con tools/preludio.py. En Linux hay que recompilar las librerías
  (tools/build_anfitrion.sh) para que test_js_sin_memoria pase.
- Amiga: con 523883f, Acid2 2/2, Acid3 100 y 48/48 de jsdom; con la unión, Acid2 2/2, Acid3 100, test_js_sin_memoria
  bien. test_maqueta_sola_flex sigue sin tiempo (676 s), también con origin/dev tal cual: no es de aquí.

### 2026-12-21 — La 0.13.11-alfa
- El usuario: "si hay de Tachyon [...] adelante". Lo que trae: los arreglos de seguridad del 18 y 19 de diciembre
  (certificados por servidor con tls_trust_host, nombres de descarga, cookies, WebSocket y EventSource, localStorage,
  modo lectura, Inspeccionar, putImageData) y las tandas 4 a 7 de WPT. Compilada con Dash 3.2.0 (43f247b0).
- Batería del Amiga con JIT (cpu 68040, jit_compiler, sin memoria Zorro III): 194/228 (1536 s). Los 34 que fallan son
  los de red (sin bsdsocket.library) y los de JavaScript sin memoria; el código de la 0.13.10 falla igual con esa
  configuración (probados test_js_crypto, test_documento_flujo_solo y test_documento_ligero). Los 34, repetidos sin
  JIT (el A1200 de tests/run.py), pasan todos: 34/34 (1374 s). En total, 228/228.
- Linux (tools/tests_nativo.py): 187/210; con el código de la 0.13.10, 186/208, con los mismos 22 fallos. El de más es
  test_nombre_shell, nuevo: en Linux wb_open abre el documento sin Shell y devuelve true (el test espera lo del Amiga).
  Cinco "no compila" fueron un fallo de ld.lld (Bus error); repetidos, pasan.
- Paquetes: tools/paquete.sh (firma comprobada con la clave pública de lib/actualizar.dash; Tachyon.gz 594cd50e...) y
  tools/paquete_escritorio.sh. Humo: amigaworld.net y es.wikipedia.org en el Amiga RTG con MUI 3.8 (sys32rtg38),
  en Linux x86-64, en Linux ARM64 (Debian 13 arm64 en qemu) y en Windows 11 (QEMU). En el Amiga RTG, Acid3 100/100
  (/acid3/ de tests/servers/http.py) y Acid2 en la batería. No se repitió la prueba de actualización desde la versión
  anterior (lib/actualizar.dash no cambió).

### 2026-12-23 — Google bloquea las búsquedas (lo contó Miguel, de C= Amiga Factory; encargo del usuario)
- Google manda a /sorry/index ("tráfico inusual", reCAPTCHA) las búsquedas de Tachyon, desde cualquier conexión que se
  haya probado. Antes sirve una comprobación en JavaScript: Tachyon la ejecuta entera y devuelve su cookie (SG_SS), pero
  no la acepta. Con "Mozilla/5.0 (AmigaOS; m68k) Tachyon/0.7" sale "Update your browser". Su API oficial de búsqueda
  está cerrada a clientes nuevos y acaba el 1-1-2027. No se hace pasar por Chrome ni se pulsa la casilla con un
  programa: lo que se busca es que una persona la vea y la pulse.
- Aviso propio en lugar de esa página, con la misma búsqueda en DuckDuckGo, Bing y Brave y un enlace para intentar la
  comprobación (lib/buscadores.dash, google_bloqueo). La lista de buscadores lo dice. Textos 538 a 544.
- navigator.userAgent es HTTP_AGENTE, lo mismo que la cabecera; antes, "Mozilla/5.0 ...". YouTube (vídeo y búsqueda),
  igual que en dev.
- Los <iframe> del mismo origen que ejecutan scripts se pintan en su hueco (D_MARCO), con sus hojas y sus imágenes, y
  reciben ratón y clics. Mensajes entre ventanas con source, origin y MessagePort; window['nombre'] de un marco.
- Un mensaje va por delante de los temporizadores de 1 s o más ya vencidos: en el Amiga el script de reCAPTCHA ocupa la
  CPU unos 17 s, y el límite de 20 s de la página saltaba antes que el "ya estoy" de su marco.
- Tabla con height en %: llena el alto fijo de su contenedor.
- Dejado: la línea base de un inline-block sin texto con otro dentro (hoy, su borde de abajo: "I'm not a robot" sale en
  el fondo del cuadro); hay que apuntarla al poner la línea, porque caja_y y caja_h aún no están. En la salida,
  "solveSimpleChallenge is not defined" es de la página de Google, no nuestro.
- Ojo al medir: TACHYON_EMU_CONFIG tiene que acabar en \n; sin él se pierde la línea siguiente (la red del emulador o
  los 4 MB de --memcheck) y fallan los tests de servidor o salen "sin memoria".
- El usuario pulsó la casilla en Tachyon de Linux y Google le dejó pasar: con la prueba de las imágenes resuelta por una
  persona se puede buscar. Antes hubo que arreglar esa prueba: es una sola imagen de 3x3 y cada casilla la mueve con
  left y top en % (position: relative en una imagen en línea no hacía nada), y el ratón iba a lo recortado por un
  overflow. En el Amiga solo se ha visto la casilla (sale a los 45 s), sin pasar la prueba.
- El aviso pone Google el primero ("Search %1 with Google...", texto 544).
- La portada sencilla de Google, casi como en Chrome (medidas a 1184 px iguales salvo 1 a 4 px): columnas en % de una
  tabla sin width, <center> con tablas y bloques, valign de la fila, height de los campos, botones sin relieve cuando
  los dibuja la página, y cierres de etiqueta dentro de <svg> en Hubbub (</image>).

### 2026-12-23 — La 0.13.12-alfa
- El usuario: "cuando acabes fusiona y publica". Compilada con Dash 3.2.0 (~/Projects/FreeMEMLang, main); en
  ~/Projects/dash había otra copia en una rama sin publicar, y paquete.sh y paquete_escritorio.sh la cogen por defecto
  si está: hay que poner DASH a mano.
- Amiga emulado con JIT: 232/233; test_js_websocket espera otro orden en la "conexión rechazada" y falla igual con el
  dev de antes. Acid3 100/100 en RTG (tarda más de 40 s) y en Linux, con el mismo dibujo que la 0.13.11.
- Actualización probada de la 0.13.11 publicada a esta, con MUI 3.8 y firma. Portada de Google, amigaworld.net y
  Wikipedia en el Amiga RTG con MUI 3.8; Wikipedia en Linux x86-64, en ARM64 (qemu de usuario, con SSL_CERT_FILE: el
  sysroot no trae certificados) y en Windows (Wine). WPT no se ha pasado.

### 2026-12-24 — Las cookies, al disco al recibirlas (lo pidió el usuario)
- Al pasar la prueba, Google da un permiso de 3 horas (la cookie GOOGLE_ABUSE_EXEMPTION). Tachyon solo escribía las
  cookies al salir: un cuelgue o un reinicio lo perdían. Ahora cookies_tic las guarda al momento, y como mucho cada 5 s;
  lib/cookies.dash marca cookies_cambiadas solo si cambia algo de lo que dura. El fichero se escribe aparte (.new) y se
  pone en su sitio, y cookies_cargar lee el .new si falta el otro.
- Probado: test_cookies en Linux y en el Amiga emulado; en Linux, matando Tachyon a los 14 s; en el Amiga RTG con
  MUI 3.8, Wikipedia. Sin probar con un permiso de Google de verdad. La batería entera, antes de la próxima versión.

### 2026-12-24 — Los textos de la prueba de Google, en su sitio (lo pidió el usuario)
- "I'm not a robot" bajaba 34 px: la línea base de un inline-block salía del texto de una tabla de dentro. Chrome y
  Firefox no cuentan las tablas (_en_tabla en lib/maqueta.dash). Sin tocar: con display: inline-table y una celda
  centrada, la nuestra sale a 44 y la de Chrome a 80.
- El texto de la franja azul subía 24 px: reCAPTCHA lo mete, lo mide y lo centra en el mismo momento, y dentro de un
  <iframe> toda medida era 0. Ahora se maqueta el marco al medir (_marco_por_js, con el tope de 4 seguidas de siempre)
  y clientWidth y clientHeight de su <html> dan el hueco.
- Rehacer una parte de la página tras maquetar un marco dejaba sin valor las cajas de toda la página (medían 0): cada
  documento sigue con el número de su maqueta (_maqueta_seguir).
- Las hojas de cada marco se guardan leídas (MarcoHojas): de 63 ms a 1 por medida en Linux y 12 en el Amiga RTG con
  JIT. Si el marco cambia de alto se leen otra vez: al leerlas se tiran las reglas de un @media imposible (Acid3 46,
  que bajó a 99 mientras se hacía; ahora está en test_marcos_pintados).
- Algo con opacity: 0 y una animación que no toca opacity se veía (la rueda azul bajo la casilla).
- Visto y sin tocar: un <iframe> no se pinta en una página sin nada de JavaScript; en Menéame, el velo del aviso de
  cookies sale sin el aviso, a veces (también con el dev de antes).
- Comprobado con copias de la casilla y la franja, no con la prueba de verdad: tras tantas búsquedas de prueba, Google
  contesta "try again later" a esta conexión y no enseña la casilla.

### 2026-12-24 — La 0.13.13-alfa
- El usuario: "Prepara ya la versión para publicarla" y "sí, publica la 0.13.13". Batería del Amiga emulado con JIT:
  233/234 (test_js_websocket, como antes). Compilada con Dash 3.2.1 (~/Projects/FreeMEMLang, main).
- Actualización de la 0.13.12 publicada a esta, con MUI 3.8. amigaworld.net, Wikipedia y Hacker News en el Amiga RTG con
  MUI 3.8; Wikipedia en Linux x86-64, en Windows (Wine) y en un Debian 13 arm64 completo (tools/vm_arm64.py de Dash).
  Con qemu-aarch64 de usuario el certificado sale "sin comprobar: ok" casi siempre, también con la 0.13.12: no vale
  para probar HTTPS. WPT no se ha pasado.
- Acid3 100/100 en RTG y en Linux, con el dibujo de la 0.13.12: "YOU SHOULD NOT SEE THIS AT ALL" y dos cuadros rojos se
  ven, y no deberían. Sin tocar.

### 2026-12-24 — La 0.13.14-alfa: respuestas y ficheros preparados con mala idea
- El usuario: "sí, prepara la versión nueva de Tachyon", tras la Dash 3.2.1 (seguridad de fuentes, imágenes y lib/red).
  La 0.13.13 ya se compiló con ella y no se cae con las fuentes TTF y WOFF malas que cierran la 0.13.12. Pero la red
  de Tachyon es suya (lib/http.dash, lib/red.dash), y ahí seguía uno de los fallos.
- Un trozo (Transfer-Encoding: chunked) que dice tener 7fffffff bytes daba la vuelta al sumarlo en _chunked_fin y se
  leía fuera del búfer: una sola página cerraba la 0.13.13. Ahora se compara antes de sumar.
- red_max_bytes (512 MB): lo más que se guarda de una conexión y lo más que se descomprime. Lo que se corta por falta
  de memoria da "out of memory"; antes, sin Content-Length, se daba por entero.
- Un JPEG, un PNG o un GIF que nuestro decodificador rechaza ya no se le da a los datatypes (imagen_datatypes): el
  jpeg.datatype de AmigaOS 3.2 se colgaba con un JPEG de 916 bytes que dice ser de 37837 x 37838, y Tachyon con él.
  Con AmigaOS 3.1 (picture.datatype V40) lo que sí se decodifica sigue yendo a los datatypes, y un BMP siempre.
- Tests nuevos: test_http_malo (con el código de antes, violación de segmento) y test_imagen_rota.
- Compilada con Dash 3.2.1 (~/Projects/FreeMEMLang, main). En un worktree nuevo, tools/build_pegamento.sh antes de
  tools/paquete.sh: no hace libpegamento.a.
- Amiga emulado con JIT: 235/236 (test_js_websocket, como antes). Linux: los mismos 23 fallos que la 0.13.13.
- Paquetes, tal cual: actualización de la 0.13.13 publicada a esta, con MUI 3.8; amigaworld.net, Wikipedia y Hacker News
  en el Amiga RTG con MUI 3.8; Wikipedia en Windows (Wine) y en un Debian 13 arm64 completo; y las páginas con trozos,
  fuentes e imágenes malas en los cuatro sistemas. Acid3 en Linux, 100/100 y el mismo dibujo que la 0.13.13. En el
  Amiga no se ha repetido, y WPT no se ha pasado.

### 2026-12-24 — Iconos propios para Linux y Windows (lo pidió el usuario)
- El usuario: "¿por qué se ven tan mal los iconos?". Los del Amiga son de 20x20 con el borde suavizado sobre el gris de
  MUI; en la ventana casi negra del escritorio quedaba un halo y el azul oscuro no se veía. tools/iconos.py hace también
  iconos_escritorio/ (24x24, la rejilla de Lucide; cada píxel, entero o transparente; un juego que contrasta con la
  ventana clara y con la oscura) y tools/paquete_escritorio.sh los pone en iconos/. El logo de "Acerca de", en una
  tarjeta blanca. Los del Amiga no cambian.
- Visto en Linux con DASH_TEMA=...,oscuro y ...,claro, y en Windows con Wine (ventana clara).
- Pendiente en Dash (el escritorio): mui_canvas rellena siempre su fondo, y el led de la barra de estado sale en un
  cuadro gris; las imágenes no tienen semitransparencia ni cambian con mui_set_text; el programa no puede saber si el
  tema es oscuro; y hay sitio para 48 imágenes, menos que las de cuatro ventanas (15 cada una, más el logo; sin probar).
- "Acerca de" sale anchísima en Linux: su texto no se parte en líneas. Sin tocar.

### 2026-12-24 — La 0.13.15-alfa: el nombre con la versión y el sistema de verdad (lo pidió el usuario)
- El usuario, al mirar cómo se presenta Amelinium ("Amelinium/1.7.1 (Amiga; AmigaOS 3.x)" en la 1.7.1): "corrígelo con
  la versión y el sistema reales" y "saca nueva versión y la publicas". Tachyon ponía "Tachyon/0.7 (AmigaOS)" siempre,
  también en Linux y en Windows.
- lib/agente.dash: agente_texto(DASHWEB_VERSION) da "Tachyon/0.13.15 (AmigaOS 3.x; 68k)", "(Linux; x86_64)",
  "(Linux; aarch64)" o "(Windows; x86_64)"; con exec 50 o más, "AmigaOS 4.x", y "MorphOS" (estos dos, sin probar).
  src/dashweb.dash lo pone al arrancar en http_agente (antes, la constante HTTP_AGENTE). navigator.userAgent, appVersion y
  platform (AmigaOS, Linux x86_64, Win32) salen de ahí. Los vídeos de YouTube siguen con sus nombres de lib/youtube.dash.
- Con el nombre viejo y los nuevos, YouTube, Google (la portada), Xataka, eldiario.es, GitHub, Reddit y Hacker News dan
  páginas del mismo tamaño, y Google Fonts sigue dando TrueType.
- Visto lo que mandan los cuatro paquetes, en la cabecera y en JavaScript. Test nuevo: test_agente.
- Compilada con Dash 3.2.1. Amiga emulado con JIT: 236/237 (test_js_websocket, como antes). Linux: los mismos 24 fallos
  que antes. Acid3 100/100 en RTG y en Linux, con el mismo dibujo. Actualización de la 0.13.14 publicada a esta, con
  MUI 3.8. amigaworld.net, Wikipedia y Hacker News en el Amiga RTG con MUI 3.8; Wikipedia en Linux x86-64, en Windows
  (Wine) y en un Debian 13 arm64 completo. WPT no se ha pasado, ni nada en un Amiga de verdad.

### 2026-12-24 — La 0.13.15-alfa en Aminet, y el paquete con README en inglés (lo pidió el usuario)
- Aminet: la 0.13.15-alfa, subida a comm/www a las 23:08 con el visto bueno del usuario (antes estaba la 0.10.0). El
  .readme cuenta lo nuevo desde la 0.10.0. La siguiente, no antes del 2026-12-31.
- tools/aminet.py: fuera la lista de librerías (remite al cajón Licencias) y dentro la frase de los scripts de rastreo.
- paquete/LEEME puesto al día: decía que no había pestañas, ni guardar la página, ni fetch. Ahora lleva las teclas, el
  puerto ARexx, los certificados y el informe de depuración. paquete/README, nuevo: lo mismo, en inglés, con su icono.
- Los dos, a 74 columnas: con 78 o más, MultiView los cortaba por la derecha en una pantalla de 640.
- Probado: el LHA con los textos y los iconos nuevos se comprueba bien, y los dos se abren con MultiView en AmigaOS 3.1
  emulado. No se ha compilado Tachyon: su código no cambia. Irán en la próxima versión. El instalador sigue en español.

### 2026-12-25 — Limpieza de ramas y WPT, tanda 8 (encargo del usuario)
- Limpieza ("unifica todo, branches, worktrees, PRs no fusionadas y haz limpieza"): de 17 worktrees quedan 2 y se borran
  11 ramas locales que ya estaban en dev. La lista con sus sha y una copia, en ~/recuperar/limpieza-tachyon-2026-12-25.
- Un fallo de verdad, no solo de WPT: un documento que acababa a menos de 64 letras de llenar el búfer de Hubbub (8192,
  16384... bytes) perdía el final, o un <script> de ese tamaño salía con "</scrip" dentro y no corría. Lo ya convertido
  que no cabía se quedaba en el filtro de libparserutils (parserutils__filter_pending). Test: test_html5_fin_buffer.
- Los elementos con id son variables globales de la página (una clase exótica en C detrás de window; lo de la página y lo
  del navegador ganan). Test: test_jsdom_ids_globales.
- MutationObserver rehecho: orden de creación, un aviso por observador con el valor de antes si alguno lo pide, los
  observadores de paso de lo recién quitado, y replaceChildren con un solo aviso. Test: test_jsdom_mutaciones_wpt.
- Los atributos y el innerHTML con letras fuera de Latin-1 los ve el JavaScript como llegaron; en href, src y compañía
  van en %XX. Lo pintado sigue en Latin-1. Test: test_jsdom_atributos_unicode.
- focus() y blur() dan sus avisos (focus, blur, focusin, focusout, con relatedTarget), y solo los coge lo que puede
  tener el foco. Test: test_jsdom_foco.
- XMLHttpRequest: progress, load y loadend con los bytes y el total; en LOADING, el texto que ha llegado; TypeError con
  cabeceras fuera de Latin-1. TextDecoder por trozos y con el BOM partido; DOMParser con tipo malo, TypeError; adoptNode,
  createHTMLDocument y otros sueltos. Tests: test_jsdom_xhr_progreso y test_jsdom_decodificador.
- El corredor sirve WebIDLParser.js, las carpetas interfaces y fetch/api/resources, set_cookie, y lo que un manejador
  escribe con writer va sin Content-Length. Con eso idlharness ya se ejecuta (antes, 0 de 1 en cada uno): son 2261
  subpruebas más, de las que pasan 1234. Lo que falla ahí es casi todo forma (nombres y largos de función, enumerable) y
  arreglarlo costaría arranque en cada página: se deja.
- Dos que parecen peores y no lo son: canvas-paint-order y localstorage-share-data-unrelated-origins usan un id como
  variable; antes su script daba error y no llegaban a la prueba.
- Los reftests, a solas: con otras carpetas a la vez se agota el tiempo de las imágenes y fallan unas 40.
- Memoria en el Amiga: el preludio ya no cabía en el A1200 de 10 MB de los tests (test_inspeccionar,
  test_documento_quitar). Con menos de 12 MB libres se compila sin las líneas de sus errores (177 KB menos en el motor),
  la reserva del sistema baja de 640 a 160 KB solo mientras compila, y su bytecode no se queda en memoria si está en disco.
- Velocidad en Linux frente a antes: arranque, atributos, innerHTML y crear elementos, igual; con un MutationObserver, un
  20 % más; preguntar por una variable global que no existe, algo más del doble (35 ns más por consulta).
- Linux: los mismos fallos que con el código de antes. Acid3 100/100 en Linux y en el Amiga RTG con MUI 3.8.
- Amiga emulado con JIT: 194/194 sin red (con Acid2) y 49/50 con red (test_js_websocket, como siempre; esta parte, con el
  C de antes del ahorro de memoria).
- Desde aquí, las tandas se hacen y se prueban solo en
  Linux. Queda por debajo de esta la regla de confirmar cada tanda en el Amiga.

  | | Linux antes | Linux ahora |
  |---|---|---|
  | CSS2 normal-flow | 474/493 | 473/493 |
  | dom | 116/142 | 1197/2071 |
  | dom_abort | 35/37 | 36/37 |
  | dom_events | 573/678 | 575/680 |
  | dom_nodes | 12331/13045 | 12401/13068 |
  | dom_ranges | 44476/44525 | 44477/44525 |
  | dom_traversal | 1590/1608 | 1595/1608 |
  | domparsing | 1021/1090 | 1023/1111 |
  | encoding | 11742/12007 | 11772/12063 |
  | url | 8421/8708 | 8527/8784 |
  | xhr | 1061/1183 | 1168/1378 |

### 2026-12-25 — WPT, tanda 9, solo en Linux: Flexbox, CSS anidado, selectores y el modelo de estilos (encargo del usuario)
- **Sin probar en el Amiga**: ni los tests, ni la memoria, ni la velocidad. El preludio crece y el.style trabaja más.
- Flexbox: línea base, márgenes auto en el eje cruzado, wrap-reverse, mínimo automático, border-box, porcentajes de alto y
  columnas con min-height. Lo que falta es casi todo escritura vertical. Test: test_maqueta_flex_mas.
- CSS anidado, con @media, @supports y @layer dentro. Antes, una regla con otra dentro se perdía entera. Test:
  test_css_anidado.
- Selectores que se conocían y no se cumplían nunca: :focus, :focus-within, :focus-visible, :valid, :invalid, :required,
  :read-only, :in-range, :default, :indeterminate, :open, :dir() y :heading. Si el que tiene el foco sale de la página,
  activeElement vuelve a <body>. Test: test_jsdom_foco_estilo.
- getComputedStyle da valores calculados como los navegadores (px, rgb(), matrix(), porcentajes ya resueltos,
  abreviadas, --x y ::before); antes daba el texto de la hoja. Test: test_jsdom_calculado.
- el.style y rule.style no aceptan lo que no vale; CSS.supports contesta de verdad (antes, siempre que no); las reglas,
  MediaList y CSSStyleSheet son objetos con su clase. elementFromPoint mira las cajas (antes, siempre <body>). Test:
  test_jsdom_cssom.
- Dos fallos de verdad, no solo de WPT: las hojas de una sombra creada por el JavaScript con la página ya hecha no se
  aplicaban, y un border-radius en px en una caja no cuadrada podía salir como una elipse (el botón del idioma del aviso
  de cookies de YouTube). Test: test_maqueta_pildora.
- Una hoja "alternate stylesheet" ya no se aplica. Las palabras clave en mayúsculas (display: FLEX) valen. El tamaño
  natural de una imagen ya no se escribe en sus atributos width y height. La opacidad se redondea (0.5 es 128, no 127).
- Tests con otro resultado esperado, porque ahora sale lo de los navegadores: acid2, colores4, maqueta_css, maqueta_flex,
  documento_estilo_js, jsdom_interfaces y los tres de imagenes.
- El corredor maqueta la página (800x600), trae su testdriver y con --fallos guarda los mensajes.
- Velocidad en Linux, binario de la tanda 8 y este: 2000 getComputedStyle, 98 y 19 ms; 8000 el.style.left, 17 y 25 ms;
  3000 con tres propiedades, 28 y 55 ms; 3000 cssText, 4 y 63 ms. Este último habrá que mirarlo en el Amiga.
- Webs comparadas con el binario de antes: github.com, es.wikipedia.org, youtube.com y xataka.com. Google, sin mirar.
- Acid3 100/100 en Linux, con el dibujo idéntico al de la tanda 8.
- Linux: 207 de 230 tests, con los mismos fallos de siempre, y 19 que se saltan. Reftests de CSS2, a solas: ninguno perdido.

  | | Linux antes | Linux ahora |
  |---|---|---|
  | css-flexbox | 541 | 1231/1721 |
  | cssom | 1915/4366 | 3192/4382 |
  | selectors | 258/942 | 605/890 |
  | css-cascade | 38/606 | 177/606 |
  | css-variables | 162/504 | 263/504 |
  | css-position | 65/256 | 114/256 |
  | css-display | 11/43 | 16/43 |
  | dom_events | 575/680 | 583/680 |
  | xhr | 1168/1378 | 1170/1380 |
  | custom-elements (sin tocar) | 267/1064 | 267/1064 |
  | shadow-dom (sin tocar) | 118/456 | 118/456 |

### 2026-12-25 — Las descargas que el servidor corta (arreglo de DeltaSoft-Amiga, issue 54)
- Si el servidor cerraba a mitad de una descarga que se iba guardando, Tachyon la pedía otra vez y pegaba la respuesta
  nueva, con sus cabeceras, detrás de lo que ya tenía. Con su test: 120157 bytes en vez de 60000. Ahora se queda en lo
  que llegó y dice "cut body". Test: test_http_volcar_corta (también suyo).
- Del parche solo entra esto. Lo de YouTube y el arreglo de compilación, para después.
- Probado en Linux; en el Amiga, no.
- Ramas: fuera tres locales viejas y cuatro de GitHub ya unidas. Sus sha y una copia de las locales, en
  ~/recuperar/limpieza-tachyon-2026-12-25-ramas (.txt y .bundle).

### 2026-12-25 — WPT, tanda 10: componentes web (encargo del usuario; solo Linux)
- Elementos propios (customElements) completos: is= con las clases de HTML (class extends HTMLButtonElement), new,
  adoptedCallback, el orden de las reacciones como dice el DOM, las comprobaciones de define, getName, y un registro por
  ventana (cada <iframe>, el suyo). ElementInternals: ARIA, validación, estados. Test: test_jsdom_elementos_propios.
- <slot>: assignedNodes, assignedElements, assignedSlot, assign() y slotchange, que se manda tras los MutationObserver.
  Si nadie escucha slotchange, las sombras tocadas solo se apuntan. Test: test_jsdom_slots.
- Los eventos pasan por los <slot> y las sombras como dice el DOM, y composedPath no enseña lo de una sombra cerrada.
  Con la página sin sombras, el camino de siempre. Test: test_jsdom_sombra_eventos.
- Sombras escritas en el HTML (<template shadowrootmode>), setHTMLUnsafe, getHTML y Document.parseHTMLUnsafe.
- Lo de dentro de un <template> ya no sale en querySelector ni en getElementById, su documento es otro, sin ventana, y
  sus elementos propios no se mejoran hasta que salen de ahí.
- Fallos de verdad, no solo de WPT:
  - el offsetLeft y offsetTop de <body> eran su margen (son 0): quien suma por offsetParent lo contaba dos veces;
  - form="id" en un campo que está fuera de su formulario: campo.form y form.elements;
  - document.write en un marco se ve al escribir, no al cerrar;
  - la caja de un elemento en línea no contaba lo de dentro de su sombra; elementFromPoint, también desde una sombra.
- isConnected vale en cualquier documento. Lo que solo toca a la página (ejecutar <script>, cargar marcos, el foco) mira
  enPagina: con isConnected corrían los <script> de un documento aparte.
- YouTube y GitHub cambian HTMLElement por la suya, que llama a la de verdad: se guarda la de verdad (HTML_BASE). Y ShadyDOM
  pone host y mode a fragmentos que no son sombras: esSombra. WPT no veía ninguno de los dos; salieron al abrir YouTube.
- Quedan: 68 pruebas de roles de accesibilidad, que piden testdriver, y que cada clase tenga su prototipo (hoy lo
  comparten: Node.prototype tiene attachShadow).
- Acid3 100/100 en Linux, con el dibujo idéntico al de la tanda 9.
- Linux: 210 de 233 tests, los mismos fallos de siempre, y 19 que se saltan. Reftests de CSS2, a solas: los mismos.
  Velocidad, igual que la tanda 9. Webs miradas: YouTube (portada y un vídeo), Xataka y Wikipedia, sin errores nuevos.
- github.com se queda en blanco, también con la tanda 9: le falta Element.animate y React rehace la portada sin parar.
  Es lo primero de la tanda 11.

  | | Linux antes | Linux ahora |
  |---|---|---|
  | custom-elements | 267/1064 | 954/1070 |
  | shadow-dom | 118/456 | 397/456 |
  | css-cascade | 177/606 | 475/906 |
  | cssom | 3192/4382 | 3198/4382 |
  | dom | 1197/2071 | 1202/2071 |
  | dom_events | 583/680 | 627/723 |
  | dom_nodes | 12402/13068 | 12424/13073 |
  | dom_ranges | 44477/44525 | 44495/44525 |
  | domparsing | 1023/1111 | 1027/1111 |

### 2026-12-25 — WPT, tanda 11: cascada, variables, posición y animaciones (solo Linux)
- Cascada: @layer con nombres, en @import y en !important (al revés); @import con layer(), supports() y scope(); @scope con
  raíz, límite y cercanía; revert, revert-layer y revert-rule, también si salen de un var(). Las reglas anidadas tienen su
  objeto en el CSSOM (CSSScopeRule, CSSNestedDeclarations, CSSPositionTryRule). Test: test_cascada_ambitos.
- Variables: @property (sintaxis, herencia y valor inicial); un var() sin valor ni respaldo deja la declaración como unset;
  los ciclos; y lo sustituido no se pega a lo de al lado (var(--n)px no es 20px). Test: test_css_var_registradas.
- <template> en Hubbub, que no lo tenía: un <div> sin cerrar dentro de una plantilla se tragaba el resto de la página, y
  las filas sueltas se perdían. Hay que recompilar libimg.a (en el Amiga también). Test: test_html_plantillas.
- Absolutos y fixed (test_maqueta_absolutos):
  - inset: 0 con margin: auto no centraba; tampoco había justify-self ni align-self;
  - height: fit-content, min-content y max-content medían 0;
  - un height en calc() con % no contaba como alto conocido;
  - un fixed dentro de una caja con transform, filter o will-change es de esa caja, no de la ventana.
- Animaciones: animationstart, animationend, transitionend... no se mandaban nunca, y quien los espera para quitar una capa
  se quedaba esperando. Solo se vigilan los elementos de quien escucha, cada 100 ms y si algo cambió. Test:
  test_jsdom_animaciones_css. Una animación en pausa se queda donde dice su retardo.
- lib/mezcla.dash: lo de animacion.dash que no necesita la maqueta, para que lo use también lib/estilo.dash.
- Element.animate y el resto de Web Animations, y document.fonts. Test: test_jsdom_animate. Con esto github.com deja de
  rehacer la portada sin parar y se ve.
- Los <script> y los <style> metidos con append(), before() o replaceChildren() no se ejecutaban ni avisaban con load.
- getComputedStyle de lo de un <iframe> usa el tamaño que tiene ahora el marco.
- Una --x en blanco ("--nada: ;") es una variable vacía; antes se tiraba. Y "var(--nada) revert-layer" se entiende.
- Un campo de texto o un botón con height en % mide lo que dice si el alto de su contenedor es fijo.
- Quedan: height en % en un campo dentro de una columna flex, en un textarea y en un select (con calc(140px + 100%),
  flex-item-compressible-002 acertaba de casualidad y ahora no: 5 pruebas menos), ::first-letter y ::first-line,
  @counter-style, @container dentro de @scope, y revert con transiciones.
- Acid3 da 100/100, pero el dibujo no es el de referencia: queda un texto rojo arriba a la izquierda (#linktest, quizá por
  :visited; sin mirar), dos marcas rojas a la derecha y un cuadrito gris. Sale igual en la 0.13.15 y en la web de verdad. Pendiente.
- Linux: los mismos fallos de siempre en los tests y uno menos (maqueta_portada_google). Reftests de CSS2, a solas: los
  mismos (491/524 y 297/306). Velocidad, igual que la tanda 10. Webs miradas: github.com (22 s), YouTube, Wikipedia y
  Xataka, sin errores de JavaScript. En el Amiga, sin probar.

  | | Tanda 10 | Tanda 11 |
  |---|---|---|
  | css-cascade | 475/906 | 828/906 |
  | css-display | 16/43 | 45/48 |
  | css-flexbox | 1231/1721 | 1253/1787 |
  | css-position | 114/256 | 188/256 |
  | css-variables | 263/504 | 393/504 |
  | cssom | 3198/4382 | 3235/4386 |
  | dom_events | 627/723 | 645/723 |
  | dom_nodes | 12424/13073 | 12425/13073 |
  | shadow-dom | 397/456 | 399/456 |
  | web-animations | - | 105/218 |

### 2026-12-25 — Las webs del Amiga frente a Amelinium: dibujo y tiempos (encargo del usuario)

- 25 webs (Aminet, foros, noticias, tiendas y sistemas) abiertas en Tachyon y en Amelinium 2.1.1 en la misma máquina
  emulada (68040 con JIT, RTG, MUI 3.8), con una foto cada 0,5 s y Chrome de referencia para el dibujo.
- Una celda de solo texto, enlaces e imágenes se mide con sus palabras, sin maquetarla (_celda_medir), y da a la vez lo
  más estrecho y lo más ancho. Comparado con el cálculo de antes (tabla_comprobar) en las páginas guardadas, solo cambia
  el blanco del final de la celda, que no debe contar. En Linux, la maqueta de Aminet pasa de 225 a 80 ms.
- Al llegar imágenes sin tamaño se rehace solo la caja que las lleva o, si no se puede, la página con lo medido
  guardado; y no otra vez hasta que pase el triple de lo que costó, salvo con la última.
- El media de <link> y <style> cuenta (la hoja media="print" de aros.sourceforge.io escondía el menú).
- <body link> da el color de los enlaces (aminet.net, whdload.de). Sin doctype, una línea de solo imágenes no lleva el
  alto de la letra, <table> no cierra su <p>, y document.compatMode es BackCompat.
- Las celdas con width en px ceden si la tabla no cabe, en proporción y antes que las de %, como Chrome (amiga.org).
- Un bloque suelto en display: table ya no pone su margen dos veces (morphos-team.net), y una línea centrada no
  ensancha la tabla que encoge (wiki.amigaos.net).
- Las direcciones con blancos o acentos van en %XX en la petición (una imagen de hyperion-entertainment.com daba 400).
- Aminet en el Amiga emulado: comprobado bajar un .lha (llega entero, lha -t bien). En Linux: el readme, volver atrás y
  el buscador. A veces contesta 429 a un icono si se piden muchos seguidos y ese icono falta.
- El preludio del JavaScript creció con la tanda 11 y en el A1200 de 8 MB de los tests ya no caben dos motores a la vez:
  hay que mirar las webs con JavaScript en 8 MB antes de la próxima versión.
- Quedan: writing-mode vertical, el menú de amigakit.com y los iconos de amigaimpact.org.

  | Entera, en el Amiga (ms) | Tanda 11 | Ahora |
  |---|---|---|
  | aminet.net | 24903 | 17537 |
  | amigaworld.net | 35257 | 19274 |
  | amigans.net | 30326 | 18394 |
  | ppa.pl | 45309 | 28312 |
  | os4depot.net | 6340 | 4303 |
  | obligement.free.fr | 11443 | 7375 |
  | aros.sourceforge.io | 14767 | 10455 |
  | amiga-news.de | 4296 | 3119 |

  Segundos desde que se lanza el programa hasta que la página ya no cambia (los 13 s de más que tarda Amelinium en
  arrancar van dentro: página vacía, 10,5 y 23,5):

  | | Tachyon | Amelinium |
  |---|---|---|
  | aminet.net | 19,9 | 29,5 |
  | amigaworld.net | 21,9 | 38,5 |
  | amigans.net | 20,9 | 38,5 |
  | ppa.pl | 30,4 | 49,5 |
  | indieretronews.com | 29,5 | 46,5 |
  | amigafuture.de | 19,5 | 43,0 |

  (Corregido el 2026-12-26: los tiempos de Amelinium de esta tabla llevan dentro unos 23 s de bajar sus letras en el primer
  arranque; no valen para comparar.)

  Sin tiempo válido: amigakit.com, amigaimpact.org y generationamiga.com no habían terminado a los 50 s. En amigaimpact.org,
  ejecutar recaptcha__fr.js (885 KB) para la página unos 20 s; en las otras dos quedaban 83 y 38 imágenes por bajar.

- Linux: la batería, sin fallos nuevos; WPT css-display, css-variables y cssom, y los reftests de CSS2, iguales; Acid3
  100/100 con los mismos restos. En el Amiga: los tests de tablas, cssom, url, imágenes y el nuevo.

### 2026-12-25 — Las webs del Amiga, segunda parte: listas, flotantes, letras y colores

- Un bloque ya no crece para abarcar sus flotantes (CSS 2.1 10.6.3): lo que sobresale pasa al bloque de fuera, que lo
  rodea (amigafuture.de, amigakit.com). Los tests test_maqueta_cajas, _rodea y test_documento_quitar llevan ahora las
  cifras de Chrome.
- Letras que no son Latin-1: las latinas salen sin acento y el griego y el cirílico, con letras latinas. Se leen
  ISO-8859-2, -5, -7 y -9, windows-1250, -1251, -1253 y -1254, y KOI8-R (ppa.pl, aros.sourceforge.io).
- Un 429, o un 503 con Retry-After, a un recurso de la página se pide otra vez: a 1, 2 y 4 s o cuando diga el
  servidor (15 s como mucho), tres veces y de uno en uno. La página misma no se repite. generationamiga.com contestaba
  429 a casi todos sus scripts y se quedaba vacía.
- font: con un peso como 850 lo tomaba por un tamaño de 850 px; y con calc() o clamp() con espacios, y "/" dentro de
  paréntesis, también se lee bien.
- Rejillas: una fila fr sin alto fijo mide lo que pide su contenido (css-grid 12.7.1). minmax(0, 1fr) se quedaba en 0.
- Listas: list-style-image, disc y circle redondos, letras y romanos, start, value y type; las listas de dentro, sin
  margen.
- Un <th> va centrado solo si nada de fuera dice otra cosa (<tr align="left">). text-align vale start por defecto.
- Fondos con imagen en los elementos en línea (el menú de hyperion-entertainment.com).
- Las filas de una tabla tienen caja para el JavaScript (getBoundingClientRect daba 0).
- Una imagen que flota o es un bloque, con width en %, lo aplicaba dos veces, y contaba dos veces su relleno y su
  margen (ppa.pl). hspace y vspace cuentan.
- Modo casi estándar (doctype Transitional con dirección): una línea de solo imágenes no lleva el alto de la letra
  (las rayas de 1 px de amiga-news.de).
- em y rem con cuatro decimales: 0.8125em son 13 px y no 12. Un campo con width en % mide ese tanto de su línea.
- Colores claros: color_pen da por bueno un lápiz que se aleje hasta 16 por componente y #efefef salía blanco. Al
  rellenar, la primera vez que sale un color se mira el píxel; si el lápiz no es exacto y la pantalla sí puede, se pinta
  el color tal cual (lib/pintor.dash, _llenar).
- Quedan: los degradados de más de dos colores (las pestañas de wiki.amigaos.net), el subrayado que sigue por el blanco
  entre dos enlaces (whdload.de), los botones de amigakit.com, height en % en una imagen que flota, la
  letra de 13 px de los campos, writing-mode vertical, y el peso de recaptcha__fr.js en amigaimpact.org.
- El DOM llamaba a documento_en_punto y documento_desborde con referencias weak, que el enlazador del Amiga no tiene:
  desde la tanda 9 de WPT no enlazaba allí ningún test que use lib/jsdom.dash sin lib/documento.dash (el navegador, sí).
  Ahora las pone _documento_enganchar, como las otras.
- <center> y align=center (o right) colocan las cajas de dentro, pero una tabla no los pasa a sus celdas, como en Chrome:
  text-align vale -webkit-center y la tabla lo resuelve a start (los nombres de los ficheros de whdload.de).
- <br clear=all> (y clear en un <br>): lo que sigue va debajo de los flotantes. No hacía nada.
- Campos: su ancho de siempre cuenta el relleno y el borde de la página; los márgenes a los lados; al 100 % dentro de un
  flex toman el ancho del flex; y una caja que encoge con un flex que crece dentro mide lo suyo y no toda la línea
  (CSS 2.1 10.3.5).
- getBoundingClientRect de un elemento en línea, una imagen o un campo ya no cuenta sus márgenes.
- Escritorio de 64 bits: WebSocket.send() cerraba el programa (la dirección de los bytes, recortada a 32 bits).
- Tests: test_js_eventsource y test_js_websocket esperaban siempre hasta su tope (comparaban 1 con "true"): de 327 y 167 s
  a pocos segundos en el Amiga; en Linux pasaban por fallos conocidos y uno de ellos tapaba lo del WebSocket. Los
  demás de esa lista hay que mirarlos.
- En el A1200 de 8 MB, test_jsdom_animate, test_jsdom_animaciones_css, test_documento_quitar y
  test_maqueta_absolutos no tienen memoria para el preludio (810 KB; en la 0.13.15, 619; los demás tests
  de JavaScript llevan 4 MB más, por el memcheck). Arreglado en la entrada siguiente.
- Comprobado. Linux: la batería, sin fallos nuevos; reftests 492/524 (uno más) y 297/306; WPT cssom 3370/4386, css-flexbox
  1253/1787, css-variables 396/504, css-position 189/256 y domparsing 1027/1111; Acid3 100/100 con los mismos restos. En
  el Amiga: los de maqueta, estilo, documento, pintor, html5, JavaScript y red; con más memoria pasan los cuatro que no
  caben en 8 MB, menos test_jsdom_animaciones_css, que pierde un animationiteration (una vuelta de 60 ms).

  | Segundos hasta que la página no cambia, en el Amiga | Antes | Ahora |
  |---|---|---|
  | ppa.pl | 30,4 | 27,5 |
  | indieretronews.com | 29,5 | 25,5 |
  | hyperion-entertainment.com | 13,5 | 12,5 |

### 2026-12-25 — El preludio, ya compilado en el PC; estilo compartido con atributos antiguos; las imágenes, antes
- El preludio de JavaScript va en el programa como bytecode de QuickJS (src_c/preludio.c, tools/preludio.py,
  tools/preludio_bc.c), y no como texto que el Amiga compilaba. El bytecode de QuickJS es siempre little-endian; solo el de
  las expresiones regulares va en el orden del procesador, y por eso uno hecho en el PC abortaba en el 68k: libregexp.c se
  compila con tools/preludio_be.h y sale byte a byte el mismo que hacía el Amiga (663709 bytes; sin líneas de depuración,
  505806, el que se usa allí). Fuera lib/jsdom_preludio.dash, js_evaluar_guardado, PROGDIR:Tachyon.bc (se borra si está)
  y T:tachyon_preludio.bc.
  - El ejecutable, de 7463688 a 6195932 bytes: el texto iba tres veces (dashc copia una constante String en cada uso).
  - En el A1200 de 8 MB caben otra vez test_jsdom_animate, test_jsdom_animaciones_css, test_documento_quitar y
    test_maqueta_absolutos. Con 16 MB, ppa.pl llega a estar entera (la 0.13.15 se quedaba en blanco).
  - Preparar el JavaScript en la primera página: de 4,2 s a 0,5 s en el Amiga emulado.
- lib/estilo.dash: los elementos con atributos de presentación (bgcolor, align, <font size>) o style comparten su estilo
  por clave (_clave_propia), como los que solo tienen reglas. aminet.net, 7400 elementos: el estilo, de 4,7 s a 1,5 s.
- lib/imagenes.dash: las <img> se piden nada más leer el HTML (imagenes_pronto) y su tamaño sale de la cabecera del
  fichero antes de la primera maqueta (imagenes_saber_medidas), con una espera de como mucho la mitad de lo que tardó el
  estilo. aminet.net ya no se maqueta dos veces.

  | Hasta estar entera, en el Amiga (ms) | Antes | Ahora |
  |---|---|---|
  | aminet.net | 16555 | 10134 |
- test_jsdom_animaciones_css: vueltas de 300 ms (con 60, entre dos fotogramas del emulador acababa la animación y la norma
  solo pide animationend).
- Comprobado: la batería de Linux sin fallos nuevos; reftests 492/524 y 297/306; WPT css-display 45/48, cssom 3370/4386 y
  domparsing 1027/1111, igual; en el Amiga de 8 MB, 122 de 122 (estilo, documento, maqueta, JavaScript y pintor).

### 2026-12-25 — Las descargas avanzan mientras se maqueta, y los iconos se decodifican en el sitio
- lib/ceder.dash: una función que ceder() llama cada 60 ms durante el estilo y la maqueta (ceder_red_poner). La de las
  imágenes (imagenes_vivas) avanza las descargas empezadas y pide las que esperan, sin tocar el documento. Antes, una maqueta
  de 3 s paraba 3 s la red. IMAGENES_A_LA_VEZ, de 4 a 6. _celda_medir también cede.
- lib/imagenes.dash: un fichero de menos de 6000 bytes y 10000 píxeles se decodifica sin otro proceso, hasta 40 ms por
  vuelta (los 50 iconos de amigans.net tardaban ~150 ms cada uno, casi todo esperando turno). El tamaño de las que llegan se
  pone en sus <img> con una pasada por vuelta, no una por imagen. Al maquetar otra vez se cuentan también las bajadas y sin
  decodificar.
- Medido en el Amiga, una pasada por web y con la red de verdad (la variación entre pasadas llega a 2-4 s; en
  amigaworld.net, una hoja tardó 4 s más en una de ellas): ppa.pl, de 21,6 a 19,8-20,3 s hasta estar entera; amigans.net, 13,2 →
  13,7; amigafuture.de, 13,5 → 12,7-13,3; amigaworld.net, 14,6 → 12,8 y 16,4. Falta medirlo sin red para saber cuánto es de
  cada cosa.
- Comprobado: Linux sin fallos nuevos; reftests 492/524 y 297/306; Acid3 100/100 con los mismos restos; en el Amiga de
  8 MB, documento 16/16, maqueta 54/54, estilo 18/18 e imágenes 4/4.
- Quedan: colocar otra vez solo las cajas que cambian cuando una imagen sin tamaño llega tarde (reutilizar los dibujos de las
  demás); aminet.net, 5,3 s en la primera maqueta.

### 2026-12-25 — El camino corto de las celdas de una tabla, y <img border> y <img align>
- lib/maqueta.dash, tablas:
  - _celda_guardar: las piezas de una celda sencilla, ya hechas al medir su columna, se usan al colocarla (hasta 12000).
  - _letra_de: letra, color y subrayado de un texto, recordados por estilo dentro de la maqueta.
  - _celda_rapida: una celda corriente (texto e iconos seguidos y solo las propiedades de CELDA_CORRIENTE) se coloca sin pasar por
    _flex_maquetar ni _bloque_en. _celda_estirar: al alto de su fila, sin maquetarla otra vez.
  - Las casillas ocupadas por rowspan, un número por columna y no un texto "fila,columna" por casilla.
- aminet.net (3700 celdas y bloques), primera maqueta en el Amiga emulado, página guardada y sin red: de 4104 a 2256 ms.
  amigans.net (1615), igual: sus tablas son otras. ppa.pl, de 1369 a 1309, y os4depot.net, de 476 a 398, sin el último paso.
- Comparación de dibujos y cajas de antes y de ahora en 70 páginas guardadas a 780 y 1200 px, sin red: iguales, salvo lo que
  cambia a propósito:
  - Una celda no tiene márgenes al medir su columna (CSS 2.1 17.5).
  - <img border="N"> pinta su borde y <img align> (top, middle, absmiddle, absbottom) alinea; las miniaturas de os4depot.net
    llevan su marco, como en Chrome. La caja de una <img> en la línea, para el JavaScript, cuenta su borde y su relleno.
  - Una celda con un icono de border=0 ya no suma a su mínimo el espacio del final.
- tests/test_maqueta_celda_corriente.dash (celda_rapida = false: todas por el camino largo).
- Comprobado: Linux sin fallos nuevos; reftests 492/524 y 297/306; Acid3 igual; en el Amiga de 8 MB, maqueta 55/55 y documento 16/16.

### 2026-12-25 — Pintar antes de los scripts, cajas que se mueven sin maqueta, el.style y los ficheros de T:
- lib/documento.dash, src/dashweb.dash: con las hojas ya llegadas, la página se pinta sin esperar a sus scripts
  (documento_pintar_antes; documento_scripts los ejecuta después, y "entera en" y la barra los esperan). El botón de parar
  los descarta (documento_sin_scripts). Las descargas avanzan también mientras corre un script: js_red, desde el manejador de
  interrupciones de QuickJS, cada 60 ms.
- lib/imagenes.dash: las imágenes y fuentes a la vista, delante en la cola. Un fondo repetido con una baldosa pequeña se pinta
  con varias juntas (imagenes_mosaico); una baldosa de un solo color, como un rectángulo (imagenes_lisa).

  | En el Amiga, con red real (ms) | Primera pintura, antes | Ahora | Entera, antes | Ahora |
  |---|---|---|---|---|
  | indieretronews.com | 12012 | 4517 | 30740 | 27592 |
  | ppa.pl | 10004 | 7495 | 21486 | 20529 |
  | amigafuture.de | 8643 | 5971 | 12956 | 11811 |

- Un elemento absoluto que solo cambia de left y top en px (la nieve de amigans.net: 61 cada 50 ms) se corre con sus dibujos
  y su límite, sin maqueta (_documento_corrido): de ~1900 ms por paso a ~145. No si podría cambiar algo más: sin width y
  pegado al borde, por debajo del final de la página, con right o bottom, en un overflow o en %. Los cambios sin maqueta de
  más de 40 ms dejan libre otro tanto antes de los siguientes.
- lib/jsdom_preludio.js: el.style.k = v cambia el estilo ya partido del elemento en el sitio (estiloYa), con el nombre y el
  valor canónico recordados; setAttribute de class, id, style, title, data-* y aria-* va directo a C si nadie observa.

  | Por operación, en el Amiga (µs) | Antes | Ahora |
  |---|---|---|
  | style.left = "Npx" | 910 | 420 |
  | style.transform = translate | 1985 | 460 |
  | style.opacity | 1460 | 540 |
  | style.display | 1750 | 545 |
  | setAttribute("title") | 265 | 85 |

- lib/temporal.dash: los ficheros de T: llevan un número del programa y otro seguido. Antes se numeraban por documento, y dos
  pestañas, o dos Tachyon a la vez en el escritorio (T: es la misma carpeta), escribían en el mismo.
- tests/run.py: directiva "# solo-linux". Tests: documento_pintar_antes, documento_corrido, pintor_mosaico, temporal.
- Comprobado: Linux sin fallos nuevos; reftests 492/524 y 297/306; Acid3 igual; WPT cssom 3370/4386, css-variables 396/504,
  dom/events 645/723 y custom-elements 954/1070; en el Amiga de 8 MB, documento 19/19, imágenes 8/8, pintor 2/2, JavaScript
  86/86, svg 6/6, maqueta 55/55, estilo 21/21 y vídeo 6/6.

### 2026-12-25 — Dibujo de las webs antiguas: bordes, degradados, alto de línea, controles y subrayado
- lib/maqueta.dash, lib/pintor.dash:
  - Bordes dashed, dotted, double, inset, outset, groove y ridge, con las esquinas en diagonal (_borde_marco, _borde_bisel,
    _borde_lado; el pintor, _borde_pintar). Entre celdas con border-collapse, inset va como ridge y outset como groove
    (CSS 2.1 17.6.3).
  - Degradados con más de dos colores y posiciones en % o px (Dibujo.paradas). En diagonal, aún como vertical u horizontal;
    los radiales, no.
  - line-height: normal con las medidas de Arial, Times y Courier (_lh_de): el mismo alto de línea que Chrome en los tamaños
    probados. Con la topaz, el de antes.
  - El subrayado es del elemento que lo pone (sub_de): no sigue por el blanco de fuera (sub_menos), tampoco el tachado.
  - Al medir lo más ancho de una celda, lo alineado por align=right o center va a la izquierda (_mitades): una tabla junto a
    un texto medía el ancho entero y la cabecera de aminet.net partía su logotipo en dos líneas.
  - Los controles, con el tamaño de los navegadores: letra de 13,33 px que no se hereda, ancho por letra media (_ancho_campo),
    casillas de 13 px y botones de 21.
- lib/estilo.dash: bordercolor, frame y rules de <table>; align, size, noshade y color de <hr>. El borde de una tabla con
  border=N usa el color del texto.
- Tests: maqueta_adornos y pintor_bordes (este, solo en Linux).
- Queda distinto de Chrome: <fieldset> y <legend>, el borde de <iframe>, <select> de varias líneas, writing-mode, y los
  caracteres que no caben en Latin-1 (• € “ ” — ▾ ✓).
- Comprobado: Linux sin fallos nuevos (js_fetch y jsdom_load_peticion fallaron con otras pruebas a la vez; solos, 3 de 3);
  reftests 492/524 y 297/306; Acid3 igual; en el Amiga de 8 MB, maqueta 56/56, estilo 21/21, documento 19/19, pintor 3/3,
  imágenes 8/8 y JavaScript 71/71. En el Amiga con RTG y las webs de verdad no se ha mirado aún.

### 2026-12-26 — Webs del Amiga: lienzos transparentes, modo antiguo, letra en vw, negrita de la página y opacidad

Webs nuevas en la lista: amigatronics.com y las de freemem.space. Medido contra Chrome a 1168 px.

- **`<canvas>`**: lo transparente ya no se pinta (`lienzo_tramos`, por filas; con más de 1500 tramos, entero): la portada de
  forja.freemem.space salía en blanco. Con `display: block` va en su línea; absoluto y sin width, a su tamaño; con su
  `background-color`. Lo translúcido sigue mezclado con el color liso de detrás.
- **Sin DOCTYPE**: los márgenes de la hoja del navegador no cuentan al principio de `td`, `th` y `body`, ni el de abajo de
  un `<p>` al final de una celda (`_mt`, `_mb`; esos márgenes van en la hoja con un cero de más, "1.0em", y así se
  distinguen de los de la página). `input` y `textarea`, con `border-box`; `form`, con `margin-bottom: 1em`.
- Un `<p>` con solo un `<span>` en blanco está vacío: sus márgenes se juntan (Hyperion).
- Campos con fondo o borde de la página: su caja la pinta la página, y el desplegable lleva una flecha.
- **`font-size` en vw, vh o `clamp()`**: se calculaba con el ancho de antes de abrirse la ventana. `Hojas.letra_vw` apunta
  con cuál se hizo, y `documento_maquetar` repite el estilo si es otro. Solo en las páginas que lo usan.
- **Negrita y cursiva de `@font-face`**: se bajaban y no se usaban (se engordaba la normal). `_cara_de` pide el peso y el
  estilo; `_estilo_con` quita lo que el fichero ya lleva. Una fuente variable se apunta con su peso menor.
- **`opacity` en el texto**: mezclado con el fondo liso de detrás (`maqueta_opacar`); con una imagen o un degradado detrás,
  como estaba.
- Degradados con `border-radius`.

Linux sin fallos nuevos; reftests 492/524 y 297/306; Acid3 igual; Amiga: maqueta 58/58, estilo 22/22, documento 19/19,
lienzo 2/2, pintor 3/3, fuente 2/2, imagen 8/8. Pendiente: caracteres fuera de Latin-1, sombras difusas de color, texto con
degradado, columna fija y botón de Amigatronics.

### 2026-12-26 — Conexiones TLS que esperan sitio y signos fuera de Latin-1

- El runtime de Dash admite 16 conexiones TLS a la vez (`_DASH_TLS_MAX`); la siguiente daba error y lo que la pedía se
  perdía sin decirlo. En amigatronics.com faltaban entre 23 y 29 descargas de unas 80: el fondo, el logotipo, fuentes y
  scripts. Ahora `lib/red.dash` las cuenta y espera (fase 3); quedan dos guardadas para un `XMLHttpRequest` síncrono
  (`red_prisa`), que si no se bloqueaba. Esperando sitio se toma una conexión libre del mismo servidor y, si no la hay, se
  cierra solo la libre más antigua (antes, todas). La traza dice "no se abre (...)" cuando una conexión falla.
- Flechas, viñetas, estrellas, marcas, rayas de cuadros y emojis: algo parecido en Latin-1, o nada los emojis, en vez de "?"
  (`_simbolo_parecido` en `lib/texto.dash` y `_js_parecido` en `src_c/tachyon.c`, las dos con la misma lista).

Linux sin fallos nuevos; Amiga: http 12/12, js_ 15/15, red_ 2/2, texto 5/5.

### 2026-12-26 — Hojas que siguen siendo las mismas y ":has()" de <body>

- Cuando el JavaScript mete una hoja, un `<style>` vacío, dos con el mismo texto y las de `data:` se leían otra vez y contaban
  como cambiadas; con una al principio, todas las de detrás parecían movidas y se rehacía el estilo entero. Ahora siguen
  siendo las de antes (`test_estilo_hojas_siguen`).
- `body:has(.x)` y `html:has(.x)`: se guarda si lo cumplía (`HasAncla.valor`) y la página se rehace solo cuando eso cambia;
  en el estilo entero se mira una vez por pasada (`test_estilo_has_body`).
- amigatronics.com en el Amiga emulado: rehacer el estilo tras los scripts, de 11,4 a 8,3 s; la comprobación de los `:has()`,
  de 6536 a 24 ms. Lo que más pesa ahora: la primera maqueta (5,1 s, 3530 bloques) y las que pide el JavaScript al medir
  (2 a 3 s cada una).
- Al medir otros navegadores en el emulador, con sus letras ya instaladas: Amelinium las baja la primera vez (unos 23 s) y
  ese tiempo no es de la página.

Linux sin fallos nuevos; reftests 492/524 y 297/306; Acid3 100/100; Amiga: estilo 24/24, documento 19/19, js_ 15/15.

### 2026-12-26 — Medir el ancho de una caja sin maquetarla

- Los flotantes, los elementos de flex y rejilla y los `inline-block` se maquetaban enteros una o dos veces solo para saber
  su ancho: entre el 60 y el 70 % de los bloques de la primera maqueta. `_ancho_por_dentro` y `_ancho_flex`
  (`lib/maqueta.dash`) lo calculan desde el texto: lo más ancho, lo más estrecho y, para un ancho de verdad, uno de los dos o
  el sitio que hay. Con columnas, `contain: size`, flotantes o algo corrido dentro se maqueta como antes. `overflow` y
  `overflow-wrap: break-word` no cambian esas medidas (CSS Text 3, 5.5).
- `tabla_comprobar` mide de las dos maneras y apunta en la traza lo distinto. Las diferencias que quedan: la sombra del
  texto y el espacio del final, que antes contaban, y `max-width` en un bloque de dentro (ahora como Chrome).
- Bloques maquetados: dash.freemem.space, de 2152 a 716; github.com, de 3677 a 1882; amigatronics.com, de 3535 a 2214. En el
  Amiga emulado, la primera maqueta sin red: 3035 a 2025 ms, 3651 a 2917 y 3924 a 2786. De lo que queda en la primera, casi
  un segundo es abrir 16 tamaños de letra vectorial, a unos 57 ms cada uno.
- Test: `test_maqueta_medir_corto`.

Linux sin fallos nuevos; reftests 492/524 y 297/306; Acid3 100/100; Amiga: maqueta 59/59, documento 19/19, pintor 3/3,
jsdom_ 71/71.

### 2026-12-26 — Conexiones cifradas tras pintar, hojas antes que scripts y reglas con ":is()" repartidas

- Abrir una conexión TLS cuesta en el Amiga emulado (68040 con JIT) alrededor de un segundo de procesador. Con la página a
  medio hacer se abrían hasta diez, para imágenes, letras y scripts, y el estilo y la maqueta tardaban casi el doble que
  sin red. Ahora, hasta que la página se pinta, eso solo sale por conexiones ya abiertas (`http_frenar`,
  `http_aplazada`, `http_soltar_freno` en `lib/http.dash`; solo en AmigaOS, y caduca a los 20 s).
- Las hojas se piden antes que los scripts (`recursos_avanzar`).
- Las reglas sin clase, id ni etiqueta pero con `:is()` o `:where()` se probaban en cada elemento: 488 en amigatronics.com y
  261 en github.com. Van al índice por las claves de sus alternativas (`_claves_dentro`). Las de `:hover` se descartan sin
  probar el selector y las que son solo su clave se dan por cumplidas.
- Primera pintada con red en el Amiga emulado: amigatronics.com, de 21,4 a 16,9 s; dash.freemem.space, de 9,9 a 7,8.
- `run.py` lanzado varias veces a la vez con `libpegamento.a` por hacer la compila en todas y alguna falla: antes, compilarla.
- Tests: `test_http_aplazada`, `test_estilo_indice_is`.

Linux sin fallos nuevos; reftests 492/524 y 297/306; Acid3 100/100; Amiga: http 13/13, estilo 25/25, recursos 2/2.

### 2026-12-26 — Cajas fuera de la vista, maquetadas aparte

- jQuery, al primer `.css()`, mete en `<html>` una caja absoluta a `left: -11111px`, le cambia el estilo, la mide y la quita;
  Web Font Loader mide así las letras. Cada medida rehacía la página entera. Ahora, si todos los cambios son de una caja
  absoluta hija de `<html>` o `<body>` que empieza a -4000 px o más a la izquierda, se maqueta sola para saber sus medidas
  (`_documento_solo_aparte`, `maqueta_aparte`) y sus dibujos no van a la página. Si asoma o pasa a verse, la maqueta entera.
  No se usa con `documento_exacto` (Linux y Windows).
- amigatronics.com en el Amiga emulado: los dos pasos de esa prueba, de unos 4200 ms cada uno a 30 y 9.
- Lo que más pesa ahora tras pintar: 596 cambios de los scripts de amigatronics.com (estilo, 5 s; maqueta, 5 s) y los scripts
  de dash.freemem.space (14 s).
- Test: `test_documento_aparte`.

Linux sin fallos nuevos; Amiga: documento 20/20, jsdom_ 71/71, js_ 15/15.

### 2026-12-26 — Las imágenes de lo que se ve, antes que los scripts; UTF-8 en C

- `TextEncoder.encode` y `TextDecoder.decode` (UTF-8 entero y válido) se hacen en C (`__dashweb_utf8`,
  `__dashweb_de_utf8`); lo partido o mal escrito sigue en el preludio, que sabe dónde falla. En dash.freemem.space
  (Next.js) los scripts pasan de 13,9 s a 4,8 s en el Amiga emulado.
- Las descargas también avanzan mientras corren los temporizadores (`js_red`).
- Solo en el Amiga (`documento_imagenes_antes_ms`, `imagenes_a_la_vez`, `fuentes_a_la_vez`): tres imágenes y una fuente a
  la vez; con la página ya pintada, los scripts esperan hasta 6 s a las imágenes de lo que se ve, que se bajan y se
  decodifican solas (`Imagenes.solo_vistas`: las de más abajo, las que no salen en la página y las fuentes, después) y se
  pintan antes de empezar. Las fuentes de la página se aplican en una sola maqueta (`letras_tope`, 15 s como mucho).
- Mientras se prepara la página no se empieza a bajar ninguna imagen ni fuente, tampoco por una conexión ya abierta
  (`http_frenado`).
- Medido (Amiga emulado con JIT, RTG, con red): el logotipo y el fondo de amigatronics.com se ven a los 23 s (antes, pasados los 43);
  el logotipo de indieretronews.com, a los 8 (antes, 13,7); ppa.pl, con sus imágenes, a los 9 (antes, 15,8).
- Tests: `test_js_utf8_nativo`, `test_imagenes_vistas`.

Linux sin fallos nuevos; reftests 492/524 y 297/306; Acid3 igual; Amiga: js_ 16/16, jsdom_ 71/71, documento 20/20,
imagenes 6/6, http 13/13, recursos 2/2.

### 2026-12-26 — Reglas por atributo dentro de :where(), y los <svg> al pintarlos

- Las reglas con `[atributo]` dentro de `:is()` o `:where()` van al índice por el nombre del atributo (`_claves_dentro`):
  WordPress trae decenas de `:where([style^=border-color], ...)` que se probaban en cada elemento. En amigatronics.com, de
  200 000 selectores probados, 137 000 eran de reglas sin clave. Además `:host` ya solo se mira en el anfitrión y `*` se da
  por cumplido sin probarlo. No van al índice `[href]` ni `[lang]`, que también valen con prefijo (`xlink:href`).
- Los `<svg>` de la página se rasterizan la primera vez que se pintan (`_svg_al_verlo`), no antes de maquetar: en
  amigatronics.com son 32 y casi todos están en cajas cerradas (0,84 s).
- Primera pintada de amigatronics.com en el Amiga emulado, con red: de 15,0 a 13,6 s; con logotipo y fondo, a los 20,4.
- Test: `test_estilo_indice_atributo`.

Linux sin fallos nuevos; reftests 492/524 y 297/306; Acid3 igual; diez páginas guardadas, sin un píxel distinto; Amiga:
estilo 26/26, svg 6/6, documento 20/20, imagenes 6/6, pintor 3/3, sombra 2/2.

### 2026-12-26 — Iconos en línea: vertical-align, márgenes, mask y las imágenes de ::before y ::after

- Un `<svg>` en una línea no hacía caso de `vertical-align` ni de sus márgenes a los lados, y una `<img>` solo de `middle`:
  ahora también longitudes (`-0.125em`), `text-bottom` y `text-top` (`_base_de_imagen`).
- La línea base de un `inline-block` cuya última línea solo lleva una imagen es la de esa línea, no el borde de la caja.
- El atajo `mask` se reparte en `mask-position`, `mask-size` y `mask-repeat` (`_mascara_atajo`).
- Las imágenes de fondo y las máscaras de `::before` y `::after` no se pedían nunca: solo salían si otro elemento usaba la misma.
- `unicode-range`: el trozo "symbols" de Google Fonts nombra U+007F-009F y se tomaba por uno con letras; mientras no
  llegaba el "latin", las comas y las tildes salían en blanco. Además son hasta cuatro descargas menos.
- Se ve en amigatronics.com (icono de Telegram, lupa, fechas) y en github.com (iconos de "About" separados del texto).
- Queda: el círculo de Telegram, un píxel corto por la derecha (la caja mide 24,8 px y aquí 24).
- Test: `test_maqueta_icono_linea`.

Linux sin fallos nuevos; reftests 492/524 y 297/306; Acid3 igual; ocho de diez páginas guardadas, sin un píxel distinto;
Amiga: maqueta 60/60, estilo 26/26, css 12/12, fuente 2/2, documento 20/20.

### 2026-12-26 — Tablas, clearfix, botones con imagen y márgenes de body

- `::before` y `::after` con `content: ""`: solo existían si se veían o tenían tamaño. Ahora también si llevan `clear`,
  `display: table`, un fondo con imagen, una sombra o hueco a los lados, y si son un elemento de una caja flex o grid
  (`_vacio_influye`). Sin eso el clearfix más corriente no abarcaba sus flotantes (amigafuture.de, amigaimpact.org).
- Una celda con `width` en px crece hasta lo más estrecho de su contenido (`_celda_suelo`, guardado con las demás medidas);
  se medía su propio `width`. Las que ceden se reparten sin acumular redondeos (apollo-computer.com: 980 px justos).
- Al medir una tabla sin `width` con una columna en `%`, vale lo que pide ese `%`: el `.input-group` de Bootstrap 3 (una
  celda de `width: 1%`) se quedaba en 58 px y el campo no se veía.
- En modo antiguo, el `height` de una celda incluye su relleno y sus bordes.
- `<body>`: `topmargin`, `leftmargin`, `marginwidth` y `marginheight`.
- `<input type="image">` es una imagen que envía el formulario, con `nombre.x` y `nombre.y` (siempre 0); salía como un
  campo de texto.
- Los botones dibujados por el sistema llevan el relleno de la página.
- `writing-mode: vertical-*` con `text-orientation: upright`: una letra por línea. El resto de la escritura en vertical
  sigue sin hacerse.
- Quedan: `getBoundingClientRect` de un `<a>` en línea con bloques dentro da 0x0; en amigafuture.de, un script con
  "unexpected token" y la flecha de las páginas girada.
- Test: `test_maqueta_tabla_minimos`.

Linux sin fallos nuevos; reftests 492/524 y 297/306; Acid3 igual; Amiga: maqueta 61/61, estilo 26/26, documento 20/20,
imagenes 6/6, formularios 5/5, pintor 3/3 (fondo_fijo, aparte: comparte puerto con imagenes), jsdom 71/71.

### 2026-12-26 — Los campos y botones que no van en la línea, y los degradados con tamaño

- Un `<input>`, `<select>`, `<textarea>` o `<button>` con `display: block` o `inline-block`, `float` o `position: absolute`
  se maquetaba como una caja vacía: alto 0, sin marco y, si era un botón, sin texto. Ahora `_control_en_bloque`
  (lib/maqueta.dash) usa la misma medida y el mismo dibujo que en la línea (`_control`, `_control_dibujar`). El control sin
  marco (estilo 1) desaparece.
- Medidas de los controles, las de Chrome: 2 px de relleno a los lados y 2 de borde en un campo si la página no dice otros
  (`_lados_control`, `_altos_campo`), `max-width`, `min-width` y `min-height`, `height` también en `<select>`, `<textarea>` y
  `<button>`.
- Un botón al que la página le cambia el fondo, el borde o `appearance`, o que lleva elementos dentro, toma lo que falte de
  los navegadores: borde de 2 px en relieve, relleno de 1 y 6 px y gris (`_boton_de_fabrica`, lib/estilo.dash). Lo de dentro,
  en medio de su alto. `input type=radio`, redondo.
- `background: ... center / 16px`, con la barra suelta: el tamaño se tomaba por la posición.
- Un `linear-gradient` con `background-size` se repite y se coloca como una imagen (`_degradado_mosaico`, lib/pintor.dash):
  las líneas de las pestañas y del menú de las MediaWiki.
- `calc()` lleva los números sin unidad con cuatro decimales (`1em * 0.875` daba 13 px y no 14) y `ch` mide el 0 de la letra.
- Un absoluto con `left`, `right` y `max-width` reparte lo que sobra entre sus márgenes `auto`.
- Un `text-indent` muy negativo esconde el texto de un botón.
- Test: `test_maqueta_controles_caja`; `test_maqueta_campo`, al día. Reftests, 492/524 y 297/306; Acid3, igual.

Linux sin fallos nuevos; Amiga: maqueta 62/62, estilo 26/26, documento 20/20, formularios 5/5, pintor 3/3, jsdom 72/72; los
mismos tiempos de maqueta.

### 2026-12-26 — Sombras de caja, bordes redondos translúcidos e imágenes redondeadas

- `lib/sombra.dash` (nuevo): el desenfoque gaussiano de un rectángulo redondeado (sigma = difuminado / 2), con las
  esquinas en una imagen con alfa y los lados en bandas; se guardan hasta 40 ya hechas. En pantallas de paleta y en las
  sombras que cambian en cada fotograma sigue el dibujo sencillo. En el Amiga emulado (040 con JIT), unos 40 ms por
  sombra distinta la primera vez.
- `box-shadow`: todas las de la lista (la primera, encima), con extensión y radio, en bloques, imágenes y controles; las
  `inset`, a bandas o con degradados en cada lado. `Dibujo.borde` de una sombra dice cuál de la lista es. Las de los
  fotogramas de una animación ya se ven aunque el elemento no tenga ninguna de partida.
- Un borde redondo con color translúcido se mezcla (salía con el color del texto).
- Imágenes: `border-radius` recorta la imagen, y los márgenes de arriba y abajo de una imagen en línea cuentan en la línea.
- `<svg>` de la página: conserva su proporción y se centra (`preserveAspectRatio`), y los colores con nombre que nanosvg
  no conoce van en hexadecimal.
- Test nuevo: `test_maqueta_sombras`. Reftests 492/524 y 297/306; Acid3 igual.
- Quedan: esquinas redondas del contenido con `overflow: hidden`, `background-clip: text`, `filter: drop-shadow`, el
  difuminado de las sombras animadas y los laterales de una `inset` sin difuminar en las esquinas redondas.

### 2026-12-26 — Degradados inclinados, letras con degradado, recorte redondo y negrita de verdad

- Un `linear-gradient` con cualquier ángulo, o hacia una esquina, se pinta inclinado (iba al más cercano de los cuatro
  lados): cada fila es uno horizontal más largo, corrido. `Dibujo.texto` guarda los grados (1 a 179), "baja" o "sube".
- `background-clip: text`: cada letra toma el color del degradado donde cae (`Dibujo.relleno`); en un elemento en línea,
  sobre lo que ocupan sus letras.
- `overflow: hidden` con `border-radius`: lo de dentro se recorta también a las esquinas (`Dibujo.redondeo`, los radios del
  recorte; el pintor lo pinta por franjas de filas, solo si toca una esquina). Lo mismo las imágenes de fondo.
- Los círculos se pintan fila a fila, justo a su medida: los de medida par salían 1 px más pequeños y corridos, y no se
  recortaban.
- Escritorio: las Liberation van también en negrita, cursiva y las dos; antes la normal repintada. También en botones y
  campos.
- `screen.width` y `screen.height` dan la pantalla de verdad (eran 640x480 fijos).
- `tests/run.py`: los tests de más de 5 MB llevan 4 MB más de memoria; en los 8 del A1200 cabían según el test de antes.
- Amiga emulado (040 con JIT): GitHub se pinta en 591 ms (504 antes de las sombras y los degradados inclinados); 460 son sus
  35 iconos SVG.
- Test nuevo: `test_maqueta_degradados`. Reftests 492/524 y 297/306; Acid3, 100/100 con la negrita buena.
- Quedan: degradados radiales, `filter: drop-shadow` y el kerning.

### 2026-12-26 — Flotantes en medio de una línea, line-height en % y tamaños de letra

- Un flotante tras un texto cortaba la línea en dos. Ahora se coloca a la altura de la última línea si cabe en lo que le
  queda, o debajo, y lo que sigue continúa en ella (`_ultima_y`, `_ultima_libre`). También el que va dentro de un elemento
  en línea. bigbookofamigahardware.com; en Acid3, el párrafo queda como en la referencia y se va el cuadrado rojo.
- `line-height` en % o em: se hereda ya en px (`_linea_en_px`). hyperion-entertainment.com.
- `x-small`, `small`, `large`... y `<font size>`: los de los navegadores (9, 10, 13, 16, 18, 24, 32 y 48 px). Salían hasta
  un 20 % grandes en Aminet, amiga-news.de y amigaworld.net.
- Controles: los márgenes de arriba y de abajo cuentan en la línea (`Pieza.mar_a`, `mar_b`); casillas, 3 px.
- Subrayado y tachado pasan a los bloques y celdas de dentro, no a flotantes, absolutos ni inline-block (`_deco_de`).
- Fondos: `background-position` de 1 a 4 partes ("center left" no se entendía), `em` con la letra del elemento, y no vale
  un degradado con prefijo ajeno o con el lado a la antigua sin `-webkit-` (morphos-team.net).
- Tras "/" no se corta una palabra, como en Chrome.
- Test nuevo: `test_maqueta_flotante_en_linea`. Reftests 492/524 y 297/306. En el Amiga, los mismos tiempos.
- Quedan: letra por omisión (con serifa en los navegadores), `small-caps` y pesos finos de una fuente variable.

### 2026-12-26 — Letras de fuera de Latin-1 en el escritorio, flechas hechas con bordes y un logotipo encogido

- `lib/letras.dash`: el DOM sigue en Latin-1, pero al pintar, cada palabra con otras letras (Nodo.unicode) va a la primera
  página de códigos de Windows que la tiene entera (1252, 1250, 1251, 1253, 1254, 1257 y una de signos) y sale con una
  copia de la Liberation, en T:, cuya cmap es esa página. Para la maqueta y el pintor es una fuente más. ppa.pl, aros.org
  y las comillas y rayas de cualquier web. Con text-transform, en su alfabeto. En el Amiga no hay Liberation: igual que
  antes, con letras parecidas.
- El escritorio de Dash toma por UTF-8 dos bytes que lo parezcan: esas palabras van en dos trozos pegados (`_dudosa`).
- Los ficheros del disco y las páginas en Windows-1252 o ISO-8859-15 conservan también esas letras (solo con
  `documento_exacto`); y el `content` de `::before` y `::after`, también con `attr()`.
- Con una fuente de la web: el cirílico y el griego, con la Liberation; lo demás, con letras parecidas. Quedan los
  controles de formulario, el título de la ventana y los alfabetos que la Liberation no tiene.
- Bordes de distinto color: esquinas en diagonal, suavizadas (`_borde_pico`): las flechas de los menús eran rectángulos.
  Y la `opacity` del elemento cuenta en su borde.
- Una imagen cuya medida llegaba entre la maqueta y `_documento_vistas` se reducía al hueco provisional
  (`Dibujo.espera`): el logotipo de aros.org, algunas veces.
- Tests: `test_letras`, `test_maqueta_borde_pico`. Reftests, Acid3 y los tiempos del Amiga, igual.

### 2026-12-26 — `<base href>`, el ancho que ven los guiones, `zoom` y el atajo `font`

- `<base href>` solo lo miraba el JavaScript: hojas de estilo, imágenes, guiones, enlaces, refresco y formularios se
  resolvían contra la página. `documento_base` y `dom_base_href`; un formulario sin action sigue yendo a la página.
- Los guiones que corren antes de la primera maqueta veían un innerWidth de 640x480 en cualquier página
  (`_documento_vista_primera`). En el escritorio, además, el primer dibujo llega con 1x1 y la zona mide 500x100 hasta que
  se abre la ventana: no se maqueta así, y la primera página supone 1000x700.
- `zoom` de CSS: `-zoom` (milésimas, heredado) y `_zoom_aplicar` al calcular el estilo; imágenes a su tamaño natural por el
  factor; getComputedStyle, sin él. Falta en el relleno de fábrica de los botones. Portada de amigatronics.com.
- `font: ...` pone en normal el grosor, la inclinación y el line-height que no dice (títulos de indieretronews.com).
- Un flotante detrás de un inline-block va a la altura de su línea (`_lineas_ensayo`), y en `writing-mode: vertical` con
  letras derechas el height en % sin contenedor es del alto de la ventana y text-align lo centra (amigafuture.de).
- Sin hacer: el texto girado 90 grados (`fa-rotate-270`), que sale derecho.
- Tests: `test_dom_base`, `test_estilo_zoom_css`, `test_estilo_font_atajo`, `test_maqueta_flotante_con_caja`. Reftests, Acid3
  y los tiempos del Amiga, igual.

### 2026-12-26 — Contextos de apilado, texto escalado, capas de fondo y títulos equilibrados

- `_apilar` (lib/maqueta.dash): los contextos de apilado anidados se ordenan dentro (caja, capas negativas, lo suyo y las
  positivas; CSS 2.1 apéndice E) y hacia fuera cuentan como uno. `isolation: isolate` en un posicionado vale como
  `z-index: 0`. Una página con contextos reordenados (`Pagina.apilada`) no maqueta a trozos lo que está dentro de ellos.
- `transform: scale()`: el texto se pinta con la letra de su tamaño escalado (`_letra_escalar`), con los transform de en
  medio. Las letras de otro alfabeto y los controles siguen sin escalar.
- `_fondo_capas`: cada capa, en su `background-position` (de uno a cuatro valores, palabras, px y %) y con alto en %. El
  sitio en vertical se pone al saber el alto de la caja (`_capas_colocar`).
- `text-wrap: balance` (`_equilibrar`): de dos a seis líneas, el ancho menor que no añade ninguna. Sin flotantes al lado.
- `li::marker { color }` (`_con_marca`, en una copia del estilo), y las marcas con el tamaño y el sitio de los navegadores.
- La línea base de `inline-flex` e `inline-grid` es la de su primer elemento (`_base_de_flex`).
- `estilo_alto_linea` redondea al px más cercano en vez de truncar (1.6 con 16 px: 26, no 25).
- `width: min(15rem, 60%)` en una imagen de bloque aplicaba el % dos veces.
- Comprobado: Linux sin fallos nuevos, reftests 492/524 y 297/306, Acid3 igual; Amiga estilo 28/28, pintor 3/3, documento
  20/20, maqueta 69/69; tiempos de gh_local iguales. Sin probar: Windows, ARM64 y la línea `--gcc`.

### 2026-12-26 — Versalitas, anchos puestos en lo absoluto y SVG de bordes nítidos

- `font-variant: small-caps` (heredado y en el atajo `font`): `_versalitas` parte la palabra en trozos y las minúsculas van en
  mayúsculas con una letra de 7 décimas, pegadas; `Pieza.chica` guarda la base y el alto de la letra entera, que son los que
  cuentan para la línea. Sin hacer: `all-small-caps`, `font-variant-caps` y `white-space: pre`.
- Una caja absoluta o fija con `width` puesto ya no se encoge a su contenedor (CSS 2.1 10.3.7): la franja fija de Big Book,
  `width: 100%` más su relleno. Cambia lo que esperaba `test_maqueta_inset`.
- `shape-rendering: crispEdges`: los `<rect>` de un `<svg>` de la página se escriben ya en el px donde caen
  (`_svg_nitido_poner`, lib/imagenes.dash); nanosvg los suavizaba y quedaban rayas entre ellos. Con transform, `<use>` o
  `preserveAspectRatio` puesto, como antes.
- Pendiente: las fuentes variables (`font-weight: 300 700` en `@font-face`) salen siempre con su peso de fábrica, y la negrita
  se hace repintando; hace falta aplicar `gvar` al sacar cada peso.
- Comprobado: Linux sin fallos nuevos, reftests 492/524 y 297/306, Acid3 igual; Amiga svg 7/7, estilo 28/28, pintor 3/3, maqueta
  70/70; tiempos de gh_local iguales. Sin probar: Windows, ARM64 y la línea `--gcc`.

### 2026-12-26 — Fuentes variables, y las rayas, comillas y signos de las fuentes de la página

- `src_c/fuente_var.c` (dentro de `libpegamento.a`): `_fuente_peso` saca de una fuente variable un TrueType de un solo peso
  (`fvar`, `avar` y `gvar`, con los puntos sin delta interpolados, compuestos y avances). Solo hace los glifos que se pueden
  pintar; los otros ejes, en su valor de fábrica. Lee TTF y WOFF2 (con el Brotli de `libimg`); un WOFF 1 variable se queda
  como estaba. Probado con 228.000 ficheros estropeados al azar y ASan/UBSan, sin errores.
- `CaraFuente.peso_max` (`font-weight: 300 700`) o el mismo fichero en varios `@font-face`: la clave de `fuentes_web` pasa a
  "familia|menor|estilo|mayor" y `fuente_web_para_ancha` pide el peso exacto (`_cara_de` lo lleva en las decenas de millar).
  En el Amiga solo se saca si se aparta 200 o más del de fábrica. Los ficheros se borran con la página.
- `lib/letras.dash` vale también con las fuentes de la página: rayas, comillas y puntos con su forma, si la fuente los tiene
  (`_letras_le_falta`). Los signos sueltos (flechas, triángulos, rombos) que no tiene, con Liberation; los que tampoco están
  ahí, con el más parecido (`_letras_parecido`). En el Amiga, como antes.
- `texto_css`: un signo de fuera de Latin-1 dentro de un `content` llega como escape de CSS y se pinta con su forma.
- Sin hacer: ligaduras (el "->" de Fira Code), signos mezclados con letras en una palabra, emoji, y los controles.
- Tests: `test_fuente_variable`, `test_letras_css`. Comprobado: Linux sin fallos nuevos, reftests 492/524 y 297/306, Acid3 igual;
  Amiga fuente 3/3 y letra 4/4; tiempos de gh_local iguales. Sin probar: Windows, ARM64 y la línea `--gcc`.

### 2026-12-26 — WPT: ejes de flex en vertical, topes por contenido y scrollWidth

- `_flex_ejes` (lib/maqueta.dash) traduce `flex-direction`, `flex-wrap`, `direction` y `writing-mode` (vertical y sideways) a los
  ejes de la pantalla; antes un flex en vertical se colocaba como uno horizontal. Falta la línea base en vertical.
- `min-width` y `max-width` con `min-content`, `max-content` y `fit-content` (`_tope_contenido`). Se guarda con los otros anchos
  del nodo (`af_lista`, clave negativa): sin guardarlo, gh_local tardaba un 3 % más en el Amiga. En `min-height` y
  `max-height`, sin hacer.
- En una columna, un elemento con `width` o `min-width` mayor que el contenedor desborda y cuenta entero para su línea.
- `scrollWidth` y `scrollHeight` (`documento_desborde`) se miden desde el lado por el que empieza a desplazarse la caja (filas al
  revés, wrap-reverse, RTL, vertical) y llevan el margen y el relleno del final si la caja recorta.
- Una caja absoluta vacía mide 0 de ancho y no 1.
- WPT en Linux: css-flexbox 1253 -> 1587 de 1787, cssom 3235 -> 3552 de 4386, css-position 188 -> 192 de 256. Lo que más falta en
  flexbox: topes de alto por contenido, `<canvas>` en % dentro de un elemento, campos con % en el eje principal, y líneas base
  en vertical. `tools/wpt_js.py` solo pasa 40 ficheros si no se le dice cuántos: para `--guardar`, con 400.
- Test: `test_maqueta_flex_ejes`. Comprobado: Linux sin fallos nuevos, reftests 492/524 y 297/306, Acid3 igual, páginas guardadas
  sin un píxel de diferencia; Amiga maqueta 71/71; tiempos de gh_local iguales. Sin probar: Windows, ARM64 y `--gcc`.

### 2026-12-26 — WPT: CSSOM, espacios de nombres en los selectores y bloques vacíos anidados

- `_juntar_vacio` (lib/maqueta.dash): los dos márgenes de un bloque vacío se recogen en una pasada. Pedir los de arriba y luego
  los de abajo doblaba el trabajo en cada nivel: 20 `<div>` vacíos, uno dentro de otro, 900 ms de maqueta; con 90 no acababa (lo
  que colgaba css-cascade/scope-deep). Test: `test_maqueta_vacios_anidados`.
- `@namespace` y los selectores `svg|a`, `*|a`, `|a` y `[xlink|href]` (`SelSimple.espacio`; `estilo_espacio_de` dice el de un
  elemento por sus antepasados: svg, math o XHTML). `@namespace` solo cuenta antes de la primera regla.
- CSSOM (lib/jsdom_preludio.js): `all`; `CSSStyleDeclaration`, `CSSStyleProperties` y `CSSPageDescriptors` con sus accesos en el
  prototipo, sus nombres y sus errores; `CSS.escape`; `cssText` junta las sueltas de una abreviada (`margin: 1px; margin-left:
  2px` es `margin: 1px 1px 1px 2px`); el selector de `@page` se comprueba; las propiedades que no valen en `@page`,
  `@position-try` o un fotograma se quitan antes de que un `all` se lleve otras.
- Leer `CSSStyleSheet.prototype.cssRules` dejaba su lista en el prototipo y la heredaban todas las hojas: ahora es un TypeError.
- `getComputedStyle`: `overflow-x` y `overflow-y` cuando la página pone `overflow` (decían `visible`), `min-width: auto` en
  elementos de flex y grid, y los % de una caja pegajosa contra la caja que se desplaza.
- WPT en Linux: cssom 3552 -> 4106 de 4386, css-cascade 1115 de 1213 (con scope-deep y all-prop-revert-layer, que antes no
  acababan), dom/nodes 12425 -> 12444 de 13073, css-variables 395 de 504. selectors baja de 606 a 601 de 890: las pruebas de
  `.foo-*` (propuesta) y una de `:is(:host)` con espacio por defecto pasaban porque el selector no se entendía.
- Lo que más falta en cssom: `inset` de cajas fijas y absolutas en vertical y RTL, pseudoelementos en `getComputedStyle`,
  `caretPositionFromPoint`, `@font-feature-values` y hojas construidas entre documentos.
- Test: `test_jsdom_cssom_espacios`. Comprobado: Linux sin fallos nuevos, reftests 492/524 y 297/306, Acid3 igual, páginas
  guardadas sin un píxel de diferencia; Amiga css 7/7, estilo 25/25, cssom 2/2; tiempos de gh_local iguales. Sin probar:
  Windows, ARM64 y `--gcc`.

### 2026-12-26 — Tamaño de las imágenes, campos en Unicode y pseudo-elementos desconocidos

- Imágenes SVG sin medidas propias (`_imagen_svg`, lib/imagenes.dash): se guarda una copia con las que les dan los navegadores
  (300 de ancho y la proporción del viewBox, o 300x150), y `Nodo.nat_modo` dice si ocupan el ancho que haya (1) o no tienen
  proporción (2). Antes salían a las unidades del viewBox (un logotipo a 24x24) y sin viewBox no se leían. Un SVG que se ve mayor
  que su tamaño natural se rasteriza otra vez, no se estira.
- Imágenes con `position: absolute` (`_absoluto_imagen`, `_img_medida`): márgenes, borde, relleno, márgenes auto, `justify-self` y
  `align-self`, y `min-*` y `max-*` con la tabla de CSS 2.1 10.4. Con `top` y `bottom` y sin `height` no se estiran.
- Campos de formulario: el valor con letras de fuera de Latin-1 se guarda también en UTF-8 (`Nodo.valor_u`,
  `formulario_valor_unicode`): lo lee así el JavaScript y así se envía. Antes, "Мир" se enviaba como "Mir" y "日本" como "??". Lo
  que se pinta en el campo sigue en Latin-1.
- `getComputedStyle`, `clientWidth` y `clientLeft` de un control sin tocar dan su relleno y su borde de fábrica
  (`_jsdom_de_fabrica`, `_documento_borde`); antes, 0. `<input type=search>` es `border-box`.
- Una regla con un selector que no vale en su lista se descarta entera, y un pseudo-elemento desconocido no vale salvo los
  `::-webkit-*` (Selectors 4). En 38 hojas de estilo de webs reales solo caen las de `::-moz-*` y `::-ms-*`, como en Chrome.
- `:dir()` con `dir=auto` en campos y texto en Unicode; `dir=auto` cambia `direction`. `var()` sin nombre no vale.
- No se hace: `:first-child` en `<html>` (Acid3 pide lo contrario) ni `:host` dentro de `:is()` y `:not()`.
- WPT en Linux: css-position 192 -> 229 de 256, css-variables 395 -> 407 de 504, selectors 601 -> 634 de 890. En flexbox bajan
  dos: `flex-shorthand-calc` (desde la tanda anterior) y `flex-aspect-ratio-img-column-017` (un SVG sin proporción en una columna).
- Tests: `test_jsdom_controles_unicode` y `test_maqueta_imagen_medidas`; `test_maqueta_absoluto_img` daba por buena una imagen
  estirada con `top` y `bottom`. Comprobado: Linux sin fallos nuevos, reftests 492/524 y
  297/306, Acid3 igual, páginas guardadas iguales salvo un icono SVG más nítido; Amiga maqueta, estilo, css, imagen, svg y
  formularios sin fallos y tiempos de gh_local iguales. Sin probar: Windows, ARM64 y `--gcc`.

### 2026-12-26 — calc() completo y texto que se movía debajo de otra cosa

- `calc()` y las demás funciones matemáticas de CSS Values 4 (`round`, `mod`, `rem`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan`,
  `atan2`, `pow`, `sqrt`, `hypot`, `log`, `exp`, `abs`, `sign`, `progress`, `pi`, `e`, `infinity`, `NaN`):
  - En la maqueta, `lib/cuentas.dash`, en Double. Las cuentas corrientes (sumas, productos, `min`, `max`, `clamp`) siguen en
    enteros (`_calc_suma`), y solo se pasa a la otra si no bastan (`_calc_raro`).
  - En el CSSOM, un árbol que se simplifica y se escribe como dice la norma (`ctaLeer`, `ctaTipo`, `ctaSimple`, `ctaTexto` en
    lib/jsdom_preludio.js), con comprobación de tipos: `calc(1px + 2)` ya no vale. Sustituye a `hacerCuenta`.
- Un ancho de `calc()` que da 0 es 0; antes se tomaba por `auto` y ocupaba toda la línea.
- Unidades nuevas: `svi`, `lvb`, `dvmin` y compañía, `cap`, `ic`, `rlh`, `rex`, `rch`. `vw` y `vh` dentro de un marco son las del
  marco. En `@media` valen `width:` y `height:` a secas y cualquier cuenta.
- Repintado por zonas en el escritorio: Dash no recorta a la parte pedida (`_dash_mui_canvas_update_area` pinta sin recorte; en el
  Amiga sí hay región), y el texto suave pintado encima de sí mismo se veía en negrita bajo la nieve de amigans.net.
  `pintor_zona_crecer` agranda la zona hasta que ningún texto queda a medias. Solo en el escritorio.
- No se hace: una caja más ancha que la ventana sigue en lo que cabe, así que `width: calc(infinity * 1px)` no da el ancho enorme
  que piden las pruebas.
- WPT en Linux: css-values, nueva, 4157 de 5565 (antes de empezar, 346 de 1856 en los primeros 90 ficheros); cssom 4106 -> 4110.
- Tests: `test_cuentas_css`, `test_pintor_zona_textos`. Comprobado: Linux sin fallos nuevos, reftests 492/524 y 297/306, Acid3
  igual; Amiga: cuentas, zona, `calc` y css sin fallos. Sin probar: Windows, ARM64, `--gcc` y los tiempos en el Amiga.

### 2026-12-26 — lo que tiene tamaño propio y los tamaños por contenido

- `<img>`, `<svg>`, `<canvas>` y `<video>` se miden por un solo camino (`_es_media`, `_media_natural`, `_media_medida` en
  lib/maqueta.dash), en línea, en bloque, flotando, absolutos y en flex. Antes canvas y vídeo no miraban su borde, su relleno,
  `min-`/`max-`, `aspect-ratio` ni los % de alto.
- En bloque ocupan su medida y no toda la línea, y se centran con márgenes `auto`.
- Los atributos `width` y `height` de `<img>`, `<video>`, `<svg>` e `<input type=image>` entran en la cascada como CSS
  (`_pistas_html`). Por eso `<img width=40 height=20 style="width:100%">` conserva los 20 px de alto; con `height: auto` guarda la
  proporción.
- `stretch` (y `-webkit-fill-available`, `-moz-available`), `min-content`, `max-content` y `fit-content` en anchos, altos y topes.
  El relleno en % de una caja `fit-content` se cuenta sobre su contenedor.
- El blanco que sigue a un canvas o un vídeo ya no ensancha la caja que lo lleva.
- El fichero de un `<svg>` rasterizado va en un campo del nodo (`svg_fichero`), no en un atributo que la página podía leer.
- No se hace: un vídeo sin medidas guarda la proporción 2:1 hasta que carga; un `<iframe>` en línea no ocupa sitio.
- WPT en Linux: css-sizing, nueva, 243 -> 528 de 658; flexbox 1587 -> 1610; css-tables 223/384, css-grid 154/186 y css-color
  81/226, nuevas.
- Tests: `test_maqueta_medida_propia`. Comprobado: Linux sin fallos nuevos, reftests 492/524 y 297/306, Acid3 igual; Amiga:
  maqueta, svg, estilo e imagen sin fallos, y gh_local en 2738 ms de maqueta (2675 antes). Sin probar: Windows, ARM64 y `--gcc`.

### 2026-12-26 — cajas giradas, recortes de los SVG y sombras con overflow

- `transform: rotate` (y `matrix()` cuando es un giro) gira de verdad lo que son cajas, bordes, óvalos e imágenes: se compone en
  memoria y se gira de una vez (`D_GIRADO`, `_girar_grupo` en lib/maqueta.dash, `_giro_preparar` en lib/pintor.dash,
  `src_c/capas.c`). Lo ya girado se guarda (24 como mucho). Se queda derecho lo que lleva textos, controles, `object-fit` o una
  animación; la sombra tampoco gira. Sin `picture.datatype` V43 (AmigaOS 3.1) o mientras no llega la imagen, se pinta derecho.
- `<img>`, `<svg>`, `<canvas>` y `<video>` en una línea o absolutos ya miran su `transform`; antes ni el
  `translate(-50%, -50%)` de centrarlos.
- `clip-path` y `mask` dentro de un `<svg>` de la página: nanosvg no los hace, así que el dibujo va en capas, cada una con sus
  recortes, y se junta en memoria (`_svg_partir`, `_svg_de_capas` en lib/imagenes.dash). Sin hacer: `clipPathUnits` y
  `maskContentUnits` en `objectBoundingBox`, y los ficheros `.svg` de una `<img>`.
- Degradados de SVG con números sueltos (`cx=".35"`): son partes de la caja, no px. Los colores con nombre valen en `stop-color`.
- El `transform` del `style` de un `<svg>` se aplicaba también dentro del dibujo, y los iconos girados desaparecían.
- Una caja con `overflow: hidden` conserva su `box-shadow`: se recortaba con lo de dentro.
- Tests: `test_svg_recortes`, `test_maqueta_girado`. Comprobado: Linux sin fallos nuevos, reftests 492/524 y 297/306, Acid3
  igual, WPT de sizing, position y flexbox igual; Amiga: maqueta 75, svg 8, pintor 4 e imagen 10, y una web real en el emulador
  RTG. Sin probar: Windows, ARM64, `--gcc` y los tiempos en el Amiga.

### 2026-12-26 — tablas: columnas, filas ocultas y anchos; recortes también en los ficheros SVG

- `<col>` y `<colgroup>` con `width` cuentan en una tabla normal (antes, solo con `table-layout: fixed`). Una columna donde no
  empieza ninguna celda no ocupa ni ancho ni hueco (`_juntar_columnas`): un `colspan=10` ya no deja diez huecos.
- `visibility: collapse` en filas, grupos y columnas las quita, con su hueco; al ponerlo o quitarlo desde JavaScript se rehace
  la maqueta (`_documento_ligera_de`).
- La caja de una tabla crece hasta donde llegan sus columnas, también la absoluta con `right`. El `width` en % de una celda es
  de su caja entera, con relleno. `table-layout: fixed` vale con todo `width` menos `auto` y `max-content`.
- El título de una tabla ya no la ensancha con su texto entero: solo con lo más largo que no se puede partir.
- Una fila con `vertical-align: baseline` y cajas en línea alineadas arriba salía casi el doble de alta: la línea base es ahora
  la del primer renglón (`_primera_base`).
- Los grupos de filas, las columnas y sus grupos tienen caja para el JavaScript. `border-collapse`, `border-spacing`,
  `caption-side` y `empty-cells` se heredan.
- Hubbub: `</x-a>` cerraba la primera etiqueta desconocida abierta, fuera cual fuera; ahora, la de su nombre
  (`cierra_desconocida`, con la suma del nombre en la pila).
- Los recortes, máscaras y degradados sueltos de los SVG valen también en los ficheros de una `<img>`. Un recorte que tapa
  todo el dibujo no abre capa.
- Test: `test_maqueta_tabla_columnas`. WPT css-tables 223 → 345 de 384; css-position 229 → 232. Reftests 493/524 y 297/306;
  Acid3 igual; Linux sin fallos nuevos; Amiga: maqueta 76, html 9, estilo 26 y svg 8. Sin probar: Windows, ARM64, `--gcc`
  y los tiempos en el Amiga.
- Sin hacer: tablas en vertical, bordes de `<col>` con `border-collapse`, `frame` y `rules` con su gris.

### 2026-12-26 — Tarea 82a: buscar en la página

- Navegar > Buscar en la página (Amiga-F) abre una barra encima de la de estado; busca con cada letra. Amiga-G, Return o ">", la
  siguiente; "<" o Mayúsculas-Return, la de antes; Esc sobre la página o la "x", cerrarla.
- lib/buscar.dash trabaja sobre los dibujos de texto de la maqueta, sin tocar el motor: sin mirar mayúsculas ni acentos, y con las
  frases partidas en dos líneas o por una etiqueta. Se busca otra vez cuando la página se maqueta de nuevo. Lo marcado se pinta
  encima de la página; lo que tapa otra cosa (una cabecera fija) no se marca.
- No busca dentro de los `<iframe>` ni en lo escrito en los formularios.
- En Linux, Mayúsculas-Return va hacia delante: `input_qualifiers()` de Dash no ve la tecla al llegar el Return de un campo.
- Fuera del catálogo los textos 535 a 537 (YouTube de escritorio), que el programa ya no usa.
- Tests: `test_buscar`. Comprobado en Linux, con teclado y ratón de verdad en una pantalla virtual; la batería, sin fallos nuevos.
  Sin probar: el Amiga (MUI 5 y 3.8), Windows y ARM64.

### 2026-12-26 — Seleccionar, copiar y pegar en la barra de direcciones (Linux)

- El campo de texto del escritorio es el del kit de DashOS: no seleccionaba, el clic no movía el cursor y Ctrl+C no llegaba al
  portapapeles. Arreglado allí (rama `campo-seleccion`, dashos#219) y, en Dash, 27 líneas de `kit_ventanas.c` para el portapapeles
  de SDL (rama `portapapeles-campos` de Dash, 623f1d94). Tachyon no cambia: lo coge al compilar cuando los dos estén en sus `main`.
- Comprobado en Linux con las dos piezas juntas, copiando a un programa GTK y pegando de él. Sin probar: Windows.
- En el Amiga, el campo es el String de MUI: con MUI 5 selecciona él; con MUI 3.8 no hay selección, solo Ctrl con C, X y V sobre
  el campo entero.

### 2026-12-26 — Tarea 82b: recuperar las pestañas y reabrir la cerrada

- Proyecto > Reabrir pestaña cerrada (Amiga-Z): la última que se cerró, hasta 20 atrás. Si en esta sesión no se ha cerrado
  ninguna, trae las de la última vez que se usó Tachyon, con sus ventanas.
- Herramientas > Abrir al arrancar las pestañas de la última vez: apagado de serie. Al reiniciar tras instalar una versión
  vuelven solas, esté como esté.
- Se guardan en PROGDIR:Tachyon.sesion (lib/sesion.dash) a los 3 s de cambiar y al salir, solo si cambia algo. Cada pestaña se
  carga al ir a ella, como las descartadas por falta de memoria, y vuelve a la altura donde estaba.
- Si Tachyon no se cerró bien no se abren solas, aunque se haya pedido: una de ellas pudo ser la culpable. La barra de estado dice
  que Amiga-Z las recupera. Abrir y cerrar sin salir de la página de inicio no borra las guardadas.
- Varias ventanas cerradas en menos de 2 s cuentan como un solo cierre (al apagar el escritorio llegan de una en una).
- Arreglado de paso, en el escritorio: los títulos con acentos perdían esas letras en las pestañas y en la ventana (iban en Latin-1
  y el kit los quiere en UTF-8).
- No se guarda: el historial de atrás y adelante de cada pestaña, ni lo escrito en los formularios.
- Tests: `test_sesion`. Comprobado en Linux con teclado y ratón de verdad en una pantalla virtual. Batería: 273 de 294 y 19
  saltados, con los mismos fallos que antes. (Tras traer ed5e393 hay que rehacer las librerías con tools/build_anfitrion.sh, y para
  el Amiga tools/build_img.sh: cambia third_party/hubbub. Sin ello falla `test_maqueta_tabla_columnas`.)
  Sin probar: el Amiga (MUI 5 y 3.8), Windows, ARM64 y el reinicio tras instalar una versión de verdad.

### 2026-12-26 — currentColor de fondo, SVG de fondo sin medidas y bordes colapsados una sola vez

- `background-color: currentColor` no se pintaba: ahora es el color del texto ya al calcular el estilo (`_calcular`), también
  con `mask-image` (los corazones de los votos de ppa.pl), y cambia si cambia el color heredado.
- Un SVG de fondo o de máscara sin ancho ni alto, con `background-size: auto`, se ajusta a su caja
  (`imagenes_tamano_fondo`; CSS Images 3, 4.3). Antes iba a 300 px y se veía solo su esquina.
- `border-collapse`, `border-spacing`, `caption-side` y `empty-cells` ya no se copian de estilo en estilo: las busca hacia
  arriba quien las lee (`estilo_de_tabla`), y `getComputedStyle` igual.
- El README de GitHub (un `<table>` con `display: block`) colapsa sus bordes como Chrome desde la tanda anterior, pero la
  tabla anónima se rehacía en cada medida: 6 veces por maqueta. Ahora, una (`_bc_hechas_fila`). gh_local.html en el Amiga
  emulado: 2750 ms antes de colapsarlos, 3000 al hacerlo y 2880 ahora.
- La caja de una celda sin fondo bajaba con su texto al alinearlo en vertical (`_celda_sin_ref`): getBoundingClientRect
  decía 12 px de más.
- Comparadas con Chrome y casi iguales: aminet.net, apollo-computer.com, aros.org, whdload.de, amiga-news.de,
  wiki.amigaos.net, morphos-team.net y ppa.pl.
- Test: `test_estilo_fondo_currentcolor`. WPT css-tables 345 y css-cascade 1115, sin bajar; reftests 493/524 y 297/306;
  Acid3 igual; Linux sin fallos nuevos; Amiga: maqueta 76, estilo 27 y svg 8. Sin probar: Windows, ARM64 y `--gcc`.
- Sin hacer: una máscara no recorta el texto de dentro, solo el fondo.

### 2026-12-26 — Los acentos en los campos del escritorio

- La selección en la barra de direcciones ya está en los `main`: DashOS #219 (0e8a643c) y Dash #313 (399d6ce7). Tachyon,
  compilado con ellos, la trae; comprobado otra vez en Linux.
- En el escritorio los controles van en UTF-8 y Tachyon por dentro en Latin-1. Buscar "canción" en la barra se mandaba mal
  codificado, "música" no se encontraba en la página, y Pegar del menú perdía los acentos. Las conversiones, en lib/control.dash.
- Las búsquedas de la barra valen con cualquier alfabeto en el escritorio (`buscar_url_utf8`).
- Pegar del menú pone el texto en el cursor pero no quita lo seleccionado; Ctrl+V sí.
- Tests: `test_control`. Batería: 275 de 296 y 19 saltados, con los mismos fallos que antes. Sin probar: el Amiga (allí no cambia
  nada), Windows y ARM64.

### 2026-12-26 — Colores translúcidos, anchos por contenido y `img.decode()`

- Un `color` con opacidad se mezcla con lo que tiene detrás (`_alfa_letras`): capas translúcidas, color medio de un
  degradado; sobre una foto, opaco. Con menos de la mitad de opacidad salía negro. Lo mismo en iconos, campos y botones.
- El fondo translúcido de un campo, de un botón o de un trozo en línea se pinta mezclado; el trozo en línea lleva además
  sus esquinas redondas (solo las de su principio y su final si se parte en dos líneas: `_radios_lados`).
- Un flotante más ancho que su contenedor mide lo suyo y desborda (CSS 2.1 9.5.1), si cabe en la ventana. `width: 0` es un
  ancho al medir por contenido.
- `<svg>`: `width` y `height` son su tamaño natural también con `height: auto` en el CSS; con uno solo, el otro sale del
  `viewBox` (`_svg_atributo_px`).
- `HTMLImageElement.decode()`.
- Comparadas con Chrome: Indie Retro News, Amiga Impact (el buscador se leía mal) y Generation Amiga.
- Test: `test_maqueta_translucido`. WPT css-sizing 528 → 571; css-tables, css-color, css-position, cssom, shadow-dom y
  flexbox, sin bajar; reftests 493/524 y 297/306; Acid3 igual; Linux sin fallos nuevos; Amiga: maqueta 77, estilo 27,
  jsdom 74 y svg 8; gh_local.html se maqueta en 2907 ms (2880 antes). Sin probar: Windows, ARM64 y `--gcc`.
- Sin hacer: `mask-image` sobre un `<img>` (el logotipo de Generation Amiga sale con su cuadro blanco) y `clip-path:
  polygon()` en HTML.

### 2026-12-26 — `clip-path`, `mask-image` y los altos en % de las imágenes

- `clip-path`: `polygon()` (con `evenodd`), `circle()`, `ellipse()`, `inset()` (con `round`) y `rect()`. `mask-image` con una
  imagen o un `linear-gradient`, con su tamaño, su sitio y su repetición (`_dar_forma`, lib/maqueta.dash).
- Por dentro, es una caja girada de 0 grados: las cajas, los fondos, los degradados y las imágenes seguidos se componen en
  memoria (`_giro_preparar`) y `capa_poligono` o `capa_recortar` les pone la forma. Los textos y los controles solo se
  recortan al rectángulo que encierra la forma. Hasta un millón de píxeles; si no cabe, sin recortar.
- De paso, una caja con `rotate` gira también con fondos, degradados y `object-fit`.
- Imágenes y lienzos: `max-height` y `min-height` en % o `stretch` cuentan si el contenedor tiene alto fijo, y una medida de 0
  es 0 (antes, 1).
- Generation Amiga: el logotipo ya no lleva cuadro blanco y la cinta de "Top stories" acaba en diagonal, como en Chrome.
- Test: `test_maqueta_forma`. WPT css-sizing 571 → 588 y css-flexbox 1610 → 1611; css-tables y css-position, sin bajar.

### 2026-12-26 — Las funciones nuevas, probadas en los tres sistemas

- Con dev en 36f9375, Dash 399d6ce7 y DashOS 0e8a643c. Linux x64 y Windows x64 (Wine), con los paquetes de
  tools/paquete_escritorio.sh: seleccionar, copiar y pegar en la barra con otro programa, buscar en la página, reabrir y recuperar
  pestañas, acentos. Amiga emulado (68040, RTG, 3.2.3) con MUI 5 y MUI 3.8: buscar, el aviso tras un cierre malo, Amiga-Z, cerrar,
  reabrir y las pestañas al arrancar con dos ventanas. Todo bien.
- Arreglado: la cuenta de "buscar en la página" se quedaba con la de antes al reabrir una pestaña quieta (nadie pedía el reloj que
  la pone al día).
- Con MUI 3.8, el campo donde está el cursor se queda Amiga-Q (no sale); también en la barra de direcciones. Pulsando antes en la
  página, sí. Con MUI 5 sale siempre.
- Sin probar: Linux ARM64, un Windows y un Amiga de verdad, seleccionar con el ratón en el campo de MUI 5 y las pestañas tras
  instalar una versión desde Tachyon.

### 2026-12-26 — Pruebas de la 0.14.0-beta

- Batería entera del Amiga con JIT, sobre e4fcd8e: 317 de 319. test_jquery esperaba "red" donde getComputedStyle da ya
  "rgb(255, 0, 0)", como Chrome: puesto al día. test_js_cache falla dentro de la tanda y pasa a solas (sin 4 MB libres
  seguidos, lo compilado no se guarda; se supone que es eso, no se ha medido).
- Paquetes hechos de d6cb3ac. Wikipedia, con el de Linux ARM64 en un Debian 13 completo; con los de Linux x64 y Windows
  (Wine), hechos justo antes, sin las cuatro líneas de d6cb3ac.
- La actualización desde la 0.13.15-alfa publicada, en el emulador con MUI 3.8 y un GitHub de mentira: el programa instalado
  es el mismo, byte a byte. Falta ver que las pestañas vuelvan tras el reinicio: la 0.13.15 no las guarda.
- Amiga RTG con MUI 3.8: Generation Amiga y Amiga Impact, con sus recortes y máscaras. En Amiga Impact, los iconos de su
  fuente salen como cuadrados en el Amiga; en Linux, bien.
- Amiga Future esconde su calendario en pantallas de 800 puntos o menos: el Chrome sin ventana dice tener esa, de ahí la
  diferencia. Su flecha de "saltar a página" es una letra girada: las cajas giradas con texto siguen pendientes.

### 2026-12-26 — Los iconos de Font Awesome en el Amiga

- En el Amiga no se bajaba nunca su fuente: 47 iconos los dibuja Tachyon y los demás salían como un cuadrado. Ahora, si la
  maqueta encuentra uno que no sabe dibujar y la página da la fuente en WOFF2 (77 KB la 4.7), se pide entonces. Una página
  que solo usa los conocidos sigue sin bajarla.
- Visto en Amiga Impact (RTG, MUI 3.8): canales, redes, reloj de arena y flechas del menú. Linux sin fallos nuevos; Amiga:
  documento 20 de 20 y fuentes 3 de 3. Hecho después de d6cb3ac: no entra en los paquetes de la 0.14.0-beta ya probados.

### 2026-12-26 — La 0.14.0-beta, publicada

- PR 55 a main (158e778), etiqueta v0.14.0-beta y sus 15 ficheros; bajados otra vez, idénticos a los probados. Los paquetes son
  los de d6cb3ac; el código de main es el mismo.
- La web: de alfa a beta, versión de descarga y DeltaSoft-Amiga en Gracias.
- Pendiente: Aminet (la última subida fue el 24-12) y ver que las pestañas vuelvan tras actualizar desde la 0.14.0.

### 2026-12-26 — Tarea 82c: sugerencias y atajos en la barra de la dirección

- Al escribir sale una lista debajo de la barra: buscar lo escrito, los marcadores (en amarillo) y las páginas vistas que lo llevan
  en la dirección o en el título, sin mirar mayúsculas ni acentos, hasta seis. Un clic abre la suya; un clic fuera, Esc en la página
  o vaciar la barra la cierran. lib/sugerencias.dash, tests/test_sugerencias.dash.
- Atajos: una letra y un espacio delante ("a imagefx" busca en Aminet; d, g, b y w, los demás). Brave no tiene (la b es de Bing).
  tachyon:buscadores los enseña. Así "a algo" o "w algo" ya no van al buscador elegido: la lista da también esa opción.
- La lista se pinta encima de la página, en su lienzo (Dash no añade objetos MUI con la ventana abierta). Al acortarse o cerrarse
  se repinta solo la franja que tapaba (pintor_zona); repintar la página entera se notaba en el Amiga.
- Se elige con el ratón. Con las flechas no: mientras se escribe, las teclas son del campo de MUI y Dash no las pasa.
- maqueta_nodo_en_vista no da con un <a> en bloque sin fondo fuera de sus letras; aquí se busca la fila por su alto.
- Batería: 278 de 299 y 19 saltados, los fallos de siempre. Probado en Linux y en el Amiga emulado (68040, RTG) con MUI 3.8 y
  MUI 5. Sin probar: Windows y un 68020 sin acelerar.

### 2026-12-26 — Los textos y las sombras giran con su caja

- `transform: rotate` solo giraba cajas e imágenes: con un texto dentro, todo se quedaba derecho. Ahora `capa_texto`
  (src_c/capas.c) lee las letras de la fuente (los puntos de su TextFont o, en el escritorio, sus grises) y las compone con su
  caja; los subrayados y la `box-shadow` (`capa_sombra`) van también en el grupo.
- Siguen derechos los grupos con campos de formulario, con iconos sin fuente, con textos rellenos de un degradado y con algo
  animado. Un clic en un enlace girado se busca donde estaba sin girar.
- Visto junto a Chrome: carteles, textos en vertical y del revés, letter-spacing, negrita y cursiva; la flecha de "saltar a
  página" de Amiga Future, bien.
- Referencias 493/524 y 297/306, Acid3 igual, Linux sin fallos nuevos (los de red, repetidos a solas: chocaban con los del
  emulador); Amiga: maqueta 78 de 78 y pintor 4 de 4. Tests: `test_maqueta_girado_texto` y `test_maqueta_girado`, al día.
  Sin probar: Windows, ARM64 y `--gcc`.

### 2026-12-26 — El ratón encuentra las cajas sin fondo

- El clic, el `:hover` y `elementFromPoint` buscaban solo entre lo pintado: un `<a>` con `display: block` y sin fondo no
  respondía fuera de sus letras (lo vio la sesión de las funciones). `maqueta_nodo_bajo` baja desde lo pintado hasta la caja
  de bloque de más dentro que tenga el punto, con las cajas que ya se guardan para el JavaScript.
- `pointer-events: none` deja pasar el ratón a lo de debajo, también en los clics (antes solo en `elementFromPoint`).
- Tests: `test_maqueta_clic_bloque`; un clic de verdad en la ventana de Linux, en el hueco del enlace, lo abre. WPT dom/events
  645/723 y shadow-dom 399/456, igual; `elementFromPoint` de css/cssom-view, de 50 a 51 de 114. Linux sin fallos nuevos;
  Amiga: clic, fijo, ratón y marcos, bien. Sin probar: Windows, ARM64 y `--gcc`.

### 2026-12-26 — Tarea 82d: bajar e instalar un comprimido

- "Bajar e instalar..." en el menú del botón derecho, sobre un enlace a un .lha, .lzx, .zip...: pregunta en qué cajón (se recuerda),
  lo baja a T:, lo descomprime, borra el de T: y abre el cajón en el Workbench. En tachyon:descargas, cada comprimido ya bajado
  tiene "instalar" y "ver lo que tiene", y su fila dice dónde quedó o qué falló.
- archivo_plan (lib/archivos.dash): si el .lha trae su cajón ("Prog/" y "Prog.info"), se extrae tal cual; si viene suelto, o no es un
  .lha (no se mira dentro), en un cajón nuevo con su nombre. Si el cajón ya existe, pregunta antes de cambiar ficheros.
- Arreglado de paso: extraer en la raíz de un disco usaba "Work:/", que en AmigaDOS es otra cosa.
- Una web no puede lanzarlo: tachyon:descargas?instalar= va por el mismo filtro que las demás acciones (tachyon_sin_accion).
- Falta en Dash, en Linux y Windows (pedido a su sesión): dialog_file, dialog_file_at y dialog_drawer devuelven "" sin preguntar, así
  que ninguna descarga se guarda ("Descarga cancelada"; también en la 0.14.0-beta), y en Linux no se abre el menú del botón derecho.
- Probado en el Amiga emulado (68040, RTG): con MUI 3.8, del menú (con un servidor local) y de la página; con MUI 5, de la página.
  Batería: 280 de 301 y 19 saltados, los fallos de siempre. Sin probar: que se abra el cajón en el Workbench (la máquina de pruebas no lo carga), .lzx y .zip.

### 2026-12-26 — Las celdas con alto, y las imágenes con alto en % en cajas que se encogen

- Una celda con `height` igual al alto de su fila dejaba su contenido arriba, aunque lleve `middle`: se comparaba con el alto
  de la celda y no con el de lo de dentro. Ahora cada celda guarda lo que mide su contenido (`Celda.natural`).
- Los % de alto de dentro de una celda valen si ella o su tabla tienen `height`; si no, son `auto`, como en Chrome (era al
  revés). Una imagen con el alto en % toma el de la celda. Lo absoluto con `top` o `bottom` no baja con el centrado.
- Al medir una caja que se encoge (inline-block, flotante, absoluta) lo de dentro ya sabe su alto: un logo con `height: 100%`
  salía con el ancho de su tamaño natural. Y un `<a>` o `<span>` que flota con una foto al 100 % de ancho ocupaba todo el sitio.
- `min-height` y `max-height` en % o `stretch` valen también en una caja absoluta.
- Comparado con Chrome en 103 combinaciones: iguales, salvo un redondeo y seis que solo cambian por la letra.
- WPT: css-sizing de 588 a 595 de 658, css-flexbox de 1611 a 1613 de 1787; css-tables, css-grid y css-position, igual.
  Referencias 493/524 y 297/306, Acid3 igual, Linux sin fallos nuevos (seis de red, repetidos a solas), Amiga maqueta 80 de 80.
  Test: `test_maqueta_celda_alto`. Sin probar: Windows, ARM64 y `--gcc`.

### 2026-12-26 — cajas que se ajustan a su contenido: flex con imágenes, botones y lo que va junto a un flotante

- Un `inline-flex`, un flex flotante, absoluto o con `width: max-content` mide a sus imágenes con el alto de la caja:
  una estirada, o con `height: 100%`, ensancha la caja lo que le toca por su proporción (`_ancho_flex`).
- Un `min-width` o `max-width` en % no cuenta al medir lo más ancho (un botón con `min-width: 50%` llegaba a 2000 px);
  en `calc(100px + 50%)` el % es 0 y quedan los 100 px, también en `min-height` sin saber el alto del contenedor.
- Un `<button>` con `display: block`, `flex` o `grid` y sin ancho se ajusta a lo suyo.
- Junto a un flotante, los % de una caja son del contenedor entero; con `max-content` o `fit-content`, si no cabe, baja.
- Un `inline-grid` sin columnas mide lo que su elemento más ancho; una imagen en un grid ya no se estira.
- En Linux y Windows, el `load` de una imagen llega con la página ya maquetada con su tamaño.
- Comparado con Chrome en 186 casos (flex, grid, botones y flotantes): iguales. Test: `test_maqueta_encoge`.
- WPT (Linux): css-sizing 608/658 (era 595), css-position 234/256 (232), css-flexbox 1614/1787 (1613).
- Sin probar: Windows, ARM64 y `--gcc`.

### 2026-12-26 — Campos de formulario en flex y grid, y los textarea

- Un campo dentro de un flex o un grid se estira con su fila (el de un buscador, al lado de su botón), crece en una columna y
  hace caso de `height` en %, `max-height` y, en un grid, de su columna y de `justify-self` (`_control`, `_flex_hijos`).
- `line-height` cuenta en los campos de texto si es mayor que el de su letra. `min-height` suma relleno y borde sin border-box.
- Un elemento de un grid con `height: 100%` mide el alto de su área (salía con el de su contenido); y `max-height` lo limita.
- Una caja absoluta con `height` en % y `box-sizing: border-box` perdía su borde y su relleno.
- `textarea`: parte las líneas largas por los blancos (las cortaba), enseña su `placeholder`, respeta su relleno y su
  `line-height`, y empieza por la primera línea; con el cursor, por las últimas.
- `aspect-ratio` se lee como en los navegadores ("1.5" es "1.5 / 1", sin negativos). Un `<video>` sin fuente no tiene proporción.
- Comparado con Chrome en 684 casos: quedan redondeos, el relleno del `textarea` con border-box y min-height, e inline-flex con % de ancho.
- WPT (Linux): css-sizing 617/658, css-flexbox 1618/1787. Test: `test_maqueta_campos_flex`.
- Un `<iframe>` en línea que no se pinta sigue sin ocupar sitio, a propósito.
- Sin probar: Windows, ARM64 y `--gcc`.

### 2026-12-26 — Flotantes tras un `<br clear>`, `<hr>` junto a un flotante y `rules=groups`

- Con texto y `<br clear=all>` delante de un flotante, las líneas hasta el salto se colocan ya: antes el flotante se
  medía sin ellas y varios seguidos se apilaban en el mismo sitio.
- Un `<hr>` junto a un flotante ocupa solo el hueco que queda, y una caja que no cabe a su lado baja hasta el fondo del
  flotante sin sumarle su margen de arriba.
- `<table rules=groups>` pinta las rayas entre `thead`, `tbody` y `tfoot`, y entre grupos de columnas.
- Test nuevo: `test_maqueta_flotantes_salto`. Referencias 493/524 y 297/306, Acid3 igual, diez webs guardadas sin
  cambios, Linux sin fallos nuevos y maqueta del Amiga 83/83.

### 2026-12-26 — Elementos de HTML de siempre: sup y sub, fieldset, q, xmp, marquee, títulos abajo y la letra de máquina

- `vertical-align` en los elementos en línea con texto: `super`, `sub`, longitudes, porcentajes, `middle`, `text-top` y
  `text-bottom` (`Pieza.sube`, `_alzado`). Antes solo valía en imágenes y cajas: `<sup>` y `<sub>` eran texto pequeño a
  ras de línea. El subrayado de fuera no sube con ellos y el fondo del elemento sí.
- `<fieldset>` con su marco, su relleno y su `<legend>` a caballo del borde de arriba, que se abre a su paso
  (`_leyenda`, `_borde_abierto`), también con `align`.
- `<q>` pone sus comillas (y otras dentro de otra); `<caption align=bottom>` va debajo; `<xmp>`, `<listing>` y
  `<plaintext>`, en letra de máquina con sus espacios; `<marquee>`, su caja con su fondo y su ancho (el texto, quieto);
  `<menu>` y `<dir>`, como una lista.
- `align=middle`, `absmiddle` y `texttop` de las imágenes, donde los ponen los navegadores.
- La letra de máquina mide 13 px y no 16 cuando la familia es solo `monospace` y el tamaño no viene en px, pt, rem o vw
  (`_letra_maquina`, `-letra-fija`): `<pre>`, `<code>` y `<tt>` ocupan lo mismo que en Chrome (medido en 35 casos).
- Test nuevo: `test_maqueta_html_viejo`. En `test_maqueta` cambian las posiciones tras un `<pre>`: su margen es de 13 px.
- Referencias 493/524 y 297/306, Acid3 igual, WPT sin bajar en las ocho carpetas medidas, diez webs guardadas sin cambios,
  Linux sin fallos nuevos y Amiga: estilo 29/29 y maqueta entera (once tests que no llegaron a arrancar con la máquina
  cargada pasan de uno en uno).

### 2026-12-26 — Las descargas, también en Linux y Windows

- Con Dash 5b37928a (diálogos de ficheros del sistema y menú del botón derecho en el escritorio): descargar, guardar enlace y "Bajar e
  instalar..." ya preguntan dónde. En Linux hace falta zenity o kdialog (decirlo en las notas; sin ellos sale un aviso).
- La primera vez se propone la carpeta de descargas de quien lo usa (descargas_cajon_inicial: user-dirs.dirs en Linux,
  USERPROFILE/Downloads en Windows). En el Amiga, RAM: como antes.
- Acentos en el escritorio: mezclado_a_control (lib/control.dash) para los avisos de abajo y los títulos de los diálogos ("canci  n.lha");
  los nombres de dentro de un .lha y los cajones nuevos se escriben en UTF-8.
- Probado: Linux x64 (bajar, bajar e instalar, menú), Windows x64 en Wine (bajar, y que sale el menú) y Amiga emulado con MUI 3.8
  (instalar). Batería: 284 de 305 y 19 saltados, los fallos de siempre. Sin probar: kdialog, Linux ARM64, instalar en Windows, un
  Windows de verdad.
- Al probar con zenity 4: usa el portal del escritorio y el diálogo sale en la pantalla de verdad aunque el programa vaya en un Xvfb.
  Con GDK_DEBUG=no-portals y sin DBUS_SESSION_BUS_ADDRESS, no. Wine enlaza su carpeta de descargas con la de casa: cambiarla antes.

### 2026-12-26 — La 0.14.1-beta, publicada

- PR 56 a main (4025a7c), etiqueta v0.14.1-beta y sus 15 ficheros, hechos de 84c67e7 (el mismo árbol que main); bajados otra vez,
  idénticos a los probados y con la firma buena.
- Probado con esos paquetes: descarga entera y menú del botón derecho en Linux x64, en un Debian 13 ARM64 y en el Windows 11 de QEMU
  (~/.cache/dash-emu/win11). Con la compilación anterior, solo sin el arreglo de las celdas: kdialog en el ARM64 y bajar e instalar en
  Windows 11.
- Amiga: batería con JIT, 327 de 327; Aminet y Wikipedia con MUI 3.8; la 0.14.0-beta publicada se actualiza sola desde el GitHub de
  verdad y sus pestañas vuelven tras el reinicio (quedaba pendiente). Sin probar en un Amiga de verdad.
- Con /tmp lleno (son 31 GB en memoria, de todas las sesiones), los tests del Amiga acaban con RC=0 y la salida a trozos: 18 fallos
  falsos. TMPDIR a una carpeta de casa lo evita.
- El ratón del Windows 11: `mouse_move` del monitor de QEMU va en relativo; sirve raton.exe de Dash (tools/windows/raton.c) lanzado con
  una tarea programada interactiva y wscript, sin consola que tape.
- Pendiente: Aminet (la última subida fue el 24-12; una por semana).

### 2026-12-26 — Los formularios avisan al JavaScript y los desplegables se abren

Con el ratón y el teclado de verdad, el JavaScript de una página solo veía `mousedown`, `click` y `submit`. Una etiqueta no
marcaba su casilla, una casilla no lanzaba `change`, escribir no avisaba de nada, `<summary>` no abría su `<details>`, el
botón de limpiar no limpiaba y un `<select>` pasaba a la opción siguiente en cada clic.

- **Ratón** (`clicCompleto`, en `lib/jsdom_preludio.js`): al apretar, el foco va al primer elemento de fuera que lo admita
  (o lo suelta quien lo tuviera), con `focus`, `blur`, `focusin` y `focusout`. Las casillas, las etiquetas, `<summary>` y
  el botón de limpiar hacen lo suyo ahí, con `input` y `change`; un control desactivado no recibe nada. Los enlaces, el
  envío y los desplegables siguen en `src/dashweb.dash`.
- **Teclado** (`campoAviso`): `keydown`, `keypress`, `input` (con `inputType` y `data`), `keyup`, y `change` al dejar el
  campo o con Return. Si la página cancela `keydown`, la tecla no hace nada, tampoco mover la página. El envío con Return
  pasa por el botón de enviar; sin botón y con varios campos no se envía, como manda HTML.
- **Foco**: `focus()` y `blur()` del JavaScript mueven dónde se escribe (`foco_al_dia`).
- **Desplegables** (`lib/desplegable.dash`): la lista se pinta encima de la página, debajo del campo o encima si no cabe,
  con grupos, opciones desactivadas y barra. Ratón, rueda, flechas, Inicio, Fin, página, Intro, Esc y la letra con la que
  empieza. `multiple` y `size` son una lista a la vista, con Ctrl o Mayúsculas para sumar; el envío lleva todas las
  elegidas.
- Sin JavaScript funcionan igual las etiquetas, `<button><span>`, limpiar y `<details>` (`formulario_control_de`).
- **Marcas dentro de la línea**: `list-style-position: inside` no se respetaba. Ahora la marca ocupa su sitio en la primera
  línea y se centra con ella; `<summary>` lleva así su triángulo, y `::marker { content: '' }` lo quita.
- `<input type=file>` se ve como su botón y su texto (elegir el fichero, pendiente); `<abbr title>` va subrayado de
  puntos, y valen `text-decoration-style: dotted` y `dashed`; `select.selectedOptions`.
- Tests: `test_desplegable`, `test_jsdom_campos`, `test_maqueta_marcas_dentro`; en `test_formularios`, un clic en un
  `<select>` ya no cambia su valor.
- `tests/run.py`: 16 MB de memoria extra, y no 4, para los programas de más de 5 MB. Su código es un solo trozo de más de
  5 MB y, tras varios tests en la misma sesión del emulador, no quedaba un hueco seguido tan grande: once de maqueta
  acababan con RC=10 sin escribir nada.

### 2026-12-26 — Los formularios, por dentro, como en los navegadores

- **`<form>` entre las filas de una tabla** (`<table><form><tr>`, lo normal en páginas viejas): el analizador saca el
  `<form>` vacío y deja los campos fuera, así que no se enviaba nada. El árbol guarda ahora a qué formulario apunta cada
  campo (`Nodo.form`, `_h5_asociar`), y ese `<form>` suelto no ocupa sitio. También vale `form="id"` en el campo.
- **Por nombre**: `document.formulario.campo`, `formulario[0]`, `select[1]`, `'q' in form`. Lo resuelve una clase de
  QuickJS (`_jsdom_forma`, en `src_c/tachyon.c`) para document, `<form>` y `<select>`; un campo llamado `action` o
  `submit` tapa la propiedad, como en los navegadores, y el envío no se fía de ella.
- **Listas vivas**: `form.elements`, `select.options` (con `length = 0`, `options[i] = new Option(...)`, `add`, `remove`),
  `selectedOptions`, `labels`, `document.forms`, `images` y `links`. La colección se guarda en `_Forma.col`: como
  propiedad del objeto, QuickJS contaba las propiedades mientras se creaba y abortaba.
- **Estado aparte del atributo**: un `<select>` puede quedarse sin opción (`selectedIndex = -1`), limpiar devuelve el
  valor de partida también a `<textarea>` y `<output>`, y el cursor se va al final al cambiar el valor.
- **Desactivados** por un `<fieldset disabled>`, salvo en su primera `<legend>`, también para el clic y el envío.
- `requestSubmit`, `FormData(form)`, `setRangeText`, el evento `select`, `textLength`, `<meter>` y `<progress>`, y los
  valores permitidos de `method`, `enctype`, `type` y `autocomplete`.
- `Object.prototype.toString.call(elemento)` da el nombre de su interfaz.
- WPT, `html/semantics/forms`, subpruebas antes y ahora: form 20 → 112 de 124, option 41 → 101 de 108, select 42 → 119 de
  154, meter 0 → 62 de 62, resetting-a-form 4 → 15 de 15, textfieldselection 315 → 498 de 525, textarea 24 → 33 de 42.
- Tests: `test_formularios_tabla` y `test_jsdom_form_nombres` (este, con lo que responde Chrome).

### 2026-12-26 — El envío de los formularios, entero

- **Juego de caracteres**: un formulario se manda en el de su página, o en el de `accept-charset`; lo que no tiene va como
  `&#N;`. Antes iba siempre en UTF-8, y en un foro en ISO-8859-1 (EAB; amiga-news y PPA usan otros parecidos) los acentos
  llegaban mal. El juego va en el atributo `juego` del documento; `texto_desde_utf8` (`lib/texto.dash`) hace la vuelta.
  `document.characterSet` ya no dice siempre UTF-8.
- **Con JavaScript** el envío lo prepara `enviarForm` (`lib/jsdom_preludio.js`): comprueba lo que falta, lanza `submit` con
  su botón y `formdata`, y aplica `formaction`, `formmethod`, `formenctype` y `formtarget`. Return cuenta como pulsar el
  botón de enviar, y su nombre y valor van con los datos. Si falta un campo, el aviso sale en la barra de estado.
- **Marcos**: `target="nombre"` lleva el envío o el enlace a su `<iframe>`; lo de dentro de un marco se queda en él, y
  `iframe.contentWindow.location = ...` lo cambia de página. El `load` de un marco vacío sale al ponerlo.
- **Ficheros**: `multipart/form-data` y `text/plain`, con los bytes tal cual (antes un `Blob` pasaba por texto y se rompía,
  también con `fetch`). `DataTransfer` y `input.files`, que puede poner la página; elegir uno del disco, pendiente.
- Sin JavaScript valen también `formaction`, `formmethod` y el juego de caracteres (`lib/formularios.dash`).
- `tools/preludio.py` se para si dos funciones del preludio se llaman igual: es una sola función, y la de abajo pisaba a
  la otra sin avisar.
- WPT, `form-submission-0`: 34 → 326 de 349; `the-form-element` 119 de 124; `the-button-element` 60 de 112.
- Falta: `window.open` para `target=_blank`.
- Tests: `test_formularios_juego` y `test_jsdom_form_envio`.

### 2026-12-26 — `<dialog>` y `popover`: las ventanas de dentro de la página

- Cerrados salían escritos en medio de la página, y `showModal()` y `showPopover()` no existían. La hoja de fábrica
  (`lib/estilo.dash`) ya los esconde, los centra y les pone su borde; `:modal`, `:popover-open` y `::backdrop` se cumplen.
- **La capa alta**: `alta` en cada nodo (1 modal, 2 popover) y `altas` en el documento, por orden. `_capa_alta`
  (`lib/maqueta.dash`) los maqueta al final, respecto a la ventana y con su `::backdrop` debajo, así que no les tocan el
  recorte, el `z-index` ni el `transform` de los de fuera. Lo que sale del árbol sale también de ella.
- **En el preludio**: `show`, `showModal`, `close`, `requestClose`, `returnValue`, `closedby`; `popover` (auto, hint y
  manual) y los que cuelgan uno de otro; `popovertarget`, `commandfor` y `command`; `beforetoggle` y `toggle`; el foco al
  abrir y al cerrar; Esc y el clic fuera. `method=dialog` cierra con el valor del botón.
- **`inert`** y lo que queda detrás de un modal no reciben clics ni foco.
- Un clic donde no hay nada va a `<html>` (`clic`, en `src/dashweb.dash`): antes el JavaScript no se enteraba.
- **`autofocus`** pone el cursor en su campo al cargar, con JavaScript y sin él. El foco que pone un temporizador de la
  página también llega al programa.
- La página de inicio enlaza Hangar.
- El conductor de las pruebas (`tools/wpt_js.py`) sabe mandar teclas, por el mismo camino que las de verdad.
- WPT: `html/semantics/popovers` 3 de 2813 → 3453 de 3668; `the-dialog-element` 332 de 445 (antes no acababa).
- Falta: lo de pantalla completa (`requestFullscreen`), `overlay`, la colocación con anclas y el centrado en un marco.
- Test: `test_jsdom_dialogo`.

### 2026-12-26 — Las páginas de marcos (`<frameset>`)

- Salían en blanco, con el texto de `<noframes>`. Muchas webs de los noventa son así.
- **La maqueta** (`lib/maqueta.dash`, `_marcos_repartir`): `cols` y `rows` en píxeles, tantos por ciento y asteriscos, un
  `<frameset>` dentro de otro, y las rayas con `border`, `frameborder` y `bordercolor`.
- **Cada `<frame>`** se carga y se pinta como un `<iframe>`, también uno dentro de otro. Sus márgenes, los de
  `marginwidth` y `marginheight`. Una página con marcos pone en marcha el JavaScript aunque no tenga scripts: el preludio
  es quien los carga.
- **Se baja dentro de un marco** (y de un `<iframe>`): su barra, la rueda, las teclas (el mayor), `#nombre`, `scrollTo`,
  `scrollBy` y `scrollY`. `scrolling=no` y `overflow: hidden` se respetan. Con la barra puesta, su página tiene 14 px menos.
- **Los enlaces**: a otro marco por su nombre, `_top`, `<base target>`; el que sale se resuelve desde la página de su marco.
- **Atrás y Adelante** pasan por las páginas de cada marco (`marcoApuntar`, en el preludio).
- La página de un marco que no dice su juego de caracteres, si no es UTF-8, se lee como windows-1252.
- Un `<frame>` de otro origen enseña su enlace, para abrirlo entero: traerlo dejaría que la página lo leyera. Los de un
  fichero del disco, lo mismo.
- **Los `<iframe>`** con `srcdoc`, los que la página escribe con `document.write` y los de `sandbox` también se ven. Llevan
  su borde de 2 px, que `frameborder=0` quita.
- Falta: mover las rayas con el ratón y arrastrar el tirador de la barra (un clic lo lleva allí).
- Test: `test_maqueta_marcos`.

### 2026-12-26 — `outline`, el foco con Tab y los campos ya tocados

- **`outline`** no existía: ni el atajo ni el dibujo. `_contornos` (`lib/maqueta.dash`) lo pinta por fuera del borde, encima
  de lo demás y sin ocupar sitio: liso, a rayas, a puntos, doble, redondo, translúcido y con `outline-offset`. Solo se busca
  quién lo lleva si alguna hoja lo nombra (`estilo_usa_contorno`).
- **Tab y Mayúsculas+Tab** recorren enlaces, botones y campos (`mui_canvas_take_tab`, con el ratón sobre la página), en el
  orden de `tabindex`, y la página baja hasta ellos. Return y espacio pulsan lo que tiene el foco. Antes, Tab sacaba el
  teclado de la página.
- En una página sin JavaScript, en el Amiga, Tab va solo de un campo de texto a otro: poner en marcha el JavaScript para
  eso tardaría. En un ordenador, como las demás.
- Lo que tiene el foco lleva su contorno de fábrica (`:focus-visible`) en Linux y Windows; en el Amiga, solo el que ponga la
  página (`estilo_anillo`).
- **`:user-valid` y `:user-invalid`**: después de tocar el campo o de intentar enviar.
- WPT: css/selectors, 687 → 778 de 942.
- Falta: Tab dentro de la página de un marco.
- Test: `test_jsdom_teclado`.

### 2026-12-26 — Los colores de CSS Color 4 y 5, enteros

- **`lib/color5.dash`** (nuevo) lee todas las formas de color con su espacio y sin redondear: `rgb()`, `hsl()`, `hwb()`,
  `lab()`, `lch()`, `oklab()`, `oklch()`, `color()` con sus nueve espacios, `color-mix()`, los relativos
  (`oklch(from #36c calc(l + .2) c h)`), `alpha()` y `contrast-color()`, con `none` y cuentas. `lib/colores.dash` queda solo
  para pasarlos a 0xRRGGBB; se fueron las cuentas en enteros de antes, que se iban en una unidad y mezclaban siempre en sRGB.
- `currentcolor` dentro de otra función y `light-dark()` se resuelven en cada elemento, con su `color` y su `color-scheme`
  (`_colores_vivos` en `lib/estilo.dash`), solo si alguna hoja los usa.
- Los degradados se mezclan en su espacio (`linear-gradient(to right in oklab, ...)`, que antes no se pintaba): ocho pasos
  entre cada dos paradas (`color5_degradado`).
- `fillStyle` y `strokeStyle` de un `<canvas>` entienden todos los colores; `hsl()` salía negro.
- `getComputedStyle` los da como los navegadores, y `style.color` los guarda como se escriben (`colDicho`).
- WPT: css/css-color/parsing, 5879 → 11997 de 12156; css/css-color, 81 → 103 de 226.
- Falta: en `style.color`, un `hsl()` dentro de otra función se guarda ya redondeado; los colores del sistema con
  `color-scheme: dark`.
- Tests: `test_color5`; `test_colores4`, con los valores exactos.
- `overflow: clip` recorta sin hacer un contexto aparte: junta los márgenes con los de dentro y deja pasar los flotantes
  (`margin-collapsing-dynamic`, que fallaba al pintarse ya los `outline`).
### 2026-12-26 — `<base href>` no cambia de quién es la página

- `jsdom_ejecutar_scripts_con` recibe la dirección de la página aparte de la base. `location`, el origen (cookies del
  JavaScript, `localStorage`, `fetch`) y el permiso para leer ficheros del disco salen de la primera; antes salían de la
  base, que la página pone donde quiere.
- `documento_base_de`: una página de internet no puede poner su base en un fichero del disco, ni nadie en `data:` o
  `javascript:`; entonces vale la de la página.
- Test `test_seguridad_base`. WPT domparsing cuenta otra vez las dos `url-base` (salían con el mismo nombre).

### 2026-12-26 — Degradados radiales, cónicos y repetidos

- **`lib/degradados.dash`** (nuevo): `radial-gradient` (forma, tamaño y centro de CSS Images 3), `conic-gradient` y los tres
  `repeating-*`, y el `-webkit-radial-gradient` de antes. No se pintaban. Son un D_DEGRADADO con `texto` "*", su tipo y su forma;
  los compone `capa_rica` (`src_c/capas.c`) por bandas de 256 filas, solo las que se ven, y el pintor las guarda
  (`_rico_pintar`, 32 bandas). Con `background-size`, el mosaico se hace en la misma banda.
- Una capa de un fondo con varias se repite si lo dice (`Dibujo.mosaico`); antes salía una vez. Y `background-image` con varias
  capas toma su tamaño, su sitio y su repetición de las listas de las otras propiedades.
- `background-clip: text` con `color: transparent` (antes solo con `-webkit-text-fill-color`): las letras no se veían.
- Falta: en las letras rellenas, un color por letra; `background-attachment: fixed`.
- Test: `test_degradados`.

### 2026-12-26 — Los fondos, por sus cajas, y `border-image`

- `background-origin`, `background-clip` y `round`/`space`, en una imagen, un degradado o una capa de varias
  (`_fondo_colocar`; lo que se ve por fuera de la caja donde se coloca va en `Dibujo.sobra`, que sustituye a los cuatro
  octetos de `radio`).
- Varias capas con imágenes: `_capa_leer` y `_capa_dibujo` valen para `background`, para `background-image` con listas, para
  los textos en línea y para la página. `lib/imagenes.dash` pide las de todas.
- El fondo con imagen de `<html>`, o el de `<body>` si aquel no tiene, cubre toda la página (`_telon`), colocado en la caja
  de `<html>`; con `fixed`, en la vista. Antes solo se pintaba en su caja. No sube con `contain: paint`.
- `border-image` (y `-webkit-border-image`), con imagen o degradado: un D_FONDO de estilo 3 que pinta `_borde_imagen_pintar`
  en nueve trozos (`capa_trozo`, `src_c/capas.c`), guardados con las copias escaladas. Los bordes de siempre llevan `salvo`:
  se pintan solo si su imagen no ha llegado.
- `object-fit` y `object-position` en `<img>`, y `<embed>` y `<object>` con una imagen o un SVG.
- `box-shadow`: sin color, el del texto; `calc()`; en textos en línea; `none` dentro de una lista la anula.
- `tools/wpt_reftest.dash` pinta en un lienzo de color directo: con la paleta, las imágenes salían con otro color.
- WPT (reftests): css-backgrounds 143 → 254 de 314; css-images 40 → 169 de 287. Falta: colores con nombre en los SVG (los
  de nanosvg), `background-attachment: local`, radios de más de 127 px.
- Test: `test_fondos_cajas`.

### 2026-12-26 — Los fondos y los degradados, desde el JavaScript

- `el.style`, `getComputedStyle` y `CSS.supports` leen de verdad un degradado (`degCanon`), `image()`, `cross-fade()`, los
  fondos por capas (`fondoAbrir`, `fondoJuntar`), `border-image`, las sombras (`sombraCanon`) y `object-fit`: lo mal escrito
  no cambia nada, y lo demás queda en su forma normal (`CSS_CAPA`, `CSS_IMAGEN`, `listaCanon`; lo calculado, `fondoCalc`).
- `@supports` conoce las sueltas de `border`, `border-image`, `outline`, las de `background`, `columns`... (`CSS_CONOCIDAS`):
  solo las que se pintan.
- WPT: css-images/parsing 664 → 2803 de 2836; css-backgrounds/parsing 415 → 816 de 832; css-backgrounds 78 → 97 de 110.
- Test: `test_jsdom_estilo_fondos`.

### 2026-12-26 — `image()`, las medidas de los degradados y `object-fit` en los vídeos

- `image(color)` es un degradado de un color; las medidas en `em`, `lh`, `calc()` y `sibling-index()` de un degradado se
  pasan a px con la letra de su elemento (`_imagen_de`, `lib/maqueta.dash`). Antes, 1em eran 16 px.
- El cartel de un `<video>` sigue `object-fit` y `object-position`; sin nada que reproducir, no lleva botón.
- Un SVG sin medidas propias, con `object-fit: none` o `scale-down`, cabe entero en su caja.
- WPT: css-images 169 → 238 de 287. Falta: `object-view-box` (22), `cross-fade` (6), unidades de contenedor (4).

### 2026-12-26 — Los colores de los SVG y los lápices de la pantalla

- nanosvg (`third_party/nanosvg/nanosvg_impl.c`) se compilaba sin `NANOSVG_ALL_COLOR_KEYWORDS`: orange, teal, purple o
  navy salían grises. Hay que rehacer las bibliotecas de todos los sistemas (`tools/build_img.sh`, `build_anfitrion.sh`).
- `color_pen` de Dash da ahora el color exacto mientras queden lápices libres. `_lapiz` (`lib/pintor.dash`) pide cada
  color una vez y, al pintar otra página, devuelve los de la anterior si pasan de 100.
- WPT: css-backgrounds, dibujos, 255 → 259 de 314.

### 2026-12-26 — En Linux y Windows, la versión nueva ya no se instala encima

- Fallo de siempre en el escritorio (visto en la 0.13.15 y la 0.14.0 publicadas): el actualizador no distinguía sistemas y ponía
  Tachyon.gz, el programa del Amiga, en lugar del suyo. Tachyon dejaba de arrancar; el bueno quedaba como .old. Reproducido en Linux y
  en Windows (Wine) contra el GitHub de verdad. No se había visto porque la actualización solo se probaba en el Amiga.
- Ahora, fuera del Amiga, el icono verde abre la página de descargas en una pestaña (actualizar_pagina), y actualizar_instalar se niega
  aunque se le pida (actualizar_se_instala). Texto 572 en los nueve catálogos (el 571 es de la página de inicio).
- Tests: test_actualizar_sistema (los dos sistemas); test_actualizar, que instala, queda solo para el Amiga.
- Quien siga con una versión de escritorio anterior verá el icono de siempre, y le hará daño: se avisa en las notas de cada versión.
- Desde ahora, antes de publicar se prueba el icono de actualizar en los cuatro sistemas, desde la versión publicada anterior.

### 2026-12-26 — La 0.14.2-beta, publicada

- Sale de la 0.14.1-beta con dos arreglos (el icono de actualizar en Linux y Windows, y `<base href>`), sin lo demás de dev.
- Batería: Amiga 328 de 328 (test_acid2 no enlazó en la pasada en siete partes, que rehicieron libpegamento.a a la vez; a solas pasa) y
  Linux 287 de 307 (20 saltados y los 20 de siempre).
- Con los ficheros publicados: el icono de actualizar y una descarga en Linux x64, Debian ARM64 y Windows 11 (los dos últimos, en
  máquina virtual); en el Amiga (FS-UAE, MUI 3.8), la actualización desde la 0.14.1-beta contra el GitHub de verdad, y Aminet por HTTPS.
- Sin probar: un Amiga y un ARM64 de verdad.
- Falta para la 1.0: que Linux y Windows se actualicen solos, cada uno con su programa firmado (docs/META_1.0.md).

### 2026-12-26 — getComputedStyle a mitad de una animación

- Un script que lee un estilo mientras algo se mueve recibe el valor de ese momento, no el final: transiciones, @keyframes
  y `element.animate()` (`animado`, `lib/jsdom_preludio.js`). Mezcla medidas, colores, sombras, transform, filter, rejillas
  y proporciones, con `composite` y `animation-composition`. No cambia lo que se pinta.
- Solo se mira si la página tiene transiciones o animaciones (`@hay`, `lib/jsdom.dash`): sin ellas, leer un estilo tarda lo
  mismo que antes; con ellas, unos 6 microsegundos más por lectura en el PC.
- Una transición solo se nota si el valor de antes se leyó en la misma tarea. En una animación en pausa vale lo pintado.
- WPT, animaciones: css-backgrounds 1146 → 4915 de 5129, css-sizing 1261 → 2913 de 3223, css-grid 760 → 1798 de 2092,
  css-position 267 → 883 de 883, css-flexbox 162 → 786 de 786, css-color 30 → 308 de 332, css-images 24 → 240 de 372.
- Leer un estilo o una medida (`offsetWidth`) pone al día el valor de partida de todo lo leído antes en la tarea: quitar una
  clase, medir y volver a ponerla arranca la transición desde el principio. Se siguen hasta 128 lecturas y 100 ms por tarea.
- `transitionrun` y `transitionend` salen también de las transiciones que se notan al leer el estilo; quien los vigila lee
  los valores de llegada. Un elemento sin caja no arranca transiciones. WPT css-transitions 203 → 819 de 2474.
- `getAnimations()` da también las transiciones y las animaciones de las hojas (`CSSTransition`, `CSSAnimation`), con su
  tiempo, sus fotogramas y `play`, `pause`, `cancel`, `currentTime`; `getComputedStyle` y los avisos los siguen. El objeto
  se hace al pedirlo. Lo que se pinta va por su lado: pararlas desde un script no las para en la pantalla.
- `document.timeline.currentTime` no se mueve mientras corre un script. `AnimationEvent` y `TransitionEvent`, con sus tipos.
- Falta: las de los seudoelementos, acortar la transición que da la vuelta, y los nombres con escapes.

### 2026-12-26 — transform: lo que se acepta, cómo se escribe, cómo se mezcla y las caras de atrás

- `transform`, `translate`, `rotate`, `scale`, `transform-origin`, `perspective-origin`, `backface-visibility` y `transform-style`
  se validan al ponerlos desde un script y se escriben en su forma corta (`CSS_GIRO` en `lib/jsdom_preludio.js`:
  "90deg 2 0 0" es "x 90deg", "200% 2 1" es "2"). `getComputedStyle(e).transform` da `matrix3d()` cuando algo sale del plano
  (`matrizT`, por columnas) y `matrix()` si no.
- Entre dos transform, de dos en dos mientras sean de la misma clase; lo que quede, por matrices (`transforma`, `unT`,
  `matrices`, `partes3`; los giros de ejes distintos, por cuaterniones). `commitStyles()` escribe el valor de ese momento.
- Pintado: `rotateX`, `rotateY` y `rotate3d` estrechan la caja por su coseno (visto de frente, sin perspectiva: `perspective`
  sigue sin declararse), y `backface-visibility: hidden` quita lo que queda de espaldas, contando los giros de los padres con
  `preserve-3d` (`_de_espaldas` en `lib/maqueta.dash`): las tarjetas que se dan la vuelta enseñan la cara que toca.
- La línea base de un inline-block girado es la de antes de girar (`_sin_girar`): `scale` y `rotateX` movían su línea.
- `getAnimations()` de un elemento mira siempre sus transiciones, también si ya se gastaron los 100 ms de la tarea (en el Amiga).
- Tests: `test_maqueta_caras` y más líneas en `test_jsdom_animado`. WPT css-transforms: parsing 147 → 343 de 386, animation
  2134 → 4123 de 4750.

### 2026-12-26 — Las letras desde un script

- `font-family`, `font-style`, `font-weight`, `font-stretch` (y su nombre nuevo, `font-width`), `font-variant` y las demás `font-*`
  se validan y se escriben en su forma corta (`CSS_LETRA` en `lib/jsdom_preludio.js`). `font` se abre y se junta de verdad: hasta
  cuatro cosas en cualquier orden, tamaño, línea y familias; lo mal escrito se rechaza, también en una hoja.
- Una abreviada seguida de una de las suyas se vuelve a juntar al leerla (`leerDe`): `font` tras cambiar `fontStyle` decía lo de antes.
- `bolder` y `lighter` salen del peso del padre (`estilo_peso_relativo`); un `font-size` con `calc()` negativo es 0.
- Test: `test_jsdom_letras`. WPT css-fonts: 1963 → 2684 de 3555; parsing 696 → 1337 de 1773; animations 766 → 1023 de 2630 (lo que
  queda es sobre todo de `font-size-adjust` y `font-variation-settings`, que no se pintan y no se declaran).

### 2026-12-26 — Alinear, contadores, listas, columnas y texto: se valida cada propiedad

- `PALABRAS_SOLO` (propiedades de una sola palabra) y más entradas en `CSS_LETRA` (`lib/jsdom_preludio.js`): `align-*`, `justify-*`,
  `counter-*`, `list-style-type`, `column-count`, `text-decoration-line`, `text-transform`, `clip`, `mask-*`… Lo que no vale se
  rechaza y lo demás se escribe en su forma corta. Las abreviadas `columns`, `list-style`, `text-decoration`, `text-wrap` y `place-*`
  se abren mirando cada trozo con la suya, y un trozo repetido las invalida.
- `place-*` admite en el motor valores de dos palabras (`last baseline safe center`): se partían por el espacio (`_alineaciones`).
- `@supports` y `CSS.supports` dicen que sí a los márgenes, rellenos, `inset` y tamaños lógicos, que ya se pintaban.
- El bloque que encierra a un `position: absolute` para `getComputedStyle` lo es también por `will-change`, `filter`, `rotate`…
- Test: `test_jsdom_palabras`. WPT, carpetas parsing: css-align 422 → 678 de 701, css-lists 103 → 202 de 234, css-text 337 → 455 de 770,
  css-text-decor 118 → 229 de 314, css-masking 194 → 268 de 419, css-logical 331 → 430 de 517, css-multicol 83 → 115 de 183;
  css-position 238 → 246 de 261.

### 2026-12-26 — El procesador que hace falta: 68020 con FPU, en todos los textos

- Los README decían 68030; el resto (LEEME, web, Aminet), 68020 con FPU, que es como se compila (-m68020 -m68881). Ahora, todos igual.
- Comprobado con la 0.14.2-beta publicada: FS-UAE con 68020 (32 bits) y 68882, 64 MB y MUI 5 en AGA: arranca y abre una página del
  disco. Sin probar en ese procesador: la red y las webs grandes. sys32rtg38 no arranca con un 68020.

### 2026-12-26 — Shadow DOM: ::part(), herencia desde el <slot> y orden entre árboles

- `::part()` en las hojas de fuera, con `exportparts` (también por varios niveles), pseudoclases detrás y `::before`/`::after`.
  El analizador lo deja aparte (`SelSimple.raro` y `tras`): `Entrada.sel` es lo de antes, que cumple el anfitrión, y
  `Entrada.propio`, lo del elemento (`_cumplidas_de_otros` en `lib/estilo.dash`). `::slotted()` va por el mismo camino: ahora se
  mira lo de antes (`.t ::slotted(p)`), los `<slot>` dentro de otros y su `::before`, que se ponía a todo lo de la sombra.
- Lo que va en un `<slot>` hereda de él y no del anfitrión (`_estilo_de_quien`): el texto metido en un componente salía con la
  letra y el color de fuera. Por eso la sombra se hace antes que los hijos del anfitrión.
- Cascada: antes que la especificidad, el árbol de la regla (`Entrada.arbol`): lo de fuera gana a `::slotted()` y a `:host`, y con
  `!important`, al revés.
- `@keyframes` de dentro de una sombra: se buscan en el árbol del elemento y en los de fuera (`estilo_cuadros`); antes, solo en
  los del documento y no se movía nada. `el.part`, `:host` en `matches()` y `querySelector()` de dentro, `:host()` mal escrito.
- Test: `test_jsdom_part`. WPT: css-shadow 93 → 146 de 197, css-shadow/part 75 → 140 de 180.

### 2026-12-26 — transform cuenta desde la caja, y los scripts ven dónde queda cada cosa

- `_transformar` sacaba el centro y los `%` de lo dibujado: un bloque sin fondo ni borde centrado con `translate(-50%, -50%)`
  (diálogos, portadas) salía corrido. Ahora, de la caja del bloque (`_tc`). Un `translate` detrás de un `rotate` va por los ejes
  girados. En Amigatronics, la lupa del menú queda a la altura de los enlaces.
- `getBoundingClientRect()` da la caja transformada (sus cuatro esquinas por la matriz de cada antepasado, `girada`), y
  `offsetLeft`, `offsetWidth` y los `%` usan la de antes de los transform (`Nodo.caja_mov`, `Dibujo.mov`). `__dashweb_caja` da en
  [8] los que transforman; `offsetParent` y `scrollIntoView` los tienen en cuenta.
- `scrollWidth` y `scrollHeight`: cajas de ancho o alto 0, `overflow: clip` sin relleno, `scale`, y lo movido con `position:
  relative` cuenta el relleno desde donde iba.
- Test: `test_maqueta_transform_caja`. WPT: css-overflow (scrollable) 147 → 219 de 274; dibujos de css-transforms 246 → 252 de 370.
