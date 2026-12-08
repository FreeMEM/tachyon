# Tachyon 1.0: qué hace falta

Meta propuesta el 2026-12-08 y aceptada por el usuario: **Tachyon vale para el día a día en un Amiga**. Es decir,
alguien puede usarlo una semana sin echar mano de otro ordenador para sus webs de siempre. Esa es la razón para
quitarle la etiqueta de alfa.

La 1.0 sale cuando se cumplen las cuatro condiciones. Cada versión hasta entonces va tachando cosas de aquí.

## 1. Las webs de siempre

Cada web de la lista tiene que verse parecida a Chrome (`tools/comparar_chrome.py`) y dejar hacer lo básico: leer,
buscar, entrar con usuario y escribir, según lo que tenga la web. Webs del mundo Amiga (lo pidió el usuario, 2026-12-08):
salen de las direcciones más compartidas en once grupos de Amiga de Telegram (unos 14.000 mensajes, contadas por
dominio el 2026-12-08). Fuera quedan twitch.tv (directos: no es realista en un Amiga) y las redes sociales.

| Web | Qué tiene que funcionar | Amiga | Linux |
|-----|-------------------------|-------|-------|
| youtube.com | buscar y ver un vídeo con sonido a tamaño de la columna (lo más compartido con mucho) | | portada bien; vídeo a tamaño de la columna, con sonido (0.13.5) |
| github.com | un repositorio, su README, sus releases y una issue | | en la rama modulos (2026-12-08): el repositorio con la fila del último commit y las fechas de cada fichero ("3 days ago"), las releases con su barra lateral y una issue salen como en Chrome; necesitó módulos de JavaScript, Intl, display: contents y flow-root. Falta la barra "/" entre usuario y repositorio |
| aminet.net | buscar y bajar un fichero | | portada bien |
| hangar.freemem.space | ver y bajar un paquete | | portada bien |
| amigaworld.net | leer y escribir en el foro | | portada bien |
| amigans.net | leer y escribir en el foro | | portada bien |
| English Amiga Board (eab.abime.net) | leer y escribir en el foro | | pasa la comprobación anti-robots de Anubis y la portada y las secciones salen bien (prueba del 2026-12-08; Chrome sin ventana no pasa). Falta escribir un mensaje |
| arosworld.org | leer y escribir en el foro | | portada bien |
| os4depot.net y arosarchives.os4depot.net | buscar y bajar un fichero | | portada bien |
| getcoffin.net | leer y bajar | | portada bien; el fondo es un efecto de demo al azar en cada carga (canvas), no se puede comparar con una captura |
| retromagazine.net | leer un número | | portada bien desde b17406a (antes el menú se desordenaba) |
| itch.io | ver un juego y bajarlo | | portada bien desde 7a7a5b2: rejilla de tres columnas como en Chrome |
| apollo-core.com | leer y el foro | | sin probar: rechaza la conexión desde este PC (también con curl) |
| Amigatronics (amigatronics.com) | leer | | falta el logo de la cabecera: desaparece cuando un script de la página mueve la barra de noticias; en pruebas pequeñas no pasa |
| morph.zone y morphos-storage.net | leer, buscar y bajar | | portada bien desde 582387b (antes salía sin maquetar); el foro, desde bc952cb (el título de cada foro tapaba su descripción) |
| gamesthatwerent.com | leer | | portada bien |
| pouet.net | buscar una demo y bajarla | | portada bien desde c0f89b5 (antes faltaban dos columnas); la de la derecha se sale unos píxeles. La ficha de una demo, con sus iconos desde 7a7a5b2 |
| en.wikipedia.org y es.wikipedia.org | leer, buscar, el índice | | portada bien |
| dash.freemem.space, tachyon.freemem.space y trasfondo.freemem.space | leer, ver los vídeos | | portada bien |
| commodoremalacca.club, amigafrance.com y obligement.free.fr | leer | | commodoremalacca.club cae: usa three.js y Tachyon no tiene WebGL; amigafrance.com bien; obligement.free.fr bien desde d819281 (antes, ? en los acentos) |

En las casillas va la versión en que quedó bien, o lo que falla.

Primera medida, 2026-12-08: solo la portada, en Linux x86-64, captura a los 20 s frente a Chrome. Lo que no sea la
portada (escribir en un foro, bajar un fichero, buscar) está sin probar. "Portada bien" quiere decir que la
maquetación y las imágenes se parecen a Chrome, no que sean iguales. En el escritorio, desde a09e81b, el texto sale
con las Liberation; antes salía con la topaz de 8 en todas.

Pendiente aparte: `<base href>` no se aplica (ninguna web de la lista lo usa).

## 2. Que no se caiga

Una semana de uso diario sin un cuelgue, en un Amiga de verdad o en el emulado con 68040 y tarjeta gráfica
(`--emu-coffin` de Dash). Cuenta cualquier caída: requester de error, Guru o ventana que no responde.

## 3. Lo mismo en el PC

La misma lista en Linux (x86-64 y ARM64) y en Windows. Cada versión publicada lleva ya los ejecutables de todos los
sistemas, no solo el del Amiga (lo pidió el usuario, 2026-12-08); en las notas se dice cuáles se probaron de verdad.

## 4. Que se actualice solo

El icono verde de actualizar funciona en todos los sistemas y solo instala versiones firmadas.

## Medidas de apoyo

Las pruebas estándar de navegadores (WPT, `docs/wpt/`) y Acid3 dicen cuánto avanza el motor, pero no son la meta: a
quien lo usa le dice más "funciona en tus webs" que un porcentaje.
