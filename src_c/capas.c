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
