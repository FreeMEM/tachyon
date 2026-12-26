/* ==== lib/fuente_web.dash ==== */
/* Una fuente variable (OpenType: fvar, avar y gvar) hecha una de un solo peso: el fichero que lee font_from_ttf, que solo
   sabe de la letra de fábrica. Solo lleva los glifos que Tachyon puede pintar (los demás, vacíos) y las tablas que hacen
   falta para medir y dibujar; los otros ejes (opsz, wdth, slnt), en su valor de fábrica. Se incluye en tachyon.c.
   El paso de WOFF2 a TrueType es el de Dash (runtime/fontweb/dash_fontweb.c), que no se puede llamar desde aquí. */
#include <brotli/decode.h>

static ULONG _fv_u32(const UBYTE *p) { return ((ULONG)p[0] << 24) | ((ULONG)p[1] << 16) | ((ULONG)p[2] << 8) | p[3]; }
static UWORD _fv_u16(const UBYTE *p) { return (UWORD)((p[0] << 8) | p[1]); }
static WORD _fv_s16(const UBYTE *p) { return (WORD)_fv_u16(p); }
static void _fv_p32(UBYTE *p, ULONG v) { p[0] = v >> 24; p[1] = v >> 16; p[2] = v >> 8; p[3] = v; }
static void _fv_p16(UBYTE *p, UWORD v) { p[0] = v >> 8; p[1] = v; }

/* === WOFF 2.0 (tarea 37g): Brotli (third_party/brotli) y la reconstrucción de glyf/loca y hmtx transformadas === */

static const char *_fv2_tags[63] = {
    "cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca", "prep", "CFF ",
    "VORG", "EBDT", "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea", "vmtx", "BASE", "GDEF", "GPOS",
    "GSUB", "EBSC", "JSTF", "MATH", "CBDT", "CBLC", "COLR", "CPAL", "SVG ", "sbix", "acnt", "avar", "bdat", "bloc",
    "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar", "gvar", "hsty", "just", "lcar", "mort", "morx", "opbd", "prop",
    "trak", "Zapf", "Silf", "Glat", "Gloc", "Feat", "Sill"};

#define _FV2_GLYF 0x676C7966UL
#define _FV2_LOCA 0x6C6F6361UL
#define _FV2_HMTX 0x686D7478UL
#define _FV2_HEAD 0x68656164UL
#define _FV2_HHEA 0x68686561UL
#define _FV2_MAXP 0x6D617870UL

/* Un lector con límite: ok a 0 en cuanto se pasa */
typedef struct { const UBYTE *p; ULONG n, i; int ok; } _Fv2L;
static ULONG _fv2_u8(_Fv2L *l) { if (l->i + 1 > l->n) { l->ok = 0; return 0; } return l->p[l->i++]; }
static ULONG _fv2_u16(_Fv2L *l) { ULONG v; if (l->i + 2 > l->n) { l->ok = 0; return 0; } v = _fv_u16(l->p + l->i); l->i += 2; return v; }
static ULONG _fv2_u32(_Fv2L *l) { ULONG v; if (l->i + 4 > l->n) { l->ok = 0; return 0; } v = _fv_u32(l->p + l->i); l->i += 4; return v; }
static LONG _fv2_s16(_Fv2L *l) { return (WORD)_fv2_u16(l); }
static ULONG _fv2_base128(_Fv2L *l) {
    ULONG v = 0, b; int k;
    for (k = 0; k < 5; k++) {
        b = _fv2_u8(l);
        if (k == 0 && b == 0x80) { l->ok = 0; return 0; }
        if (v & 0xFE000000UL) { l->ok = 0; return 0; }
        v = (v << 7) | (b & 0x7F);
        if (!(b & 0x80)) return v;
    }
    l->ok = 0;
    return 0;
}
static ULONG _fv2_255(_Fv2L *l) {
    ULONG c = _fv2_u8(l);
    if (c == 253) return _fv2_u16(l);
    if (c == 255) return _fv2_u8(l) + 253;
    if (c == 254) return _fv2_u8(l) + 506;
    return c;
}
static const UBYTE *_fv2_bytes(_Fv2L *l, ULONG n) { const UBYTE *r; if (n > l->n - l->i) { l->ok = 0; return NULL; } r = l->p + l->i; l->i += n; return r; }

/* Un búfer que crece */
typedef struct { UBYTE *p; ULONG n, cap; int ok; } _Fv2B;
static void _fv2_cabe(_Fv2B *b, ULONG mas) {
    UBYTE *q; ULONG c;
    if (!b->ok || b->n + mas <= b->cap) return;
    c = b->cap ? b->cap * 2 : 4096;
    while (c < b->n + mas) c *= 2;
    if (!(q = (UBYTE *)malloc(c))) { b->ok = 0; return; }
    if (b->p) { memcpy(q, b->p, b->n); free(b->p); }
    b->p = q; b->cap = c;
}
static void _fv2_w8(_Fv2B *b, ULONG v) { _fv2_cabe(b, 1); if (b->ok) b->p[b->n++] = (UBYTE)v; }
static void _fv2_w16(_Fv2B *b, ULONG v) { _fv2_cabe(b, 2); if (b->ok) { _fv_p16(b->p + b->n, (UWORD)v); b->n += 2; } }
/* (d es NULL si la fuente está cortada: _fv2_bytes) */
static void _fv2_wb(_Fv2B *b, const UBYTE *d, ULONG n) { if (n && !d) { b->ok = 0; return; } _fv2_cabe(b, n); if (b->ok && n) { memcpy(b->p + b->n, d, n); b->n += n; } }

/* El desplazamiento de un punto de la tabla de tripletes de la especificación (5.2) */
static LONG _fv2_signo(ULONG f, LONG v) { return (f & 1) ? v : -v; }
static int _fv2_triplete(_Fv2L *g, ULONG f, LONG *dx, LONG *dy) {
    ULONG a, b, c, d;
    if (f < 10) { a = _fv2_u8(g); *dx = 0; *dy = _fv2_signo(f, ((f & 14) << 7) + a); }
    else if (f < 20) { a = _fv2_u8(g); *dx = _fv2_signo(f, (((f - 10) & 14) << 7) + a); *dy = 0; }
    else if (f < 84) { ULONG b0 = f - 20; a = _fv2_u8(g); *dx = _fv2_signo(f, 1 + (b0 & 0x30) + (a >> 4)); *dy = _fv2_signo(f >> 1, 1 + ((b0 & 0x0c) << 2) + (a & 0x0f)); }
    else if (f < 120) { ULONG b0 = f - 84; a = _fv2_u8(g); b = _fv2_u8(g); *dx = _fv2_signo(f, 1 + ((b0 / 12) << 8) + a); *dy = _fv2_signo(f >> 1, 1 + (((b0 % 12) >> 2) << 8) + b); }
    else if (f < 124) { a = _fv2_u8(g); b = _fv2_u8(g); c = _fv2_u8(g); *dx = _fv2_signo(f, (a << 4) + (b >> 4)); *dy = _fv2_signo(f >> 1, ((b & 0x0f) << 8) + c); }
    else { a = _fv2_u8(g); b = _fv2_u8(g); c = _fv2_u8(g); d = _fv2_u8(g); *dx = _fv2_signo(f, (a << 8) + b); *dy = _fv2_signo(f >> 1, (c << 8) + d); }
    return g->ok;
}

/* glyf transformada -> glyf y loca de TrueType (5.1 y 5.3); 0 si no se puede */
static int _fv2_glyf(const UBYTE *t, ULONG n, _Fv2B *glyf, _Fv2B *loca, ULONG *formato_loca, ULONG *num_glifos, WORD **xmins) {
    _Fv2L h = {t, n, 0, 1}, nc, np, fl, gs, cs, bb, is;
    ULONG opciones, glifos, formato, tam[7], pos, i, k, bitmap_len;
    const UBYTE *bitmap;
    LONG *pts = NULL; ULONG cap_pts = 0;
    _fv2_u16(&h); opciones = _fv2_u16(&h); glifos = _fv2_u16(&h); formato = _fv2_u16(&h);
    for (k = 0; k < 7; k++) tam[k] = _fv2_u32(&h);
    if (!h.ok || glifos == 0) return 0;
    pos = h.i;
    for (k = 0; k < 7; k++) if (tam[k] > n - pos) return 0; else pos += tam[k];
    pos = h.i;
    nc.p = t + pos; nc.n = tam[0]; nc.i = 0; nc.ok = 1; pos += tam[0];
    np.p = t + pos; np.n = tam[1]; np.i = 0; np.ok = 1; pos += tam[1];
    fl.p = t + pos; fl.n = tam[2]; fl.i = 0; fl.ok = 1; pos += tam[2];
    gs.p = t + pos; gs.n = tam[3]; gs.i = 0; gs.ok = 1; pos += tam[3];
    cs.p = t + pos; cs.n = tam[4]; cs.i = 0; cs.ok = 1; pos += tam[4];
    bb.p = t + pos; bb.n = tam[5]; bb.i = 0; bb.ok = 1; pos += tam[5];
    is.p = t + pos; is.n = tam[6]; is.i = 0; is.ok = 1;
    (void)opciones;
    bitmap_len = ((glifos + 31) >> 5) << 2;
    bitmap = _fv2_bytes(&bb, bitmap_len);
    if (!bitmap) return 0;
    if (!(*xmins = (WORD *)calloc(glifos, sizeof(WORD)))) return 0;
    for (i = 0; i < glifos; i++) {
        LONG ncont = _fv2_s16(&nc);
        int con_caja = (bitmap[i >> 3] >> (7 - (i & 7))) & 1;
        ULONG inicio = glyf->n;
        if (formato) { _fv2_w16(loca, inicio >> 16); _fv2_w16(loca, inicio & 0xFFFF); } else _fv2_w16(loca, inicio >> 1);
        if (ncont == 0) {
            /* vacío */
        } else if (ncont > 0) {
            ULONG total = 0, j; LONG x = 0, y = 0, xmin = 0x7FFF, ymin = 0x7FFF, xmax = -0x8000, ymax = -0x8000, ilen;
            ULONG ends_pos;
            const UBYTE *ins;
            _fv2_w16(glyf, (ULONG)ncont);
            ends_pos = glyf->n;
            _fv2_w16(glyf, 0); _fv2_w16(glyf, 0); _fv2_w16(glyf, 0); _fv2_w16(glyf, 0);   /* la caja, luego */
            for (j = 0; j < (ULONG)ncont; j++) { total += _fv2_255(&np); _fv2_w16(glyf, total - 1); }
            if (total > 65535 || total > fl.n) { glyf->ok = 0; break; }      /* (cada punto trae su byte de marcas) */
            if (total > cap_pts) {
                if (pts) free(pts);
                cap_pts = total + 64;
                if (!(pts = (LONG *)malloc(cap_pts * 3 * sizeof(LONG)))) { cap_pts = 0; glyf->ok = 0; break; }
            }
            for (j = 0; j < total; j++) {
                ULONG f = _fv2_u8(&fl); LONG dx, dy;
                if (!_fv2_triplete(&gs, f & 0x7F, &dx, &dy)) break;
                x += dx; y += dy;
                if (x < xmin) xmin = x; if (x > xmax) xmax = x; if (y < ymin) ymin = y; if (y > ymax) ymax = y;
                pts[j * 3] = (f & 0x80) ? 0 : 1; pts[j * 3 + 1] = dx; pts[j * 3 + 2] = dy;
            }
            ilen = _fv2_255(&gs);
            ins = _fv2_bytes(&is, ilen);
            if (!fl.ok || !gs.ok || !is.ok || !np.ok) { glyf->ok = 0; break; }
            _fv2_w16(glyf, ilen); _fv2_wb(glyf, ins, ilen);
            for (j = 0; j < total; j++) _fv2_w8(glyf, pts[j * 3]);        /* en la curva o no; x e y de 2 bytes */
            for (j = 0; j < total; j++) _fv2_w16(glyf, (ULONG)(pts[j * 3 + 1] & 0xFFFF));
            for (j = 0; j < total; j++) _fv2_w16(glyf, (ULONG)(pts[j * 3 + 2] & 0xFFFF));
            if (con_caja) { xmin = _fv2_s16(&bb); ymin = _fv2_s16(&bb); xmax = _fv2_s16(&bb); ymax = _fv2_s16(&bb); }
            else if (total == 0) xmin = ymin = xmax = ymax = 0;
            if (glyf->ok) {
                _fv_p16(glyf->p + ends_pos, (UWORD)xmin); _fv_p16(glyf->p + ends_pos + 2, (UWORD)ymin);
                _fv_p16(glyf->p + ends_pos + 4, (UWORD)xmax); _fv_p16(glyf->p + ends_pos + 6, (UWORD)ymax);
            }
            (*xmins)[i] = (WORD)xmin;
        } else {
            /* compuesto: su caja siempre explícita; los componentes tal cual; instrucciones si las lleva */
            ULONG flags, desde, con_ins = 0; LONG xmin;
            _fv2_w16(glyf, 0xFFFF);
            xmin = _fv2_s16(&bb);
            _fv2_w16(glyf, (ULONG)xmin & 0xFFFF);
            _fv2_w16(glyf, (ULONG)_fv2_s16(&bb) & 0xFFFF); _fv2_w16(glyf, (ULONG)_fv2_s16(&bb) & 0xFFFF); _fv2_w16(glyf, (ULONG)_fv2_s16(&bb) & 0xFFFF);
            (*xmins)[i] = (WORD)xmin;
            do {
                ULONG extra;
                desde = cs.i;
                flags = _fv2_u16(&cs);
                _fv2_u16(&cs);
                extra = (flags & 0x0001) ? 4 : 2;
                if (flags & 0x0008) extra += 2; else if (flags & 0x0040) extra += 4; else if (flags & 0x0080) extra += 8;
                if (!_fv2_bytes(&cs, extra)) break;
                if (flags & 0x0100) con_ins = 1;
                _fv2_wb(glyf, cs.p + desde, cs.i - desde);
            } while (cs.ok && (flags & 0x0020));
            if (con_ins) {
                ULONG ilen = _fv2_255(&gs);
                const UBYTE *ins = _fv2_bytes(&is, ilen);
                _fv2_w16(glyf, ilen); _fv2_wb(glyf, ins, ilen);
            }
            if (!cs.ok || !bb.ok || !gs.ok || !is.ok) { glyf->ok = 0; break; }
        }
        while (glyf->n & 3) _fv2_w8(glyf, 0);
        if (!nc.ok || !glyf->ok || !loca->ok) break;
    }
    if (pts) free(pts);
    if (formato) { _fv2_w16(loca, glyf->n >> 16); _fv2_w16(loca, glyf->n & 0xFFFF); } else _fv2_w16(loca, glyf->n >> 1);
    *formato_loca = formato;
    *num_glifos = glifos;
    return nc.ok && glyf->ok && loca->ok && i == glifos;
}

/* hmtx transformada (5.4) -> hmtx: los lsb que faltan son el xMin de cada glifo */
static int _fv2_hmtx(const UBYTE *t, ULONG n, ULONG num_h, ULONG glifos, const WORD *xmins, _Fv2B *out) {
    _Fv2L l = {t, n, 0, 1};
    ULONG flags = _fv2_u8(&l), i;
    const UBYTE *aw = _fv2_bytes(&l, num_h * 2), *lsb = NULL, *lsb2 = NULL;
    if (!(flags & 1)) lsb = _fv2_bytes(&l, num_h * 2);
    if (!(flags & 2)) lsb2 = _fv2_bytes(&l, (glifos - num_h) * 2);
    if (!l.ok || num_h > glifos || !xmins) return 0;
    for (i = 0; i < num_h; i++) { _fv2_wb(out, aw + i * 2, 2); if (lsb) _fv2_wb(out, lsb + i * 2, 2); else _fv2_w16(out, (UWORD)xmins[i]); }
    for (i = num_h; i < glifos; i++) { if (lsb2) _fv2_wb(out, lsb2 + (i - num_h) * 2, 2); else _fv2_w16(out, (UWORD)xmins[i]); }
    return out->ok;
}

/* WOFF 2.0 a TrueType; NULL si no se puede (colecciones, CFF transformado...) */
static UBYTE *_fv_de_woff2(const UBYTE *w, LONG largo, LONG *salida) {
    _Fv2L h = {w, (ULONG)largo, 0, 1};
    ULONG flavor, ntab, comp_size, i, total = 0, pos, glifos = 0, formato_loca = 0, num_h = 0, potencia = 1, exponente = 0;
    ULONG tags[64], orig[64], trans[64], ver[64], off[64], fin[64];
    size_t dec_size;
    UBYTE *dec = NULL, *s = NULL;
    _Fv2B glyf = {NULL, 0, 0, 1}, loca = {NULL, 0, 0, 1}, hmtx = {NULL, 0, 0, 1};
    WORD *xmins = NULL;
    int i_glyf = -1, i_loca = -1, i_hmtx = -1, i_hhea = -1, i_head = -1;
    if (_fv2_u32(&h) != 0x774F4632) return NULL;
    flavor = _fv2_u32(&h);
    _fv2_u32(&h);
    ntab = _fv2_u16(&h);
    _fv2_u16(&h); _fv2_u32(&h);
    comp_size = _fv2_u32(&h);
    h.i = 48;
    if (!h.ok || ntab == 0 || ntab > 64 || flavor == 0x74746366) return NULL;
    for (i = 0; i < ntab; i++) {
        ULONG f = _fv2_u8(&h), idx = f & 63;
        if (idx == 63) tags[i] = _fv2_u32(&h);
        else tags[i] = _fv_u32((const UBYTE *)_fv2_tags[idx]);
        ver[i] = (f >> 6) & 3;
        orig[i] = _fv2_base128(&h);
        trans[i] = orig[i];
        if (((tags[i] == _FV2_GLYF || tags[i] == _FV2_LOCA) && ver[i] == 0) || (tags[i] == _FV2_HMTX && ver[i] == 1)) trans[i] = _fv2_base128(&h);
        else if ((tags[i] == _FV2_GLYF || tags[i] == _FV2_LOCA) ? ver[i] != 3 : ver[i] != 0) return NULL;   /* transformación que no conoce */
        if (trans[i] > 16UL * 1024 * 1024 - total) return NULL;
        off[i] = total;
        total += trans[i];
        if (tags[i] == _FV2_GLYF) i_glyf = i;
        if (tags[i] == _FV2_LOCA) i_loca = i;
        if (tags[i] == _FV2_HMTX) i_hmtx = i;
        if (tags[i] == _FV2_HHEA) i_hhea = i;
        if (tags[i] == _FV2_HEAD) i_head = i;
    }
    if (!h.ok || total == 0 || comp_size > (ULONG)largo - h.i) return NULL;
    if (!(dec = (UBYTE *)malloc(total))) return NULL;
    dec_size = total;
    if (BrotliDecoderDecompress(comp_size, w + h.i, &dec_size, dec) != BROTLI_DECODER_RESULT_SUCCESS || dec_size != total) { free(dec); return NULL; }
    /* glyf/loca transformadas: se rehacen */
    if (i_glyf >= 0 && ver[i_glyf] == 0) {
        if (i_loca < 0 || !_fv2_glyf(dec + off[i_glyf], trans[i_glyf], &glyf, &loca, &formato_loca, &glifos, &xmins)) goto mal;
    }
    if (i_hmtx >= 0 && ver[i_hmtx] == 1) {
        if (i_hhea < 0 || trans[i_hhea] < 36 || !xmins) goto mal;
        num_h = _fv_u16(dec + off[i_hhea] + 34);
        if (!_fv2_hmtx(dec + off[i_hmtx], trans[i_hmtx], num_h, glifos, xmins, &hmtx)) goto mal;
    }
    /* el tamaño de cada tabla en la fuente de salida */
    for (i = 0; i < ntab; i++) {
        fin[i] = trans[i];
        if ((int)i == i_glyf && glyf.p) fin[i] = glyf.n;
        else if ((int)i == i_loca && loca.p) fin[i] = loca.n;
        else if ((int)i == i_hmtx && hmtx.p) fin[i] = hmtx.n;
    }
    pos = 12 + 16 * ntab;
    for (i = 0; i < ntab; i++) pos += (fin[i] + 3) & ~3UL;
    if (!(s = (UBYTE *)calloc(1, pos))) goto mal;
    *salida = pos;
    while (potencia * 2 <= ntab) { potencia *= 2; exponente++; }
    _fv_p32(s, flavor);
    _fv_p16(s + 4, ntab);
    _fv_p16(s + 6, potencia * 16);
    _fv_p16(s + 8, exponente);
    _fv_p16(s + 10, ntab * 16 - potencia * 16);
    pos = 12 + 16 * ntab;
    {
        /* el directorio, por etiqueta (como pide TrueType) */
        ULONG orden[64], j, k;
        for (i = 0; i < ntab; i++) orden[i] = i;
        for (i = 1; i < ntab; i++) for (j = i; j > 0 && tags[orden[j - 1]] > tags[orden[j]]; j--) { k = orden[j]; orden[j] = orden[j - 1]; orden[j - 1] = k; }
        for (j = 0; j < ntab; j++) {
            const UBYTE *src;
            i = orden[j];
            src = dec + off[i];
            if ((int)i == i_glyf && glyf.p) src = glyf.p;
            else if ((int)i == i_loca && loca.p) src = loca.p;
            else if ((int)i == i_hmtx && hmtx.p) src = hmtx.p;
            _fv_p32(s + 12 + 16 * j, tags[i]);
            _fv_p32(s + 12 + 16 * j + 8, pos);
            _fv_p32(s + 12 + 16 * j + 12, fin[i]);
            memcpy(s + pos, src, fin[i]);
            if ((int)i == i_head && loca.p && fin[i] >= 54) _fv_p16(s + pos + 50, (UWORD)formato_loca);
            pos += (fin[i] + 3) & ~3UL;
        }
    }
    free(dec);
    if (glyf.p) free(glyf.p);
    if (loca.p) free(loca.p);
    if (hmtx.p) free(hmtx.p);
    if (xmins) free(xmins);
    return s;
mal:
    free(dec);
    if (glyf.p) free(glyf.p);
    if (loca.p) free(loca.p);
    if (hmtx.p) free(hmtx.p);
    if (xmins) free(xmins);
    return NULL;
}

/* === La letra de un peso === */

#define _FV_EJES 16
typedef struct { const UBYTE *p; ULONG n; } _FvT;
typedef struct {
    _FvT glyf, loca, gvar;
    int largo_loca, ejes, largas;
    ULONG glifos, compartidas, datos, sueltas;
    float v[_FV_EJES];
    _Fv2B sal;                      /* la glyf nueva */
    ULONG *donde;                   /* dónde queda cada glifo en ella */
    ULONG *cuanto;
    WORD *caja;                     /* xmin, ymin, xmax, ymax de cada uno */
    WORD *mas;                      /* lo que crece su avance */
    UBYTE *hecho;                   /* 1: hay que hacerlo; 2: haciéndose; 3: hecho */
} _Fv;

static _FvT _fv_tabla(const UBYTE *s, ULONG largo, const char *tag) {
    _FvT t = {NULL, 0};
    int i, n = largo >= 12 ? _fv_u16(s + 4) : 0;
    for (i = 0; i < n && 28 + 16UL * i <= largo; i++) {
        const UBYTE *e = s + 12 + 16 * i;
        ULONG off = _fv_u32(e + 8), lon = _fv_u32(e + 12);
        if (memcmp(e, tag, 4) == 0 && off <= largo && lon <= largo - off) { t.p = s + off; t.n = lon; return t; }
    }
    return t;
}

/* Los números de punto empaquetados: cuántos (-1: todos) en l, que se reserva aquí */
static LONG _fv_puntos(_Fv2L *d, UWORD **l) {
    LONG n = _fv2_u8(d), i = 0, v = 0;
    *l = NULL;
    if (n == 0) return -1;
    if (n & 0x80) n = ((n & 0x7F) << 8) | _fv2_u8(d);
    if (!(*l = (UWORD *)malloc((n + 1) * sizeof(UWORD)))) { d->ok = 0; return 0; }
    while (i < n && d->ok) {
        ULONG c = _fv2_u8(d);
        LONG k = (c & 0x7F) + 1;
        while (k-- > 0 && i < n) { v += (c & 0x80) ? _fv2_u16(d) : _fv2_u8(d); (*l)[i++] = (UWORD)v; }
    }
    return n;
}

static void _fv_deltas(_Fv2L *d, float *s, LONG n) {
    LONG i = 0;
    while (i < n && d->ok) {
        ULONG c = _fv2_u8(d);
        LONG k = (c & 0x3F) + 1;
        while (k-- > 0 && i < n) s[i++] = (c & 0x80) ? 0.0f : (c & 0x40) ? (float)_fv2_s16(d) : (float)(signed char)_fv2_u8(d);
    }
}

/* Lo que se mueve un punto sin delta suyo entre dos que sí lo tienen (IUP) */
static float _fv_entre(float c, float c1, float c2, float d1, float d2) {
    if (c1 > c2) { float t = c1; c1 = c2; c2 = t; t = d1; d1 = d2; d2 = t; }
    if (c1 == c2) return d1 == d2 ? d1 : 0.0f;
    if (c <= c1) return d1;
    if (c >= c2) return d2;
    return d1 + (d2 - d1) * (c - c1) / (c2 - c1);
}

/* Suma en dx, dy lo que mueve cada punto del glifo g (n: con los 4 de las medidas); x, y y fines, para los que no traen
   su delta (NULL: un compuesto, que no se interpola) */
static void _fv_mover(_Fv *f, ULONG g, LONG n, float *dx, float *dy, const float *x, const float *y, const UWORD *fines, int ncont) {
    const UBYTE *q = f->gvar.p;
    ULONG a, b, cab, tuplas, i;
    _Fv2L h, d;
    UWORD *comunes = NULL; LONG ncomunes = -1;
    float *tx, *ty; UBYTE *toca;
    if (g >= f->sueltas) return;
    if (f->largas) { a = _fv_u32(q + 20 + 4 * g); b = _fv_u32(q + 24 + 4 * g); }
    else { a = 2UL * _fv_u16(q + 20 + 2 * g); b = 2UL * _fv_u16(q + 22 + 2 * g); }
    if (b <= a || f->datos > f->gvar.n || b > f->gvar.n - f->datos) return;
    h.p = q + f->datos + a; h.n = b - a; h.i = 0; h.ok = 1;
    cab = _fv2_u16(&h);
    d = h; d.i = _fv2_u16(&h);
    if (!h.ok || d.i > d.n) return;
    if (cab & 0x8000) ncomunes = _fv_puntos(&d, &comunes);
    tx = (float *)malloc(n * 2 * sizeof(float) * 2); toca = (UBYTE *)malloc(n);
    if (!tx || !toca) { free(tx); free(toca); free(comunes); return; }
    ty = tx + n;
    tuplas = cab & 0x0FFF;
    for (i = 0; i < tuplas && h.ok && d.ok; i++) {
        ULONG tam = _fv2_u16(&h), idx = _fv2_u16(&h), fin;
        const UBYTE *pico, *ini = NULL, *ter = NULL;
        float peso = 1.0f;
        int e; LONG k, np = ncomunes; UWORD *pts = comunes, *suyos = NULL;
        _Fv2L t;
        if (idx & 0x8000) pico = _fv2_bytes(&h, 2 * f->ejes);
        else {
            ULONG c = f->compartidas + 2UL * f->ejes * (idx & 0x0FFF);
            pico = c + 2UL * f->ejes <= f->gvar.n ? q + c : NULL;
        }
        if (idx & 0x4000) { ini = _fv2_bytes(&h, 2 * f->ejes); ter = _fv2_bytes(&h, 2 * f->ejes); }
        if (!pico || !h.ok) break;
        t = d; fin = d.i + tam;
        if (fin > d.n) break;
        d.i = fin;
        for (e = 0; e < f->ejes; e++) {
            float p = _fv_s16(pico + 2 * e) / 16384.0f, v = f->v[e], lo, hi;
            if (p == 0.0f || v == p) continue;
            if (ini) { lo = _fv_s16(ini + 2 * e) / 16384.0f; hi = _fv_s16(ter + 2 * e) / 16384.0f; }
            else { lo = p < 0.0f ? p : 0.0f; hi = p > 0.0f ? p : 0.0f; }
            if (v <= lo || v >= hi) { peso = 0.0f; break; }
            peso *= v < p ? (v - lo) / (p - lo) : (hi - v) / (hi - p);
        }
        if (peso == 0.0f) continue;
        if (idx & 0x2000) { np = _fv_puntos(&t, &suyos); pts = suyos; }
        if (np < 0) {
            _fv_deltas(&t, tx, n); _fv_deltas(&t, ty, n);
            if (t.ok) for (k = 0; k < n; k++) { dx[k] += peso * tx[k]; dy[k] += peso * ty[k]; }
        } else {
            float *ex = (float *)malloc((np + 1) * 2 * sizeof(float)), *ey = ex + np + 1;
            if (ex) {
                _fv_deltas(&t, ex, np); _fv_deltas(&t, ey, np);
                memset(toca, 0, n);
                for (k = 0; k < n; k++) tx[k] = ty[k] = 0.0f;
                if (t.ok) {
                    for (k = 0; k < np; k++) if (pts[k] < n) { tx[pts[k]] = ex[k]; ty[pts[k]] = ey[k]; toca[pts[k]] = 1; }
                    if (x) {
                        int c; LONG des = 0;
                        for (c = 0; c < ncont; c++) {
                            LONG u = fines[c], pri = -1, ult = -1, m;
                            for (k = des; k <= u; k++) if (toca[k]) { if (pri < 0) pri = k; ult = k; }
                            if (pri >= 0) {
                                LONG ant = ult, sig = pri;
                                for (k = des; k <= u; k++) {
                                    if (toca[k]) {
                                        ant = k; sig = pri;
                                        for (m = k + 1; m <= u; m++) if (toca[m]) { sig = m; break; }
                                        continue;
                                    }
                                    tx[k] = _fv_entre(x[k], x[ant], x[sig], tx[ant], tx[sig]);
                                    ty[k] = _fv_entre(y[k], y[ant], y[sig], ty[ant], ty[sig]);
                                }
                            }
                            des = u + 1;
                        }
                    }
                    for (k = 0; k < n; k++) { dx[k] += peso * tx[k]; dy[k] += peso * ty[k]; }
                }
                free(ex);
            }
        }
        free(suyos);
    }
    free(tx); free(toca); free(comunes);
}

static LONG _fv_red(float v) { return v < 0.0f ? -(LONG)(0.5f - v) : (LONG)(v + 0.5f); }

/* El glifo g, movido, a la glyf nueva; antes, los que lleva dentro */
static void _fv_glifo(_Fv *f, ULONG g, int hondo) {
    ULONG a, b, inicio;
    LONG nc, i, n;
    _Fv2L l;
    _Fv2B *s = &f->sal;
    WORD *caja;
    if (g >= f->glifos || hondo > 6 || f->hecho[g] >= 2) return;
    f->hecho[g] = 2;
    if (f->largo_loca) { a = _fv_u32(f->loca.p + 4 * g); b = _fv_u32(f->loca.p + 4 * g + 4); }
    else { a = 2UL * _fv_u16(f->loca.p + 2 * g); b = 2UL * _fv_u16(f->loca.p + 2 * g + 2); }
    caja = f->caja + 4 * g;
    if (b > f->glyf.n || b < a) { f->hecho[g] = 3; return; }
    if (b - a < 10) {
        /* (vacío, como el espacio: solo su avance) */
        float dx[4] = {0}, dy[4] = {0};
        _fv_mover(f, g, 4, dx, dy, NULL, NULL, NULL, 0);
        f->mas[g] = (WORD)_fv_red(dx[1] - dx[0]);
        f->hecho[g] = 3;
        return;
    }
    l.p = f->glyf.p + a; l.n = b - a; l.i = 0; l.ok = 1;
    nc = _fv2_s16(&l); l.i = 10;
    if (nc >= 0) {
        UWORD *fines = (UWORD *)malloc((nc + 1) * sizeof(UWORD));
        UBYTE *marcas = NULL;
        float *x = NULL, *y, *dx, *dy;
        if (!fines) return;
        for (i = 0; i < nc; i++) fines[i] = (UWORD)_fv2_u16(&l);
        n = nc > 0 ? fines[nc - 1] + 1 : 0;
        for (i = 1; i < nc; i++) if (fines[i] < fines[i - 1]) l.ok = 0;
        _fv2_bytes(&l, _fv2_u16(&l));
        marcas = (UBYTE *)malloc(n + 4);
        x = (float *)calloc(4 * (n + 4), sizeof(float));
        if (l.ok && marcas && x) {
            LONG v = 0, xmin = 32767, ymin = 32767, xmax = -32768, ymax = -32768, ax = 0, ay = 0;
            y = x + n + 4; dx = y + n + 4; dy = dx + n + 4;
            for (i = 0; i < n && l.ok;) {
                UBYTE m = (UBYTE)_fv2_u8(&l);
                LONG k = (m & 8) ? (LONG)_fv2_u8(&l) + 1 : 1;
                while (k-- > 0 && i < n) marcas[i++] = m;
            }
            for (i = 0; i < n; i++) {
                if (marcas[i] & 2) { LONG k = _fv2_u8(&l); v += (marcas[i] & 16) ? k : -k; }
                else if (!(marcas[i] & 16)) v += _fv2_s16(&l);
                x[i] = (float)v;
            }
            for (v = 0, i = 0; i < n; i++) {
                if (marcas[i] & 4) { LONG k = _fv2_u8(&l); v += (marcas[i] & 32) ? k : -k; }
                else if (!(marcas[i] & 32)) v += _fv2_s16(&l);
                y[i] = (float)v;
            }
            if (l.ok) {
                _fv_mover(f, g, n + 4, dx, dy, x, y, fines, nc);
                f->mas[g] = (WORD)_fv_red(dx[n + 1] - dx[n]);
                inicio = s->n;
                _fv2_w16(s, nc);
                for (i = 0; i < 4; i++) _fv2_w16(s, 0);
                for (i = 0; i < nc; i++) _fv2_w16(s, fines[i]);
                _fv2_w16(s, 0);                                     /* (sin instrucciones) */
                for (i = 0; i < n; i++) _fv2_w8(s, marcas[i] & 1);
                for (i = 0; i < n; i++) {
                    LONG p = _fv_red(x[i] + dx[i] - dx[n]);
                    if (p < xmin) xmin = p;
                    if (p > xmax) xmax = p;
                    _fv2_w16(s, (UWORD)(p - ax)); ax = p;
                }
                for (i = 0; i < n; i++) {
                    LONG p = _fv_red(y[i] + dy[i]);
                    if (p < ymin) ymin = p;
                    if (p > ymax) ymax = p;
                    _fv2_w16(s, (UWORD)(p - ay)); ay = p;
                }
                if (n == 0) xmin = ymin = xmax = ymax = 0;
                caja[0] = xmin; caja[1] = ymin; caja[2] = xmax; caja[3] = ymax;
                if (s->ok) for (i = 0; i < 4; i++) _fv_p16(s->p + inicio + 2 + 2 * i, caja[i]);
                f->donde[g] = inicio; f->cuanto[g] = s->n - inicio;
            }
        }
        free(fines); free(marcas); free(x);
    } else {
        /* compuesto: lo de dentro, y su sitio movido */
        LONG k = 0, cx0 = 32767, cy0 = 32767, cx1 = -32768, cy1 = -32768;
        ULONG m;
        float *dx, *dy;
        _Fv2L c = l;
        n = 0;
        do {
            m = _fv2_u16(&c);
            _fv_glifo(f, _fv2_u16(&c), hondo + 1);
            _fv2_bytes(&c, ((m & 1) ? 4 : 2) + ((m & 8) ? 2 : (m & 0x40) ? 4 : (m & 0x80) ? 8 : 0));
            n++;
        } while (c.ok && (m & 0x20) && n < 64);
        dx = (float *)calloc(2 * (n + 4), sizeof(float));
        if (!dx || !c.ok) { free(dx); f->hecho[g] = 3; return; }
        dy = dx + n + 4;
        _fv_mover(f, g, n + 4, dx, dy, NULL, NULL, NULL, 0);
        f->mas[g] = (WORD)_fv_red(dx[n + 1] - dx[n]);
        inicio = s->n;
        _fv2_w16(s, 0xFFFF);
        for (i = 0; i < 4; i++) _fv2_w16(s, 0);
        for (k = 0; k < n; k++) {
            ULONG otro; LONG ox, oy; const WORD *cj;
            m = _fv2_u16(&l); otro = _fv2_u16(&l);
            if (m & 1) { ox = _fv2_s16(&l); oy = _fv2_s16(&l); }
            else { ox = (signed char)_fv2_u8(&l); oy = (signed char)_fv2_u8(&l); }
            _fv2_w16(s, (m | 1) & ~0x100UL);                        /* (desplazamientos de 2 bytes; sin instrucciones) */
            _fv2_w16(s, otro);
            if (m & 2) { ox = _fv_red(ox + dx[k] - dx[n]); oy = _fv_red(oy + dy[k]); }
            else if (!(m & 1)) { ox &= 0xFF; oy &= 0xFF; }          /* (puntos que casan) */
            _fv2_w16(s, (UWORD)ox); _fv2_w16(s, (UWORD)oy);
            i = (m & 8) ? 2 : (m & 0x40) ? 4 : (m & 0x80) ? 8 : 0;
            {
                const UBYTE *esc = _fv2_bytes(&l, i);
                float xx = 1.0f, yy = 1.0f;
                _fv2_wb(s, esc, i);
                if (esc && i >= 2) { xx = _fv_s16(esc) / 16384.0f; yy = i == 2 ? xx : _fv_s16(esc + i - 2) / 16384.0f; }
                cj = otro < f->glifos ? f->caja + 4 * otro : NULL;
                if (cj && (cj[2] > cj[0] || cj[3] > cj[1])) {
                    LONG p0 = _fv_red(cj[0] * xx) + ox, p1 = _fv_red(cj[2] * xx) + ox, q0 = _fv_red(cj[1] * yy) + oy, q1 = _fv_red(cj[3] * yy) + oy, t;
                    if (p0 > p1) { t = p0; p0 = p1; p1 = t; }
                    if (q0 > q1) { t = q0; q0 = q1; q1 = t; }
                    if (p0 < cx0) cx0 = p0;
                    if (p1 > cx1) cx1 = p1;
                    if (q0 < cy0) cy0 = q0;
                    if (q1 > cy1) cy1 = q1;
                }
            }
        }
        if (cx0 > cx1) cx0 = cy0 = cx1 = cy1 = 0;
        caja[0] = cx0; caja[1] = cy0; caja[2] = cx1; caja[3] = cy1;
        if (s->ok) for (i = 0; i < 4; i++) _fv_p16(s->p + inicio + 2 + 2 * i, caja[i]);
        f->donde[g] = inicio; f->cuanto[g] = s->n - inicio;
        free(dx);
    }
    while (s->ok && (s->n & 3)) _fv2_w8(s, 0);
    f->hecho[g] = 3;
}

/* Los caracteres que se pintan: latinos, griegos, cirílicos y la puntuación y los signos */
static int _fv_quiere(ULONG c) {
    return (c >= 32 && c < 0x250) || (c >= 0x370 && c < 0x530) || (c >= 0x1E00 && c < 0x2000) || (c >= 0x2000 && c < 0x2700);
}

static void _fv_marcar(_Fv *f, _FvT cmap) {
    int i, n = cmap.n >= 4 ? _fv_u16(cmap.p + 2) : 0;
    f->hecho[0] = 1;
    for (i = 0; i < n && 12UL + 8 * i <= cmap.n; i++) {
        ULONG o = _fv_u32(cmap.p + 8 + 8 * i), c, k;
        const UBYTE *t = cmap.p + o, *fin = cmap.p + cmap.n;
        if (o + 16 > cmap.n) continue;
        if (_fv_u16(t) == 4) {
            ULONG seg = _fv_u16(t + 6) / 2;
            if (t + 16 + 8 * seg > fin) continue;
            for (k = 0; k < seg; k++) {
                ULONG u = _fv_u16(t + 14 + 2 * k), p = _fv_u16(t + 16 + 2 * seg + 2 * k);
                ULONG del = _fv_u16(t + 16 + 4 * seg + 2 * k), ro = _fv_u16(t + 16 + 6 * seg + 2 * k);
                for (c = p; c <= u && c < 0xFFFF; c++) {
                    ULONG g;
                    if (!_fv_quiere(c)) continue;
                    if (ro == 0) g = (c + del) & 0xFFFF;
                    else {
                        const UBYTE *q = t + 16 + 6 * seg + 2 * k + ro + 2 * (c - p);
                        if (q + 2 > fin) break;
                        g = _fv_u16(q);
                        if (g) g = (g + del) & 0xFFFF;
                    }
                    if (g < f->glifos) f->hecho[g] = 1;
                }
            }
        } else if (_fv_u16(t) == 12) {
            ULONG grupos = _fv_u32(t + 12);
            if (grupos > (ULONG)(fin - t - 16) / 12) continue;
            for (k = 0; k < grupos; k++) {
                ULONG p = _fv_u32(t + 16 + 12 * k), u = _fv_u32(t + 20 + 12 * k), g0 = _fv_u32(t + 24 + 12 * k);
                if (u > 0x2700) u = 0x2700;
                for (c = p; c <= u; c++) if (_fv_quiere(c) && g0 + (c - p) < f->glifos) f->hecho[g0 + (c - p)] = 1;
            }
        }
    }
}

/* El peso, en la escala de la fuente (-1 a 1), y si tiene ese eje; 0 si no, o si es el de fábrica */
static int _fv_ejes(_Fv *f, _FvT fvar, _FvT avar, LONG peso, LONG minimo) {
    ULONG o, tam; int e, cual = -1;
    if (fvar.n < 16) return 0;
    o = _fv_u16(fvar.p + 4); f->ejes = _fv_u16(fvar.p + 8); tam = _fv_u16(fvar.p + 10);
    if (f->ejes < 1 || f->ejes > _FV_EJES || tam < 20 || o + tam * f->ejes > fvar.n) return 0;
    for (e = 0; e < f->ejes; e++) {
        const UBYTE *a = fvar.p + o + tam * e;
        float mi = (LONG)_fv_u32(a + 4) / 65536.0f, de = (LONG)_fv_u32(a + 8) / 65536.0f, ma = (LONG)_fv_u32(a + 12) / 65536.0f, v = (float)peso;
        f->v[e] = 0.0f;
        if (memcmp(a, "wght", 4)) continue;
        cual = e;
        if (v < mi) v = mi;
        if (v > ma) v = ma;
        if (v - de < minimo && de - v < minimo) return 0;
        if (v < de && de > mi) f->v[e] = (v - de) / (de - mi);
        else if (v > de && ma > de) f->v[e] = (v - de) / (ma - de);
    }
    if (cual < 0 || f->v[cual] == 0.0f) return 0;
    if (avar.n >= 8 && _fv_u16(avar.p + 6) == f->ejes) {
        ULONG i = 8, k;
        for (e = 0; e < f->ejes && i + 2 <= avar.n; e++) {
            ULONG n = _fv_u16(avar.p + i);
            i += 2;
            if (i + 4 * n > avar.n) break;
            if (e == cual) for (k = 1; k < n; k++) {
                float a0 = _fv_s16(avar.p + i + 4 * k - 4) / 16384.0f, b0 = _fv_s16(avar.p + i + 4 * k - 2) / 16384.0f;
                float a1 = _fv_s16(avar.p + i + 4 * k) / 16384.0f, b1 = _fv_s16(avar.p + i + 4 * k + 2) / 16384.0f;
                if (f->v[e] >= a0 && f->v[e] <= a1 && a1 > a0) { f->v[e] = b0 + (b1 - b0) * (f->v[e] - a0) / (a1 - a0); break; }
            }
            i += 4 * n;
        }
    }
    return 1;
}

/* La fuente del fichero de entrada, a ese peso, en el de salida (un TTF): 1 si se ha escrito; 0 si no es variable, si ese
   está a menos de minimo de su peso de fábrica o si no se puede. Con peso 0, la misma
   fuente, pasada de WOFF2 a TrueType */
LONG _fuente_peso(STRPTR entrada, STRPTR salida, LONG peso, LONG minimo)
{
    BPTR fh = Open((CONST_STRPTR)entrada, MODE_OLDFILE);
    UBYTE *d = NULL, *s, *t;
    LONG n = 0, m, bien = 0;
    ULONG i, pos, num_h;
    _FvT head, hhea, hmtx, maxp, cmap, os2;
    _Fv f;
    if (!fh) return 0;
    Seek(fh, 0, OFFSET_END);
    n = Seek(fh, 0, OFFSET_BEGINNING);
    if (n > 64 && n < 8 * 1024 * 1024 && (d = (UBYTE *)malloc(n)) && Read(fh, d, n) != n) { free(d); d = NULL; }
    Close(fh);
    if (!d) return 0;
    if (_fv_u32(d) == 0x774F4632) {
        s = _fv_de_woff2(d, n, &m);
        free(d);
        if (!s) return 0;
        d = s; n = m;
    }
    if (peso == 0) {
        /* (solo a TrueType) */
        if ((fh = Open((CONST_STRPTR)salida, MODE_NEWFILE))) {
            bien = Write(fh, d, n) == n;
            Close(fh);
            if (!bien) DeleteFile((CONST_STRPTR)salida);
        }
        free(d);
        return bien;
    }
    memset(&f, 0, sizeof(f));
    f.sal.ok = 1;
    f.glyf = _fv_tabla(d, n, "glyf"); f.loca = _fv_tabla(d, n, "loca"); f.gvar = _fv_tabla(d, n, "gvar");
    head = _fv_tabla(d, n, "head"); hhea = _fv_tabla(d, n, "hhea"); hmtx = _fv_tabla(d, n, "hmtx");
    maxp = _fv_tabla(d, n, "maxp"); cmap = _fv_tabla(d, n, "cmap"); os2 = _fv_tabla(d, n, "OS/2");
    if (!f.glyf.p || !f.loca.p || f.gvar.n < 20 || head.n < 54 || hhea.n < 36 || !hmtx.p || maxp.n < 6 || !cmap.p) { free(d); return 0; }
    if (!_fv_ejes(&f, _fv_tabla(d, n, "fvar"), _fv_tabla(d, n, "avar"), peso, minimo) || _fv_u16(f.gvar.p + 4) != f.ejes) { free(d); return 0; }
    f.glifos = _fv_u16(maxp.p + 4);
    f.largo_loca = _fv_u16(head.p + 50);
    f.compartidas = _fv_u32(f.gvar.p + 8);
    f.sueltas = _fv_u16(f.gvar.p + 12);
    f.largas = _fv_u16(f.gvar.p + 14) & 1;
    f.datos = _fv_u32(f.gvar.p + 16);
    num_h = _fv_u16(hhea.p + 34);
    if (f.glifos == 0 || f.loca.n < (f.glifos + 1) * (f.largo_loca ? 4 : 2) || f.gvar.n < 20 + (f.sueltas + 1) * (f.largas ? 4 : 2)
        || num_h == 0 || num_h > f.glifos || hmtx.n < num_h * 4) { free(d); return 0; }
    f.donde = (ULONG *)calloc(f.glifos, sizeof(ULONG));
    f.cuanto = (ULONG *)calloc(f.glifos, sizeof(ULONG));
    f.caja = (WORD *)calloc(f.glifos, 4 * sizeof(WORD));
    f.mas = (WORD *)calloc(f.glifos, sizeof(WORD));
    f.hecho = (UBYTE *)calloc(f.glifos, 1);
    s = NULL;
    if (f.donde && f.cuanto && f.caja && f.mas && f.hecho) {
        _fv_marcar(&f, cmap);
        for (i = 0; i < f.glifos; i++) if (f.hecho[i] == 1) _fv_glifo(&f, i, 0);
        if (f.sal.ok && f.sal.n) {
            const char *tags[8] = {"OS/2", "cmap", "glyf", "head", "hhea", "hmtx", "loca", "maxp"};
            ULONG lon[8]; int k;
            /* (los glifos van en el orden en que se hicieron, y loca tiene que ir hacia arriba: se copian en su orden) */
            lon[0] = os2.n; lon[1] = cmap.n; lon[2] = f.sal.n; lon[3] = head.n; lon[4] = hhea.n;
            lon[5] = 4 * f.glifos; lon[6] = 4 * (f.glifos + 1); lon[7] = maxp.n;
            pos = 12 + 16 * 8;
            for (k = 0; k < 8; k++) pos += (lon[k] + 3) & ~3UL;
            m = pos;
            if ((s = (UBYTE *)calloc(1, pos))) {
                ULONG g, o = 0;
                _fv_p32(s, 0x00010000UL); _fv_p16(s + 4, 8); _fv_p16(s + 6, 128); _fv_p16(s + 8, 3);
                pos = 12 + 16 * 8;
                for (k = 0; k < 8; k++) {
                    memcpy(s + 12 + 16 * k, tags[k], 4);
                    _fv_p32(s + 20 + 16 * k, pos); _fv_p32(s + 24 + 16 * k, lon[k]);
                    t = s + pos;
                    if (k == 0 && os2.p) { memcpy(t, os2.p, os2.n); if (os2.n >= 6) _fv_p16(t + 4, (UWORD)peso); }
                    else if (k == 1) memcpy(t, cmap.p, cmap.n);
                    else if (k == 2) {
                        for (g = 0; g < f.glifos; g++) if (f.cuanto[g]) {
                            ULONG c = f.cuanto[g];
                            memcpy(t + o, f.sal.p + f.donde[g], c);
                            f.donde[g] = o;
                            o += (c + 3) & ~3UL;
                        }
                    }
                    else if (k == 3) { memcpy(t, head.p, head.n); _fv_p16(t + 50, 1); }
                    else if (k == 4) { memcpy(t, hhea.p, hhea.n); _fv_p16(t + 34, (UWORD)f.glifos); }
                    else if (k == 5) {
                        for (g = 0; g < f.glifos; g++) {
                            _fv_p16(t + 4 * g, (UWORD)(_fv_u16(hmtx.p + 4 * (g < num_h ? g : num_h - 1)) + f.mas[g]));
                            _fv_p16(t + 4 * g + 2, f.caja[4 * g]);
                        }
                    }
                    else if (k == 6) {
                        ULONG u = 0;
                        for (g = 0; g < f.glifos; g++) {
                            _fv_p32(t + 4 * g, u);
                            u += (f.cuanto[g] + 3) & ~3UL;
                        }
                        _fv_p32(t + 4 * f.glifos, u);
                    }
                    else if (k == 7) memcpy(t, maxp.p, maxp.n);
                    pos += (lon[k] + 3) & ~3UL;
                }
                if ((fh = Open((CONST_STRPTR)salida, MODE_NEWFILE))) {
                    bien = Write(fh, s, m) == m;
                    Close(fh);
                    if (!bien) DeleteFile((CONST_STRPTR)salida);
                }
                free(s);
            }
        }
    }
    free(f.donde); free(f.cuanto); free(f.caja); free(f.mas); free(f.hecho); free(f.sal.p); free(d);
    return bien;
}
