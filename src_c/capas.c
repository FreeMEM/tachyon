/* ==== lib/imagen_dec.dash y lib/pintor.dash ==== */
/* Dibujos compuestos en memoria, en RGBA sin premultiplicar: los recortes y las máscaras de los SVG (nanosvg no los hace) y las
   cajas giradas (transform: rotate). Se incluye en tachyon.c, tras math.h. */

/* r, g, b con opacidad a encima de p */
static void _cap_sobre(UBYTE *p, ULONG r, ULONG g, ULONG b, ULONG a)
{
    ULONG da = p[3], oa, k;
    if (a == 0) return;
    if (a >= 255 || da == 0) { p[0] = (UBYTE)r; p[1] = (UBYTE)g; p[2] = (UBYTE)b; p[3] = (UBYTE)(a > 255 ? 255 : a); return; }
    if (da == 255) {
        /* (encima de algo opaco, lo corriente: lo mismo que abajo, y v / 255 sin dividir) */
        ULONG v;
        k = 255 - a;
        v = r * a + p[0] * k + 127; p[0] = (UBYTE)((v + 1 + (v >> 8)) >> 8);
        v = g * a + p[1] * k + 127; p[1] = (UBYTE)((v + 1 + (v >> 8)) >> 8);
        v = b * a + p[2] * k + 127; p[2] = (UBYTE)((v + 1 + (v >> 8)) >> 8);
        return;
    }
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

/* filter (lib/pintor.dash, _filtrar): una matriz de color de 3 x 4 en 1/65536, la opacidad, lo borroso y la sombra */
static LONG _cap_mat[12];
LONG capa_matriz_poner(LONG i, LONG v) { if (i >= 0 && i < 12) _cap_mat[i] = v; return 0; }

LONG capa_matriz(LONG b, LONG n)
{
    UBYTE *p = (UBYTE *)b; LONG k, v, *m;
    for (; n > 0; n--, p += 4) {
        LONG r = p[0], g = p[1], a = p[2];
        if (p[3] == 0) continue;
        for (k = 0, m = _cap_mat; k < 3; k++, m += 4) {
            v = m[0] * r + m[1] * g + m[2] * a + m[3] + 32768;
            p[k] = (UBYTE)(v <= 0 ? 0 : v >= 0xff0000 ? 255 : v >> 16);
        }
    }
    return 0;
}

/* mask: la opacidad, por lo claro de su color (mask-mode: luminance), y la de una capa mezclada con las de debajo
   (mask-composite: 0 add, 1 subtract, 2 intersect, 3 exclude) */
LONG capa_luz(LONG b, LONG n)
{
    UBYTE *p = (UBYTE *)b;
    for (; n > 0; n--, p += 4)
        p[3] = (UBYTE)((((p[0] * 54UL + p[1] * 183UL + p[2] * 19UL + 128) >> 8) * p[3] + 127) / 255);
    return 0;
}

LONG capa_mezclar(LONG dst, LONG src, LONG n, LONG modo)
{
    UBYTE *p = (UBYTE *)dst, *q = (UBYTE *)src; LONG v;
    for (; n > 0; n--, p += 4, q += 4) {
        LONG d = p[3], s = q[3], sd = (s * d + 127) / 255;
        v = modo == 1 ? s - sd : modo == 2 ? sd : modo == 3 ? s + d - 2 * sd : s + d - sd;
        p[3] = (UBYTE)(v < 0 ? 0 : v > 255 ? 255 : v);
    }
    return 0;
}

LONG capa_opaca(LONG b, LONG n, LONG v)
{
    UBYTE *p = (UBYTE *)b;
    for (; n > 0; n--, p += 4) p[3] = (UBYTE)((p[3] * v + 127) / 255);
    return 0;
}

/* La media de cada punto con sus vecinos, de antes a despues, en una fila de n puntos separados salto octetos */
static void _cap_media(UBYTE *p, LONG n, LONG salto, LONG antes, LONG despues, UBYTE *lin)
{
    ULONG s[4], d = (ULONG)(antes + despues + 1), m = (65536UL + d / 2) / d; LONG i, k; UBYTE *q = p, *l = lin;
    if (d >= 2 && d <= 256) {
        /* (dos canales en cada palabra: sus sumas no pasan de 255 * 256) */
        ULONG a = 0, b = 0, v, w, *z = (ULONG *)lin; const ULONG *mas, *menos = z;
        for (i = 0; i < n; i++, q += salto) z[i] = *(ULONG *)q;
        for (i = 0; i < despues && i < n; i++) { v = z[i]; a += v & 0xff00ffUL; b += (v >> 8) & 0xff00ffUL; }
        mas = z + despues;
        for (i = 0; i < n; i++, p += salto) {
            if (i + despues < n) { v = *mas++; a += v & 0xff00ffUL; b += (v >> 8) & 0xff00ffUL; }
            if (i > antes) { v = *menos++; a -= v & 0xff00ffUL; b -= (v >> 8) & 0xff00ffUL; }
            v = (((a >> 16) * m + 32768) & 0xff0000UL) | (((UWORD)a * m + 32768) >> 16);
            w = (((b >> 16) * m + 32768) & 0xff0000UL) | (((UWORD)b * m + 32768) >> 16);
            *(ULONG *)p = v | (w << 8);
        }
        return;
    }
    s[0] = s[1] = s[2] = s[3] = 0;
    for (i = 0; i < n; i++, q += salto, l += 4) { l[0] = q[0]; l[1] = q[1]; l[2] = q[2]; l[3] = q[3]; }
    for (i = 0; i < despues && i < n; i++) for (k = 0; k < 4; k++) s[k] += lin[i * 4 + k];
    for (i = 0; i < n; i++, p += salto) {
        if (i + despues < n) for (l = lin + (i + despues) * 4, k = 0; k < 4; k++) s[k] += l[k];
        if (i - antes > 0) for (l = lin + (i - antes - 1) * 4, k = 0; k < 4; k++) s[k] -= l[k];
        for (k = 0; k < 4; k++) { ULONG v = (s[k] * m + 32768) >> 16; p[k] = (UBYTE)(v > 255 ? 255 : v); }
    }
}

/* feGaussianBlur: tres medias seguidas (Filter Effects 1). sigma, en centesimas de punto; lin, para una fila o una columna */
static void _cap_difumina(UBYTE *b, LONG w, LONG h, UBYTE *lin, LONG sigma)
{
    LONG d = (sigma * 188 + 5000) / 10000, r = d / 2, i, v;
    if (d < 2) return;
    for (v = 0; v < 2; v++) {
        LONG n = v ? h : w, salto = v ? w * 4 : 4, otras = v ? w : h, paso = v ? 4 : w * 4;
        for (i = 0; i < otras; i++) {
            UBYTE *p = b + i * paso;
            if (d & 1) {
                _cap_media(p, n, salto, r, r, lin); _cap_media(p, n, salto, r, r, lin); _cap_media(p, n, salto, r, r, lin);
            } else {
                _cap_media(p, n, salto, r, r - 1, lin); _cap_media(p, n, salto, r - 1, r, lin); _cap_media(p, n, salto, r, r, lin);
            }
        }
    }
}

/* text-shadow: las letras de b, borrosas (difuso, en px), de un color y con su opacidad. Solo se difumina la opacidad, que el color es uno.
   lin, para una fila o una columna */
static void _cap_media_una(UBYTE *p, LONG n, LONG salto, LONG antes, LONG despues, UBYTE *lin)
{
    ULONG d = (ULONG)(antes + despues + 1), m = (65536UL + d / 2) / d, s = 0, v; LONG i; UBYTE *q = p;
    for (i = 0; i < n; i++, q += salto) lin[i] = *q;
    for (i = 0; i < despues && i < n; i++) s += lin[i];
    for (i = 0; i < n; i++, p += salto) {
        if (i + despues < n) s += lin[i + despues];
        if (i > antes) s -= lin[i - antes - 1];
        v = (s * m + 32768) >> 16;
        *p = (UBYTE)(v > 255 ? 255 : v);
    }
}

LONG capa_letras_borrosas(LONG b, LONG w, LONG h, LONG lin, LONG difuso, LONG rgb, LONG alfa)
{
    LONG d = (difuso * 94 + 50) / 100, r = d / 2, v, i, k; UBYTE *p, *l = (UBYTE *)lin;
    if (difuso > 0) for (v = 0; v < 2; v++) {
        LONG n = v ? h : w, salto = v ? w * 4 : 4, otras = v ? w : h, paso = v ? 4 : w * 4;
        for (i = 0; i < otras; i++) {
            p = (UBYTE *)b + 3 + i * paso;
            if (d < 2) {
                /* (1 px: un octavo de cada vecino) */
                LONG a = 0, c;
                for (k = 0; k < n; k++, p += salto) {
                    c = *p;
                    *p = (UBYTE)((a + c * 6 + (k + 1 < n ? p[salto] : 0) + 4) / 8);
                    a = c;
                }
            } else if (d & 1) {
                for (k = 0; k < 3; k++) _cap_media_una(p, n, salto, r, r, l);
            } else {
                _cap_media_una(p, n, salto, r, r - 1, l); _cap_media_una(p, n, salto, r - 1, r, l); _cap_media_una(p, n, salto, r, r, l);
            }
        }
    }
    for (p = (UBYTE *)b, i = w * h; i > 0; i--, p += 4) if (p[3]) {
        p[0] = (UBYTE)(rgb >> 16); p[1] = (UBYTE)(rgb >> 8); p[2] = (UBYTE)rgb; p[3] = (UBYTE)((p[3] * alfa + 127) / 255);
    }
    return 0;
}

LONG capa_borrosa(LONG b, LONG w, LONG h, LONG tmp, LONG sigma)
{
    UBYTE *p = (UBYTE *)b; LONG n, k;
    for (n = w * h; n > 0; n--, p += 4) if (p[3] != 255) for (k = 0; k < 3; k++) p[k] = (UBYTE)((p[k] * p[3] + 127) / 255);
    _cap_difumina((UBYTE *)b, w, h, (UBYTE *)tmp, sigma);
    for (p = (UBYTE *)b, n = w * h; n > 0; n--, p += 4)
        if (p[3] != 0 && p[3] != 255) for (k = 0; k < 3; k++) { LONG v = (p[k] * 255 + p[3] / 2) / p[3]; p[k] = (UBYTE)(v > 255 ? 255 : v); }
    return 0;
}

/* drop-shadow(): la forma de b, movida, borrosa y de un color, debajo de b. tmp, w x h puntos y ademas una fila y una columna */
LONG capa_proyectar(LONG b, LONG w, LONG h, LONG tmp, LONG dx, LONG dy, LONG sigma, LONG rgb, LONG alfa)
{
    UBYTE *p = (UBYTE *)b, *t = (UBYTE *)tmp, *q; LONG i, j;
    for (q = t, j = 0; j < h; j++) for (i = 0; i < w; i++, q += 4) {
        LONG x = i - dx, y = j - dy;
        q[0] = q[1] = q[2] = 0;
        q[3] = x < 0 || y < 0 || x >= w || y >= h ? 0 : p[(y * w + x) * 4 + 3];
    }
    _cap_difumina(t, w, h, t + w * h * 4, sigma);
    for (q = t, i = w * h; i > 0; i--, p += 4, q += 4) {
        ULONG a = (q[3] * (ULONG)alfa + 127) / 255; UBYTE r = p[0], g = p[1], z = p[2], c = p[3];
        if (c == 255) continue;
        p[0] = (UBYTE)(rgb >> 16); p[1] = (UBYTE)(rgb >> 8); p[2] = (UBYTE)rgb; p[3] = (UBYTE)a;
        if (c) _cap_sobre(p, r, g, z, c);
    }
    return 0;
}

/* Los <filter> de los SVG (lib/imagenes.dash, _svg_filtrar) */
LONG capa_llena(LONG b, LONG n, LONG rgb, LONG alfa)
{
    UBYTE *p = (UBYTE *)b;
    for (; n > 0; n--, p += 4) { p[0] = (UBYTE)(rgb >> 16); p[1] = (UBYTE)(rgb >> 8); p[2] = (UBYTE)rgb; p[3] = (UBYTE)alfa; }
    return 0;
}

LONG capa_mover(LONG dst, LONG src, LONG w, LONG h, LONG dx, LONG dy)
{
    UBYTE *d = (UBYTE *)dst, *s = (UBYTE *)src, *q; LONG i, j;
    for (j = 0; j < h; j++) for (i = 0; i < w; i++, d += 4) {
        LONG x = i - dx, y = j - dy;
        if (x < 0 || y < 0 || x >= w || y >= h) { d[0] = d[1] = d[2] = d[3] = 0; continue; }
        q = s + (y * w + x) * 4; d[0] = q[0]; d[1] = q[1]; d[2] = q[2]; d[3] = q[3];
    }
    return 0;
}

/* De sRGB a lineal (vuelta 0) o al reves: los filtros trabajan en lineal si no se dice otra cosa */
static UBYTE _cap_lin[2][256]; static LONG _cap_lin_hay = 0;
LONG capa_lineal(LONG b, LONG n, LONG vuelta)
{
    UBYTE *p = (UBYTE *)b, *t; LONG i;
    if (!_cap_lin_hay) {
        for (i = 0; i < 256; i++) {
            double v = i / 255.0;
            _cap_lin[0][i] = (UBYTE)((v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4)) * 255.0 + 0.5);
            _cap_lin[1][i] = (UBYTE)((v <= 0.0031308 ? v * 12.92 : 1.055 * pow(v, 1.0 / 2.4) - 0.055) * 255.0 + 0.5);
        }
        _cap_lin_hay = 1;
    }
    t = _cap_lin[vuelta ? 1 : 0];
    for (; n > 0; n--, p += 4) { p[0] = t[p[0]]; p[1] = t[p[1]]; p[2] = t[p[2]]; }
    return 0;
}

/* Todo del mismo color? (borroso da lo mismo en lineal que sin pasar, y se ahorra el redondeo) */
LONG capa_un_color(LONG b, LONG n)
{
    UBYTE *p = (UBYTE *)b, *q = 0;
    for (; n > 0; n--, p += 4) {
        if (!p[3]) continue;
        if (!q) q = p;
        else if (p[0] != q[0] || p[1] != q[1] || p[2] != q[2]) return 0;
    }
    return 1;
}

/* feColorMatrix: 20 numeros, en diezmilesimas; y los cuatro de un feComposite arithmetic */
static float _cap_fm[20];
LONG capa_fm_poner(LONG i, LONG v) { if (i >= 0 && i < 20) _cap_fm[i] = v / 10000.0f; return 0; }
LONG capa_fm(LONG b, LONG n)
{
    UBYTE *p = (UBYTE *)b; LONG k; float *m;
    for (; n > 0; n--, p += 4) {
        float r = p[0], g = p[1], z = p[2], a = p[3], v;
        for (k = 0, m = _cap_fm; k < 4; k++, m += 5) {
            v = m[0] * r + m[1] * g + m[2] * z + m[3] * a + m[4] * 255.0f + 0.5f;
            p[k] = (UBYTE)(v <= 0 ? 0 : v >= 255.0f ? 255 : v);
        }
    }
    return 0;
}

/* feComposite: a con b, en a. 0 over, 1 in, 2 out, 3 atop, 4 xor, 5 arithmetic */
LONG capa_componer(LONG a, LONG b, LONG n, LONG op)
{
    UBYTE *p = (UBYTE *)a, *q = (UBYTE *)b; LONG k;
    for (; n > 0; n--, p += 4, q += 4) {
        float pa = p[3] / 255.0f, qa = q[3] / 255.0f, fa = 1, fb = 1 - pa, r[4];
        if (op == 1) { fa = qa; fb = 0; } else if (op == 2) { fa = 1 - qa; fb = 0; } else if (op == 3) { fa = qa; }
        else if (op == 4) { fa = 1 - qa; }
        for (k = 0; k < 4; k++) {
            float x = k == 3 ? pa : p[k] / 255.0f * pa, y = k == 3 ? qa : q[k] / 255.0f * qa;
            r[k] = op == 5 ? _cap_fm[0] * x * y + _cap_fm[1] * x + _cap_fm[2] * y + _cap_fm[3] : x * fa + y * fb;
            if (r[k] < 0) r[k] = 0; if (r[k] > 1) r[k] = 1;
        }
        for (k = 0; k < 3; k++) { float v = r[3] > 0 ? r[k] / r[3] : 0; p[k] = (UBYTE)((v > 1 ? 1 : v) * 255.0f + 0.5f); }
        p[3] = (UBYTE)(r[3] * 255.0f + 0.5f);
    }
    return 0;
}

/* Las mezclas de Compositing 1 (feBlend y mix-blend-mode): a encima de b, en a. 1 multiply, 2 screen, 3 overlay, 4 darken,
   5 lighten, 6 color-dodge, 7 color-burn, 8 hard-light, 9 soft-light, 10 difference, 11 exclusion, 12 hue, 13 saturation,
   14 color, 15 luminosity, 16 plus-lighter */
static float _mez_uno(LONG modo, float b, float s)
{
    float t;
    switch (modo) {
        case 1: return b * s;
        case 2: return b + s - b * s;
        case 3: t = b; b = s; s = t; /* sigue */
        case 8: return s <= 0.5f ? b * 2 * s : b + (2 * s - 1) - b * (2 * s - 1);
        case 4: return b < s ? b : s;
        case 5: return b > s ? b : s;
        case 6: return b <= 0 ? 0 : s >= 1 ? 1 : b / (1 - s) > 1 ? 1 : b / (1 - s);
        case 7: return b >= 1 ? 1 : s <= 0 ? 0 : (1 - b) / s > 1 ? 0 : 1 - (1 - b) / s;
        case 9:
            if (s <= 0.5f) return b - (1 - 2 * s) * b * (1 - b);
            t = b <= 0.25f ? ((16 * b - 12) * b + 4) * b : (float)sqrt(b);
            return b + (2 * s - 1) * (t - b);
        case 10: return b > s ? b - s : s - b;
        case 11: return b + s - 2 * b * s;
    }
    return s;
}

static float _mez_lum(float *c) { return 0.3f * c[0] + 0.59f * c[1] + 0.11f * c[2]; }
static float _mez_sat(float *c)
{
    float a = c[0], z = c[0]; LONG k;
    for (k = 1; k < 3; k++) { if (c[k] > a) a = c[k]; if (c[k] < z) z = c[k]; }
    return a - z;
}
static void _mez_con_lum(float *c, float l, float *r)
{
    float d = l - _mez_lum(c), n, x; LONG k;
    for (k = 0; k < 3; k++) r[k] = c[k] + d;
    n = x = r[0];
    for (k = 1; k < 3; k++) { if (r[k] < n) n = r[k]; if (r[k] > x) x = r[k]; }
    if (n < 0) for (k = 0; k < 3; k++) r[k] = l + (r[k] - l) * l / (l - n);
    if (x > 1) for (k = 0; k < 3; k++) r[k] = l + (r[k] - l) * (1 - l) / (x - l);
}
static void _mez_con_sat(float *c, float s, float *r)
{
    float n = c[0], x = c[0]; LONG k;
    for (k = 1; k < 3; k++) { if (c[k] < n) n = c[k]; if (c[k] > x) x = c[k]; }
    for (k = 0; k < 3; k++) r[k] = x > n ? (c[k] - n) * s / (x - n) : 0;
}

static void _mez_color(LONG modo, float *d, float *s, float *m)
{
    float t[3]; LONG k;
    if (modo == 12) { _mez_con_sat(s, _mez_sat(d), t); _mez_con_lum(t, _mez_lum(d), m); }
    else if (modo == 13) { _mez_con_sat(d, _mez_sat(s), t); _mez_con_lum(t, _mez_lum(d), m); }
    else if (modo == 14) _mez_con_lum(s, _mez_lum(d), m);
    else if (modo == 15) _mez_con_lum(d, _mez_lum(s), m);
    else for (k = 0; k < 3; k++) m[k] = _mez_uno(modo, d[k], s[k]);
}

LONG capa_fundir(LONG a, LONG b, LONG n, LONG modo)
{
    UBYTE *p = (UBYTE *)a, *q = (UBYTE *)b; LONG k;
    for (; n > 0; n--, p += 4, q += 4) {
        float s[3], d[3], m[3], pa, qa, ra;
        if (p[3] == 0) { p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; p[3] = q[3]; continue; }
        if (q[3] == 0) continue;
        pa = p[3] / 255.0f; qa = q[3] / 255.0f;
        for (k = 0; k < 3; k++) { s[k] = p[k] / 255.0f; d[k] = q[k] / 255.0f; }
        if (modo == 16) {
            ra = pa + qa > 1 ? 1 : pa + qa;
            for (k = 0; k < 3; k++) { float v = (s[k] * pa + d[k] * qa) / ra; p[k] = (UBYTE)((v > 1 ? 1 : v) * 255.0f + 0.5f); }
            p[3] = (UBYTE)(ra * 255.0f + 0.5f);
            continue;
        }
        _mez_color(modo, d, s, m);
        ra = pa + qa - pa * qa;
        for (k = 0; k < 3; k++) {
            float v = ((1 - qa) * pa * s[k] + qa * pa * m[k] + (1 - pa) * qa * d[k]) / ra;
            p[k] = (UBYTE)((v <= 0 ? 0 : v > 1 ? 1 : v) * 255.0f + 0.5f);
        }
        p[3] = (UBYTE)(ra * 255.0f + 0.5f);
    }
    return 0;
}

/* mix-blend-mode: los colores de a, mezclados con lo que tiene debajo (b); su opacidad, la misma: despues se pone encima como
   siempre (Compositing 1, 5.8) */
LONG capa_tinte(LONG a, LONG b, LONG n, LONG modo)
{
    UBYTE *p = (UBYTE *)a, *q = (UBYTE *)b; LONG k;
    for (; n > 0; n--, p += 4, q += 4) {
        float s[3], d[3], m[3], pa, qa;
        if (p[3] == 0 || q[3] == 0) continue;
        pa = p[3] / 255.0f; qa = q[3] / 255.0f;
        for (k = 0; k < 3; k++) { s[k] = p[k] / 255.0f; d[k] = q[k] / 255.0f; }
        if (modo == 16) for (k = 0; k < 3; k++) { float v = s[k] * pa + d[k]; m[k] = ((v > 1 ? 1 : v) - (1 - pa) * d[k]) / pa; }
        else _mez_color(modo, d, s, m);
        for (k = 0; k < 3; k++) {
            float v = (1 - qa) * s[k] + qa * m[k];
            p[k] = (UBYTE)((v <= 0 ? 0 : v > 1 ? 1 : v) * 255.0f + 0.5f);
        }
    }
    return 0;
}

/* src (w x h) en el centro de dst, con mg puntos mas por cada lado, que la repiten como en un espejo (backdrop-filter: blur()) */
LONG capa_espejo(LONG dst, LONG src, LONG w, LONG h, LONG mg)
{
    UBYTE *d = (UBYTE *)dst, *q; LONG i, j, x, y;
    for (j = -mg; j < h + mg; j++) {
        y = j % (2 * h); if (y < 0) y += 2 * h; if (y >= h) y = 2 * h - 1 - y;
        for (i = -mg; i < w + mg; i++, d += 4) {
            x = i % (2 * w); if (x < 0) x += 2 * w; if (x >= w) x = 2 * w - 1 - x;
            q = (UBYTE *)src + (y * w + x) * 4; d[0] = q[0]; d[1] = q[1]; d[2] = q[2]; d[3] = q[3];
        }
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

/* Las curvas suaves de lib/pintor.dash: cuánto entra cada lado de la fila f de una caja con esquinas de elipse, en 8
   subfilas, y lo que cubre de cada píxel. Los radios, en medios píxeles: 0-3 los de fuera, 4-7 los de dentro del borde,
   8-11 los de curva_entra */
#define CUR_SUB 8
static float _cur_rx[12], _cur_ry[12], _cur_l[CUR_SUB], _cur_r[CUR_SUB], _cur_il[CUR_SUB], _cur_ir[CUR_SUB];
static LONG _cur_w, _cur_anillo, _cur_lim[4];
LONG curva_radio(LONG k, LONG rx2, LONG ry2)
{
    if (rx2 <= 0 || ry2 <= 0) rx2 = ry2 = 0;
    _cur_rx[k] = (float)rx2 / 2.0f; _cur_ry[k] = (float)ry2 / 2.0f;
    return 0;
}
static float _cur_en(LONG base, LONG lado, float y, float h)
{
    LONG k = base + lado; float d = y, t;
    if (y >= _cur_ry[k]) { k = base + 3 - lado; d = h - y; }
    if (_cur_ry[k] <= 0 || d >= _cur_ry[k]) return 0;
    t = 1.0f - d / _cur_ry[k];
    return _cur_rx[k] * (1.0f - (float)sqrt(1.0f - t * t));
}
/* devuelve si la fila lleva también la curva de dentro (un borde de g px) */
LONG curva_fila(LONG w, LONG h, LONG g, LONG f)
{
    LONG k; float a = (float)w, m = 0, b = (float)w, n = 0, y, l, r;
    _cur_w = w;
    _cur_anillo = g > 0 && f >= g && f < h - g && w > 2 * g;
    for (k = 0; k < CUR_SUB; k++) {
        y = (float)f + ((float)k + 0.5f) / CUR_SUB;
        l = _cur_l[k] = _cur_en(0, 0, y, (float)h);
        r = _cur_r[k] = _cur_en(0, 1, y, (float)h);
        if (l < a) a = l;
        if (r < b) b = r;
        if (_cur_anillo) {
            l = _cur_il[k] = (float)g + _cur_en(4, 0, y - g, (float)(h - 2 * g));
            r = _cur_ir[k] = (float)g + _cur_en(4, 1, y - g, (float)(h - 2 * g));
        }
        if (l > m) m = l;
        if (r > n) n = r;
    }
    _cur_lim[0] = (LONG)a; _cur_lim[1] = (LONG)(m + 0.999f); _cur_lim[2] = (LONG)b; _cur_lim[3] = (LONG)(n + 0.999f);
    return _cur_anillo;
}
LONG curva_limite(LONG i) { return _cur_lim[i & 3]; }
static float _cur_parte(float v) { return v <= 0 ? 0 : v >= 1 ? 1 : v; }
LONG curva_cubre(LONG p)
{
    LONG k; float s = 0, v, a = (float)(p + 1), b = (float)(_cur_w - p);
    for (k = 0; k < CUR_SUB; k++) {
        v = _cur_parte(a - _cur_l[k]) + _cur_parte(b - _cur_r[k]) - 1.0f;
        if (v <= 0) continue;
        s += v;
        if (!_cur_anillo) continue;
        v = _cur_parte(a - _cur_il[k]) + _cur_parte(b - _cur_ir[k]) - 1.0f;
        if (v > 0) s -= v;
    }
    return (LONG)(s * 255.0f / CUR_SUB + 0.5f);
}
/* lo que entra el lado en la fila f: hasta donde la caja ya cubre del todo (dentro) o desde donde empieza a cubrir */
LONG curva_entra(LONG lado, LONG h, LONG f, LONG dentro)
{
    float a = _cur_en(8, lado, (float)f + 0.0625f, (float)h), b = _cur_en(8, lado, (float)f + 0.9375f, (float)h);
    if ((a < b) == (dentro != 0)) a = b;
    return (LONG)(dentro ? a + 0.999f : a);
}

/* Cuánto cubre (0-255) un rectángulo de esquinas redondas del píxel px, py; radios: tl, tr, br, bl, un byte cada uno */
/* (o, en negativo, los de elipse que puso capa_radio_poner: el hueco 0 o el 1) */
static LONG _cap_radio[16][2];
LONG capa_radio_poner(LONG i, LONG rx, LONG ry) { _cap_radio[i & 15][0] = rx; _cap_radio[i & 15][1] = ry; return 0; }
static ULONG _cap_cubre(LONG px, LONG py, LONG x, LONG y, LONG w, LONG h, ULONG radios, LONG menos)
{
    LONG r, izq, arr; float dx, dy, d;
    if (px < x || py < y || px >= x + w || py >= y + h) return 0;
    if (!radios) return 255;
    izq = px - x < w / 2; arr = py - y < h / 2;
    if ((LONG)radios < 0) {
        LONG k = (-1 - (LONG)radios) * 8, rx, ry; float nx, ny;
        /* (la esquina en la que cae: con radios distintos no basta con el cuarto de la caja) */
        for (r = 0; r < 4; r++) {
            izq = r == 0 || r == 3; arr = r < 2;
            rx = _cap_radio[k + r][0] - menos; ry = _cap_radio[k + r][1] - menos;
            if (rx <= 0 || ry <= 0) continue;
            dx = izq ? (float)(x + rx - px) - 0.5f : (float)(px - (x + w - rx)) + 0.5f;
            dy = arr ? (float)(y + ry - py) - 0.5f : (float)(py - (y + h - ry)) + 0.5f;
            if (dx <= 0 || dy <= 0) continue;
            nx = dx / rx; ny = dy / ry;
            d = (float)sqrt(nx * nx + ny * ny);
            d = (1.0f - d) * d / (float)sqrt(nx * nx / ((float)rx * rx) + ny * ny / ((float)ry * ry)) + 0.5f;
            if (d <= 0) return 0;
            return d >= 1 ? 255 : (ULONG)(d * 255.0f);
        }
        return 255;
    }
    r = (LONG)((radios >> (arr ? (izq ? 24 : 16) : (izq ? 0 : 8))) & 255) - menos;
    if (r <= 0) return 255;
    dx = izq ? (float)(x + r - px) - 0.5f : (float)(px - (x + w - r)) + 0.5f;
    dy = arr ? (float)(y + r - py) - 0.5f : (float)(py - (y + h - r)) + 0.5f;
    if (dx <= 0 || dy <= 0) return 255;
    d = (float)r - (float)sqrt(dx * dx + dy * dy) + 0.5f;
    if (d <= 0) return 0;
    return d >= 1 ? 255 : (ULONG)(d * 255.0f);
}

/* En la fila py, de ini a fin (sin incluirlo) la caja cubre del todo: ahí _cap_cubre da 255 y no hace falta preguntar punto a punto */
static void _cap_tramo(LONG py, LONG x, LONG y, LONG w, LONG h, ULONG radios, LONG menos, LONG *ini, LONG *fin)
{
    LONG a = x, b = x + w, m = x + w / 2, r, arr;
    *ini = *fin = x;
    if (py < y || py >= y + h || w <= 0) return;
    if ((LONG)radios < 0) {
        LONG k = (-1 - (LONG)radios) * 8;
        for (r = 0; r < 4; r++) {
            LONG rx = _cap_radio[k + r][0] - menos, ry = _cap_radio[k + r][1] - menos;
            if (rx <= 0 || ry <= 0) continue;
            if (r < 2 ? py >= y + ry : py < y + h - ry) continue;
            if (r == 0 || r == 3) { if (x + rx > a) a = x + rx; }
            else if (x + w - rx < b) b = x + w - rx;
        }
    } else if (radios) {
        arr = py - y < h / 2;
        r = (LONG)((radios >> (arr ? 24 : 0)) & 255) - menos;
        if (r > 0 && (arr ? py < y + r : py >= y + h - r)) { a = x + r; if (a > m) a = m; }
        r = (LONG)((radios >> (arr ? 16 : 8)) & 255) - menos;
        if (r > 0 && (arr ? py < y + r : py >= y + h - r)) { b = x + w - r; if (b < m) b = m; }
    }
    if (a < b) { *ini = a; *fin = b; }
}
#define _CAP_CUBRE(i, j, x, y, w, h, r, m, a, b) ((i) >= (a) && (i) < (b) ? 255UL : _cap_cubre(i, j, x, y, w, h, r, m))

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
    LONG i, j, a0, a1, g0 = 0, g1 = 0, r0 = 0, r1 = 0; ULONG c0 = 255UL * alfa / 255;
    for (j = y < 0 ? 0 : y; j < h && j < y + ch; j++) {
        _cap_tramo(j, x, y, cw, ch, (ULONG)radios, 0, &a0, &a1);
        if (g > 0) _cap_tramo(j, x + g, y + g, cw - 2 * g, ch - 2 * g, (ULONG)radios, g, &g0, &g1);
        if (_cap_hay) _cap_tramo(j, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0, &r0, &r1);
        for (i = x < 0 ? 0 : x; i < w && i < x + cw; i++) {
            ULONG c;
            if (g > 0 && i >= g0 && i < g1) { i = g1 - 1; continue; }   /* (el hueco del borde) */
            c = _CAP_CUBRE(i, j, x, y, cw, ch, (ULONG)radios, 0, a0, a1);
            if (c && g > 0) c = c * (255 - _cap_cubre(i, j, x + g, y + g, cw - 2 * g, ch - 2 * g, (ULONG)radios, g)) / 255;
            if (c && _cap_hay) c = c * _CAP_CUBRE(i, j, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0, r0, r1) / 255;
            if (c) _cap_sobre((UBYTE *)b + (j * w + i) * 4, (rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255, c == 255 ? c0 : c * alfa / 255);
        }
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
    LONG i, j, u, v, a0, a1, r0 = 0, r1 = 0, ue = sw / (iw > 0 ? iw : 1), ur = sw - ue * iw;
    if (iw <= 0 || ih <= 0 || sw <= 0 || sh <= 0) return 0;
    for (j = y < 0 ? 0 : y; j < h && j < y + ih; j++) {
        LONG v0 = (j - y) * sh / ih, v1 = (j - y + 1) * sh / ih;
        LONG un, uq; UBYTE *d;
        if (v1 <= v0) v1 = v0 + 1;
        _cap_tramo(j, x, y, iw, ih, (ULONG)radios, 0, &a0, &a1);
        if (_cap_hay) _cap_tramo(j, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0, &r0, &r1);
        /* (un, el píxel de src donde empieza el punto: suma y sigue, sin dividir en cada uno) */
        i = x < 0 ? 0 : x; un = (i - x) * sw / iw; uq = (i - x) * sw - un * iw; d = (UBYTE *)b + (j * w + i) * 4;
        for (; i < w && i < x + iw; i++, d += 4) {
            LONG u0 = un, u1;
            ULONG r = 0, g = 0, a = 0, z = 0, n = 0, c;
            un += ue; uq += ur; if (uq >= iw) { uq -= iw; un++; }
            u1 = un;
            c = _CAP_CUBRE(i, j, x, y, iw, ih, (ULONG)radios, 0, a0, a1);
            if (c && _cap_hay) c = c * _CAP_CUBRE(i, j, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0, r0, r1) / 255;
            if (!c) continue;
            if (u1 <= u0) u1 = u0 + 1;
            if (u1 == u0 + 1 && v1 == v0 + 1) {
                /* (uno solo: a su tamaño o más grande) */
                const UBYTE *p = (const UBYTE *)src + (v0 * sw + u0) * k;
                ULONG q = k == 4 ? p[3] : 255;
                if (q) _cap_sobre(d, p[0], p[1], p[2], c == 255 ? q : q == 255 ? c : q * c / 255);
                continue;
            }
            if (k != 4) {
                for (v = v0; v < v1; v++) {
                    const UBYTE *p = (const UBYTE *)src + (v * sw + u0) * k;
                    for (u = u0; u < u1; u++, p += k) { r += p[0]; g += p[1]; a += p[2]; }
                }
                n = (ULONG)(v1 - v0) * (u1 - u0);
                _cap_sobre(d, r / n, g / n, a / n, c);
                continue;
            }
            for (v = v0; v < v1; v++) {
                const UBYTE *p = (const UBYTE *)src + (v * sw + u0) * k;
                for (u = u0; u < u1; u++, p += k) {
                    ULONG q = k == 4 ? p[3] : 255;
                    r += p[0] * q; g += p[1] * q; a += p[2] * q; z += q; n++;
                }
            }
            if (z) _cap_sobre(d, r / z, g / z, a / z, z / n * c / 255);
        }
    }
    return 0;
}

/* La sombra difusa de una caja (box-shadow): x, y, cw, ch, sin contar lo difuminado; y lo que tapa la caja que la da (tx, ty,
   tw, th), sin pintar. La cobertura, por la distancia al borde: de dentro a fuera, en dos veces lo difuso */
LONG capa_sombra(LONG b, LONG w, LONG h, LONG x, LONG y, LONG cw, LONG ch, LONG radios, LONG difuso, LONG rgb, LONG alfa)
{
    LONG i, j, r = 0, m = difuso + 1, r0 = 0, r1 = 0, lado; ULONG tr = (rgb >> 16) & 255, tg = (rgb >> 8) & 255, tb = rgb & 255;
    float mx = (float)x + (float)cw / 2, my = (float)y + (float)ch / 2, dx, dy, dj, d, t, lw = (float)cw / 2, lh = (float)ch / 2;
    for (j = y - m < 0 ? 0 : y - m; j < h && j < y + ch + m; j++) {
        LONG recto = -1;                /* (lo que toca donde solo cuenta la altura: igual en toda la fila; -1, sin mirar) */
        UBYTE *p;
        if (_cap_hay) _cap_tramo(j, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0, &r0, &r1);
        dj = (float)j + 0.5f - my; dy = 0; lado = -1;
        i = x - m < 0 ? 0 : x - m; p = (UBYTE *)b + (j * w + i) * 4;
        for (; i < w && i < x + cw + m; i++, p += 4) {
            ULONG tapa, a;
            if (i >= r0 && i < r1) { p += (r1 - 1 - i) * 4; i = r1 - 1; continue; }
            tapa = _cap_hay ? _cap_cubre(i, j, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0) : 0;
            if (tapa >= 255) continue;
            dx = (float)i + 0.5f - mx;
            if (lado != (dx < 0 ? 0 : 1)) {
                /* (la esquina de este lado: en la fila solo hay dos) */
                lado = dx < 0 ? 0 : 1; recto = -1;
                if (radios < 0) {
                    r = (-1 - radios) * 8 + (dj < 0 ? (dx < 0 ? 0 : 1) : (dx < 0 ? 3 : 2));
                    r = _cap_radio[r][0] < _cap_radio[r][1] ? _cap_radio[r][0] : _cap_radio[r][1];
                } else
                r = (LONG)(((ULONG)radios >> (dj < 0 ? (dx < 0 ? 24 : 16) : (dx < 0 ? 0 : 8))) & 255);
                if (r < difuso) r = difuso;
                if (r > cw / 2) r = cw / 2;
                if (r > ch / 2) r = ch / 2;
                dy = (dj < 0 ? -dj : dj) - lh + r;
            }
            dx = (dx < 0 ? -dx : dx) - lw + r;
            if (dx <= 0 && dx <= dy && recto >= 0) a = (ULONG)recto;
            else {
                if (dx > 0 && dy > 0) d = (float)sqrt(dx * dx + dy * dy) - r;
                else d = (dx > dy ? dx : dy) - r;
                t = difuso > 0 ? ((float)difuso - d) / (float)(2 * difuso) : 0.5f - d;
                if (t <= 0) a = 0;
                else {
                    if (t > 1) t = 1;
                    if (difuso > 0) t = t * t * (3 - 2 * t);
                    a = (ULONG)(t * (float)alfa);
                }
                if (dx <= 0 && dx <= dy) recto = (LONG)a;
            }
            if (tapa) a = a * (255 - tapa) / 255;
            if (a) _cap_sobre(p, tr, tg, tb, a);
        }
    }
    return 0;
}

/* (de Dash, runtime/fontweb: dibuja las letras de una fuente de la web que a�n no se han escrito; otra fuente la deja como est�) */
void dash_fontweb_ready(void *font, const char *text, long n);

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
    dash_fontweb_ready((void *)f, texto, (long)strlen(texto));     /* (las de font_from_ttf se dibujan al pintarlas) */
#ifndef __amigaos__
    sola = !f->tf_CharLoc;      /* la topaz 8 del escritorio: ocho bytes por letra */
#endif
    if (!sola && (!f->tf_CharLoc || f->tf_HiChar < f->tf_LoChar)) return 0;
    /* (sin esto, una letra que solo sal�a en una l�nea cortada no se ve�a: "pers nliches Pro ekt" en morph.zone) */
    dash_fontweb_ready((void *)f, texto, (long)strlen(texto));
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

/* De que a que punto de una letra, contados desde donde empieza, hay tinta en esas filas (0, la de arriba): lo que un subrayado deja
   libre (text-decoration-skip-ink). (x0 + 1000) * 10000 + x1 + 1000, con x1 ya fuera; -1, nada */
LONG capa_rabo(LONG fuente, LONG estilo, LONG letra, LONG fila, LONG filas)
{
    const struct TextFont *f = (const struct TextFont *)fuente;
    const UBYTE *gris = NULL;
    char t[2];
    LONG i, bit0, ancho, kern, extra, fil, k, mod, de = 100000, a = -100000;
    ULONG loc;
    int sola = 0;
#ifndef __amigaos__
    sola = f && !f->tf_CharLoc;
#endif
    if (!f || !f->tf_CharData || (!sola && (!f->tf_CharLoc || letra < f->tf_LoChar || letra > f->tf_HiChar))) return -1;
    t[0] = (char)letra; t[1] = 0;
    dash_fontweb_ready((void *)f, t, 1);
    mod = (LONG)f->tf_Modulo * 8;
#ifndef __amigaos__
    if (f->tf_Message.mn_Node.ln_Name && strcmp(f->tf_Message.mn_Node.ln_Name, "dash-web-gris.font") == 0)
        gris = (const UBYTE *)f->tf_CharData + (size_t)f->tf_Modulo * f->tf_YSize;
#endif
    estilo &= ~(LONG)f->tf_Style;
    extra = estilo & 2 ? (f->tf_BoldSmear ? f->tf_BoldSmear : 1) : 0;
    i = sola ? letra : letra - f->tf_LoChar;
    loc = sola ? 8 : ((const ULONG *)f->tf_CharLoc)[i];
    bit0 = (LONG)(loc >> 16); ancho = (LONG)(loc & 0xFFFF);
    kern = f->tf_CharKern ? ((const WORD *)f->tf_CharKern)[i] : 0;
    for (fil = fila < 0 ? 0 : fila; fil < fila + filas && fil < (sola ? 8 : f->tf_YSize); fil++) {
        const UBYTE *bits = (const UBYTE *)f->tf_CharData + (sola ? i * 8 + fil : (size_t)fil * f->tf_Modulo);
        LONG x0 = kern + (estilo & 4 ? (f->tf_Baseline - fil) / 2 : 0);
        for (k = 0; k < ancho; k++) {
            LONG q = k + bit0;
            if (gris ? gris[fil * mod + q] < 48 : !(bits[q >> 3] & (0x80 >> (q & 7)))) continue;
            if (x0 + k < de) de = x0 + k;
            if (x0 + k + extra + 1 > a) a = x0 + k + extra + 1;
        }
    }
    return a < de ? -1 : (de + 1000) * 10000 + a + 1000;
}

/* El contorno de unas letras (-webkit-text-stroke), encima de dst: src es su capa, ya con sus letras, y medio la mitad del grosor en 1/256 de px. La
   distancia de cada punto al borde sale de la cobertura de los de alrededor: un punto a medias tiene el borde dentro */
LONG capa_trazo(LONG dst, LONG src, LONG w, LONG h, LONG medio, LONG rgb, LONG alfa)
{
    const UBYTE *s = (const UBYTE *)src;
    LONG lejos[13][13], r = medio / 256 + 1, x, y, i, j;
    if (r > 12) r = 12;
    for (j = 0; j <= r; j++) for (i = 0; i <= r; i++) {
        LONG q = (i * i + j * j) * 65536, d = 0, p;
        for (p = 4096; p; p >>= 1) if ((d + p) * (d + p) <= q) d += p;
        lejos[j][i] = d;
    }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        LONG a = s[(y * w + x) * 4 + 3], dentro = a >= 128, cerca = dentro ? (a < 255 ? a - 128 : 32767) : (a ? 128 - a : 32767), c;
        for (j = -r; j <= r; j++) for (i = -r; i <= r; i++) {
            LONG px = x + i, py = y + j, d = lejos[j < 0 ? -j : j][i < 0 ? -i : i], v = 0;
            if (d - 128 >= cerca) continue;
            if (px >= 0 && py >= 0 && px < w && py < h) v = s[(py * w + px) * 4 + 3];
            if (dentro ? v < 255 : v > 0) {
                d += dentro ? v - 128 : 128 - v;
                if (d < cerca) cerca = d;
            }
        }
        if (cerca < 0) cerca = 0;
        c = medio + 128 - cerca;
        if (c > 2 * medio) c = 2 * medio;
        if (c > 256) c = 256;
        if (c > 0) _cap_sobre((UBYTE *)dst + (y * w + x) * 4, (rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255, (ULONG)(c * alfa / 256));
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

/* Un plano con su transform (skew, perspective, preserve-3d): en dst (dw x dh), la capa src (w x h) vista por una homografía. La vuelta,
   de dst a src, en _cap_v: cada número, en dos mitades (parte entera por 2^-exp) */
static double _cap_v[9];
LONG capa_vuelta(LONG i, LONG n, LONG e) {
    double v = (double)n;   /* (sin ldexp: el runtime del Amiga no lo trae) */
    for (; e > 0; e--) v *= 0.5;
    for (; e < 0; e++) v += v;
    if (i >= 0 && i < 9) _cap_v[i] = v;
    return 0;
}
/* Lo de capa_plano sin perspectiva (scale, skew, matrix): lo que se mueve en src es igual en todos los puntos, y no hay que dividir */
static void _cap_llano(UBYTE *d, LONG dw, LONG dh, const UBYTE *s, LONG w, LONG h)
{
    double m[6], ux, uy, vx, vy, pu, pv, xa, xb, ya, yb, sx[4], tx[4], sy[4], ty[4]; LONG i, j, q;
    int cerca, grande;
    /* (una copia: leyéndola de _cap_v, el gcc del Amiga ponía a cero el registro que la señalaba y leía de la dirección 8;
       tools/mira_cero.py lo busca en cada compilación) */
    for (i = 0; i < 6; i++) m[i] = _cap_v[i];
    ux = fabs(m[0]); uy = fabs(m[1]); vx = fabs(m[3]); vy = fabs(m[4]);
    pu = ux > uy ? ux + uy * 0.5 : uy + ux * 0.5; pv = vx > vy ? vx + vy * 0.5 : vy + vx * 0.5;
    cerca = pu < 1.6 && pv < 1.6; grande = pu >= 64 || pv >= 64;
    for (j = 0; j < dh; j++) {
        double y = j + 0.5;
        ya = m[1] * y; yb = m[4] * y;
        for (q = 0; q < 4; q++) { y = j + (q + 0.5) / 4; sy[q] = m[1] * y; ty[q] = m[4] * y; }
        for (i = 0; i < dw; i++, d += 4) {
            double x = i + 0.5, u = m[0] * x + ya + m[2], v = m[3] * x + yb + m[5];
            d[0] = d[1] = d[2] = d[3] = 0;
            if (u < -pu || v < -pv || u > w + pu || v > h + pv) { if (!grande) continue; }
            else if (cerca && u > pu && v > pv && u < w - pu && v < h - pv) {
                double fu = u - 0.5, fv = v - 0.5; LONG a = (LONG)fu, b = (LONG)fv; ULONG fx, fy, r, g, z, t, f; const UBYTE *p; LONG dx = 4, dy = w * 4;
                if (fu < a) a--;
                if (fv < b) b--;
                fx = (ULONG)((fu - a) * 256.0); fy = (ULONG)((fv - b) * 256.0);
                p = s + ((b < 0 ? 0 : b) * w + (a < 0 ? 0 : a)) * 4;
                if (a < 0 || a + 1 >= w) dx = 0;
                if (b < 0 || b + 1 >= h) dy = 0;
                f = ((256 - fx) * (256 - fy) * p[3]) >> 8; r = p[0] * f; g = p[1] * f; z = p[2] * f; t = f;
                p += dx; f = (fx * (256 - fy) * p[3]) >> 8; r += p[0] * f; g += p[1] * f; z += p[2] * f; t += f;
                p += dy; f = (fx * fy * p[3]) >> 8; r += p[0] * f; g += p[1] * f; z += p[2] * f; t += f;
                p -= dx; f = ((256 - fx) * fy * p[3]) >> 8; r += p[0] * f; g += p[1] * f; z += p[2] * f; t += f;
                if (t == 65280) {
                    /* (los cuatro, opacos: r / 65280 es r / 256 / 255, y r / 256 no pasa de 65025) */
                    r >>= 8; g >>= 8; z >>= 8;
                    d[0] = (UBYTE)((r + 1 + (r >> 8)) >> 8); d[1] = (UBYTE)((g + 1 + (g >> 8)) >> 8); d[2] = (UBYTE)((z + 1 + (z >> 8)) >> 8); d[3] = 255;
                } else if (t) { d[0] = (UBYTE)(r / t); d[1] = (UBYTE)(g / t); d[2] = (UBYTE)(z / t); d[3] = (UBYTE)((t + 128) >> 8); }
                continue;
            }
            {   /* (el borde, o algo que encoge: 16 muestras) */
                ULONG r = 0, g = 0, z = 0, t = 0;
                for (q = 0; q < 4; q++) { xa = i + (q + 0.5) / 4; sx[q] = m[0] * xa; tx[q] = m[3] * xa; }
                for (q = 0; q < 16; q++) {
                    LONG a, b; const UBYTE *p;
                    xa = sx[q & 3] + sy[q >> 2] + m[2]; xb = tx[q & 3] + ty[q >> 2] + m[5];
                    if (xa < -1e-6 || xb < -1e-6 || xa > w + 1e-6 || xb > h + 1e-6) continue;
                    a = (LONG)xa; b = (LONG)xb;
                    if (a >= w) a = w - 1;
                    if (b >= h) b = h - 1;
                    p = s + (b * w + a) * 4;
                    r += p[0] * p[3]; g += p[1] * p[3]; z += p[2] * p[3]; t += p[3];
                }
                if (t) { d[0] = (UBYTE)(r / t); d[1] = (UBYTE)(g / t); d[2] = (UBYTE)(z / t); d[3] = (UBYTE)((t + 8) >> 4); }
            }
        }
    }
}

LONG capa_plano(LONG dst, LONG dw, LONG dh, LONG src, LONG w, LONG h)
{
    UBYTE *d = (UBYTE *)dst; const UBYTE *s = (const UBYTE *)src; const double *m = _cap_v; LONG i, j, q;
    if (m[6] == 0 && m[7] == 0 && m[8] == 1) { _cap_llano(d, dw, dh, s, w, h); return 0; }
    for (j = 0; j < dh; j++) for (i = 0; i < dw; i++, d += 4) {
        double x = i + 0.5, y = j + 0.5, k = m[6] * x + m[7] * y + m[8], u, v, ux, uy, vx, vy, pu, pv;
        d[0] = d[1] = d[2] = d[3] = 0;
        if (k > 1e-9) {
            u = (m[0] * x + m[1] * y + m[2]) / k; v = (m[3] * x + m[4] * y + m[5]) / k;
            /* (cuánto se mueve en src con un píxel de dst) */
            ux = fabs((m[0] - u * m[6]) / k); uy = fabs((m[1] - u * m[7]) / k); vx = fabs((m[3] - v * m[6]) / k); vy = fabs((m[4] - v * m[7]) / k);
            pu = ux > uy ? ux + uy * 0.5 : uy + ux * 0.5; pv = vx > vy ? vx + vy * 0.5 : vy + vx * 0.5;
            if (u < -pu || v < -pv || u > w + pu || v > h + pv) { if (pu < 64 && pv < 64) continue; }
            else if (u > pu && v > pv && u < w - pu && v < h - pv && pu < 1.6 && pv < 1.6) {
                /* (dentro y sin encoger: entre los cuatro vecinos) */
                double fu = u - 0.5, fv = v - 0.5; LONG a = (LONG)floor(fu), b = (LONG)floor(fv); ULONG fx = (ULONG)((fu - a) * 256.0), fy = (ULONG)((fv - b) * 256.0), r = 0, g = 0, z = 0, t = 0;
                for (q = 0; q < 4; q++) {
                    LONG xx = a + (q & 1), yy = b + (q >> 1); const UBYTE *p; ULONG f;
                    if (xx < 0) xx = 0; if (yy < 0) yy = 0; if (xx >= w) xx = w - 1; if (yy >= h) yy = h - 1;
                    p = s + (yy * w + xx) * 4;
                    f = ((q & 1) ? fx : 256 - fx) * ((q >> 1) ? fy : 256 - fy) * p[3];
                    r += p[0] * (f >> 8); g += p[1] * (f >> 8); z += p[2] * (f >> 8); t += f >> 8;
                }
                if (t) { d[0] = (UBYTE)(r / t); d[1] = (UBYTE)(g / t); d[2] = (UBYTE)(z / t); d[3] = (UBYTE)((t + 128) >> 8); }
                continue;
            }
        }
        {   /* (el borde, o algo que encoge: 16 muestras) */
            ULONG r = 0, g = 0, z = 0, t = 0;
            for (q = 0; q < 16; q++) {
                double xx = i + ((q & 3) + 0.5) / 4, yy = j + ((q >> 2) + 0.5) / 4, kk = m[6] * xx + m[7] * yy + m[8]; LONG a, b; const UBYTE *p;
                if (kk <= 1e-9) continue;
                u = (m[0] * xx + m[1] * yy + m[2]) / kk; v = (m[3] * xx + m[4] * yy + m[5]) / kk;
                if (u < -1e-6 || v < -1e-6 || u > w + 1e-6 || v > h + 1e-6) continue;
                a = (LONG)u; b = (LONG)v;
                if (a >= w) a = w - 1; if (b >= h) b = h - 1;
                p = s + (b * w + a) * 4;
                r += p[0] * p[3]; g += p[1] * p[3]; z += p[2] * p[3]; t += p[3];
            }
            if (t) { d[0] = (UBYTE)(r / t); d[1] = (UBYTE)(g / t); d[2] = (UBYTE)(z / t); d[3] = (UBYTE)((t + 8) >> 4); }
        }
    }
    return 0;
}

/* clip-path: los puntos de un pol�gono, en 1/16 de p�xel */
#define CAP_PUNTOS 1024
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
    LONG i, j, a0, a1, r0 = 0, r1 = 0; float fx = vx / 65536.0f, fy = vy / 65536.0f, k, en, dy;
    if (largo < 1) largo = 1;
    k = 256.0f / (float)largo;
    for (j = y < 0 ? 0 : y; j < h && j < y + ch; j++) {
        _cap_tramo(j, x, y, cw, ch, (ULONG)radios, 0, &a0, &a1);
        if (_cap_hay) _cap_tramo(j, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0, &r0, &r1);
        i = x < 0 ? 0 : x; en = (float)(i - x) + 0.5f - cw / 2.0f; dy = ((float)(j - y) + 0.5f - ch / 2.0f) * fy;
        for (; i < w && i < x + cw; i++, en += 1.0f) {
            ULONG c = _CAP_CUBRE(i, j, x, y, cw, ch, (ULONG)radios, 0, a0, a1), t; LONG q;
            if (c && _cap_hay) c = c * _CAP_CUBRE(i, j, _cap_rx, _cap_ry, _cap_rw, _cap_rh, _cap_rr, 0, r0, r1) / 255;
            if (!c) continue;
            q = (LONG)((en * fx + dy + largo / 2.0f) * k);
            q = q < 0 ? 0 : q > 255 ? 255 : q;
            t = _cap_tono[q];
            _cap_sobre((UBYTE *)b + (j * w + i) * 4, (t >> 16) & 255, (t >> 8) & 255, t & 255, c * _cap_tono_a[q] / 255);
        }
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
/* Dónde cambia el color: desde _ric_t0[i] (en la escala de t), el tono _ric_m[i]. En una fila hay pocos cambios, y rellenar los
   tramos cuesta mucho menos que una raíz por punto: el fondo de una página entera, en el Amiga, 1,6 segundos */
static LONG _ric_cambios; static float _ric_t0[1026]; static UWORD _ric_m[1026];
static void _ric_buscar_cambios(float a, float esc)
{
    LONG m, v = 0, n = 1;
    _ric_m[0] = 0;
    for (m = 1; m <= 1025; m++) {
        if (esc <= 0 && m < 1025) continue;
        if (_ric_tono[m][0] == _ric_tono[v][0] && _ric_tono[m][1] == _ric_tono[v][1] && _ric_tono[m][2] == _ric_tono[v][2]
            && _ric_tono[m][3] == _ric_tono[v][3]) continue;
        _ric_t0[n] = esc <= 0 ? a : a + (m - 1) / esc; _ric_m[n++] = (UWORD)m; v = m;
    }
    _ric_cambios = n;
}
static void _ric_llenar(UBYTE *d, LONG n, LONG k, const UBYTE *o)
{
    if (n <= 0) return;
    if (k == 4) { ULONG v, *q = (ULONG *)d; memcpy(&v, o, 4); while (n-- > 0) *q++ = v; }
    else { UBYTE r = o[0], g = o[1], z = o[2]; while (n-- > 0) { d[0] = r; d[1] = g; d[2] = z; d += 3; } }
}
static LONG _ric_tope(float x, LONG w) { return x <= 0 ? 0 : x >= w ? w : (LONG)x; }
/* Los puntos 0..w - 1 de una fila (el primero, a x0 del centro), por tramos. radial: t = raíz((x p)2 + (y q)2); si no, x p + y q + 1/2 */
static void _ric_fila(UBYTE *d, LONG w, LONG k, LONG radial, float x0, float y, float p, float q)
{
    LONG i = 0, de = 0, izq = w, der = 0, medio = 0, n = _ric_cambios;
    float v = radial ? y * y * q * q : y * q + 0.5f;
    if (radial) { medio = _ric_tope((float)ceil(-x0), w); izq = medio; der = medio; }
    if (!radial && p == 0) {
        while (i + 1 < n && v >= _ric_t0[i + 1]) i++;
        _ric_llenar(d, w, k, _ric_tono[_ric_m[i]]);
        return;
    }
    /* [izq, medio) y [medio, der): lo que ya está; de: el color de lo que sigue */
    for (i = 1; i <= n; i++) {
        LONG a = 0, b = w; const UBYTE *o = _ric_tono[_ric_m[de]];
        if (i < n) {
            float x, t = _ric_t0[i];
            if (radial) {
                if (t <= 0 || t * t <= v) { de = i; continue; }
                x = (float)sqrt(t * t - v) / p;
                b = _ric_tope((float)ceil(x - x0), w); a = _ric_tope((float)floor(-x - x0) + 1, w);
            } else {
                x = (t - v) / p - x0;
                if (p > 0) b = _ric_tope((float)ceil(x), w); else a = _ric_tope((float)floor(x) + 1, w);
            }
        }
        if (radial || p > 0) { _ric_llenar(d + der * k, b - der, k, o); if (b > der) der = b; }
        if (radial || p < 0) { _ric_llenar(d + a * k, izq - a, k, o); if (a < izq) izq = a; }
        if (radial ? der >= w && izq <= 0 : p > 0 ? der >= w : izq <= 0) return;
        de = i;
    }
}
LONG capa_rica(LONG b, LONG w, LONG h, LONG k, LONG fila, LONG tipo, LONG repite, LONG cx16, LONG cy16, LONG p16, LONG q16,
    LONG sw, LONG sh, LONG ox, LONG oy, LONG rep)
{
    float cx = cx16 / 256.0f, cy = cy16 / 256.0f, p = p16 / 16777216.0f, q = q16 / 16777216.0f, a, z, esc;
    LONG i, j, m, c, tramos;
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
    if (rep & 1) { ox %= sw; if (ox > 0) ox -= sw; }
    if (!repite) _ric_buscar_cambios(a, esc);
    tramos = !repite && tipo != 2 && !(ox && (rep & 1)) && _ric_cambios < sw / 2 && (tipo == 0 || (p > 0 && q > 0));
    for (j = 0; j < h; j++) {
        UBYTE *d = (UBYTE *)b + j * w * k;
        LONG ty = fila + j - oy; float y;
        if (rep & 2) {
            if (j >= sh) { UBYTE *de = d - sh * w * k; for (i = w * k; i > 0; i--) *d++ = *de++; continue; }
            ty %= sh; if (ty < 0) ty += sh;
        } else if (ty < 0 || ty >= sh) { for (i = w * k; i > 0; i--) *d++ = 0; continue; }
        y = ty + 0.5f - cy;
        if (tramos) {
            LONG de = ox > 0 ? ox : 0, a1 = ox + sw < w ? ox + sw : w;
            if (de > w) de = w;
            if (a1 < de) a1 = de;
            for (i = de * k; i > 0; i--) *d++ = 0;
            _ric_fila(d, a1 - de, k, tipo, de - ox + 0.5f - cx, y, p, q);
            d += (a1 - de) * k;
            if (rep & 1) for (i = (w - a1) * k; i > 0; i--, d++) *d = d[-sw * k];
            else for (i = (w - a1) * k; i > 0; i--) *d++ = 0;
            continue;
        }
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
