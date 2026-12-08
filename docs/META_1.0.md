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
| youtube.com | buscar y ver un vídeo con sonido a tamaño de la columna (lo más compartido con mucho) | | |
| github.com | un repositorio, su README, sus releases y una issue | | |
| aminet.net | buscar y bajar un fichero | | |
| hangar.freemem.space | ver y bajar un paquete | | |
| amigaworld.net | leer y escribir en el foro | | |
| amigans.net | leer y escribir en el foro | | |
| English Amiga Board (eab.abime.net) | leer y escribir en el foro | | |
| arosworld.org | leer y escribir en el foro | | |
| os4depot.net y arosarchives.os4depot.net | buscar y bajar un fichero | | |
| getcoffin.net | leer y bajar | | |
| retromagazine.net | leer un número | | |
| itch.io | ver un juego y bajarlo | | |
| apollo-core.com | leer y el foro | | |
| Amigatronics (amigatronics.com) | leer | | |
| morph.zone y morphos-storage.net | leer, buscar y bajar | | |
| gamesthatwerent.com | leer | | |
| pouet.net | buscar una demo y bajarla | | |
| en.wikipedia.org y es.wikipedia.org | leer, buscar, el índice | | |
| dash.freemem.space, tachyon.freemem.space y trasfondo.freemem.space | leer, ver los vídeos | | |
| commodoremalacca.club, amigafrance.com y obligement.free.fr | leer | | |

En las casillas va la versión en que quedó bien, o lo que falla.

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
