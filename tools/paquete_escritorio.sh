#!/bin/sh
# Los paquetes de Tachyon para el escritorio (Dash 3.0), como tools/paquete.sh hace el del Amiga: compila las
# librerías de C (tools/build_anfitrion.sh) y Tachyon por el camino directo de Dash para cada sistema, y deja en
# build/ un fichero por sistema con el ejecutable, los catálogos (Catalogs/<idioma>/Tachyon.catalog, como en el
# Amiga), los iconos de la barra y las licencias:
#
#   build/Tachyon-linux-x64.tar.gz, build/Tachyon-linux-arm64.tar.gz y build/Tachyon-windows-x64.zip (este con
#   SDL3.dll al lado; OpenSSL va dentro del .exe)
#
#   tools/paquete_escritorio.sh [linux-x64] [linux-arm64] [windows-x64]     (sin nada, los tres)
#
# Necesita Dash 3.0 (DASH, por defecto ~/Projects/dash), DASH_DASHOS (las cabeceras de DashOS que usa
# --linux), para ARM64 el sysroot de Dash (python3 $DASH/tools/sysroot_linux.py) y clang, y para Windows llvm-mingw
# (LLVM_MINGW, la carpeta bin) y SDL3 para mingw en ~/.local/opt/sdl3-mingw. Pedido por el usuario el 2026-12-08:
# cada versión con los ejecutables de todos los sistemas, no solo el del Amiga.
set -e
R=$(cd "$(dirname "$0")/.." && pwd)
# (Dash, en ~/Projects/dash; donde aún tiene su nombre de antes, en ~/Projects/FreeMEMLang)
DASH=${DASH:-$( [ -e "$HOME/Projects/dash/dash" ] || [ ! -e "$HOME/Projects/FreeMEMLang/dash" ] && echo "$HOME/Projects/dash" || echo "$HOME/Projects/FreeMEMLang")}
export DASH
SISTEMAS=${*:-linux-x64 linux-arm64 windows-x64}
LLVM_MINGW=${LLVM_MINGW:-$(ls -d "$HOME"/.local/opt/toolchains/llvm-mingw-*/bin 2>/dev/null | tail -1)}
for SIS in $SISTEMAS; do
    B=$R/build/escritorio/$SIS
    rm -rf "$B"
    mkdir -p "$B/Tachyon/Licencias"
    case $SIS in
        linux-x64)
            sh "$R/tools/build_anfitrion.sh" linux-x64
            "$DASH/dash" --linux --x64 "$R/src/dashweb.dash" -o "$B/Tachyon/tachyon";;
        linux-arm64)
            CC="clang --target=aarch64-unknown-linux-gnu --sysroot=$HOME/.cache/dash-anfitrion/linux-arm64/sysroot" \
                AR=llvm-ar sh "$R/tools/build_anfitrion.sh" linux-arm64
            "$DASH/dash" --linux --arm64 "$R/src/dashweb.dash" -o "$B/Tachyon/tachyon";;
        windows-x64)
            PATH=$LLVM_MINGW:$PATH CC=x86_64-w64-mingw32-clang AR=llvm-ar sh "$R/tools/build_anfitrion.sh" windows-x64
            PATH=$LLVM_MINGW:$PATH "$DASH/dash" --windows "$R/src/dashweb.dash" -o "$B/Tachyon/Tachyon.exe"
            SDL=$(ls -d "$HOME"/.local/opt/sdl3-mingw/*/SDL3-*/ | tail -1)
            cp "$SDL/x86_64-w64-mingw32/bin/SDL3.dll" "$B/Tachyon/"
            cp "$SDL/LICENSE.txt" "$B/Tachyon/Licencias/SDL3"
            printf '%s\n' "OpenSSL (https://www.openssl.org), enlazado dentro de Tachyon.exe: Apache License 2.0" \
                "(https://www.apache.org/licenses/LICENSE-2.0)." > "$B/Tachyon/Licencias/OpenSSL";;
        *) echo "sistema desconocido: $SIS" >&2; exit 1;;
    esac
    cp -r "$R/iconos" "$B/Tachyon/iconos"
    cp "$R"/iconos_escritorio/*.iff "$B/Tachyon/iconos/"   # (los de la barra, para ventana clara u oscura: tools/iconos.py)
    # la letra de las páginas sin fuente propia (lib/maqueta.dash _fuente_libre): en el escritorio no hay helvetica.font
    mkdir -p "$B/Tachyon/fuentes"
    cp "$R"/third_party/liberation/*.ttf "$B/Tachyon/fuentes/"
    cp "$R/third_party/liberation/LICENSE" "$B/Tachyon/Licencias/Liberation"
    (cd "$B/Tachyon" && for ct in "$R"/catalogos/*.ct; do python3 "$DASH/tools/catalogo.py" catalog "$ct" >/dev/null; done)
    cp "$R/LICENSE" "$B/Tachyon/Licencias/Tachyon"
    cp "$R/third_party/quickjs/LICENSE" "$B/Tachyon/Licencias/QuickJS"
    cp "$R/third_party/fdlibm/README.md" "$B/Tachyon/Licencias/fdlibm"
    cp "$R/third_party/hubbub/libhubbub/COPYING" "$B/Tachyon/Licencias/Hubbub"
    cp "$R/third_party/hubbub/libparserutils/COPYING" "$B/Tachyon/Licencias/LibParserUtils"
    cp "$R/third_party/libwebp/COPYING" "$B/Tachyon/Licencias/libwebp"
    cp "$R/third_party/nanosvg/LICENSE.txt" "$B/Tachyon/Licencias/nanosvg"
    cp "$R/third_party/mintvid/LICENSE" "$B/Tachyon/Licencias/MintVID"
    cp "$R/third_party/brotli/LICENSE" "$B/Tachyon/Licencias/Brotli"
    cp "$R/third_party/lucide/LICENSE" "$B/Tachyon/Licencias/Lucide"
    cp "$R/third_party/ryu/LICENSE-Boost" "$B/Tachyon/Licencias/Ryu"
    head -25 "$R/third_party/tjpgd/tjpgd.c" > "$B/Tachyon/Licencias/TJpgDec"
    printf '%s\n' "stb_image y stb_truetype (https://github.com/nothings/stb), de Sean Barrett: dominio público" \
        "(o MIT, a elegir; ver la cabecera de third_party/stb/*.h en el código de Tachyon)." > "$B/Tachyon/Licencias/stb"
    case $SIS in
        windows-*) rm -f "$R/build/Tachyon-$SIS.zip"; (cd "$B" && zip -qr9 "$R/build/Tachyon-$SIS.zip" Tachyon)
                   ls -l "$R/build/Tachyon-$SIS.zip";;
        *) tar -C "$B" -czf "$R/build/Tachyon-$SIS.tar.gz" Tachyon; ls -l "$R/build/Tachyon-$SIS.tar.gz";;
    esac
done
