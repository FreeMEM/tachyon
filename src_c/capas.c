/* ==== lib/imagen_dec.dash y lib/pintor.dash ==== */
/* Dibujos compuestos en memoria, en RGBA sin premultiplicar: los recortes y las máscaras de los SVG (nanosvg no los hace) y las
   cajas giradas (transform: rotate). Se incluye en tachyon.c, tras math.h. */

/* r, g, b con opacidad a encima de p */
static void _cap_sobre(UBYTE *p, ULONG r, ULONG g, ULONG b, ULONG a)
{
    ULONG da = p[3], oa, k;
    if (a == 0) return;
    if (a >= 255 || da == 0) { p[0] = (UBYTE)r; p[1] = (UBYTE)g; p[2] = (UBYTE)b; p[3] = (UBYTE)(a > 255 ? 255 : a); return; }
    k = da * (255 - a);
    oa = a * 255 + k;
    p[0] = (UBYTE)((r * a * 255 + p[0] * k + oa / 2) / oa);
    p[1] = (UBYTE)((g * a * 255 + p[1] * k + oa / 2) / oa);
    p[2] = (UBYTE)((b * a * 255 + p[2] * k + oa / 2) / oa);
    p[3] = (UBYTE)((oa + 127) / 255);
}

/* La capa, con la opacidad de la máscara (o, en un <mask>, con su luz); las dos de n píxeles */
LONG capa_recortar(LONG capa, LONG mascara, LONG n, LONG luz)
{
    UBYTE *p = (UBYTE *)capa, *m = (UBYTE *)mascara;
    for (; n > 0; n--, p += 4, m += 4) {
        ULONG v = m[3];
        if (luz) v = ((m[0] * 54UL + m[1] * 183UL + m[2] * 19UL) >> 8) * v / 255;
        if (v < 255) p[3] = (UBYTE)((p[3] * v + 127) / 255);
    }
    return 0;
}

/* El trozo tw x th desde x, y de una imagen w x h de k octetos por punto, en dst (RGBA); fuera de ella, transparente */
LONG capa_trozo(LONG dst, LONG tw, LONG th, LONG src, LONG w, LONG h, LONG k, LONG x, LONG y)
{
    UBYTE *d = (UBYTE *)dst, *q; LONG i, j;
    for (j = 0; j < th; j++) for (i = 0; i < tw; i++, d += 4) {
        if (x + i < 0 || y + j < 0 || x + i >= w || y + j >= h) { d[0] = d[1] = d[2] = d[3] = 0; continue; }
        q = (UBYTE *)src + ((y + j) * w + x + i) * k;
        d[0] = q[0]; d[1] = q[1]; d[2] = q[2]; d[3] = k == 4 ? q[3] : 255;
    }
    return 0;
}

/* La capa encima de la base */
LONG capa_juntar(LONG base, LONG capa, LONG n)
{
    UBYTE *p = (UBYTE *)base, *q = (UBYTE *)capa;
    for (; n > 0; n--, p += 4, q += 4) if (q[3]) _cap_sobre(p, q[0], q[1], q[2], q[3]);
    return 0;
}

/* Cuánto cubre (0-255) un rectángulo de esquinas redondas del píxel px, py; radios: tl, tr, br, bl, un byte cada uno */
static ULONG _cap_cubre(LONG px, LONG py, LONG x, LONG y, LONG w, LONG h, ULONG radios, LONG menos)
{
    LONG r, izq, arr; float dx, dy, d;
    if (px < x || py < y || px >= x + w || py >= y + h) return 0;
    if (!radios) return 255;
    izq = px - x < w / 2; arr = py - y < h / 2;
    r = (LONG)((radios >> (arr ? (izq ? 24 : 16) : (izq ? 0 : 8))) & 255) - menos;
    if (r <= 0) return 255;
    dx = izq ? (float)(x + r - px) - 0.5f : (float)(px - (x + w - r)) + 0.5f;
    dy = arr ? (float)(y + r - py) - 0.5f : (float)(py - (y + h - r)) + 0.5f;
    if (dx <= 0 || dy <= 0) return 255;
    d = (float)r - (float)sqrt(dx * dx + dy * dy) + 0.5f;
    if (d <= 0) return 0;
    return d >= 1 ? 255 : (ULONG)(d * 255.0f);
}

static LONG _cap_rx, _cap_ry, _cap_rw, _cap_rh; static ULONG _cap_rr; static int _cap_hay;
/* Lo siguiente, solo dentro de este rectángulo (w 0: en todas partes) */
LONG capa_dentro(LONG x, LONG y, LONG w, LONG h, LONG radios)
{
    _cap_rx = x; _cap_ry = y; _cap_rw = w; _cap_rh = h; _cap_rr = (ULONG)radios; _cap_hay = w > 0;
    return 0;
}

/* Una caja en x, y de la capa b (de w x h): rellena, o con g > 0 solo su borde */
LONG capa_caja(LONG b, LONG w, LONG h, LONG x, LONG y, LONG cw, LONG ch, LONG radios, LONG g, LONG rgb, LONG alfa)
{
    LONG i, j;
    for (j = y < 0 ? 0 : y; j < h && j < y + ch; j++)
        for (i = x < 0 ? 0 : x; i < w && i < x + cw; i++) {
            ULONG c = _cap_cubre(i, j, x, y, cw, ch, (ULONG)radios, 0);
            if (c && g > 0) c = c * (255 - _cap_cubre(i, j, x + g, y + g, cw - 2 * g, ch - 2 * g, (ULONG)radios, g)) / 255;
            if (c && _cap_hay) c = c * _cap_cubre(i, j, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0) / 255;
            if (c) _cap_sobre((UBYTE *)b + (j * w + i) * 4, (rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255, c * alfa / 255);
        }
    return 0;
}

/* Cuánto cubre una elipse que llena el rectángulo */
static ULONG _cap_elipse(LONG px, LONG py, LONG x, LONG y, LONG w, LONG h)
{
    float a = w / 2.0f, b = h / 2.0f, dx, dy, k, d;
    if (w <= 0 || h <= 0 || px < x || py < y || px >= x + w || py >= y + h) return 0;
    dx = (px - x + 0.5f - a) / a; dy = (py - y + 0.5f - b) / b;
    k = (float)sqrt(dx * dx + dy * dy);
    if (k < 0.01f) return 255;
    /* (la distancia al borde, en px, por el gradiente) */
    d = (1.0f - k) * k / (float)sqrt(dx * dx / (a * a) + dy * dy / (b * b)) + 0.5f;
    return d <= 0 ? 0 : d >= 1 ? 255 : (ULONG)(d * 255.0f);
}
LONG capa_elipse(LONG b, LONG w, LONG h, LONG x, LONG y, LONG cw, LONG ch, LONG g, LONG rgb, LONG alfa)
{
    LONG i, j;
    for (j = y < 0 ? 0 : y; j < h && j < y + ch; j++)
        for (i = x < 0 ? 0 : x; i < w && i < x + cw; i++) {
            ULONG c = _cap_elipse(i, j, x, y, cw, ch);
            if (c && g > 0) c = c * (255 - _cap_elipse(i, j, x + g, y + g, cw - 2 * g, ch - 2 * g)) / 255;
            if (c && _cap_hay) c = c * _cap_cubre(i, j, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0) / 255;
            if (c) _cap_sobre((UBYTE *)b + (j * w + i) * 4, (rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255, c * alfa / 255);
        }
    return 0;
}

/* Una imagen (src, de sw x sh, k bytes por píxel) en x, y de la capa b, a iw x ih: cada píxel, la media de los que tapa */
LONG capa_imagen(LONG b, LONG w, LONG h, LONG x, LONG y, LONG iw, LONG ih, LONG src, LONG sw, LONG sh, LONG k, LONG radios)
{
    LONG i, j, u, v;
    if (iw <= 0 || ih <= 0 || sw <= 0 || sh <= 0) return 0;
    for (j = y < 0 ? 0 : y; j < h && j < y + ih; j++) {
        LONG v0 = (j - y) * sh / ih, v1 = (j - y + 1) * sh / ih;
        if (v1 <= v0) v1 = v0 + 1;
        for (i = x < 0 ? 0 : x; i < w && i < x + iw; i++) {
            LONG u0 = (i - x) * sw / iw, u1 = (i - x + 1) * sw / iw;
            ULONG r = 0, g = 0, a = 0, z = 0, n = 0, c = _cap_cubre(i, j, x, y, iw, ih, (ULONG)radios, 0);
            if (c && _cap_hay) c = c * _cap_cubre(i, j, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0) / 255;
            if (!c) continue;
            if (u1 <= u0) u1 = u0 + 1;
            for (v = v0; v < v1; v++) {
                const UBYTE *p = (const UBYTE *)src + (v * sw + u0) * k;
                for (u = u0; u < u1; u++, p += k) {
                    ULONG q = k == 4 ? p[3] : 255;
                    r += p[0] * q; g += p[1] * q; a += p[2] * q; z += q; n++;
                }
            }
            if (z) _cap_sobre((UBYTE *)b + (j * w + i) * 4, r / z, g / z, a / z, z / n * c / 255);
        }
    }
    return 0;
}

/* La sombra difusa de una caja (box-shadow): x, y, cw, ch, sin contar lo difuminado; y lo que tapa la caja que la da (tx, ty,
   tw, th), sin pintar. La cobertura, por la distancia al borde: de dentro a fuera, en dos veces lo difuso */
LONG capa_sombra(LONG b, LONG w, LONG h, LONG x, LONG y, LONG cw, LONG ch, LONG radios, LONG difuso, LONG rgb, LONG alfa)
{
    LONG i, j, r, m = difuso + 1;
    float mx = (float)x + (float)cw / 2, my = (float)y + (float)ch / 2, dx, dy, d, t;
    for (j = y - m < 0 ? 0 : y - m; j < h && j < y + ch + m; j++)
        for (i = x - m < 0 ? 0 : x - m; i < w && i < x + cw + m; i++) {
            ULONG tapa = _cap_hay ? _cap_cubre(i, j, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0) : 0, a;
            if (tapa >= 255) continue;
            dx = (float)i + 0.5f - mx; dy = (float)j + 0.5f - my;
            r = (LONG)(((ULONG)radios >> (dy < 0 ? (dx < 0 ? 24 : 16) : (dx < 0 ? 0 : 8))) & 255);
            if (r < difuso) r = difuso;
            if (r > cw / 2) r = cw / 2;
            if (r > ch / 2) r = ch / 2;
            dx = (dx < 0 ? -dx : dx) - (float)cw / 2 + r;
            dy = (dy < 0 ? -dy : dy) - (float)ch / 2 + r;
            if (dx > 0 && dy > 0) d = (float)sqrt(dx * dx + dy * dy) - r;
            else d = (dx > dy ? dx : dy) - r;
            t = difuso > 0 ? ((float)difuso - d) / (float)(2 * difuso) : 0.5f - d;
            if (t <= 0) continue;
            if (t > 1) t = 1;
            if (difuso > 0) t = t * t * (3 - 2 * t);
            a = (ULONG)(t * (float)alfa) * (255 - tapa) / 255;
            if (a) _cap_sobre((UBYTE *)b + (j * w + i) * 4, (rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255, a);
        }
    return 0;
}

/* Un texto en Latin-1 con esa fuente (un TextFont, de font_open o font_from_ttf), con su esquina de arriba en x, y: de sus
   puntos o, en el escritorio, de sus grises (el plano de cobertura que Dash pone detr�s). estilo, el de font_style;
   aparte, los px de m�s tras cada letra. 0 si esa fuente no se sabe leer */
LONG capa_texto(LONG b, LONG w, LONG h, LONG fuente, LONG estilo, const char *texto, LONG x, LONG y, LONG rgb, LONG aparte)
{
    const struct TextFont *f = (const struct TextFont *)fuente;
    const UBYTE *t = (const UBYTE *)texto, *gris = NULL;
    LONG mod, extra;
    int sola = 0;
    if (!f || !t || !f->tf_CharData) return 0;
#ifndef __amigaos__
    sola = !f->tf_CharLoc;      /* la topaz 8 del escritorio: ocho bytes por letra */
#endif
    if (!sola && (!f->tf_CharLoc || f->tf_HiChar < f->tf_LoChar)) return 0;
    mod = (LONG)f->tf_Modulo * 8;
#ifndef __amigaos__
    if (f->tf_Message.mn_Node.ln_Name && strcmp(f->tf_Message.mn_Node.ln_Name, "dash-web-gris.font") == 0)
        gris = (const UBYTE *)f->tf_CharData + (size_t)f->tf_Modulo * f->tf_YSize;
#endif
    estilo &= ~(LONG)f->tf_Style;
    extra = estilo & 2 ? (f->tf_BoldSmear ? f->tf_BoldSmear : 1) : 0;
    for (; *t; t++) {
        LONG i = sola ? *t : *t < f->tf_LoChar || *t > f->tf_HiChar ? f->tf_HiChar - f->tf_LoChar + 1 : *t - f->tf_LoChar;
        ULONG loc = sola ? 8 : ((const ULONG *)f->tf_CharLoc)[i];
        LONG bit0 = (LONG)(loc >> 16), ancho = (LONG)(loc & 0xFFFF), fil, k, s;
        LONG kern = f->tf_CharKern ? ((const WORD *)f->tf_CharKern)[i] : 0;
        LONG paso = kern + ((f->tf_Flags & 0x20) && f->tf_CharSpace ? ((const WORD *)f->tf_CharSpace)[i] : f->tf_XSize);
        if (sola) paso = 8;
        for (fil = 0; fil < (sola ? 8 : f->tf_YSize); fil++) {
            const UBYTE *bits = (const UBYTE *)f->tf_CharData + (sola ? i * 8 + fil : (size_t)fil * f->tf_Modulo);
            LONG py = y + fil, x0 = x + kern + (estilo & 4 ? (f->tf_Baseline - fil) / 2 : 0);
            if (py < 0 || py >= h) continue;
            for (k = 0; k < ancho + extra; k++) {
                LONG px = x0 + k;
                ULONG a = 0;
                if (px < 0 || px >= w) continue;
                for (s = 0; s <= extra; s++) {
                    LONG q = k - s;
                    ULONG v;
                    if (q < 0 || q >= ancho) continue;
                    q += bit0;
                    v = gris ? gris[fil * mod + q] : bits[q >> 3] & (0x80 >> (q & 7)) ? 255 : 0;
                    if (v > a) a = v;
                }
                if (a && _cap_hay) a = a * _cap_cubre(px, py, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0) / 255;
                if (a) _cap_sobre((UBYTE *)b + (py * w + px) * 4, (rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255, a);
            }
        }
        x += paso + aparte;
    }
    return 1;
}

/* En dst (dw x dh), la capa src (w x h) girada mg milésimas de grado, a la derecha, alrededor de un punto: ox2, oy2 en la capa y
   px2, py2 en dst (en medios píxeles) */
LONG capa_girar(LONG dst, LONG dw, LONG dh, LONG src, LONG w, LONG h, LONG mg, LONG ox2, LONG oy2, LONG px2, LONG py2)
{
    double an = (double)mg * 3.14159265358979323846 / 180000.0, co = cos(an), se = sin(an);
    LONG du = (LONG)floor(co * 65536.0 + 0.5), dv = (LONG)floor(-se * 65536.0 + 0.5), i, j, q;
    UBYTE *d = (UBYTE *)dst; const UBYTE *s = (const UBYTE *)src;
    for (j = 0; j < dh; j++) {
        double x = 0.5 - px2 / 2.0, y = j + 0.5 - py2 / 2.0;
        LONG u = (LONG)floor((x * co + y * se + ox2 / 2.0 - 0.5) * 65536.0) + 128, v = (LONG)floor((y * co - x * se + oy2 / 2.0 - 0.5) * 65536.0) + 128;
        for (i = 0; i < dw; i++, d += 4, u += du, v += dv) {
            LONG a = u >> 16, b = v >> 16; ULONG fx = (u >> 8) & 255, fy = (v >> 8) & 255, r = 0, g = 0, z = 0, t = 0;
            d[0] = d[1] = d[2] = d[3] = 0;
            if (a < -1 || b < -1 || a >= w || b >= h) continue;
            for (q = 0; q < 4; q++) {
                LONG xx = a + (q & 1), yy = b + (q >> 1); const UBYTE *p; ULONG f;
                if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
                p = s + (yy * w + xx) * 4;
                f = ((q & 1) ? fx : 256 - fx) * ((q >> 1) ? fy : 256 - fy) * p[3];   /* (los cuatro pesos suman 65536: por 255 y 255 cabe) */
                r += p[0] * f; g += p[1] * f; z += p[2] * f; t += f;
            }
            if (!t) continue;
            d[0] = (UBYTE)(r / t); d[1] = (UBYTE)(g / t); d[2] = (UBYTE)(z / t); d[3] = (UBYTE)((t + 32768) >> 16);
        }
    }
    return 0;
}

/* clip-path: los puntos de un pol�gono, en 1/16 de p�xel */
#define CAP_PUNTOS 512
static LONG _cap_px[CAP_PUNTOS], _cap_py[CAP_PUNTOS]; static LONG _cap_n = 0;
LONG capa_punto(LONG x, LONG y)
{
    if (_cap_n < CAP_PUNTOS) { _cap_px[_cap_n] = x; _cap_py[_cap_n] = y; _cap_n++; }
    return _cap_n;
}

/* La capa, solo dentro del pol�gono de capa_punto (que se olvida); par: evenodd. Cuatro l�neas por fila, y a lo ancho en 1/16 */
LONG capa_poligono(LONG b, LONG w, LONG h, LONG par)
{
    static UWORD cubre[4096]; static LONG cx[CAP_PUNTOS]; static BYTE cd[CAP_PUNTOS];
    LONG i, j, k, s, n = _cap_n;
    _cap_n = 0;
    if (w > 4096) return 0;
    for (j = 0; j < h; j++) {
        UBYTE *p = (UBYTE *)b + j * w * 4;
        for (i = 0; i < w; i++) cubre[i] = 0;
        for (s = 0; s < 4; s++) {
            LONG y = j * 16 + s * 4 + 2, c = 0, v = 0;
            for (i = 0; i < n; i++) {
                LONG q = i + 1 < n ? i + 1 : 0, y1 = _cap_py[i], y2 = _cap_py[q], x; BYTE d = 1;
                if (y1 == y2 || (y1 > y) == (y2 > y)) continue;
                if (y1 > y2) d = -1;
                x = _cap_px[i] + (LONG)((float)(y - y1) * (float)(_cap_px[q] - _cap_px[i]) / (float)(y2 - y1));
                for (k = c; k > 0 && cx[k - 1] > x; k--) { cx[k] = cx[k - 1]; cd[k] = cd[k - 1]; }
                cx[k] = x; cd[k] = d; c++;
            }
            for (k = 0; k + 1 < c; k++) {
                LONG x1 = cx[k], x2 = cx[k + 1];
                v += par ? 1 : cd[k];
                if (par ? !(v & 1) : !v) continue;
                if (x1 < 0) x1 = 0;
                if (x2 > w * 16) x2 = w * 16;
                while (x1 < x2) {
                    LONG f = (x1 | 15) + 1;
                    if (f > x2) f = x2;
                    cubre[x1 >> 4] += (UWORD)(f - x1);
                    x1 = f;
                }
            }
        }
        for (i = 0; i < w; i++, p += 4) if (cubre[i] < 64) p[3] = (UBYTE)(p[3] * cubre[i] / 64);
    }
    return 0;
}

/* Un degradado: sus 256 tonos, y la caja; vx, vy, por d�nde va (en 1/65536) y largo, lo que mide */
static ULONG _cap_tono[256]; static UBYTE _cap_tono_a[256];
LONG capa_tono(LONG i, LONG rgb, LONG alfa)
{
    if (i >= 0 && i < 256) { _cap_tono[i] = (ULONG)rgb; _cap_tono_a[i] = (UBYTE)alfa; }
    return 0;
}
LONG capa_degradado(LONG b, LONG w, LONG h, LONG x, LONG y, LONG cw, LONG ch, LONG vx, LONG vy, LONG largo, LONG radios)
{
    LONG i, j; float fx = vx / 65536.0f, fy = vy / 65536.0f, k;
    if (largo < 1) largo = 1;
    k = 256.0f / (float)largo;
    for (j = y < 0 ? 0 : y; j < h && j < y + ch; j++)
        for (i = x < 0 ? 0 : x; i < w && i < x + cw; i++) {
            ULONG c = _cap_cubre(i, j, x, y, cw, ch, (ULONG)radios, 0), t; LONG q;
            if (c && _cap_hay) c = c * _cap_cubre(i, j, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0) / 255;
            if (!c) continue;
            q = (LONG)((((float)(i - x) + 0.5f - cw / 2.0f) * fx + ((float)(j - y) + 0.5f - ch / 2.0f) * fy + largo / 2.0f) * k);
            q = q < 0 ? 0 : q > 255 ? 255 : q;
            t = _cap_tono[q];
            _cap_sobre((UBYTE *)b + (j * w + i) * 4, (t >> 16) & 255, (t >> 8) & 255, t & 255, c * _cap_tono_a[q] / 255);
        }
    return 0;
}

/* Un degradado radial, cónico o que se repite (lib/degradados.dash): sus paradas (pos: 1/2^20 del largo), y las filas fila..fila + h - 1
   de una caja de w de ancho, k bytes por píxel (3, tapa del todo; 4, con su transparencia). El mosaico, de sw x sh, en ox, oy;
   rep: 1, se repite en horizontal; 2, en vertical */
static LONG _ric_n; static float _ric_en[64]; static ULONG _ric_c[64]; static UBYTE _ric_a[64];
static UBYTE _ric_tono[1026][4];
LONG capa_parada(LONG i, LONG pos, LONG rgb, LONG alfa)
{
    if (i >= 0 && i < 64) { _ric_en[i] = pos / 1048576.0f; _ric_c[i] = (ULONG)rgb; _ric_a[i] = (UBYTE)alfa; _ric_n = i + 1; }
    return 0;
}
static void _ric_poner(UBYTE *p, LONG i) { p[0] = (_ric_c[i] >> 16) & 255; p[1] = (_ric_c[i] >> 8) & 255; p[2] = _ric_c[i] & 255; p[3] = _ric_a[i]; }
LONG capa_rica(LONG b, LONG w, LONG h, LONG k, LONG fila, LONG tipo, LONG repite, LONG cx16, LONG cy16, LONG p16, LONG q16,
    LONG sw, LONG sh, LONG ox, LONG oy, LONG rep)
{
    float cx = cx16 / 256.0f, cy = cy16 / 256.0f, p = p16 / 16777216.0f, q = q16 / 16777216.0f, a, z, esc;
    LONG i, j, m, c;
    if (_ric_n < 2 || sw < 1 || sh < 1 || w < 1) return 0;
    a = _ric_en[0]; z = _ric_en[_ric_n - 1];
    /* los colores del tramo, ya mezclados: 0, antes del primero; 1025, desde el último */
    _ric_poner(_ric_tono[0], 0); _ric_poner(_ric_tono[1025], _ric_n - 1);
    esc = z > a ? 1024.0f / (z - a) : 0;
    for (m = 0, i = 1; m < 1024 && esc > 0; m++) {
        float t = a + (m + 0.5f) / esc, f, u, v, s;
        UBYTE *o = _ric_tono[m + 1];
        while (i < _ric_n - 1 && t >= _ric_en[i]) i++;
        f = _ric_en[i] > _ric_en[i - 1] ? (t - _ric_en[i - 1]) / (_ric_en[i] - _ric_en[i - 1]) : 1.0f;
        f = f < 0 ? 0 : f > 1 ? 1 : f;
        u = _ric_a[i - 1] * (1 - f); v = _ric_a[i] * f; s = u + v;
        if (s <= 0) { o[0] = o[1] = o[2] = o[3] = 0; continue; }
        for (c = 0; c < 3; c++) o[c] = (UBYTE)((((_ric_c[i - 1] >> (16 - 8 * c)) & 255) * u + ((_ric_c[i] >> (16 - 8 * c)) & 255) * v) / s + 0.5f);
        o[3] = (UBYTE)(s + 0.5f);
    }
    ox %= sw; if (ox > 0 && (rep & 1)) ox -= sw;
    for (j = 0; j < h; j++) {
        UBYTE *d = (UBYTE *)b + j * w * k;
        LONG ty = fila + j - oy; float y;
        if (rep & 2) {
            if (j >= sh) { UBYTE *de = d - sh * w * k; for (i = w * k; i > 0; i--) *d++ = *de++; continue; }
            ty %= sh; if (ty < 0) ty += sh;
        } else if (ty < 0 || ty >= sh) { for (i = w * k; i > 0; i--) *d++ = 0; continue; }
        y = ty + 0.5f - cy;
        for (i = 0; i < w; i++, d += k) {
            LONG tx = i - ox; float x, t; const UBYTE *o;
            if (rep & 1) { if (i >= sw) { const UBYTE *de = d - sw * k; for (c = 0; c < k; c++) d[c] = de[c]; continue; } if (tx >= sw) tx -= sw; }
            else if (tx < 0 || tx >= sw) { for (c = 0; c < k; c++) d[c] = 0; continue; }
            x = tx + 0.5f - cx;
            if (tipo == 0) t = x * p + y * q + 0.5f;
            else if (tipo == 1) t = (float)sqrt(x * x * p * p + y * y * q * q);
            else { t = (float)atan2(x, -y) / 6.2831853f - p; t -= (float)floor(t); }
            if (esc <= 0) m = repite || t >= a ? 1025 : 0;
            else if (t = (t - a) * esc, repite) { t -= (float)floor(t / 1024.0f) * 1024.0f; m = (LONG)t + 1; if (m > 1024) m = 1024; }
            else m = t < 0 ? 0 : t >= 1024.0f ? 1025 : (LONG)t + 1;
            o = _ric_tono[m];
            for (c = 0; c < k; c++) d[c] = o[c];
        }
    }
    return 0;
}
