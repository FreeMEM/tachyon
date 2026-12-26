/* src_c/tachyon.c: el C de lib/js.dash, lib/lienzo.dash, lib/jsdom.dash, lib/html5.dash, lib/documento.dash (antes @c y @native; Dash 2.0 no compila C en los
   programas). Lo compila tools/build_pegamento.sh; los .dash lo llaman con @extern. */
#include <exec/types.h>
#include <exec/memory.h>
#ifdef __amigaos__
#include <exec/execbase.h>
#endif
#include <dos/dos.h>
#include <proto/exec.h>
#include <proto/dos.h>
#include <string.h>
#include <stdlib.h>
#include <stdio.h>
#ifdef _WIN32
/* (sin windows.h, que choca con las cabeceras del Amiga imitadas: lo que usa _js_pila_tope) */
typedef unsigned long long ULONG_PTR;
__declspec(dllimport) void __stdcall GetCurrentThreadStackLimits(ULONG_PTR *bajo, ULONG_PTR *alto);
#endif
#include "dash_tipos.h"
#ifndef __amigaos__
/* En el escritorio (Dash 3), un programa que no trae lib/documento.dash o no usa dom_olvidar_toques no tiene esas
   @export y el enlazador no las encuentra (71 tests de tests/ no enlazaban en Linux): débiles. _documento_enganchar
   solo lo llama documento.dash, que trae la suya; la otra se mira antes de llamarla. En el Amiga, como siempre */
#pragma weak documento_maquetar_por_js
#pragma weak documento_estilo_por_js
#pragma weak documento_desborde
#pragma weak documento_en_punto
#pragma weak dom_olvidar_toques
#pragma weak jsdom_modulo_url
#pragma weak jsdom_modulo_traer
#pragma weak jsdom_red_tic
#endif
/* Lo que pasa a Dash como un Int (el motor de JavaScript, un lienzo y sus píxeles, un análisis de HTML): en el
   escritorio de 64 bits (Dash 3.0), en la memoria de los búferes de Dash, por debajo de 2 GB, para que quepa. En el
   Amiga, la libc de siempre */
#ifdef __amigaos__
#define _BAJO_CALLOC(n) calloc(1, (n))
#define _BAJO_FREE(p) free(p)
#else
void *dash_plat_buffer_alloc(unsigned long bytes);
void dash_plat_buffer_free(void *p);
#define _BAJO_CALLOC(n) dash_plat_buffer_alloc((unsigned long)(n))
#define _BAJO_FREE(p) dash_plat_buffer_free(p)
#endif

/* ==== lib/temporal.dash ==== */
/* a number of this program, for the names of its files in T: (five digits: OFS takes 30 letters) */
#ifdef _WIN32
__declspec(dllimport) unsigned long __stdcall GetCurrentProcessId(void);
#elif !defined(__amigaos__)
#include <unistd.h>
#endif
LONG temporal_marca(void) {
#ifdef __amigaos__
    return (LONG)(((ULONG)FindTask(NULL) >> 3) % 100000);
#elif defined(_WIN32)
    return (LONG)(GetCurrentProcessId() / 4 % 100000);
#else
    return (LONG)(getpid() % 100000);
#endif
}

#include "fuente_var.c"

/* ==== lib/js.dash ==== */
#include <quickjs.h>
/* lib/js.dash: a QuickJS runtime and context, and the last exception as Latin-1 */

/* QuickJS stops with assert() and abort() when something is broken inside: say so in the output (libnix only
   writes "Program aborted", and its assert goes to stderr, which nobody sees) before leaving with 127 */
/* El registro de depuración (tarea 54): las últimas líneas de lo que el programa dice de las páginas (console.log,
   los errores de JavaScript, lo que anota registro_anotar), en una cola circular de 32 KB; registro_texto lo da para
   el informe que el usuario manda desde Tachyon (lib/informe.dash) */
#define _REG_TAM 32768
static char _reg[_REG_TAM];
static int _reg_fin = 0, _reg_lleno = 0;
static void _registro(const char *t) {
    for (; t && *t; t++) {
        unsigned char c = (unsigned char)*t;
        _reg[_reg_fin++] = (c < 32 && c != 10 && c != 9) ? ' ' : (char)c;
        if (_reg_fin == _REG_TAM) { _reg_fin = 0; _reg_lleno = 1; }
    }
}
/* (diagnóstico del cierre del vídeo 2, tarea 66) con TRAZA=fichero, lo que dice _js_decir (los abort y assert del C)
   va también a ese fichero (abriéndolo y cerrándolo: queda escrito aunque el programa no acabe bien) */
static char _traza_c[256];
static void _traza_c_linea(const char *t) {
    BPTR f;
    if (!_traza_c[0]) return;
    f = Open((CONST_STRPTR)_traza_c, MODE_READWRITE);
    if (!f) return;
    Seek(f, 0, OFFSET_END);
    Write(f, (APTR)t, strlen(t));
    Close(f);
}
#ifdef __amigaos__
extern void (*js_amiga_decir)(const char *);
#else
void (*js_amiga_decir)(const char *) = NULL;    /* (la QuickJS del escritorio no la tiene: aquí, sin uso) */
#endif
static void _js_decir(const char *t);
void tachyon_traza_c(const char *fichero) {
    if (!fichero || _traza_c[0]) return;
    strncpy(_traza_c, fichero, sizeof _traza_c - 1);
    js_amiga_decir = _js_decir;      /* (QuickJS: qué objeto y qué JavaScript antes de un assert de las formas) */
}
static void _js_decir(const char *t) { BPTR o = Output(); if (o) Write(o, (APTR)t, strlen(t)); _registro(t); _traza_c_linea(t); }
/* a la salida y al registro */
static void _js_poner(const char *t) { PutStr((CONST_STRPTR)t); _registro(t); }
#ifndef __amigaos__
#define __stdargs                   /* (en el escritorio, Dash 3.0: no hay convenciones de llamada del Amiga) */
#endif
__stdargs void __assert_func(const char *f, int l, const char *fn, const char *e) {
    char b[200];
    sprintf(b, "dashweb: assert de QuickJS en %.60s:%d (%.40s): %.60s\n", f ? f : "?", l, fn ? fn : "?", e ? e : "?");
    _js_decir(b);
    exit(127);
}
void abort(void) {
    _js_decir("dashweb: abort (QuickJS u otra librería de C)\n");
    exit(127);
}
/* un assert de QuickJS que falla (third_party/quickjs/amiga/assert.h): cuál, y abort */
void _js_aserto(const char *e, const char *fichero, int linea) {
    char b[300];
    sprintf(b, "dashweb: assert de QuickJS: %.180s (%.60s, línea %d)\n", e, fichero, linea);
    _js_decir(b);
    abort();
}

/* The most memory one page's JavaScript may take: two thirds of the free memory when its engine is made, but
   never less than JS_MEMORIA nor more than JS_MEMORIA_MAX (QuickJS needs ~60 MB just to parse YouTube's 10.8 MB
   script: with 48 it ran out of memory and said "unexpected end of comment"; tarea 38a) */
#define JS_MEMORIA (48L * 1024 * 1024)
#define JS_MEMORIA_MAX (256L * 1024 * 1024)
static size_t _js_memoria_tope(void) {
    ULONG libre = AvailMem(MEMF_ANY), tope = libre / 3 * 2;
    if (tope < (ULONG)JS_MEMORIA) tope = JS_MEMORIA;
    if (tope > (ULONG)JS_MEMORIA_MAX) tope = JS_MEMORIA_MAX;
    return (size_t)tope & ~(size_t)1;
}
static size_t _js_pila_tope(void) {
#ifdef __amigaos__
    struct Task *yo = FindTask(NULL);
    ULONG pila = (ULONG)yo->tc_SPUpper - (ULONG)yo->tc_SPLower;
    return pila > 128 * 1024 ? pila - 64 * 1024 : 64 * 1024;
#elif defined(_WIN32)
    /* En Windows, la pila que tiene de verdad este hilo (la del programa es de 1 MB y está por debajo de 1,3 MB: con
       4 MB, QuickJS restaba más de lo que había, la resta daba la vuelta y todo script daba "stack overflow" nada más
       empezar, sin JavaScript en ninguna página; lo vio rapido-tachyon en 0.13.5) */
    ULONG_PTR bajo = 0, alto = 0, sp = (ULONG_PTR)__builtin_frame_address(0);
    GetCurrentThreadStackLimits(&bajo, &alto);
    return sp > bajo + 128 * 1024 ? (size_t)(sp - bajo) - 64 * 1024 : 64 * 1024;
#else
    return 4UL * 1024 * 1024;       /* (en el escritorio, Dash 3.0: la pila del sistema, de 8 MB o más) */
#endif
}
typedef struct _JsMotorS {
    JSRuntime *rt;
    JSContext *ctx;
    char *error;
    void *extra;                                  /* other modules' data (lib/jsdom.dash) */
    void (*liberar_extra)(struct _JsMotorS *m);   /* called before the context is freed */
    APTR pool;                                    /* where its memory comes from (_jm_malloc) */
    JSContext *reinos[8];                         /* los contextos de sus Worker (__dashweb_reino; tarea 76) */
    int n_reinos;
} _JsMotor;

/* js_gc_siempre: the cycle collector after every script, call and job (to find reference-count bugs) */
static int _js_gc_siempre = 0;

/* A script, call or job that runs longer than this is cut (a loop without end in a page left the whole browser
   hanging; tarea 40c): QuickJS asks _js_interrumpir every few thousand operations and, past the limit, the script
   gets "interrupted". Wall clock from DateStamp (in 1/50 s): a real A1200 runs the JavaScript ~50 times slower
   than the emulated RTG machine, so the limit is generous: 120 s (it was 30 and the cookie notice of xataka.com, whose
   button runs a slow reduce, was cut before closing; the user asked for more on 2026-10-22). */
#define JS_SEGUNDOS 120
static LONG _js_tope = JS_SEGUNDOS;
static ULONG _js_desde = 0;
static int _js_cortado = 0;
#ifdef __amigaos__
static ULONG _js_ms(void) {
    struct DateStamp ds;
    DateStamp(&ds);
    return ((ULONG)ds.ds_Days * 1440UL * 60UL + (ULONG)ds.ds_Minute * 60UL) * 1000UL + (ULONG)ds.ds_Tick * 20UL;
}
#else
unsigned long long dash_plat_now_us(void);
static ULONG _js_ms(void) { return (ULONG)(dash_plat_now_us() / 1000); }
#endif
/* (each way into the JavaScript calls it: from then on the limit counts) */
static int _js_avisado = 0;
/* more time for a big script: 20 s per MB past the first (YouTube's 10.8 MB takes ~47 s just to parse in the emulated
   RTG machine, and then builds its whole app: it was cut at 120 s; tarea 38a) */
static LONG _js_extra = 0;
/* Cu�ntas veces QuickJS no encontr� memoria (_jm_fallo), y cu�ntas hab�a al empezar lo �ltimo que se evalu�: si cambi�,
   el error de eso se dice como "sin memoria". El analizador de QuickJS, sin memoria a media compilaci�n, no siempre lo
   dice: daba "SyntaxError: invalid assignment left-hand side" en una l�nea correcta del preludio (un A1200 de 10 MB,
   test_maqueta_sola_flex; lo encarg� jefe-dash) */
static ULONG _jm_sin_memoria = 0, _jm_marca = 0;
static void _js_empieza(void) { _js_desde = _js_ms(); _js_avisado = 0; _js_extra = 0; _jm_marca = _jm_sin_memoria; }
/* lo que tardó en compilarse el último script de js_evaluar */
static LONG _js_compilado_ms = 0;
/* el código de js_evaluar ya está en UTF-8 (js_evaluar_utf8): va a QuickJS tal cual */
static int _js_es_utf8 = 0;
/* Past the limit, first an "interrupted" that the script can catch (its catch and finally run: Preact's signals in
   xataka.com, cut inside a try/finally, kept a computed marked as running and every click after gave "Cycle
   detected"; tarea 42e); if it goes on 5 s more, one that it cannot. */
/* With pictures decoding in their own processes (lib/imagen_dec.dash, priority -1) the JavaScript lets go of the CPU
   one tick every 100 ms (js_ceder): Exec did not share it between them and YouTube, whose scripts run for seconds at a
   time, saw each thumbnail 300 s late (alone, 0.8 s; letting go like this, 2.3 s while busy) */
static int _js_ceder = 0;
static ULONG _js_cedido = 0;
/* js_red(1): while the scripts of a page run, its downloads move on every 60 ms (jsdom_red_tic, lib/ceder.dash: nothing
   that touches the document); on indieretronews.com they stopped for 6 s. Set by js_modulos, as the module loader */
static void (*_js_red_tic)(void) = 0;
static int _js_red = 0;
static ULONG _js_red_t = 0;
static int _js_interrumpir(JSRuntime *rt, void *o) {
    ULONG t;
    if (_js_ceder) {
        t = _js_ms();
        if (t - _js_cedido >= 100UL) {
            Delay(1);
            _js_cedido = _js_ms();
        }
    }
    if (_js_red && _js_red_tic) {
        t = _js_ms();
        if (t - _js_red_t >= 60UL) {
            _js_red_tic();
            _js_red_t = _js_ms();
        }
    }
    if (_js_tope <= 0)
        return 0;
    t = _js_ms() - _js_desde;
    if (t <= (ULONG)(_js_tope + _js_extra) * 1000UL)
        return 0;
    _js_cortado = 1;
    if (!_js_avisado) {
        _js_avisado = 1;
        JS_SetInterruptCatchable(rt, 1);
        return 1;
    }
    if (t > (ULONG)(_js_tope + _js_extra) * 1000UL + 5000UL) {
        JS_SetInterruptCatchable(rt, 0);
        return 1;
    }
    return 0;
}

#ifdef _JS_GUARDAS
/* To find who writes over QuickJS's memory (DASH_CFLAGS=-D_JS_GUARDAS): every block it asks for has 16 bytes in
   front (size, list, magic) and 16 of 0x5A behind; all of them are checked after every script, call and job, and
   on free. A broken one is written with the bytes that are there now. */
typedef struct _JgCab { struct _JgCab *ant, *sig; ULONG n, magia; } _JgCab;
static _JgCab *_jg_lista = NULL;
static int _jg_avisado = 0;
static _JgCab *_jg_cq_ini = NULL, *_jg_cq_fin = NULL;
static ULONG _jg_cq_bytes = 0;
#define _JG_MAGIA 0xA5C3E1F7UL
static void _jg_volcar(const char *que, _JgCab *c, unsigned char *p, int n) {
    char b[200], *q = b;
    int i;
    q += sprintf(q, "JSGUARDA %s: bloque %p de %lu bytes:", que, (void *)c, (unsigned long)(c->magia == _JG_MAGIA ? c->n : 0));
    for (i = 0; i < n && q - b < 180; i++) q += sprintf(q, " %02x", p[i]);
    printf("%s\n", b);
    fflush(stdout);
}
static int _jg_mal(_JgCab *c) {
    unsigned char *d;
    int i;
    if (c->magia != _JG_MAGIA) { if (!_jg_avisado++) _jg_volcar("cabecera pisada", c, (unsigned char *)c, 32); return 1; }
    d = (unsigned char *)(c + 1) + c->n;
    for (i = 0; i < 16; i++) if (d[i] != 0x5A) { if (!_jg_avisado++) _jg_volcar("detrás pisado", c, d, 32); return 1; }
    return 0;
}
/* a block in quarantine that someone wrote into after it was freed: where, what, and the block size */
static int _jg_cq_avisado = 0;
static void _jg_cq_revisar(_JgCab *c) {
    unsigned char *p = (unsigned char *)(c + 1);
    ULONG i;
    for (i = 0; i < c->n; i++) {
        if (p[i] != 0xDB) {
            if (_jg_cq_avisado++ < 4) {
                char b[200], *q = b;
                ULONG k;
                q += sprintf(q, "JSGUARDA escrito tras liberar: bloque de %lu bytes, en +%lu:", (unsigned long)c->n, (unsigned long)i);
                for (k = i & ~3UL; k < c->n && k < (i & ~3UL) + 24; k++) q += sprintf(q, " %02x", p[k]);
                printf("%s\n", b);
                fflush(stdout);
            }
            memset(p, 0xDB, c->n);
            return;
        }
    }
}
static void _jg_todo(void) {
    _JgCab *c;
    long k = 0;
    for (c = _jg_lista; c && k < 2000000; c = c->sig, k++) if (_jg_mal(c)) return;
    for (c = _jg_cq_ini; c; c = c->sig) _jg_cq_revisar(c);
}
static void *_jg_malloc(JSMallocState *s, size_t n) {
    _JgCab *c;
    if (s->malloc_size + n + 32 > s->malloc_limit) return NULL;
    c = (_JgCab *)malloc(sizeof(_JgCab) + n + 16);
    if (!c) return NULL;
    c->n = n;
    c->magia = _JG_MAGIA;
    memset((unsigned char *)(c + 1) + n, 0x5A, 16);
    c->ant = NULL;
    c->sig = _jg_lista;
    if (_jg_lista) _jg_lista->ant = c;
    _jg_lista = c;
    s->malloc_count++;
    s->malloc_size += n + 32;
    return c + 1;
}
/* the freed blocks wait here (filled with 0xDB) before going back to malloc: what still points at one sees 0xDB
   (up to _JG_CUARENTENA bytes; the oldest go back first) */
#define _JG_CUARENTENA (12L * 1024 * 1024)
static void _jg_free(JSMallocState *s, void *p) {
    _JgCab *c;
    if (!p) return;
    c = (_JgCab *)p - 1;
    if (_jg_mal(c)) return;      /* (lo dejamos: ya está avisado) */
    if (c->ant) c->ant->sig = c->sig; else _jg_lista = c->sig;
    if (c->sig) c->sig->ant = c->ant;
    s->malloc_count--;
    s->malloc_size -= c->n + 32;
    c->magia = 0xDEADDEADUL;
    memset(c + 1, 0xDB, c->n);
    c->sig = NULL;
    c->ant = _jg_cq_fin;
    if (_jg_cq_fin) _jg_cq_fin->sig = c; else _jg_cq_ini = c;
    _jg_cq_fin = c;
    _jg_cq_bytes += c->n + 32;
    while (_jg_cq_bytes > _JG_CUARENTENA && _jg_cq_ini) {
        _JgCab *v = _jg_cq_ini;
        _jg_cq_ini = v->sig;
        if (_jg_cq_ini) _jg_cq_ini->ant = NULL; else _jg_cq_fin = NULL;
        _jg_cq_bytes -= v->n + 32;
        _jg_cq_revisar(v);
        free(v);
    }
}
static void *_jg_realloc(JSMallocState *s, void *p, size_t n) {
    void *q;
    _JgCab *c;
    if (!p) return n ? _jg_malloc(s, n) : NULL;
    if (!n) { _jg_free(s, p); return NULL; }
    c = (_JgCab *)p - 1;
    if (_jg_mal(c)) return NULL;
    q = _jg_malloc(s, n);
    if (!q) return NULL;
    memcpy(q, p, c->n < n ? c->n : n);
    _jg_free(s, p);
    return q;
}
static size_t _jg_tamano(const void *p) { return p ? ((const _JgCab *)p - 1)->n : 0; }
static const JSMallocFunctions _jg_funciones = { _jg_malloc, _jg_free, _jg_realloc, _jg_tamano };
#endif

/* The memory of QuickJS, like quickjs.c's for the Amiga (its size in 8 bytes in front), but leaving the system a
   reserve: a sixteenth of all the memory, between 512 KB and 6 MB. Without it, YouTube's JavaScript took the last
   19 MB of the RTG machine and the whole Amiga stopped (not even a screen picture could be taken; tarea 38c2): now
   the script gets "out of memory" and the rest goes on. AvailMem is asked every 64 KB asked for (and for every
   block of 16 KB or more): asking it every time would cost too much.
   Each engine takes its memory from its own exec pool (puddles of 512 KB; 128 KB or more, a block of its own) and
   gives it all back with DeletePool. With libnix's malloc its blocks were mixed with the page's in the same 16 KB
   chunks: after YouTube, 61 MB free but no hole bigger than 5 MB, and the 10.5 MB of its next script did not fit
   anywhere (tarea 38c8, "Accept all" on 128 MB). */
#define _JM_CABECERA 8
#define _JM_CHARCO (512UL * 1024)
#define _JM_SOLO (128UL * 1024)
/* El FreePooled de exec 40 (Kickstart 3.1) da un charco por vacío mirando el long que hay tras su MemHeader, que nadie
   escribe: si por casualidad vale el tamaño del charco, lo devuelve entero al sistema con sus bloques vivos. Como hace
   el malloc del runtime de Dash 2.0 (dl_pool_sano): tras cada AllocPooled, ese long del primer charco a 0. Solo con
   los charcos de exec 40 y 47 (sus bloques empiezan justo tras ese long, en +36): en el exec 45 de OS 3.9 empiezan en
   +68 y ese long es un puntero de exec; ponerlo a 0 daba el Recoverable Alert 0100000F (AN_BadFreeAddr) en una PiStorm
   con CaffeineOS (lo contó JaviTecH) */
static void _jm_sano(APTR pool) {
#ifndef __amigaos__
    (void)pool;                     /* (en el escritorio, Dash 3.0, los charcos no son los de exec) */
}
#else
    struct Node *h = (struct Node *)((struct MinList *)pool)->mlh_Head;
    if (h->ln_Succ && h->ln_Type == NT_MEMORY
        && (UBYTE *)((struct MemHeader *)h)->mh_Lower == (UBYTE *)h + sizeof(struct MemHeader) + 4)
        *(ULONG *)((UBYTE *)h + sizeof(struct MemHeader)) = 0;
}
#endif
static ULONG _jm_reserva = 0, _jm_desde = 0;
static int _jm_hay(size_t n) {
    if (_jm_reserva == 0) {
        ULONG r = AvailMem(MEMF_ANY | MEMF_TOTAL) / 16;
        _jm_reserva = r < 512UL * 1024 ? 512UL * 1024 : r > 6UL * 1024 * 1024 ? 6UL * 1024 * 1024 : r;
    }
    _jm_desde += n;
    if (_jm_desde < 64UL * 1024 && n < 16UL * 1024) return 1;
    _jm_desde = 0;
    return AvailMem(MEMF_ANY) > _jm_reserva + n;
}
/* Dos pools por motor: el de siempre (charcos de 512 KB) y, si un charco nuevo de esos ya no cabe seguido (la memoria
   del Amiga troceada: con YouTube, 57 MB libres pero ningún bloque de más de ~800 KB, y QuickJS daba decenas de "out
   of memory"; tarea 66), otro de charcos de 64 KB. El bit alto del tamaño de la cabecera dice de cuál es cada bloque. */
#define _JM_CHICO 0x80000000UL
#define _JM_CHARCO_CHICO (64UL * 1024)
#define _JM_SOLO_CHICO (16UL * 1024)
/* (estado: el JSMallocState de su motor, el último que pasó QuickJS; js_memoria lee de ahí lo que lleva) */
typedef struct { APTR grande, chico; JSMallocState *estado; } _JmPools;
static APTR _jm_pool_crear(void) {
    _JmPools *p = (_JmPools *)AllocVec(sizeof(_JmPools), MEMF_ANY | MEMF_CLEAR);
    if (!p) return NULL;
    p->grande = CreatePool(MEMF_ANY, _JM_CHARCO, _JM_SOLO);
    if (!p->grande) { FreeVec(p); return NULL; }
    return p;
}
static void _jm_pool_borrar(APTR q) {
    _JmPools *p = (_JmPools *)q;
    if (!p) return;
    if (p->chico) DeletePool(p->chico);
    DeletePool(p->grande);
    FreeVec(p);
}
/* n + la cabecera, del pool grande o, si no cabe, del chico; *chico dice de cuál */
static size_t *_jm_pedir(APTR q, size_t n, int *chico) {
    _JmPools *p = (_JmPools *)q;
    size_t *b = (size_t *)AllocPooled(p->grande, n + _JM_CABECERA);
    *chico = 0;
    if (b) { _jm_sano(p->grande); return b; }
    if (!p->chico) p->chico = CreatePool(MEMF_ANY, _JM_CHARCO_CHICO, _JM_SOLO_CHICO);
    if (!p->chico) return NULL;
    b = (size_t *)AllocPooled(p->chico, n + _JM_CABECERA);
    if (b) { _jm_sano(p->chico); *chico = 1; }
    return b;
}
static void _jm_soltar(APTR q, size_t *b) {
    _JmPools *p = (_JmPools *)q;
    size_t n = b[0] & ~_JM_CHICO;
    FreePooled((b[0] & _JM_CHICO) ? p->chico : p->grande, b, n + _JM_CABECERA);
}
static size_t _jm_tamano(const void *p) { return p ? ((const size_t *)((const char *)p - _JM_CABECERA))[0] & ~_JM_CHICO : 0; }
/* El tope de QuickJS se fija al crear el motor (dos tercios de la memoria libre). Con YouTube, al navegar dentro de
   la página (el mismo motor que cargó la búsqueda), se llegaba al tope con 55 MB aún libres y saltaban decenas de
   "out of memory" (tarea 66). Si al llegar al tope queda bastante memoria (más de 32 MB tras darle n: por encima de
   los 24 MB con los que dashweb suelta el JavaScript de la página, dw_js_minima), el tope sube lo justo, sin pasar
   de JS_MEMORIA_MAX. */
#define _JM_HOLGURA (32UL * 1024 * 1024)
static int _jm_cabe(JSMallocState *s, size_t n) {
    ULONG libre;
    if (s->malloc_size + n <= s->malloc_limit) return 1;
    /* (un tope impar es de js_limite, puesto a mano: ese no se mueve; los de _js_memoria_tope son pares) */
    if ((s->malloc_limit & 1) || s->malloc_size + n > JS_MEMORIA_MAX) return 0;
    libre = AvailMem(MEMF_ANY);
    if (libre < _JM_HOLGURA + n) return 0;
    /* (par: un tope impar sería uno fijo de js_limite y ya no subiría más; con YouTube se quedó en 91116755) */
    s->malloc_limit = (s->malloc_size + n + 2UL * 1024 * 1024) & ~(size_t)1;
    if (s->malloc_limit > JS_MEMORIA_MAX) s->malloc_limit = JS_MEMORIA_MAX;
    return 1;
}
/* (con TRAZA=fichero, las primeras veces que QuickJS se queda sin memoria: por qué) */
static int _jm_fallos = 0;
static void _jm_fallo(JSMallocState *s, size_t n, const char *por) {
    char b[200];
    _jm_sin_memoria++;
    if (!_traza_c[0] || _jm_fallos >= 20) return;
    _jm_fallos++;
    sprintf(b, "[C] QuickJS sin memoria (%s): pide %lu, lleva %lu de %lu; libre %lu, mayor bloque %lu\n", por,
            (ULONG)n, (ULONG)s->malloc_size, (ULONG)s->malloc_limit, (ULONG)AvailMem(MEMF_ANY),
            (ULONG)AvailMem(MEMF_ANY | MEMF_LARGEST));
    _traza_c_linea(b);
}
static void *_jm_malloc(JSMallocState *s, size_t n) {
    size_t *p;
    int chico;
    if (!_jm_cabe(s, n)) { _jm_fallo(s, n, "tope"); return NULL; }
    if (!_jm_hay(n)) { _jm_fallo(s, n, "reserva"); return NULL; }
    p = _jm_pedir((APTR)s->opaque, n, &chico);
    if (!p) { _jm_fallo(s, n, "pool"); return NULL; }
    p[0] = n | (chico ? _JM_CHICO : 0);
    s->malloc_count++;
    s->malloc_size += n + _JM_CABECERA;
    ((_JmPools *)s->opaque)->estado = s;
    return (char *)p + _JM_CABECERA;
}
static void _jm_free(JSMallocState *s, void *q) {
    if (!q) return;
    s->malloc_count--;
    s->malloc_size -= _jm_tamano(q) + _JM_CABECERA;
    _jm_soltar((APTR)s->opaque, (size_t *)((char *)q - _JM_CABECERA));
}
static void *_jm_realloc(JSMallocState *s, void *q, size_t n) {
    size_t antes, *p;
    int chico;
    if (!q) return n ? _jm_malloc(s, n) : NULL;
    if (!n) { _jm_free(s, q); return NULL; }
    antes = _jm_tamano(q);
    if (n > antes && !_jm_cabe(s, n - antes)) { _jm_fallo(s, n, "tope, realloc"); return NULL; }
    if (n > antes && !_jm_hay(n - antes)) { _jm_fallo(s, n, "reserva, realloc"); return NULL; }
    p = _jm_pedir((APTR)s->opaque, n, &chico);
    if (!p) { _jm_fallo(s, n, "pool, realloc"); return NULL; }
    p[0] = n | (chico ? _JM_CHICO : 0);
    memcpy((char *)p + _JM_CABECERA, q, antes < n ? antes : n);
    _jm_soltar((APTR)s->opaque, (size_t *)((char *)q - _JM_CABECERA));
    s->malloc_size += n - antes;
    return (char *)p + _JM_CABECERA;
}
static const JSMallocFunctions _jm_funciones = { _jm_malloc, _jm_free, _jm_realloc, _jm_tamano };

static void _js_rechazos_decir(void);
/* The jobs waiting (Promise.then, async functions): run them all, up to a limit */
static void _js_trabajos(JSRuntime *rt) {
    JSContext *c;
    int i;
    ULONG marca = _jm_marca;
    _js_empieza();
    for (i = 0; i < 10000 && JS_ExecutePendingJob(rt, &c) > 0; i++) ;
    /* (la marca de lo que se evalu� antes, que a�n dir� su error: si se qued� sin memoria, que lo diga as�) */
    _jm_marca = marca;
    _js_rechazos_decir();
#ifdef _JS_GUARDAS
    _jg_todo();
#endif
    if (_js_gc_siempre) JS_RunGC(rt);
}

/* Latin-1 -> UTF-8 (malloc; free it) */
static char *_js_utf8(const char *s) {
    const unsigned char *p;
    char *r, *q;
    size_t n = 0;
    for (p = (const unsigned char *)s; *p; p++) n += *p < 0x80 ? 1 : 2;
    r = q = (char *)malloc(n + 1);
    if (!r) return NULL;
    for (p = (const unsigned char *)s; *p; p++) {
        if (*p < 0x80) *q++ = (char)*p;
        else { *q++ = (char)(0xC0 | (*p >> 6)); *q++ = (char)(0x80 | (*p & 0x3F)); }
    }
    *q = 0;
    return r;
}

/* What lib/texto.dash latin1_de puts for a code point outside Latin-1 (never longer than its UTF-8: it is written
   in place): "EUR" for the euro, straight quotes, "-", "..."; "?" for the rest */
/* (las letras de lib/texto.dash _letra_parecida: como mucho dos, lo que ocupan en UTF-8) */
static const char *const _js_latinas[128] = {
    "A", "a", "A", "a", "A", "a", "C", "c", "C", "c", "C", "c", "C", "c", "D", "d",
    "D", "d", "E", "e", "E", "e", "E", "e", "E", "e", "E", "e", "G", "g", "G", "g",
    "G", "g", "G", "g", "H", "h", "H", "h", "I", "i", "I", "i", "I", "i", "I", "i",
    "I", "i", "IJ", "ij", "J", "j", "K", "k", "k", "L", "l", "L", "l", "L", "l", "L",
    "l", "L", "l", "N", "n", "N", "n", "N", "n", "'n", "N", "n", "O", "o", "O", "o",
    "O", "o", "OE", "oe", "R", "r", "R", "r", "R", "r", "S", "s", "S", "s", "S", "s",
    "S", "s", "T", "t", "T", "t", "T", "t", "U", "u", "U", "u", "U", "u", "U", "u",
    "U", "u", "U", "u", "W", "w", "Y", "y", "Y", "Z", "z", "Z", "z", "Z", "z", "s",
};
static const char *const _js_griegas[73] = {
    "A", "?", "E", "I", "I", "?", "O", "?", "Y", "O", "i", "A", "V", "G", "D", "E",
    "Z", "I", "Th", "I", "K", "L", "M", "N", "X", "O", "P", "R", "?", "S", "T", "Y",
    "F", "Ch", "Ps", "O", "I", "Y", "a", "e", "i", "i", "y", "a", "v", "g", "d", "e",
    "z", "i", "th", "i", "k", "l", "m", "n", "x", "o", "p", "r", "s", "s", "t", "y",
    "f", "ch", "ps", "o", "i", "y", "o", "y", "o",
};
static const char *const _js_cirilicas[96] = {
    "E", "Yo", "Dj", "G", "Ye", "Dz", "I", "Yi", "J", "Lj", "Nj", "C", "K", "I", "U", "Dz",
    "A", "B", "V", "G", "D", "E", "Zh", "Z", "I", "J", "K", "L", "M", "N", "O", "P",
    "R", "S", "T", "U", "F", "H", "Ts", "Ch", "Sh", "Sc", "'", "Y", "'", "E", "Yu", "Ya",
    "a", "b", "v", "g", "d", "e", "zh", "z", "i", "j", "k", "l", "m", "n", "o", "p",
    "r", "s", "t", "u", "f", "h", "ts", "ch", "sh", "sc", "'", "y", "'", "e", "yu", "ya",
    "e", "yo", "dj", "g", "ye", "dz", "i", "yi", "j", "lj", "nj", "c", "k", "i", "u", "dz",
};
static int _js_sin_parecidos = 0;   /* (1: todo lo que no cabe, "?": class e id; ver _jsdom_setAttribute) */
static const char *_js_parecido(unsigned long c) {
    /* (un surrogate suelto, que QuickJS da en WTF-8, se quita: es de lo que permite Unicode; Acid3 68) */
    if (c >= 0xD800 && c <= 0xDFFF) return "";
    if (_js_sin_parecidos) return "?";
    if (c >= 0x100 && c < 0x180) return _js_latinas[c - 0x100];
    if (c >= 902 && c < 975) return _js_griegas[c - 902];
    if (c >= 0x400 && c < 0x460) return _js_cirilicas[c - 0x400];
    switch (c) {
    case 8216: case 8217: case 8218: case 8242: return "'";
    case 8249: return "\xAB";
    case 8250: return "\xBB";
    case 8220: case 8221: case 8222: case 8243: return "\"";
    case 8211: case 8212: case 8722: case 8208: case 8209: return "-";
    case 8230: return "...";
    case 8364: return "EUR";
    case 8482: return "TM";
    case 8226: return "\xB7";
    case 8194: case 8195: case 8201: case 8239: case 8287: return " ";
    case 8203: case 8204: case 8205: case 8206: case 8207: case 65279: return "";
    case 402: return "f";
    case 536: return "S";
    case 537: return "s";
    case 538: return "T";
    case 539: return "t";
    case 710: return "^";
    case 732: return "~";
    case 8224: case 8225: return "+";
    case 8592: return "<-";
    case 8594: return "->";
    case 8804: return "<=";
    case 8805: return ">=";
    case 8800: return "!=";
    /* (los de lib/texto.dash _simbolo_parecido) */
    case 10094: case 9664: case 9666: case 9668: case 9001: case 10216: return "<";
    case 10095: case 9654: case 9656: case 9658: case 9002: case 10217: case 10148: case 10132: return ">";
    case 8593: case 9650: case 9652: case 8963: case 8599: case 9757: return "^";
    case 8595: case 9660: case 9662: case 8964: case 10003: case 10004: case 9989: case 9745: return "v";
    case 8596: return "<->";
    case 8658: return "=>";
    case 9679: case 9632: case 9642: case 9670: case 9671: case 9830: case 8901: case 8729: case 10070: case 9726: case 9724: case 11044: case 8231: return "\xB7";
    case 9675: case 9711: case 9702: return "o";
    case 9733: case 9734: case 10022: case 10023: case 10024: case 10038: case 10033: case 11088: case 8727: case 10052: return "*";
    case 10005: case 10006: case 10007: case 10008: case 10060: case 8855: return "\xD7";
    case 8776: case 8764: return "~";
    case 8734: return "oo";
    case 8470: return "N\xBA";
    case 8505: return "i";
    case 9829: case 10084: return "<3";
    case 9786: return ":)";
    case 9776: case 9552: case 8801: return "=";
    case 9993: return "@";
    case 9472: case 9473: case 8213: case 8210: return "-";
    case 9474: case 9475: case 9553: return "|";
    case 9484: case 9488: case 9492: case 9496: case 9500: case 9508: case 9516: case 9524: case 9532: case 9556: case 9559: case 9562: case 9565: return "+";
    case 8260: case 8725: return "/";
    }
    /* (los emojis, los selectores de variante y la tecla que rodea: nada) */
    if ((c >= 0x1F000 && c < 0x20000) || (c >= 0xFE00 && c < 0xFE10) || c == 0x20E3) return "";
    /* (los demas de cada grupo: flechas, rayas de cuadros, bloques, formas y dibujitos) */
    if (c >= 0x2190 && c < 0x2200) return ">";
    if (c >= 0x2500 && c < 0x2580) return "-";
    if (c >= 0x2580 && c < 0x25A0) return "#";
    if (c >= 0x25A0 && c < 0x2600) return "\xB7";
    if (c >= 0x2600 && c < 0x27C0) return "*";
    return "?";
}

/* UTF-8 -> Latin-1 in place (it only gets shorter); what does not fit, like latin1_de (tarea 42e: el precio en euros
   del aviso de xataka.com salía "2?") */
static void _js_latin1(char *s) {
    unsigned char *p = (unsigned char *)s, *q = (unsigned char *)s;
    while (*p) {
        unsigned long c = *p++;
        int more = c >= 0xF0 ? 3 : c >= 0xE0 ? 2 : c >= 0xC0 ? 1 : 0;
        if (c >= 0x80 && c < 0xC0) { *q++ = '?'; continue; }
        if (more) c &= 0x3F >> more;
        while (more-- > 0 && (*p & 0xC0) == 0x80) c = (c << 6) | (*p++ & 0x3F);
        if (c < 0x100) {
            *q++ = (unsigned char)c;
        } else {
            const char *r = _js_parecido(c);
            /* (the replacement is never longer than what was read, so q never overtakes p) */
            while (*r && q < p) *q++ = (unsigned char)*r++;
        }
    }
    *q = 0;
}

/* A JS value as a Latin-1 C string (malloc; free it) */
static char *_js_texto(JSContext *ctx, JSValueConst v) {
    const char *s = JS_ToCString(ctx, v);
    char *r;
    if (!s) return NULL;
    r = (char *)malloc(strlen(s) + 1);
    if (r) { strcpy(r, s); _js_latin1(r); }
    JS_FreeCString(ctx, s);
    return r;
}

/* Lo mismo y, si algo no cabe en Latin-1 (desde U+0100: un primer byte desde 0xC4), también tal cual en UTF-8 en *u
   (malloc; si no, NULL), para el DOM (Nodo.unicode: lo lee así el JavaScript; WPT xhr responsedocument-decoding).
   Con un surrogate suelto (0xED 0xA0...), no: se queda como siempre (Acid3 68) */
static char *_js_texto_u(JSContext *ctx, JSValueConst v, char **u) {
    const char *s = JS_ToCString(ctx, v);
    const unsigned char *p;
    char *r;
    *u = NULL;
    if (!s) return NULL;
    for (p = (const unsigned char *)s; *p && *p < 0xC4; p++) ;
    if (*p) {
        for (; *p && !(p[0] == 0xED && p[1] >= 0xA0); p++) ;
        if (!*p) *u = strdup(s);
    }
    r = (char *)malloc(strlen(s) + 1);
    if (r) { strcpy(r, s); _js_latin1(r); }
    JS_FreeCString(ctx, s);
    return r;
}

static JSValue _js_console_log(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    int i;
    for (i = 0; i < argc; i++) {
        char *s = _js_texto(ctx, argv[i]);
        if (i) _js_poner(" ");
        _js_poner(s ? s : "?");
        free(s);
        /* an error, with where it happened (React and Next.js report theirs with console.error) */
        if (JS_IsError(ctx, argv[i])) {
            JSValue pila = JS_GetPropertyStr(ctx, argv[i], "stack");
            char *l = JS_IsUndefined(pila) ? NULL : _js_texto(ctx, pila), *p;
            for (p = l; p && *p; p++) if (*p == '\n') *p = ' ';
            if (l && *l) { _js_poner(" |"); _js_poner(l); }
            free(l);
            JS_FreeValue(ctx, pila);
        }
    }
    _js_poner("\n");
    return JS_UNDEFINED;
}

/* The pending exception as text: "Error: message" and its stack, if it has one */
static char *_js_excepcion(JSContext *ctx) {
    JSValue ex = JS_GetException(ctx), pila;
    char *texto, *lugar = NULL, *r;
    /* sin excepción guardada: QuickJS se quedó sin memoria hasta para el error ("out of memory" no cupo) y quedaba
       "[unsupported type]" (el preludio en un A1200 de 10 MB) */
    if (JS_IsUninitialized(ex)) return strdup("sin memoria");
    texto = _js_texto(ctx, ex);
    if (JS_IsError(ctx, ex)) {
        pila = JS_GetPropertyStr(ctx, ex, "stack");
        if (!JS_IsUndefined(pila)) lugar = _js_texto(ctx, pila);
        JS_FreeValue(ctx, pila);
    }
    JS_FreeValue(ctx, ex);
    if (_jm_sin_memoria != _jm_marca && texto && !strstr(texto, "out of memory")) {
        char *s = (char *)malloc(strlen(texto) + 40);
        free(lugar);
        if (s) sprintf(s, "sin memoria (QuickJS dice: %s)", texto);
        free(texto);
        return s ? s : strdup("sin memoria");
    }
    if (!lugar || !*lugar) { free(lugar); return texto; }
    r = (char *)malloc((texto ? strlen(texto) : 0) + strlen(lugar) + 2);
    if (r) sprintf(r, "%s\n%s", texto ? texto : "", lugar);
    free(texto);
    free(lugar);
    while (r && *r && r[strlen(r) - 1] == '\n') r[strlen(r) - 1] = 0;
    return r;
}
/* A promise rejected with nobody to catch it (as browsers do, to the output): without this the errors of
   async code (React, Turbopack's chunk loading) were lost. Like browsers, it is said after the jobs (a promise
   rejected and caught right away, fetch(...).catch(...), is not a rejection without a catch): _js_rechazos_decir */
/* (256: con 16, al llenarse se decían todas, también las que iban a capturarse en el siguiente trabajo; YouTube
   rechaza a la vez unas 80 búsquedas de iconos en la caché que luego captura, y salían 80 "undefined") */
#define _JS_RECHAZOS 256
static void *_js_rech_p[_JS_RECHAZOS];
static char *_js_rech_t[_JS_RECHAZOS];
static int _js_rech_n = 0;
static void _js_rechazos_decir(void) {
    int i;
    for (i = 0; i < _js_rech_n; i++) {
        PutStr((CONST_STRPTR)"JS (promesa sin capturar): ");
        PutStr((CONST_STRPTR)_js_rech_t[i]);
        PutStr((CONST_STRPTR)"\n");
        free(_js_rech_t[i]);
    }
    _js_rech_n = 0;
}
static void _js_rechazo(JSContext *ctx, JSValueConst promesa, JSValueConst motivo, JS_BOOL atendida, void *op) {
    char *t, *lugar = NULL, *p, *r;
    JSValue pila;
    void *clave = JS_VALUE_GET_PTR(promesa);
    int i;
    if (atendida) {
        for (i = 0; i < _js_rech_n; i++)
            if (_js_rech_p[i] == clave) {
                free(_js_rech_t[i]);
                _js_rech_n--;
                _js_rech_p[i] = _js_rech_p[_js_rech_n];
                _js_rech_t[i] = _js_rech_t[_js_rech_n];
                break;
            }
        return;
    }
    t = _js_texto(ctx, motivo);
    if (JS_IsError(ctx, motivo)) {
        pila = JS_GetPropertyStr(ctx, motivo, "stack");
        if (!JS_IsUndefined(pila)) lugar = _js_texto(ctx, pila);
        JS_FreeValue(ctx, pila);
    }
    for (p = lugar; p && *p; p++) if (*p == '\n') *p = ' ';
    r = (char *)malloc((t ? strlen(t) : 1) + (lugar ? strlen(lugar) : 0) + 4);
    if (r) sprintf(r, "%s%s%s", t ? t : "?", lugar && *lugar ? " | " : "", lugar && *lugar ? lugar : "");
    free(t);
    free(lugar);
    if (!r) return;
    if (_js_rech_n == _JS_RECHAZOS) _js_rechazos_decir();
    _js_rech_p[_js_rech_n] = clave;
    _js_rech_t[_js_rech_n] = r;
    _js_rech_n++;
}
#ifdef JS_PERFIL
/* the profile's samples: a VBlank interrupt server (50 a second) while a runtime lives */
#include <hardware/intbits.h>
static struct Interrupt _jp_int;
static JSRuntime *volatile _jp_rt = NULL;
static ULONG _jp_vblank(APTR datos __asm("a1")) {
    if (_jp_rt) JS_PerfilMuestra(_jp_rt);
    return 0;
}
static void _jp_empezar(JSRuntime *rt) {
    if (_jp_rt) return;
    _jp_int.is_Node.ln_Type = NT_INTERRUPT;
    _jp_int.is_Node.ln_Pri = -60;
    _jp_int.is_Node.ln_Name = (char *)"dashweb perfil JS";
    _jp_int.is_Data = NULL;
    _jp_int.is_Code = (void (*)())_jp_vblank;
    _jp_rt = rt;
    AddIntServer(INTB_VERTB, &_jp_int);
}
static void _jp_parar(JSRuntime *rt) {
    if (_jp_rt != rt) return;
    RemIntServer(INTB_VERTB, &_jp_int);
    _jp_rt = NULL;
}
#endif
void js_perfil_volcar(LONG js, LONG cuantas)
{
#ifdef JS_PERFIL
    _JsMotor *m = (_JsMotor *)js;
    if (m) JS_PerfilVolcar(m->ctx, (int)cuantas);
#endif
}
static char *_js_mod_normalizar(JSContext *ctx, const char *base, const char *nombre, void *opaque);
static JSModuleDef *_js_mod_cargar(JSContext *ctx, const char *nombre, void *opaque);
static JSValue _jsc_compilar(JSContext *ctx, const char *fuente, size_t n, const char *nombre, int tipo);
LONG js_nuevo(void)
{
    _JsMotor *m = (_JsMotor *)_BAJO_CALLOC(sizeof(_JsMotor));
    JSValue global, console;
    if (!m) return 0;
#ifdef _JS_GUARDAS
    m->rt = JS_NewRuntime2(&_jg_funciones, NULL);
#else
    m->pool = _jm_pool_crear();
    if (!m->pool) { _BAJO_FREE(m); return 0; }
    m->rt = JS_NewRuntime2(&_jm_funciones, m->pool);
#endif
    if (m->rt) {
        /* the stack the program really has, less 64 KB for the C below QuickJS: 192 KB with the 256 KB of @stack here
           (the tests, on an A1200 with 8 MB, cannot ask for more: libnix's swapstack waits on a requester when it
           cannot get it), ~960 KB in the browser, whose @stack is 1 MB (Polymer stamping its templates in YouTube
           overflowed 192 KB; tarea 38) */
        JS_SetMaxStackSize(m->rt, _js_pila_tope());
        /* a page whose JavaScript wants more gets "out of memory" in its script, instead of leaving the whole
           Amiga without memory (Next.js on commodoremalacca.club took the 128 MB of the RTG machine) */
        JS_SetMemoryLimit(m->rt, _js_memoria_tope());
        JS_SetHostPromiseRejectionTracker(m->rt, _js_rechazo, NULL);
        JS_SetInterruptHandler(m->rt, _js_interrumpir, NULL);
#ifdef JS_PERFIL
        _jp_empezar(m->rt);
#endif
        m->ctx = JS_NewContext(m->rt);
    }
    if (!m->ctx) {
        if (m->rt) JS_FreeRuntime(m->rt);
        if (m->pool) _jm_pool_borrar(m->pool);
        _BAJO_FREE(m);
        return 0;
    }
    global = JS_GetGlobalObject(m->ctx);
    console = JS_NewObject(m->ctx);
    JS_SetPropertyStr(m->ctx, console, "log", JS_NewCFunction(m->ctx, _js_console_log, "log", 1));
    JS_SetPropertyStr(m->ctx, console, "info", JS_NewCFunction(m->ctx, _js_console_log, "info", 1));
    JS_SetPropertyStr(m->ctx, console, "warn", JS_NewCFunction(m->ctx, _js_console_log, "warn", 1));
    JS_SetPropertyStr(m->ctx, console, "error", JS_NewCFunction(m->ctx, _js_console_log, "error", 1));
    JS_SetPropertyStr(m->ctx, global, "console", console);
    JS_FreeValue(m->ctx, global);
    return (LONG)m;
}
/* ==== Módulos de JavaScript (<script type="module">, import, import()) ====
   Cada módulo se llama por su dirección entera: un import se resuelve contra la del que lo pide (jsdom_modulo_url,
   lib/jsdom.dash) y se trae con jsdom_modulo_traer, como un <script src>. Sin lib/jsdom.dash (un programa con solo
   lib/js.dash), un import da error. */
static void _js_mod_meta(JSContext *ctx, JSModuleDef *md, const char *nombre)
{
    JSValue meta = JS_GetImportMeta(ctx, md);
    if (JS_IsException(meta)) return;
    JS_DefinePropertyValueStr(ctx, meta, "url", JS_NewString(ctx, nombre), JS_PROP_C_W_E);
    JS_FreeValue(ctx, meta);
}
static char *_js_mod_normalizar(JSContext *ctx, const char *base, const char *nombre, void *opaque)
{
    STRPTR r;
    JSValue g, f;
    /* con el preludio de lib/jsdom.dash, él (con el import map de la página); si no, lib/jsdom.dash */
    g = JS_GetGlobalObject(ctx);
    f = JS_GetPropertyStr(ctx, g, "__dashweb_modulo_url");
    if (JS_IsFunction(ctx, f)) {
        JSValue a[2], v;
        const char *t;
        char *d = NULL;
        a[0] = JS_NewString(ctx, base ? base : "");
        a[1] = JS_NewString(ctx, nombre);
        v = JS_Call(ctx, f, g, 2, a);
        JS_FreeValue(ctx, a[0]);
        JS_FreeValue(ctx, a[1]);
        JS_FreeValue(ctx, f);
        JS_FreeValue(ctx, g);
        if (JS_IsException(v)) return NULL;
        t = JS_ToCString(ctx, v);
        JS_FreeValue(ctx, v);
        if (t && *t) d = js_strdup(ctx, t);
        if (t) JS_FreeCString(ctx, t);
        if (!d) JS_ThrowTypeError(ctx, "Failed to resolve module specifier \"%s\"", nombre);
        return d;
    }
    JS_FreeValue(ctx, f);
    JS_FreeValue(ctx, g);
    if (!jsdom_modulo_url) { JS_ThrowReferenceError(ctx, "import sin documento: %s", nombre); return NULL; }
    r = jsdom_modulo_url((STRPTR)(base ? base : ""), (STRPTR)nombre);
    if (!r || !*r) { JS_ThrowTypeError(ctx, "Failed to resolve module specifier \"%s\"", nombre); return NULL; }
    return js_strdup(ctx, (const char *)r);
}
static JSModuleDef *_js_mod_cargar(JSContext *ctx, const char *nombre, void *opaque)
{
    STRPTR t;
    char *fuente;
    JSValue v;
    JSModuleDef *md;
    if (!jsdom_modulo_traer) { JS_ThrowReferenceError(ctx, "import sin documento: %s", nombre); return NULL; }
    t = jsdom_modulo_traer((STRPTR)nombre);
    if (!t || !*t) { JS_ThrowReferenceError(ctx, "could not load module '%s'", nombre); return NULL; }
    fuente = _js_utf8((const char *)t);
    if (!fuente) { JS_ThrowOutOfMemory(ctx); return NULL; }
    v = _jsc_compilar(ctx, fuente, strlen(fuente), nombre, JS_EVAL_TYPE_MODULE);
    free(fuente);
    if (JS_IsException(v)) return NULL;
    md = JS_VALUE_GET_PTR(v);
    _js_mod_meta(ctx, md, nombre);
    JS_FreeValue(ctx, v);
    return md;
}
/* Un módulo (en UTF-8) compilado y ejecutado con lo que importa: JS_UNDEFINED, o JS_EXCEPTION con su error (también
   si su promesa acaba rechazada; trabajos: ejecutar ya los trabajos pendientes, desde fuera del JavaScript) */
static JSValue _js_modulo(JSContext *ctx, const char *fuente, size_t largo, const char *nombre, int trabajos)
{
    JSValue v = _jsc_compilar(ctx, fuente, largo, nombre, JS_EVAL_TYPE_MODULE);
    if (JS_IsException(v)) return v;
    _js_mod_meta(ctx, JS_VALUE_GET_PTR(v), nombre);
    v = JS_EvalFunction(ctx, v);
    if (JS_IsException(v)) return v;
    if (trabajos) _js_trabajos(JS_GetRuntime(ctx));
    if ((int)JS_PromiseState(ctx, v) == JS_PROMISE_REJECTED) {
        JSValue e = JS_PromiseResult(ctx, v);
        JS_FreeValue(ctx, v);
        return JS_Throw(ctx, e);
    }
    JS_FreeValue(ctx, v);
    return JS_UNDEFINED;
}
STRPTR js_evaluar_modulo(LONG js, STRPTR codigo, STRPTR nombre)
{
    _JsMotor *m = (_JsMotor *)js;
    char *fuente;
    JSValue v;
    if (!m) return (STRPTR)"";
    free(m->error);
    m->error = NULL;
    fuente = _js_utf8(codigo ? (const char *)codigo : "");
    if (!fuente) { m->error = strdup("sin memoria"); return (STRPTR)""; }
    _js_empieza();
    v = _js_modulo(m->ctx, fuente, strlen(fuente), nombre ? (const char *)nombre : "<module>", 1);
    free(fuente);
    _js_trabajos(m->rt);
    if (JS_IsException(v)) {
        m->error = _js_excepcion(m->ctx);
        if (!m->error) m->error = strdup("error");
        return (STRPTR)"";
    }
    return _dash_str_dup((STRPTR)"", TRUE);
}
/* Cach� en disco de los scripts ya compilados (JIT_PLAN.md, J0a: compilar es lo que m�s pesa en el Amiga; el
   reproductor de YouTube, 41 s de compilar en cada visita en el emulado como 68040). En PROGDIR:Tachyon.js/, 256 huecos
   (el fichero de cada script, por su direcci�n y su suma: uno nuevo pisa al que ca�a en su hueco) y 32 MB como mucho
   (TACHYON_CACHE_JS_MB, variable de entorno): al pasarse, fuera los m�s viejos. Con 48 huecos GitHub, con ~50 scripts
   grandes, se pisaba la mitad en cada visita; sus 29 primeros ocupan 10 MB (el bytecode lleva el texto, para toString). Cabecera "TJS1", largo del texto, su suma, la compilaci�n de Tachyon, largo de la direcci�n y del
   bytecode; luego la direcci�n y el bytecode. Solo vale si coinciden la direcci�n entera (otra web no puede dejar un
   script para la de otro sitio aunque su suma coincida), el largo y la suma. Solo scripts de 16 KB o m�s con
   direcci�n http(s); TACHYON_SIN_CACHE_JS (variable de entorno) la apaga. */
#define _JSC_HUECOS 256
#define _JSC_MINIMO 16384
static ULONG _js_bc_compilacion(void);
static int _jsc_estado = -1;   /* -1: sin mirar; 0: apagada o sin carpeta; 1: lista */
static LONG _js_cache_js_leidos = 0;   /* scripts le�dos de la cach� (para las pruebas) */
LONG js_cache_leidos(void) { return _js_cache_js_leidos; }
/* (por palabras de 32 bits, no por bytes: el texto de YouTube son 1,8 MB y en un 68020 cada vuelta cuenta) */
static ULONG _jsc_suma(const char *t, size_t n)
{
    ULONG h = 5381, w;
    size_t i = 0;
    for (; i + 4 <= n; i += 4) {
        memcpy(&w, t + i, 4);
        h = (h << 5) + h + w;
    }
    for (; i < n; i++) h = (h << 5) + h + (unsigned char)t[i];
    return h ^ (ULONG)n;
}
static int _jsc_lista(void)
{
    if (_jsc_estado < 0) {
        BPTR l;
        _jsc_estado = 0;
        if (getenv("TACHYON_SIN_CACHE_JS")) return 0;
        l = Lock((STRPTR)"PROGDIR:Tachyon.js", ACCESS_READ);
        if (!l) l = CreateDir((STRPTR)"PROGDIR:Tachyon.js");
        if (l) { UnLock(l); _jsc_estado = 1; }
    }
    return _jsc_estado;
}
static void _jsc_fichero(char *f, const char *url, ULONG suma)
{
    ULONG h = suma;
    const char *p;
    for (p = url; *p; p++) h = h * 33 + (unsigned char)*p;
    sprintf(f, "PROGDIR:Tachyon.js/%03lu.bc", (unsigned long)(h % _JSC_HUECOS));
}
/* El script de esa direcci�n, ya compilado (una funci�n para JS_EvalFunction), o JS_UNDEFINED */
static JSValue _jsc_leer(JSContext *ctx, const char *url, size_t n, ULONG suma)
{
    char f[64];
    BPTR fh;
    ULONG cab[6];
    size_t lu = strlen(url);
    JSValue v = JS_UNDEFINED;
    _jsc_fichero(f, url, suma);
    fh = Open((STRPTR)f, MODE_OLDFILE);
    if (!fh) return v;
    if (Read(fh, cab, sizeof(cab)) == sizeof(cab) && cab[0] == 0x544a5331UL && cab[1] == (ULONG)n && cab[2] == suma
        && cab[3] == _js_bc_compilacion() && cab[4] == (ULONG)lu && cab[5] > 0 && cab[5] < 64000000UL) {
        char *u = (char *)malloc(lu + 1);
        uint8_t *bc = NULL;
        if (u && Read(fh, u, (LONG)lu) == (LONG)lu) {
            u[lu] = 0;
            if (strcmp(u, url) == 0) {
                bc = (uint8_t *)malloc(cab[5]);
                if (bc && Read(fh, bc, (LONG)cab[5]) == (LONG)cab[5]) {
                    v = JS_ReadObject(ctx, bc, cab[5], JS_READ_OBJ_BYTECODE);
                    if (JS_IsException(v)) {
                        JSValue x = JS_GetException(ctx);
                        JS_FreeValue(ctx, x);
                        v = JS_UNDEFINED;
                    }
                }
            }
        }
        free(bc);
        free(u);
    }
    Close(fh);
    return v;
}
/* La carpeta de la cach� por debajo de su tope: fuera los ficheros m�s viejos (por la fecha en que se escribieron) */
static void _jsc_recortar(void)
{
    struct Fichero { char n[16]; ULONG tam; struct DateStamp f; int fuera; } *e;
    struct FileInfoBlock *fib;
    const char *v = getenv("TACHYON_CACHE_JS_MB");
    long mb = 32;
    ULONG tope, total = 0;
    int k = 0, i;
    BPTR l;
    if (v && *v >= '0' && *v <= '9')
        for (mb = 0; *v >= '0' && *v <= '9' && mb < 100000; v++) mb = mb * 10 + (*v - '0');
    if (mb < 1) mb = 1;
    tope = (ULONG)mb * 1048576UL;
    e = (struct Fichero *)malloc(sizeof(*e) * (_JSC_HUECOS + 16));
    fib = (struct FileInfoBlock *)AllocDosObject(DOS_FIB, NULL);
    l = Lock((STRPTR)"PROGDIR:Tachyon.js", ACCESS_READ);
    if (e && fib && l && Examine(l, fib)) {
        while (k < _JSC_HUECOS + 16 && ExNext(l, fib)) {
            size_t n = strlen((const char *)fib->fib_FileName);
            if (fib->fib_DirEntryType >= 0 || n < 4 || n > 15 || strcmp((const char *)fib->fib_FileName + n - 3, ".bc") != 0)
                continue;
            strcpy(e[k].n, (const char *)fib->fib_FileName);
            e[k].tam = (ULONG)fib->fib_Size;
            e[k].f = fib->fib_Date;
            e[k].fuera = 0;
            total += e[k].tam;
            k++;
        }
    }
    if (l) UnLock(l);
    while (e && total > tope) {
        int viejo = -1;
        char nom[48];
        for (i = 0; i < k; i++) {
            if (e[i].fuera) continue;
            if (viejo < 0 || e[i].f.ds_Days < e[viejo].f.ds_Days || (e[i].f.ds_Days == e[viejo].f.ds_Days
                && (e[i].f.ds_Minute < e[viejo].f.ds_Minute || (e[i].f.ds_Minute == e[viejo].f.ds_Minute
                && e[i].f.ds_Tick < e[viejo].f.ds_Tick)))) viejo = i;
        }
        if (viejo < 0) break;
        e[viejo].fuera = 1;
        total -= e[viejo].tam;
        strcpy(nom, "PROGDIR:Tachyon.js/");
        strcat(nom, e[viejo].n);
        DeleteFile((STRPTR)nom);
    }
    if (fib) FreeDosObject(DOS_FIB, fib);
    free(e);
}
/* Lo compilado (sin ejecutar a�n) a su hueco, por un nombre aparte y luego al de verdad (dos Tachyon a la vez) */
static void _jsc_guardar(JSContext *ctx, JSValue f, const char *url, size_t n, ULONG suma)
{
    char nom[64], nuevo[72];
    size_t largo = 0, lu = strlen(url);
    uint8_t *b;
    BPTR fh;
    ULONG cab[6];
    LONG bien;
    b = JS_WriteObject(ctx, &largo, f, JS_WRITE_OBJ_BYTECODE);
    if (!b) {
        JSValue x = JS_GetException(ctx);
        JS_FreeValue(ctx, x);
        return;
    }
    _jsc_fichero(nom, url, suma);
    strcpy(nuevo, nom);
    strcat(nuevo, ".nuevo");
    fh = Open((STRPTR)nuevo, MODE_NEWFILE);
    if (fh) {
        cab[0] = 0x544a5331UL; cab[1] = (ULONG)n; cab[2] = suma; cab[3] = _js_bc_compilacion(); cab[4] = (ULONG)lu;
        cab[5] = (ULONG)largo;
        bien = Write(fh, cab, sizeof(cab)) == sizeof(cab) && Write(fh, (APTR)url, (LONG)lu) == (LONG)lu
            && Write(fh, b, (LONG)largo) == (LONG)largo;
        Close(fh);
        if (bien) {
            DeleteFile((STRPTR)nom);
            bien = Rename((STRPTR)nuevo, (STRPTR)nom);
        }
        if (!bien) DeleteFile((STRPTR)nuevo);
        else _jsc_recortar();
    }
    js_free(ctx, b);
}
/* Compilar (sin ejecutar) un script o un m�dulo (tipo: JS_EVAL_TYPE_GLOBAL o _MODULE) pasando por la cach�: lo de la
   cach� si est�; si no, lo compila y lo guarda (con memoria para el bytecode) */
static JSValue _jsc_compilar(JSContext *ctx, const char *fuente, size_t n, const char *nombre, int tipo)
{
    int cache = n >= _JSC_MINIMO && (strncmp(nombre, "http:", 5) == 0 || strncmp(nombre, "https:", 6) == 0) && _jsc_lista();
    ULONG suma = 0;
    JSValue v;
    if (cache) {
        /* (un m�dulo y un script del mismo texto se compilan distinto: otra suma) */
        suma = _jsc_suma(fuente, n) ^ (tipo == JS_EVAL_TYPE_MODULE ? 0x4d4f4455UL : 0);
        v = _jsc_leer(ctx, nombre, n, suma);
        if (!JS_IsUndefined(v)) {
            if (tipo == JS_EVAL_TYPE_MODULE && JS_ResolveModule(ctx, v) < 0) {
                JS_FreeValue(ctx, v);
                return JS_EXCEPTION;
            }
            _js_cache_js_leidos++;
            return v;
        }
    }
    v = JS_Eval(ctx, fuente, n, nombre, tipo | JS_EVAL_FLAG_COMPILE_ONLY);
    if (cache && !JS_IsException(v) && AvailMem(MEMF_ANY | MEMF_LARGEST) > 4 * n + 4UL * 1024 * 1024)
        _jsc_guardar(ctx, v, nombre, n, suma);
    return v;
}

/* Compila y ejecuta un script en UTF-8 (fuente[n] a 0, como pide JS_Eval): el valor, o JS_EXCEPTION. Uno de más de
   1 MB, con 20 s más por MB y sin guardar su código fuente para toString() (QuickJS copia el texto de cada función,
   también el de las de dentro: con el de YouTube, de 10,8 MB, eran ~15 MB más al analizarlo; sin memoria, QuickJS da
   errores de sintaxis que no son, como "unexpected end of comment"). Compilar y ejecutar por separado, para
   js_ms_compilar (como JS_Eval sin COMPILE_ONLY). Lo usan js_evaluar y los scripts que añade la página
   (_jsdom_responder). */
static JSValue _js_compilar_correr(_JsMotor *m, const char *fuente, size_t n, const char *nombre)
{
    int grande = n > 1048576, quitar = 0;
    ULONG t0;
    JSValue v;
    if (grande) {
        _js_extra = (LONG)(n / 1048576) * 20;
        quitar = JS_GetStripInfo(m->rt);
        JS_SetStripInfo(m->rt, quitar | JS_STRIP_SOURCE);
    }
    t0 = _js_ms();
    /* (de la cach� en disco si ya se compil� otra vez; si no, se compila y se guarda) */
    v = _jsc_compilar(m->ctx, fuente, n, nombre, JS_EVAL_TYPE_GLOBAL);
    _js_compilado_ms = (LONG)(_js_ms() - t0);
    if (grande)
        JS_SetStripInfo(m->rt, quitar);
    if (!JS_IsException(v))
        v = JS_EvalFunction(m->ctx, v);
    return v;
}
/* Una pagina que dice ser UTF-8 y lleva bytes sueltos que no lo son (amigaworld.net: 0xBB en el menu) es casi siempre
   una de windows-1252 mal servida: esos bytes, como sus letras, en vez de U+FFFD, que aqui solo puede salir "?". Una
   copia arreglada (malloc), o NULL si todo vale, que es lo normal */
static int _h5_largo_utf8(const unsigned char *p)
{
    int n = p[0] < 0x80 ? 1 : p[0] >= 0xC2 && p[0] < 0xE0 ? 2 : p[0] >= 0xE0 && p[0] < 0xF0 ? 3 : p[0] >= 0xF0 && p[0] < 0xF5 ? 4 : 0;
    int i;
    for (i = 1; i < n; i++) if ((p[i] & 0xC0) != 0x80) return 0;
    return n;
}
static char *_h5_enderezar(const char *texto)
{
    static const unsigned short altos[32] = {
        0x20AC, 0x81, 0x201A, 0x192, 0x201E, 0x2026, 0x2020, 0x2021, 0x2C6, 0x2030, 0x160, 0x2039, 0x152, 0x8D, 0x17D, 0x8F,
        0x90, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014, 0x2DC, 0x2122, 0x161, 0x203A, 0x153, 0x9D, 0x17E, 0x178};
    const unsigned char *p = (const unsigned char *)texto;
    unsigned char *r, *q;
    unsigned long malos = 0;
    int n;
    while (*p) {
        if (*p < 0x80) { p++; continue; }
        n = _h5_largo_utf8(p);
        if (!n) malos++;
        p += n ? n : 1;
    }
    if (!malos) return NULL;
    r = q = (unsigned char *)malloc((size_t)(p - (const unsigned char *)texto) + malos * 2 + 1);
    if (!r) return NULL;
    for (p = (const unsigned char *)texto; *p; ) {
        n = _h5_largo_utf8(p);
        if (n) { while (n-- > 0) *q++ = *p++; continue; }
        n = *p < 0xA0 ? altos[*p - 0x80] : *p;
        p++;
        if (n >= 0x800) { *q++ = 0xE0 | (n >> 12); *q++ = 0x80 | ((n >> 6) & 0x3F); }
        else *q++ = 0xC0 | (n >> 6);
        *q++ = 0x80 | (n & 0x3F);
    }
    *q = 0;
    return (char *)r;
}
STRPTR js_evaluar(LONG js, STRPTR codigo, STRPTR nombre)
{
    _JsMotor *m = (_JsMotor *)js;
    char *fuente, *texto;
    int copia;
    JSValue v;
    STRPTR r;
    if (!m) return (STRPTR)"";
    free(m->error);
    m->error = NULL;
    /* todo ASCII (un script minificado casi siempre): ya es UTF-8, sin copia (el de YouTube son 10,8 MB menos mientras
       QuickJS lo analiza, que es cuando más memoria pide; tarea 38a) */
    {
        const unsigned char *p = (const unsigned char *)(codigo ? (const char *)codigo : "");
        while (*p && *p < 0x80) p++;
        copia = *p != 0 && !_js_es_utf8;
        fuente = copia ? _js_utf8(codigo ? (const char *)codigo : "") : (char *)(codigo ? (const char *)codigo : "");
        /* (un byte suelto que no es UTF-8, como los guiones de windows-1252 del jquery-ui de amigakit.com, no tira el
           script: va como su letra) */
        if (*p && _js_es_utf8) {
            char *recto = _h5_enderezar(fuente);
            if (recto) { fuente = recto; copia = 1; }
        }
    }
    if (!fuente) { m->error = strdup("sin memoria"); return (STRPTR)""; }
    _js_empieza();
    v = _js_compilar_correr(m, fuente, strlen(fuente), nombre ? (const char *)nombre : "<js>");
    if (copia) free(fuente);
    _js_trabajos(m->rt);
    if (JS_IsException(v)) {
        m->error = _js_excepcion(m->ctx);
        if (!m->error) m->error = strdup("error");
        return (STRPTR)"";
    }
    texto = _js_texto(m->ctx, v);
    JS_FreeValue(m->ctx, v);
    r = _dash_str_dup((STRPTR)(texto ? texto : ""), TRUE);
    free(texto);
    return r;
}
/* js_evaluar con un código que ya está en UTF-8 (un script de fuera, tal como llegó): sin pasarlo de Latin-1 a UTF-8,
   así que sin copiarlo (el de YouTube son 10,8 MB; con 128 MB no había otro hueco así; tarea 38c8) */
STRPTR js_evaluar_utf8(LONG js, STRPTR codigo, STRPTR nombre)
{
    STRPTR r;
    _js_es_utf8 = 1;
    r = js_evaluar(js, codigo, nombre);
    _js_es_utf8 = 0;
    return r;
}
LONG js_ms_compilar(void)
{
    return _js_compilado_ms;
}
/* La compilación de este programa (su fecha y hora): el bytecode guardado de otra versión de Tachyon no se lee */
static ULONG _js_bc_compilacion(void)
{
    static const char *c = __DATE__ " " __TIME__;
    ULONG h = 5381;
    const char *p;
    for (p = c; *p; p++) h = h * 33 + (unsigned char)*p;
    return h;
}

/* El preludio (src_c/preludio.c: su bytecode, hecho en el PC) en este motor. El error, si lo hay, en js_error */
extern const unsigned char PRELUDIO_BC[];
extern const unsigned long PRELUDIO_LARGO;
void js_preludio(LONG js)
{
    static int borrado = 0;
    _JsMotor *m = (_JsMotor *)js;
    JSValue f, v;
    if (!m) return;
    free(m->error);
    m->error = NULL;
    if (!borrado) {
        /* (hasta la 0.13.15 se compilaba aqui y se guardaba en ese fichero: ya no sirve) */
        BPTR l = Lock((STRPTR)"PROGDIR:Tachyon.bc", ACCESS_READ);
        borrado = 1;
        if (l) { UnLock(l); DeleteFile((STRPTR)"PROGDIR:Tachyon.bc"); }
    }
    _js_empieza();
    f = JS_ReadObject(m->ctx, PRELUDIO_BC, PRELUDIO_LARGO, JS_READ_OBJ_BYTECODE);
    v = JS_IsException(f) ? f : JS_EvalFunction(m->ctx, f);
    if (JS_IsException(v)) {
        m->error = _js_excepcion(m->ctx);
        if (!m->error) m->error = strdup("error");
        return;
    }
    _js_trabajos(m->rt);
    JS_FreeValue(m->ctx, v);
}
void js_gc_siempre(LONG si)
{
    _js_gc_siempre = si ? 1 : 0;
}
void registro_anotar(STRPTR texto)
{
    _registro((const char *)texto);
    _registro("\n");
}
STRPTR registro_texto(void)
{
    static char *salida = NULL;
    int n = _reg_lleno ? _REG_TAM : _reg_fin, i = 0;
    free(salida);
    salida = (char *)malloc(n + 1);
    if (!salida) return (STRPTR)"";
    if (_reg_lleno) {
        memcpy(salida, _reg + _reg_fin, _REG_TAM - _reg_fin);
        memcpy(salida + (_REG_TAM - _reg_fin), _reg, _reg_fin);
        while (i < n && salida[i] != '\n') i++;
        if (i < n) i++;
    } else
        memcpy(salida, _reg, n);
    salida[n] = 0;
    return (STRPTR)(salida + i);
}
LONG js_cortado(void)
{
    int r = _js_cortado;
    _js_cortado = 0;
    return r;
}
void js_tope(LONG segundos)
{
    _js_tope = segundos;
}
void js_ceder(LONG si)
{
    _js_ceder = si != 0;
}
LONG js_memoria(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
    JSMemoryUsage u;
    if (!m) return 0;
#ifndef _JS_GUARDAS
    /* (lo que lleva su JSMallocState: JS_ComputeMemoryUsage recorre todos los objetos, y con YouTube eran un 7 % del
       tiempo desplazando la página, cada vez que acababan de llegar sus imágenes) */
    if (m->pool && ((_JmPools *)m->pool)->estado) return (LONG)((_JmPools *)m->pool)->estado->malloc_size;
#endif
    JS_ComputeMemoryUsage(m->rt, &u);
    return (LONG)u.malloc_size;
}
void js_limite(LONG js, LONG bytes)
{
    _JsMotor *m = (_JsMotor *)js;
    if (m) JS_SetMemoryLimit(m->rt, (size_t)bytes | 1);   /* (impar: fijo, _jm_cabe no lo sube) */
}
/* js_modulos(js): los import de los módulos, con lib/jsdom.dash (jsdom_modulo_url y jsdom_modulo_traer). Lo llama
   jsdom_preparar y no js_nuevo: así un programa con solo lib/js.dash no pide esas dos al enlazar (en el Amiga no hay
   símbolos débiles: test_js y otros cuatro no enlazaban) */
void js_modulos(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
    if (m && m->rt) JS_SetModuleLoaderFunc(m->rt, _js_mod_normalizar, _js_mod_cargar, NULL);
    _js_red_tic = (void (*)(void))jsdom_red_tic;
}
void js_red(LONG si)
{
    _js_red = si != 0;
}
STRPTR js_error(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
    return (STRPTR)(m && m->error ? m->error : "");
}
void js_liberar(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
    if (!m) return;
    if (m->liberar_extra) m->liberar_extra(m);
#ifdef JS_PERFIL
    _jp_parar(m->rt);
#endif
    while (m->n_reinos > 0) JS_FreeContext(m->reinos[--m->n_reinos]);
    JS_FreeContext(m->ctx);
    JS_FreeRuntime(m->rt);
    if (m->pool) _jm_pool_borrar(m->pool);
    free(m->error);
    _BAJO_FREE(m);
}

/* ==== lib/lienzo.dash ==== */
#include <math.h>
#ifdef __amigaos__
#include <graphics/text.h>
#else
#include "amiga/amiga_gui.h"
#endif
#include "capas.c"
#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif
#define LZ_CACHE 8
#define LZ_PILA 8
typedef struct {
    double mu[6];
    ULONG relleno, trazo;
    double grosor;
    LONG alfa;
    LONG modo;                   /* globalCompositeOperation: su número en _lz_modos (0: source-over) */
} _LzEstado;
typedef struct _Lienzo {
    struct _Lienzo *sig;
    APTR nodo;
    LONG w, h, div, bw, bh;
    UBYTE *rgb;
    UBYTE *opaco;                /* lo que tapa cada píxel (0: transparente, 255: opaco); rgb ya va mezclado con fondo */
    ULONG fondo;
    double m[6];                 /* la del usuario con el 1/div */
    _LzEstado e;
    _LzEstado pila[LZ_PILA];
    LONG npila;
    double *px, *py;             /* el camino, en coordenadas del búfer */
    UBYTE *nuevo;                /* 1: empieza un subcamino */
    LONG n, cap;
    LONG sucio, sx0, sy0, sx1, sy1;
    char clave[LZ_CACHE][48];
    ULONG valor[LZ_CACHE];
    LONG prox;
} _Lienzo;
static _Lienzo *_lienzos = NULL;

static void _lz_matriz(_Lienzo *l) {
    double k = 1.0 / l->div;
    LONG i;
    for (i = 0; i < 6; i++) l->m[i] = l->e.mu[i] * k;
}

static void _lz_inicial(_Lienzo *l) {
    l->e.mu[0] = 1; l->e.mu[1] = 0; l->e.mu[2] = 0; l->e.mu[3] = 1; l->e.mu[4] = 0; l->e.mu[5] = 0;
    l->e.relleno = 0xFF000000UL;
    l->e.trazo = 0xFF000000UL;
    l->e.grosor = 1.0;
    l->e.alfa = 255;
    l->e.modo = 0;
    l->npila = 0;
    l->n = 0;
    _lz_matriz(l);
}

static void _lz_marcar(_Lienzo *l, LONG x0, LONG y0, LONG x1, LONG y1) {
    if (x0 < 0) x0 = 0;
    if (y0 < 0) y0 = 0;
    if (x1 >= l->bw) x1 = l->bw - 1;
    if (y1 >= l->bh) y1 = l->bh - 1;
    if (x0 > x1 || y0 > y1) return;
    if (!l->sucio) { l->sx0 = x0; l->sy0 = y0; l->sx1 = x1; l->sy1 = y1; l->sucio = 1; return; }
    if (x0 < l->sx0) l->sx0 = x0;
    if (y0 < l->sy0) l->sy0 = y0;
    if (x1 > l->sx1) l->sx1 = x1;
    if (y1 > l->sy1) l->sy1 = y1;
}

/* El tamaño (width, height): el búfer otra vez, del color de detrás, y el estado de siempre (como en los navegadores) */
static void _lz_tam(_Lienzo *l, LONG w, LONG h) {
    LONG i, n;
    UBYTE r, g, b, *p;
    if (w < 1) w = 1;
    if (h < 1) h = 1;
    if (w > 4096) w = 4096;
    if (h > 4096) h = 4096;
    l->w = w;
    l->h = h;
    l->div = w * h > LZ_GRANDE ? 2 : 1;
    l->bw = (w + l->div - 1) / l->div;
    l->bh = (h + l->div - 1) / l->div;
    if (l->rgb) _BAJO_FREE(l->rgb);
    if (l->opaco) free(l->opaco);
    n = l->bw * l->bh;
    l->rgb = (UBYTE *)_BAJO_CALLOC(n * 3);
    l->opaco = (UBYTE *)calloc(n, 1);
    if (!l->opaco && l->rgb) { _BAJO_FREE(l->rgb); l->rgb = NULL; }
    if (l->rgb) {
        r = (UBYTE)(l->fondo >> 16); g = (UBYTE)(l->fondo >> 8); b = (UBYTE)l->fondo;
        for (i = 0, p = l->rgb; i < n; i++) { *p++ = r; *p++ = g; *p++ = b; }
    }
    _lz_inicial(l);
    _lz_marcar(l, 0, 0, l->bw - 1, l->bh - 1);
}

static _Lienzo *_lz_nuevo(APTR nodo, LONG w, LONG h, ULONG fondo) {
    _Lienzo *l = (_Lienzo *)_BAJO_CALLOC(sizeof(_Lienzo));
    if (!l) return NULL;
    l->nodo = nodo;
    l->fondo = fondo & 0xFFFFFF;
    _lz_tam(l, w, h);
    l->sig = _lienzos;
    _lienzos = l;
    return l;
}

static void _lz_liberar(_Lienzo *l) {
    _Lienzo **p;
    if (!l) return;
    for (p = &_lienzos; *p; p = &(*p)->sig) if (*p == l) { *p = l->sig; break; }
    if (l->rgb) _BAJO_FREE(l->rgb);
    if (l->opaco) free(l->opaco);
    if (l->px) free(l->px);
    if (l->py) free(l->py);
    if (l->nuevo) free(l->nuevo);
    _BAJO_FREE(l);
}

/* === Colores: "#rgb", "#rrggbb", "#rrggbbaa", rgb()/rgba() (con % o decimales), transparent y unos nombres === */

static LONG _lz_hex(char c) {
    if (c >= '0' && c <= '9') return c - '0';
    if (c >= 'a' && c <= 'f') return c - 'a' + 10;
    if (c >= 'A' && c <= 'F') return c - 'A' + 10;
    return -1;
}

static ULONG _lz_leer_color(const char *s, ULONG antes) {
    static const struct { const char *n; ULONG v; } nombres[] = {
        {"black", 0x000000}, {"white", 0xFFFFFF}, {"red", 0xFF0000}, {"green", 0x008000}, {"lime", 0x00FF00},
        {"blue", 0x0000FF}, {"yellow", 0xFFFF00}, {"gray", 0x808080}, {"grey", 0x808080}, {"orange", 0xFFA500},
        {"purple", 0x800080}, {"cyan", 0x00FFFF}, {"magenta", 0xFF00FF}, {"silver", 0xC0C0C0}, {"navy", 0x000080}
    };
    LONG i, n, v[4], k;
    while (*s == ' ') s++;
    if (*s == '#') {
        s++;
        for (n = 0; _lz_hex(s[n]) >= 0; n++) ;
        if (n == 3 || n == 4) {
            for (i = 0; i < n; i++) v[i] = _lz_hex(s[i]) * 17;
            return ((ULONG)(n == 4 ? v[3] : 255) << 24) | (v[0] << 16) | (v[1] << 8) | v[2];
        }
        if (n == 6 || n == 8) {
            for (i = 0; i < n / 2; i++) v[i] = _lz_hex(s[2 * i]) * 16 + _lz_hex(s[2 * i + 1]);
            return ((ULONG)(n == 8 ? v[3] : 255) << 24) | (v[0] << 16) | (v[1] << 8) | v[2];
        }
        return antes;
    }
    if (!strncmp(s, "rgb", 3)) {
        /* deprisa, con enteros: "rgba(232, 236, 248, 0.83123...)" (las estrellas cambian de alfa en cada una) */
        const char *q = s + 3;
        if (*q == 'a') q++;
        if (*q == '(') {
            LONG ok = 1, f, d;
            q++;
            for (k = 0; k < 4 && ok; k++) {
                while (*q == ' ' || *q == ',') q++;
                if (*q == ')' || !*q) break;
                if (*q < '0' || *q > '9') { if (*q != '.') { ok = 0; break; } }
                for (v[k] = 0; *q >= '0' && *q <= '9'; q++) v[k] = v[k] * 10 + (*q - '0');
                f = 0; d = 1;
                if (*q == '.') for (q++; *q >= '0' && *q <= '9'; q++) if (d < 10000) { f = f * 10 + (*q - '0'); d *= 10; }
                if (*q == '%' || *q == 'e' || *q == 'E') { ok = 0; break; }
                v[k] = k == 3 ? (v[k] * 255 + f * 255 / d) : (v[k] + (f * 2 >= d ? 1 : 0));
                if (v[k] > 255) v[k] = 255;
            }
            if (ok && k >= 3) {
                if (k == 3) v[3] = 255;
                return ((ULONG)v[3] << 24) | (v[0] << 16) | (v[1] << 8) | v[2];
            }
        }
    }
    if (!strncmp(s, "rgb", 3)) {
        const char *p = strchr(s, '(');
        double d;
        if (!p) return antes;
        p++;
        v[3] = 255;
        for (k = 0; k < 4; k++) {
            char *fin;
            while (*p == ' ' || *p == ',' || *p == '/') p++;
            if (*p == ')' || !*p) break;
            d = strtod(p, &fin);
            if (fin == p) break;
            p = fin;
            if (*p == '%') { d = d * (k == 3 ? 0.01 : 2.55); p++; }
            else if (k == 3) d = d * 255.0;
            v[k] = d < 0 ? 0 : d > 255 ? 255 : (LONG)(d + 0.5);
        }
        if (k < 3) return antes;
        return ((ULONG)v[3] << 24) | (v[0] << 16) | (v[1] << 8) | v[2];
    }
    if (!strcmp(s, "transparent")) return 0;
    for (i = 0; i < (LONG)(sizeof(nombres) / sizeof(nombres[0])); i++)
        if (!strcmp(s, nombres[i].n)) return 0xFF000000UL | nombres[i].v;
    /* (hsl(), oklch(), color-mix()...: lib/color5.dash) */
    i = jsdom_color_css((STRPTR)s);
    if (i >= 0) return ((ULONG)jsdom_alfa_css((STRPTR)s) << 24) | (ULONG)i;
    return antes;
}

static ULONG _lz_color(_Lienzo *l, const char *s, ULONG antes) {
    LONG i;
    ULONG c;
    if (strlen(s) >= sizeof(l->clave[0])) return _lz_leer_color(s, antes);
    for (i = 0; i < LZ_CACHE; i++) if (!strcmp(l->clave[i], s)) return l->valor[i];
    c = _lz_leer_color(s, antes);
    strcpy(l->clave[l->prox], s);
    l->valor[l->prox] = c;
    l->prox = (l->prox + 1) % LZ_CACHE;
    return c;
}

/* === Pixeles === */

/* La transparencia efectiva de un color (con globalAlpha), 0-256 (256: opaco) */
static LONG _lz_alfa(_Lienzo *l, ULONG c) {
    LONG a = (LONG)(c >> 24) * l->e.alfa / 255;
    return a >= 255 ? 256 : a;
}

/* globalCompositeOperation (Compositing and Blending 1): los de Porter-Duff, lighter y copy, y los modos de mezcla;
   hue, saturation, color y luminosity se aceptan y pintan como source-over */
static const char *_lz_modos[] = {
    "source-over", "source-in", "source-out", "source-atop", "destination-over", "destination-in",
    "destination-out", "destination-atop", "lighter", "copy", "xor", "multiply", "screen", "overlay", "darken",
    "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion", "hue",
    "saturation", "color", "luminosity", NULL
};
#define LZ_BORRAR (-1)

static LONG _lz_mult(LONG a, LONG b) { return (a * b + 127) / 255; }

/* El modo de mezcla B(debajo, encima), de 0 a 255 */
static LONG _lz_mezclar(LONG modo, LONG cb, LONG cs) {
    LONG t;
    switch (modo) {
    case 11: return _lz_mult(cb, cs);
    case 12: return cb + cs - _lz_mult(cb, cs);
    case 13: return cb <= 127 ? _lz_mult(cs, 2 * cb) : (t = 2 * cb - 255, cs + t - _lz_mult(cs, t));
    case 14: return cb < cs ? cb : cs;
    case 15: return cb > cs ? cb : cs;
    case 16: if (cb == 0) return 0; if (cs >= 255) return 255; t = cb * 255 / (255 - cs); return t > 255 ? 255 : t;
    case 17: if (cb >= 255) return 255; if (cs <= 0) return 0; t = (255 - cb) * 255 / cs; return t > 255 ? 0 : 255 - t;
    case 18: return cs <= 127 ? _lz_mult(cb, 2 * cs) : (t = 2 * cs - 255, cb + t - _lz_mult(cb, t));
    case 19: {
        double b = cb / 255.0, s = cs / 255.0, d, r;
        if (s <= 0.5) r = b - (1 - 2 * s) * b * (1 - b);
        else { d = b <= 0.25 ? ((16 * b - 12) * b + 4) * b : sqrt(b); r = b + (2 * s - 1) * (d - b); }
        return (LONG)(r * 255 + 0.5);
    }
    case 20: return cb > cs ? cb - cs : cs - cb;
    case 21: return cb + cs - 2 * _lz_mult(cb, cs);
    }
    return cs;
}

/* Un píxel con un modo que no es source-over (o borrado): se saca el color del lienzo quitando el de detrás, se
   compone y se vuelve a mezclar con el de detrás */
static void _lz_componer(_Lienzo *l, UBYTE *p, UBYTE *o, LONG r, LONG g, LONG b, LONG a) {
    LONG modo = l->e.modo, sa = a >= 256 ? 255 : (a * 255) >> 8, da = *o, fa, fb, oa, k, cs, cb, f;
    LONG src[3], fon[3];
    src[0] = r; src[1] = g; src[2] = b;
    fon[0] = (l->fondo >> 16) & 255; fon[1] = (l->fondo >> 8) & 255; fon[2] = l->fondo & 255;
    if (modo == LZ_BORRAR) { p[0] = (UBYTE)fon[0]; p[1] = (UBYTE)fon[1]; p[2] = (UBYTE)fon[2]; *o = 0; return; }
    switch (modo) {
    case 1: fa = da; fb = 0; break;
    case 2: fa = 255 - da; fb = 0; break;
    case 3: fa = da; fb = 255 - sa; break;
    case 4: fa = 255 - da; fb = 255; break;
    case 5: fa = 0; fb = sa; break;
    case 6: fa = 0; fb = 255 - sa; break;
    case 7: fa = 255 - da; fb = sa; break;
    case 8: fa = 255; fb = 255; break;
    case 9: fa = 255; fb = 0; break;
    case 10: fa = 255 - da; fb = 255 - sa; break;
    default: fa = 255; fb = 255 - sa; break;
    }
    oa = _lz_mult(sa, fa) + _lz_mult(da, fb);
    if (oa > 255) oa = 255;
    for (k = 0; k < 3; k++) {
        f = fon[k];
        cb = da ? (p[k] * 255 - f * (255 - da)) / da : 0;
        if (cb < 0) cb = 0;
        if (cb > 255) cb = 255;
        cs = src[k];
        if (modo >= 11 && modo <= 21) cs = (cs * (255 - da) + _lz_mezclar(modo, cb, cs) * da + 127) / 255;
        /* (con alfa previo: lo de encima y lo de debajo, cada uno por su parte) */
        cs = _lz_mult(_lz_mult(cs, sa), fa) + _lz_mult(_lz_mult(cb, da), fb);
        if (cs > 255) cs = 255;
        cs = cs + _lz_mult(f, 255 - oa);
        p[k] = (UBYTE)(cs > 255 ? 255 : cs);
    }
    *o = (UBYTE)oa;
}

static void _lz_tramo(_Lienzo *l, LONG y, LONG x0, LONG x1, ULONG c, LONG a) {
    UBYTE *p, *o, r, g, b;
    LONG n;
    if (y < 0 || y >= l->bh) return;
    if (x0 < 0) x0 = 0;
    if (x1 >= l->bw) x1 = l->bw - 1;
    if (x0 > x1 || a <= 0) return;
    p = l->rgb + (y * l->bw + x0) * 3;
    o = l->opaco + y * l->bw + x0;
    n = x1 - x0 + 1;
    r = (UBYTE)(c >> 16); g = (UBYTE)(c >> 8); b = (UBYTE)c;
    if (l->e.modo != 0) {
        while (n--) { _lz_componer(l, p, o, r, g, b, a); p += 3; o++; }
    } else if (a >= 256) {
        memset(o, 255, n);
        while (n--) { *p++ = r; *p++ = g; *p++ = b; }
    } else {
        /* una tabla de lo que queda de cada valor con esta transparencia (se rehace solo si cambia): sin multiplicar
           por cada píxel (el velo translúcido de las estrellas cubre el lienzo entero en cada fotograma) */
        static UBYTE tabla[256];
        static LONG tabla_a = -1;
        /* (redondeado: rgba(255, 0, 0, 0.5) se lee luego como 255, 0, 0 con getImageData) */
        UBYTE kr = (UBYTE)((r * a + 128) >> 8), kg = (UBYTE)((g * a + 128) >> 8), kb = (UBYTE)((b * a + 128) >> 8);
        UBYTE ka = (UBYTE)((255 * a + 128) >> 8);
        if (a != tabla_a) {
            LONG i, ia = 256 - a;
            for (i = 0; i < 256; i++) tabla[i] = (UBYTE)((i * ia) >> 8);
            tabla_a = a;
        }
        while (n--) {
            p[0] = tabla[p[0]] + kr;
            p[1] = tabla[p[1]] + kg;
            p[2] = tabla[p[2]] + kb;
            *o = tabla[*o] + ka;
            p += 3;
            o++;
        }
    }
}

static void _lz_punto(_Lienzo *l, LONG x, LONG y, LONG r, LONG g, LONG b, LONG a) {
    UBYTE *p, *o;
    if ((ULONG)x >= (ULONG)l->bw || (ULONG)y >= (ULONG)l->bh) return;
    p = l->rgb + (y * l->bw + x) * 3;
    o = l->opaco + y * l->bw + x;
    if (l->e.modo != 0) { _lz_componer(l, p, o, r, g, b, a); return; }
    if (a >= 256) { p[0] = (UBYTE)r; p[1] = (UBYTE)g; p[2] = (UBYTE)b; *o = 255; return; }
    *o = (UBYTE)(((*o * (256 - a)) >> 8) + ((255 * a + 128) >> 8));
    p[0] = (UBYTE)((p[0] * (256 - a) + r * a) >> 8);
    p[1] = (UBYTE)((p[1] * (256 - a) + g * a) >> 8);
    p[2] = (UBYTE)((p[2] * (256 - a) + b * a) >> 8);
}

/* Una línea de un píxel (DDA en coma fija 16.16), con su mezcla */
static void _lz_linea(_Lienzo *l, double x0, double y0, double x1, double y1, ULONG c, LONG a) {
    double dx = x1 - x0, dy = y1 - y0;
    LONG pasos, i, fx, fy, sx, sy, r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
    pasos = (LONG)(fabs(dx) > fabs(dy) ? fabs(dx) : fabs(dy));
    if (pasos > 8192) return;
    if (pasos < 1) pasos = 1;
    fx = (LONG)(x0 * 65536.0); fy = (LONG)(y0 * 65536.0);
    sx = (LONG)(dx * 65536.0 / pasos); sy = (LONG)(dy * 65536.0 / pasos);
    for (i = 0; i <= pasos; i++) {
        _lz_punto(l, fx >> 16, fy >> 16, r, g, b, a);
        fx += sx; fy += sy;
    }
    _lz_marcar(l, (LONG)(x0 < x1 ? x0 : x1) - 1, (LONG)(y0 < y1 ? y0 : y1) - 1,
               (LONG)(x0 > x1 ? x0 : x1) + 1, (LONG)(y0 > y1 ? y0 : y1) + 1);
}

/* Un polígono relleno (par-impar): sus vértices en px/py[0..n-1]; nuevo[i] (o NULL: uno solo) marca dónde empieza
   cada subcamino, que se cierra solo. Cada fila mira solo los subcaminos que la cruzan: la bola Boing de
   dash.freemem.space rellena sus 64 cuadros de un color en un solo camino (256 lados) */
static void _lz_poligono(_Lienzo *l, double *px, double *py, UBYTE *nuevo, LONG n, ULONG c, LONG a) {
    static double xs[256];
    double miny = 1e9, maxy = -1e9, minx = 1e9, maxx = -1e9, y, x;
    LONG i, j, k, s, ns = 0, nx, y0, y1, ini, fin;
    LONG uno[3];
    LONG *sub = uno;           /* de cada subcamino: su principio, su fin y su fila más baja (alta, en sy) */
    double suno[2], *sy = suno;
    if (n < 3 || a <= 0) return;
    if (nuevo) for (i = 1; i < n; i++) if (nuevo[i]) ns++;
    ns++;
    if (ns > 1) {
        sub = (LONG *)malloc(ns * 2 * sizeof(LONG));
        sy = (double *)malloc(ns * 2 * sizeof(double));
        if (!sub || !sy) { free(sub); free(sy); return; }
    }
    for (ini = 0, s = 0; ini < n; ini = fin, s++) {
        for (fin = ini + 1; fin < n && !(nuevo && nuevo[fin]); fin++) ;
        sub[2 * s] = ini; sub[2 * s + 1] = fin;
        sy[2 * s] = 1e9; sy[2 * s + 1] = -1e9;
        for (i = ini; i < fin; i++) {
            if (py[i] < sy[2 * s]) sy[2 * s] = py[i];
            if (py[i] > sy[2 * s + 1]) sy[2 * s + 1] = py[i];
            if (px[i] < minx) minx = px[i];
            if (px[i] > maxx) maxx = px[i];
        }
        if (sy[2 * s] < miny) miny = sy[2 * s];
        if (sy[2 * s + 1] > maxy) maxy = sy[2 * s + 1];
    }
    y0 = (LONG)floor(miny); y1 = (LONG)ceil(maxy);
    if (y0 < 0) y0 = 0;
    if (y1 >= l->bh) y1 = l->bh - 1;
    for (k = y0; k <= y1; k++) {
        y = k + 0.5;
        nx = 0;
        for (s = 0; s < ns; s++) {
            if (y < sy[2 * s] || y >= sy[2 * s + 1]) continue;
            /* el subcamino ini..fin-1 y su lado de vuelta */
            ini = sub[2 * s]; fin = sub[2 * s + 1];
            for (i = ini; i < fin && nx < 256; i++) {
                j = i + 1 < fin ? i + 1 : ini;
                if ((py[i] <= y && py[j] > y) || (py[j] <= y && py[i] > y))
                    xs[nx++] = px[i] + (y - py[i]) * (px[j] - px[i]) / (py[j] - py[i]);
            }
        }
        /* ordenados (pocos: inserción) y rellenos de dos en dos */
        for (i = 1; i < nx; i++) { x = xs[i]; for (j = i - 1; j >= 0 && xs[j] > x; j--) xs[j + 1] = xs[j]; xs[j + 1] = x; }
        for (i = 0; i + 1 < nx; i += 2) _lz_tramo(l, k, (LONG)(xs[i] + 0.5), (LONG)(xs[i + 1] - 0.5), c, a);
    }
    if (ns > 1) { free(sub); free(sy); }
    _lz_marcar(l, (LONG)minx - 1, y0, (LONG)maxx + 1, y1);
}

/* === Lo que pide el contexto 2D (coordenadas del usuario: pasan por la matriz) === */

static void _lz_punto_m(_Lienzo *l, double x, double y, double *ox, double *oy) {
    *ox = l->m[0] * x + l->m[2] * y + l->m[4];
    *oy = l->m[1] * x + l->m[3] * y + l->m[5];
}

static void _lz_rect(_Lienzo *l, double x, double y, double w, double h, ULONG c, LONG a) {
    double xs[4], ys[4];
    if (!l->rgb) return;
    _lz_punto_m(l, x, y, &xs[0], &ys[0]);
    _lz_punto_m(l, x + w, y, &xs[1], &ys[1]);
    _lz_punto_m(l, x + w, y + h, &xs[2], &ys[2]);
    _lz_punto_m(l, x, y + h, &xs[3], &ys[3]);
    if (l->m[1] == 0 && l->m[2] == 0) {
        /* sin giro: por filas */
        LONG x0 = (LONG)floor((xs[0] < xs[2] ? xs[0] : xs[2]) + 0.5), x1 = (LONG)floor((xs[0] > xs[2] ? xs[0] : xs[2]) + 0.5) - 1;
        LONG y0 = (LONG)floor((ys[0] < ys[2] ? ys[0] : ys[2]) + 0.5), y1 = (LONG)floor((ys[0] > ys[2] ? ys[0] : ys[2]) + 0.5) - 1, k;
        if (y0 < 0) y0 = 0;
        if (y1 >= l->bh) y1 = l->bh - 1;
        for (k = y0; k <= y1; k++) _lz_tramo(l, k, x0, x1, c, a);
        _lz_marcar(l, x0, y0, x1, y1);
    } else {
        _lz_poligono(l, xs, ys, NULL, 4, c, a);
    }
}

static void _lz_fill_rect(_Lienzo *l, double x, double y, double w, double h) {
    _lz_rect(l, x, y, w, h, l->e.relleno, _lz_alfa(l, l->e.relleno));
}

static void _lz_clear_rect(_Lienzo *l, double x, double y, double w, double h) {
    LONG modo = l->e.modo;
    l->e.modo = LZ_BORRAR;
    _lz_rect(l, x, y, w, h, l->fondo, 256);
    l->e.modo = modo;
}

/* Un punto más del camino, ya en coordenadas del búfer */
static void _lz_anadir_b(_Lienzo *l, double bx, double by, int nuevo) {
    if (l->n >= l->cap) {
        LONG cap = l->cap ? l->cap * 2 : 64;
        double *a = (double *)realloc(l->px, cap * sizeof(double)), *b;
        UBYTE *c;
        if (!a) return;
        l->px = a;
        b = (double *)realloc(l->py, cap * sizeof(double));
        if (!b) return;
        l->py = b;
        c = (UBYTE *)realloc(l->nuevo, cap);
        if (!c) return;
        l->nuevo = c;
        l->cap = cap;
    }
    l->px[l->n] = bx;
    l->py[l->n] = by;
    l->nuevo[l->n] = (UBYTE)(nuevo || l->n == 0);
    l->n++;
}

static void _lz_anadir(_Lienzo *l, double x, double y, int nuevo) {
    double bx, by;
    _lz_punto_m(l, x, y, &bx, &by);
    _lz_anadir_b(l, bx, by, nuevo);
}

static void _lz_begin(_Lienzo *l) { l->n = 0; }
static void _lz_move(_Lienzo *l, double x, double y) { _lz_anadir(l, x, y, 1); }
static void _lz_line(_Lienzo *l, double x, double y) { _lz_anadir(l, x, y, l->n == 0); }

/* closePath: vuelve al primer punto del subcamino */
static void _lz_close(_Lienzo *l) {
    LONG i = l->n - 1;
    if (l->n < 2) return;
    while (i > 0 && !l->nuevo[i]) i--;
    _lz_anadir_b(l, l->px[i], l->py[i], 0);
}

/* Un arco como tramos rectos (más cuanto más grande en el búfer) */
static void _lz_arc(_Lienzo *l, double cx, double cy, double rx, double ry, double a0, double a1, int contra) {
    double d = a1 - a0, escala = sqrt(fabs(l->m[0] * l->m[3] - l->m[1] * l->m[2])), t;
    LONG n, i;
    if (!contra) { while (d < 0) d += 2 * M_PI; if (d > 2 * M_PI) d = 2 * M_PI; }
    else { while (d > 0) d -= 2 * M_PI; if (d < -2 * M_PI) d = -2 * M_PI; }
    n = (LONG)(fabs(d) * (rx > ry ? rx : ry) * escala / 3.0);
    if (n < 6) n = 6;
    if (n > 96) n = 96;
    for (i = 0; i <= n; i++) {
        t = a0 + d * i / n;
        _lz_anadir(l, cx + rx * cos(t), cy + ry * sin(t), i == 0 && l->n == 0);
    }
}

/* Una curva de Bézier cúbica (o cuadrática, con c2 = c1) en 12 tramos */
static void _lz_bezier(_Lienzo *l, double c1x, double c1y, double c2x, double c2y, double x, double y, int cuadratica) {
    double x0, y0, t, u, bx, by;
    LONG i;
    double inv[6], det;
    if (l->n == 0) { _lz_anadir(l, c1x, c1y, 1); }
    /* el punto de partida, en coordenadas del usuario: deshaciendo la matriz */
    det = l->m[0] * l->m[3] - l->m[1] * l->m[2];
    if (det == 0) return;
    inv[0] = l->m[3] / det; inv[1] = -l->m[1] / det; inv[2] = -l->m[2] / det; inv[3] = l->m[0] / det;
    bx = l->px[l->n - 1] - l->m[4]; by = l->py[l->n - 1] - l->m[5];
    x0 = inv[0] * bx + inv[2] * by;
    y0 = inv[1] * bx + inv[3] * by;
    for (i = 1; i <= 12; i++) {
        t = i / 12.0; u = 1 - t;
        if (cuadratica)
            _lz_anadir(l, u * u * x0 + 2 * u * t * c1x + t * t * x, u * u * y0 + 2 * u * t * c1y + t * t * y, 0);
        else
            _lz_anadir(l, u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x,
                       u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y, 0);
    }
}

static void _lz_stroke(_Lienzo *l) {
    LONG i, a = _lz_alfa(l, l->e.trazo);
    double g = l->e.grosor * sqrt(fabs(l->m[0] * l->m[3] - l->m[1] * l->m[2]));
    if (!l->rgb || a <= 0) return;
    for (i = 1; i < l->n; i++) {
        if (l->nuevo[i]) continue;
        if (g <= 1.5) {
            _lz_linea(l, l->px[i - 1], l->py[i - 1], l->px[i], l->py[i], l->e.trazo, a);
        } else {
            /* gruesa: el rectángulo del tramo */
            double dx = l->px[i] - l->px[i - 1], dy = l->py[i] - l->py[i - 1], len = sqrt(dx * dx + dy * dy), nx, ny;
            double qx[4], qy[4];
            if (len < 0.01) continue;
            nx = -dy / len * g / 2; ny = dx / len * g / 2;
            qx[0] = l->px[i - 1] + nx; qy[0] = l->py[i - 1] + ny;
            qx[1] = l->px[i] + nx;     qy[1] = l->py[i] + ny;
            qx[2] = l->px[i] - nx;     qy[2] = l->py[i] - ny;
            qx[3] = l->px[i - 1] - nx; qy[3] = l->py[i - 1] - ny;
            _lz_poligono(l, qx, qy, NULL, 4, l->e.trazo, a);
        }
    }
}

static void _lz_fill(_Lienzo *l) {
    if (!l->rgb) return;
    _lz_poligono(l, l->px, l->py, l->nuevo, l->n, l->e.relleno, _lz_alfa(l, l->e.relleno));
}

static void _lz_set_transform(_Lienzo *l, double a, double b, double c, double d, double e, double f) {
    l->e.mu[0] = a; l->e.mu[1] = b; l->e.mu[2] = c; l->e.mu[3] = d; l->e.mu[4] = e; l->e.mu[5] = f;
    _lz_matriz(l);
}

/* transform(): la nueva por la de ahora */
static void _lz_transform(_Lienzo *l, double a, double b, double c, double d, double e, double f) {
    double *m = l->e.mu, r[6];
    r[0] = m[0] * a + m[2] * b; r[1] = m[1] * a + m[3] * b;
    r[2] = m[0] * c + m[2] * d; r[3] = m[1] * c + m[3] * d;
    r[4] = m[0] * e + m[2] * f + m[4]; r[5] = m[1] * e + m[3] * f + m[5];
    _lz_set_transform(l, r[0], r[1], r[2], r[3], r[4], r[5]);
}

static void _lz_save(_Lienzo *l) { if (l->npila < LZ_PILA) l->pila[l->npila++] = l->e; }
static void _lz_restore(_Lienzo *l) { if (l->npila > 0) { l->e = l->pila[--l->npila]; _lz_matriz(l); } }

/* El lienzo de un elemento (0: ninguno) */
static _Lienzo *_lz_de(APTR nodo) {
    _Lienzo *l;
    for (l = _lienzos; l; l = l->sig) if (l->nodo == nodo) return l;
    return NULL;
}
LONG lienzo_de(struct _Dash_Nodo * n)
{
    return (LONG)_lz_de((APTR)n);
}
LONG lienzo_rgb(LONG l)
{
    return l ? (LONG)((_Lienzo *)l)->rgb : 0;
}
LONG lienzo_bw(LONG l)
{
    return l ? ((_Lienzo *)l)->bw : 0;
}
LONG lienzo_bh(LONG l)
{
    return l ? ((_Lienzo *)l)->bh : 0;
}
/* Lo que tapa el lienzo entre las filas y0 e y1 (del bufer), en tramos de una fila o de varias enteras: lo transparente no
   se pinta y se ve lo de detras (las chispas de forja.freemem.space, un lienzo encima de la portada). Devuelve cuantos hay;
   -1, demasiados para ir uno a uno: el lienzo entero */
#define LZ_TRAMOS 1500
static LONG _lz_tr[LZ_TRAMOS][4];
LONG lienzo_tramos(LONG l, LONG y0, LONG y1)
{
    _Lienzo *z = (_Lienzo *)l;
    LONG n = 0, y, x, x0, w;
    UBYTE *o;
    if (!z || !z->rgb || !z->opaco) return 0;
    w = z->bw;
    if (y0 < 0) y0 = 0;
    if (y1 >= z->bh) y1 = z->bh - 1;
    for (y = y0; y <= y1; y++) {
        o = z->opaco + y * w;
        x = 0;
        while (x < w) {
            UBYTE *q = o + x, *f = o + w;
            while (q < f && *q == 0) q++;
            x = q - o;
            if (x >= w) break;
            x0 = x;
            while (q < f && *q != 0) q++;
            x = q - o;
            if (x0 == 0 && x == w && n > 0 && _lz_tr[n - 1][0] == 0 && _lz_tr[n - 1][2] == w && _lz_tr[n - 1][1] + _lz_tr[n - 1][3] == y) {
                _lz_tr[n - 1][3]++;
                continue;
            }
            if (n >= LZ_TRAMOS) return -1;
            _lz_tr[n][0] = x0; _lz_tr[n][1] = y; _lz_tr[n][2] = x - x0; _lz_tr[n][3] = 1;
            n++;
        }
    }
    return n;
}
/* Del tramo i: 0 x, 1 y, 2 ancho, 3 alto */
LONG lienzo_tramo(LONG i, LONG que)
{
    return i >= 0 && i < LZ_TRAMOS && que >= 0 && que < 4 ? _lz_tr[i][que] : 0;
}
LONG lienzo_sucio(LONG l)
{
    _Lienzo *z = (_Lienzo *)l;
    if (!z || !z->sucio) return FALSE;
    z->sucio = 0;
    return TRUE;
}
LONG lienzos_cambiados(void)
{
    _Lienzo *l;
    LONG n = 0;
    for (l = _lienzos; l; l = l->sig) if (l->sucio) n++;
    return n;
}
LONG lienzo_pixel(LONG l, LONG x, LONG y)
{
    _Lienzo *z = (_Lienzo *)l;
    UBYTE *p;
    if (!z || !z->rgb || x < 0 || y < 0 || x >= z->bw || y >= z->bh) return -1;
    p = z->rgb + (y * z->bw + x) * 3;
    return (p[0] << 16) | (p[1] << 8) | p[2];
}

/* ==== lib/jsdom.dash ==== */
/* lib/jsdom.dash: one JS object per Dash node, kept in a table until js_liberar */
static JSClassID _jsdom_clase;
/* document, <form> y <select>: la misma clase con propiedades de mas (document.formulario, form.campo, select[0]; WebIDL
   "legacy platform objects"). Ver _forma_propia */
static JSClassID _jsdom_forma;
typedef struct {
    _Dash_Nodo *n;
    JSValue col;             /* su coleccion (_forma_col); JS_UNDEFINED hasta que hace falta */
} _Forma;
static _Dash_Nodo *_jsdom_opaco(JSValueConst v) {
    _Dash_Nodo *n = (_Dash_Nodo *)JS_GetOpaque(v, _jsdom_clase);
    _Forma *f;
    if (n) return n;
    f = (_Forma *)JS_GetOpaque(v, _jsdom_forma);
    return f ? f->n : NULL;
}

/* A text made here (malloc) that went to a Dash function: Dash keeps the length of long texts in a cache by
   address, and a free() it does not see would leave it there for the next text at the same address (a selector
   of 104 characters was read cut short: tarea 37a3). Forget it before freeing. */
#define _jsdom_soltar(p) do { _dash_str_forget((STRPTR)(p)); free(p); } while (0)

typedef struct {
    _Dash_Nodo *doc;
    _Dash_Nodo **nodos;      /* open addressing: node -> its JS object */
    JSValue *objetos;
    LONG capacidad, usados;
    LONG cambios;
    LONG vista[4];           /* jsdom_vista: what is seen (width, height), the scroll (y) and the page's height */
    LONG motor;              /* its _JsMotor (the js handle of Dash): XMLHttpRequest/fetch requests go with it */
} _JsDom;

static void _jsdom_finalizar(JSRuntime *rt, JSValue val) {
    _Dash_Nodo *n = _jsdom_opaco(val);
    if (n) {
#ifndef __amigaos__
        if (dom_olvidar_toques)
#endif
        dom_olvidar_toques(n);   /* (sin el ciclo documento -> aviso -> documento) */
        _dash_release(n);
    }
}

static void _forma_finalizar(JSRuntime *rt, JSValue val) {
    _Forma *f = (_Forma *)JS_GetOpaque(val, _jsdom_forma);
    _jsdom_finalizar(rt, val);
    if (!f) return;
    JS_FreeValueRT(rt, f->col);
    free(f);
}

static void _forma_marcar(JSRuntime *rt, JSValueConst val, JS_MarkFunc *mark) {
    _Forma *f = (_Forma *)JS_GetOpaque(val, _jsdom_forma);
    if (f) JS_MarkValue(rt, f->col, mark);
}

static _JsDom *_jsdom_de(JSContext *ctx) { return (_JsDom *)JS_GetContextOpaque(ctx); }

/* A change to the DOM: counted (jsdom_cambios); what changed is noted by the Dash functions (dom_apuntar) */
static void _jsdom_tocado(JSContext *ctx, _Dash_Nodo *n) {
    _jsdom_de(ctx)->cambios++;
}

static void _jsdom_crecer(_JsDom *d);

/* The JS object of a node (the same every time); null for nil */
static JSValue _jsdom_objeto(JSContext *ctx, _Dash_Nodo *n) {
    _JsDom *d = _jsdom_de(ctx);
    ULONG i;
    JSValue o;
    _Forma *f = NULL;
    if (!n || !d) return JS_NULL;
    if (d->usados * 2 >= d->capacidad) _jsdom_crecer(d);
    i = ((ULONG)n >> 3) & (d->capacidad - 1);
    while (d->nodos[i]) {
        if (d->nodos[i] == n) return JS_DupValue(ctx, d->objetos[i]);
        i = (i + 1) & (d->capacidad - 1);
    }
    if (n->tipo == DOM_DOCUMENTO || (n->tipo == DOM_ELEMENTO && n->nombre
        && (!strcmp((const char *)n->nombre, "form") || !strcmp((const char *)n->nombre, "select")))) {
        f = (_Forma *)malloc(sizeof(_Forma));
        if (!f) return JS_ThrowOutOfMemory(ctx);
        f->n = n;
        f->col = JS_UNDEFINED;
    }
    o = JS_NewObjectClass(ctx, f ? _jsdom_forma : _jsdom_clase);
    if (JS_IsException(o)) { free(f); return o; }
    _dash_retain(n);
    JS_SetOpaque(o, f ? (void *)f : (void *)n);
    /* un elemento, con el prototipo de su etiqueta si el preludio lo tiene (__dashweb_protos: text de <a>, href, src...
       solo en las suyas; tarea 38c5); un texto o un comentario, con el suyo (data) */
    {
        const char *clave = n->tipo == DOM_ELEMENTO ? (const char *)n->nombre : n->tipo == DOM_TEXTO ? "#text"
                          : n->tipo == DOM_COMENTARIO ? "#comment" : NULL;
        JSValue g, pt;
        if (clave && !*clave) clave = NULL;
        g = clave ? JS_GetGlobalObject(ctx) : JS_UNDEFINED;
        pt = clave ? JS_GetPropertyStr(ctx, g, "__dashweb_protos") : JS_UNDEFINED;
        if (JS_IsObject(pt)) {
            JSValue p = JS_GetPropertyStr(ctx, pt, clave);
            if (JS_IsObject(p)) JS_SetPrototype(ctx, o, p);
            JS_FreeValue(ctx, p);
        }
        JS_FreeValue(ctx, pt);
        JS_FreeValue(ctx, g);
    }
    d->nodos[i] = n;
    d->objetos[i] = JS_DupValue(ctx, o);
    d->usados++;
    return o;
}

static void _jsdom_crecer(_JsDom *d) {
    LONG vieja = d->capacidad, i;
    _Dash_Nodo **nodos = d->nodos;
    JSValue *objetos = d->objetos;
    d->capacidad = vieja ? vieja * 2 : 256;
    d->nodos = (_Dash_Nodo **)calloc(d->capacidad, sizeof(_Dash_Nodo *));
    d->objetos = (JSValue *)calloc(d->capacidad, sizeof(JSValue));
    for (i = 0; i < vieja; i++) {
        if (nodos[i]) {
            ULONG j = ((ULONG)nodos[i] >> 3) & (d->capacidad - 1);
            while (d->nodos[j]) j = (j + 1) & (d->capacidad - 1);
            d->nodos[j] = nodos[i];
            d->objetos[j] = objetos[i];
        }
    }
    free(nodos);
    free(objetos);
}

static void _jsdom_liberar(_JsMotor *m) {
    _JsDom *d = (_JsDom *)m->extra;
    LONG i;
    if (!d) return;
    for (i = 0; i < d->capacidad; i++) if (d->nodos[i]) JS_FreeValue(m->ctx, d->objetos[i]);
    free(d->nodos);
    free(d->objetos);
    if (d->doc) _dash_release(d->doc);
    free(d);
    m->extra = NULL;
    JS_SetContextOpaque(m->ctx, NULL);
}

static _Dash_Nodo *_jsdom_nodo(JSContext *ctx, JSValueConst v) {
    return _jsdom_opaco(v);
}

/* A JS string from a Latin-1 text */
static JSValue _jsdom_cadena(JSContext *ctx, STRPTR s) {
    char *u = _js_utf8(s ? (const char *)s : "");
    JSValue v = u ? JS_NewString(ctx, u) : JS_EXCEPTION;
    _jsdom_soltar(u);
    return v;
}

/* argument i as a Latin-1 text (malloc; free it) */
static char *_jsdom_arg(JSContext *ctx, int argc, JSValueConst *argv, int i) {
    return i < argc ? _js_texto(ctx, argv[i]) : strdup("undefined");
}

static JSValue _jsdom_lista(JSContext *ctx, DashArrayLong *l) {
    JSValue a = JS_NewArray(ctx);
    LONG i, n = l ? DashArray_length(l) : 0;
    for (i = 0; i < n; i++)
        JS_SetPropertyUint32(ctx, a, i, _jsdom_objeto(ctx, (_Dash_Nodo *)DashArray_get(l, i)));
    return a;
}

#define _JSDOM_ESTE _Dash_Nodo *n = _jsdom_nodo(ctx, this_val); \
    if (!n) return JS_ThrowTypeError(ctx, "not a node")
/* en un setter: sobre algo que no es un nodo de verdad (el prototipo de una clase que hereda de HTMLElement, como
   hace Polymer en YouTube), una propiedad normal suya, como si el setter no estuviera (tarea 38) */
#define _JSDOM_ESTE_PONER(nombre) _Dash_Nodo *n = _jsdom_nodo(ctx, this_val); \
    if (!n) { JS_DefinePropertyValueStr(ctx, this_val, nombre, JS_DupValue(ctx, v), JS_PROP_C_W_E); return JS_UNDEFINED; }

/* ¿n está en un documento de XML (el de DOMParser, con el atributo "xml")? Su tagName va tal cual, no en mayúsculas */
static int _jsdom_en_xml(_Dash_Nodo *n) {
    LONG i, k;
    while (n->padre) n = n->padre;
    if (n->tipo != DOM_DOCUMENTO || !n->atributos) return 0;
    k = DashArray_length(n->atributos);
    for (i = 0; i < k; i++) {
        _Dash_Atributo *at = (_Dash_Atributo *)DashArray_get(n->atributos, i);
        if (at->nombre && !strcmp((const char *)at->nombre, "xml")) return 1;
    }
    return 0;
}

static JSValue _jsdom_tagName(JSContext *ctx, JSValueConst this_val) {
    char *t;
    JSValue v;
    _JSDOM_ESTE;
    if (n->tipo == 10 || n->tipo == 7) return _jsdom_cadena(ctx, n->nombre);   /* (un doctype o una instrucción: su nombre) */
    if (n->tipo != DOM_ELEMENTO)
        return JS_NewString(ctx, n->tipo == DOM_TEXTO ? "#text" : n->tipo == DOM_COMENTARIO ? "#comment"
                                 : n->tipo == DOM_FRAGMENTO ? "#document-fragment" : "#document");
    if (_jsdom_en_xml(n)) return _jsdom_cadena(ctx, n->nombre);
    t = strdup((const char *)n->nombre);
    if (!t) return JS_EXCEPTION;
    { char *p; for (p = t; *p; p++) if (*p >= 'a' && *p <= 'z') *p -= 32; }
    v = JS_NewString(ctx, t);
    _jsdom_soltar(t);
    return v;
}

static JSValue _jsdom_nodeType(JSContext *ctx, JSValueConst this_val) {
    _JSDOM_ESTE;
    return JS_NewInt32(ctx, n->tipo);
}

/* the text as the page had it, in UTF-8, if something in it does not fit in Latin-1 (lib/jsdom.dash
   jsdom_texto_unicode: React compared its text with the changed one, error #418; tarea 68); else the Latin-1 one */
static JSValue _jsdom_texto_js(JSContext *ctx, _Dash_Nodo *n, STRPTR latin1) {
    STRPTR u = jsdom_texto_unicode(n);
    if (u && *u) return JS_NewString(ctx, (const char *)u);
    return _jsdom_cadena(ctx, latin1);
}

static JSValue _jsdom_textContent(JSContext *ctx, JSValueConst this_val) {
    _JSDOM_ESTE;
    if (n->tipo == DOM_TEXTO || n->tipo == DOM_ELEMENTO || n->tipo == DOM_COMENTARIO) return _jsdom_texto_js(ctx, n, jsdom_texto(n));
    return _jsdom_cadena(ctx, jsdom_texto(n));
}

static JSValue _jsdom_set_textContent(JSContext *ctx, JSValueConst this_val, JSValueConst v) {
    char *t, *u;
    _JSDOM_ESTE_PONER("textContent");
    t = _js_texto_u(ctx, v, &u);
    jsdom_poner_texto(n, (STRPTR)(t ? t : ""));
    if (u) { jsdom_poner_unicode(n, (STRPTR)u); _jsdom_soltar(u); }
    _jsdom_soltar(t);
    _jsdom_tocado(ctx, n);
    return JS_UNDEFINED;
}

static JSValue _jsdom_innerHTML(JSContext *ctx, JSValueConst this_val) {
    STRPTR u;
    _JSDOM_ESTE;
    u = jsdom_html_unicode(n, 0);
    if (u && *u) return JS_NewString(ctx, (const char *)u);
    return _jsdom_cadena(ctx, jsdom_html(n));
}

static JSValue _jsdom_set_innerHTML(JSContext *ctx, JSValueConst this_val, JSValueConst v) {
    char *t, *u = NULL;
    _JSDOM_ESTE_PONER("innerHTML");
    /* (null es "", [LegacyNullToEmptyString]; WPT domparsing innerhtml-07) */
    t = JS_IsNull(v) ? NULL : _js_texto_u(ctx, v, &u);
    if (u) { jsdom_poner_html_unicode(n, (STRPTR)u); _jsdom_soltar(u); }
    else jsdom_poner_html(n, (STRPTR)(t ? t : ""));
    if (t) _jsdom_soltar(t);
    _jsdom_tocado(ctx, n);
    return JS_UNDEFINED;
}

/* un atributo de n: como lleg�, en UTF-8, si algo no cabe en Latin-1 (Nodo.unicode de lib/dom.dash) */
static JSValue _jsdom_atributo_js(JSContext *ctx, _Dash_Nodo *n, const char *a) {
    if (n->unicode) {
        STRPTR u = jsdom_atributo_unicode(n, (STRPTR)a);
        if (u && *u) return JS_NewString(ctx, (const char *)u);
    }
    return _jsdom_cadena(ctx, jsdom_atributo(n, (STRPTR)a));
}

/* id and className: getters and setters of an attribute (magic 0: id, 1: class) */
static const char *_jsdom_atr_nombres[] = { "id", "class" };

static JSValue _jsdom_atr(JSContext *ctx, JSValueConst this_val, int magic) {
    _JSDOM_ESTE;
    return _jsdom_atributo_js(ctx, n, _jsdom_atr_nombres[magic]);
}

static JSValue _jsdom_set_atr(JSContext *ctx, JSValueConst this_val, JSValueConst v, int magic) {
    char *t;
    _JSDOM_ESTE_PONER((magic == 0 ? "id" : "className"));
    _js_sin_parecidos = 1;   /* (id y className: ver _jsdom_setAttribute) */
    t = _js_texto(ctx, v);
    _js_sin_parecidos = 0;
    jsdom_poner_atributo(n, (STRPTR)_jsdom_atr_nombres[magic], (STRPTR)(t ? t : ""));
    _jsdom_soltar(t);
    _jsdom_tocado(ctx, n);
    return JS_UNDEFINED;
}

/* value (input, textarea, select) and checked */
static JSValue _jsdom_value(JSContext *ctx, JSValueConst this_val) {
    STRPTR u;
    _JSDOM_ESTE;
    u = jsdom_valor_unicode(n);
    if (u && *u) return JS_NewString(ctx, (const char *)u);
    return _jsdom_cadena(ctx, jsdom_valor(n));
}

static JSValue _jsdom_set_value(JSContext *ctx, JSValueConst this_val, JSValueConst v) {
    char *t, *u;
    _JSDOM_ESTE_PONER("value");
    t = _js_texto_u(ctx, v, &u);
    if (u) { jsdom_poner_valor_unicode(n, (STRPTR)u); _jsdom_soltar(u); }
    else jsdom_poner_valor(n, (STRPTR)(t ? t : ""));
    _jsdom_soltar(t);
    _jsdom_tocado(ctx, n);
    return JS_UNDEFINED;
}

static JSValue _jsdom_checked(JSContext *ctx, JSValueConst this_val) {
    _JSDOM_ESTE;
    return JS_NewBool(ctx, jsdom_marcado(n));
}

static JSValue _jsdom_set_checked(JSContext *ctx, JSValueConst this_val, JSValueConst v) {
    _JSDOM_ESTE_PONER("checked");
    jsdom_marcar(n, JS_ToBool(ctx, v) ? 1 : 0);
    _jsdom_tocado(ctx, n);
    return JS_UNDEFINED;
}

static JSValue _jsdom_parentNode(JSContext *ctx, JSValueConst this_val) {
    _JSDOM_ESTE;
    return _jsdom_objeto(ctx, jsdom_padre(n));
}

/* magic 0: children (elements), 1: childNodes */
/* children: una HTMLCollection viva (tarea 41d; el preludio da siempre la misma); childNodes: una NodeList viva */
static JSValue _col_nueva(JSContext *ctx, _Dash_Nodo *raiz, int tipo, char *sel, JSValueConst filtro);
static JSClassID _col_clase;
static JSValue _jsdom_hijos(JSContext *ctx, JSValueConst this_val, int magic) {
    JSValue a;
    _JSDOM_ESTE;
    if (magic == 0) return _col_nueva(ctx, n, 0, NULL, JS_UNDEFINED);
    /* childNodes: una NodeList viva (WPT NodeList-live-mutations), siempre la misma, guardada en el objeto del nodo
       (__cn, no enumerable). Va por la misma colecci�n que children (tipo 3, todos los hijos): se rehace solo cuando
       entra o sale alg�n hijo (dom_version_arbol), as� que for (i < el.childNodes.length) el.childNodes[i] sigue
       siendo lineal (tarea 76) */
    a = JS_GetPropertyStr(ctx, this_val, "__cn");
    if (JS_IsObject(a) && JS_GetOpaque(a, _col_clase)) return a;
    JS_FreeValue(ctx, a);
    a = _col_nueva(ctx, n, 3, NULL, JS_UNDEFINED);
    if (JS_IsException(a)) return a;
    {   /* (su prototipo, el NodeList.prototype del preludio, si ya est�) */
        JSValue gl = JS_GetGlobalObject(ctx), nl = JS_GetPropertyStr(ctx, gl, "NodeList");
        JSValue pr = JS_IsObject(nl) ? JS_GetPropertyStr(ctx, nl, "prototype") : JS_UNDEFINED;
        if (JS_IsObject(pr)) JS_SetPrototype(ctx, a, pr);
        JS_FreeValue(ctx, pr);
        JS_FreeValue(ctx, nl);
        JS_FreeValue(ctx, gl);
    }
    JS_DefinePropertyValueStr(ctx, this_val, "__cn", JS_DupValue(ctx, a), JS_PROP_CONFIGURABLE | JS_PROP_WRITABLE);
    return a;
}

/* magic 0: firstChild, 1: lastChild */
static JSValue _jsdom_extremo(JSContext *ctx, JSValueConst this_val, int magic) {
    DashArrayLong *l;
    LONG k;
    _JSDOM_ESTE;
    l = n->hijos;
    k = l ? DashArray_length(l) : 0;
    if (!k) return JS_NULL;
    return _jsdom_objeto(ctx, (_Dash_Nodo *)DashArray_get(l, magic ? k - 1 : 0));
}

static JSValue _jsdom_getAttribute(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *a;
    JSValue v;
    _JSDOM_ESTE;
    a = _jsdom_arg(ctx, argc, argv, 0);
    v = a && jsdom_tiene_atributo(n, (STRPTR)a) ? _jsdom_atributo_js(ctx, n, a) : JS_NULL;
    _jsdom_soltar(a);
    return v;
}

static JSValue _jsdom_hasAttribute(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *a;
    BOOL r;
    _JSDOM_ESTE;
    a = _jsdom_arg(ctx, argc, argv, 0);
    r = a && jsdom_tiene_atributo(n, (STRPTR)a);
    _jsdom_soltar(a);
    return JS_NewBool(ctx, r);
}

static JSValue _jsdom_setAttribute(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *a, *v, *u = NULL;
    int propio;
    _JSDOM_ESTE;
    a = _jsdom_arg(ctx, argc, argv, 0);
    /* (en class e id, lo que no cabe en Latin-1 es "?", como al leer el CSS (\2003): un espacio de U+2003 partía la
       clase en dos y ".f\2003g" no casaba; Acid3 33) */
    propio = _js_sin_parecidos = a && (!strcmp(a, "class") || !strcmp(a, "id"));
    v = !propio && argc > 1 ? _js_texto_u(ctx, argv[1], &u) : _jsdom_arg(ctx, argc, argv, 1);
    _js_sin_parecidos = 0;
    if (a && u) jsdom_poner_atributo_unicode(n, (STRPTR)a, (STRPTR)u);
    else if (a && v) jsdom_poner_atributo(n, (STRPTR)a, (STRPTR)v);
    if (u) _jsdom_soltar(u);
    _jsdom_soltar(a);
    _jsdom_soltar(v);
    _jsdom_tocado(ctx, n);
    return JS_UNDEFINED;
}

static JSValue _jsdom_removeAttribute(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *a;
    _JSDOM_ESTE;
    a = _jsdom_arg(ctx, argc, argv, 0);
    if (a) jsdom_quitar_atributo(n, (STRPTR)a);
    _jsdom_soltar(a);
    _jsdom_tocado(ctx, n);
    return JS_UNDEFINED;
}

static JSValue _jsdom_appendChild(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *h;
    _JSDOM_ESTE;
    h = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    if (!h) return JS_ThrowTypeError(ctx, "appendChild: not a node");
    if (!jsdom_agregar(n, h)) return JS_ThrowRangeError(ctx, "appendChild: the node contains this one");
    _jsdom_tocado(ctx, n);
    return JS_DupValue(ctx, argv[0]);
}

static JSValue _jsdom_removeChild(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *h;
    _JSDOM_ESTE;
    h = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    if (!h || !jsdom_quitar(n, h)) return JS_ThrowRangeError(ctx, "removeChild: not a child of this node");
    _jsdom_tocado(ctx, n);
    return JS_DupValue(ctx, argv[0]);
}

/* magic 0: querySelector, 1: querySelectorAll, 2: getElementsByTagName */
static JSValue _jsdom_selector(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv, int magic) {
    char *s;
    DashArrayLong *l;
    _JSDOM_ESTE;
    s = _jsdom_arg(ctx, argc, argv, 0);
    if (!s) return JS_EXCEPTION;
    if (magic != 2 && !jsdom_selector_valido((STRPTR)s)) {
        JSValue e = JS_ThrowSyntaxError(ctx, "'%s' is not a valid selector", s);
        _jsdom_soltar(s);
        return e;
    }
    if (magic == 2) {
        /* getElementsByTagName: una HTMLCollection viva (tarea 41d) */
        char *sel = strdup(s);
        _jsdom_soltar(s);
        if (!sel) return JS_ThrowOutOfMemory(ctx);
        return _col_nueva(ctx, n, 1, sel, JS_UNDEFINED);
    }
    l = jsdom_selector(n, (STRPTR)s, magic != 0);
    _jsdom_soltar(s);
    if (magic) return _jsdom_lista(ctx, l);
    return l && DashArray_length(l) ? _jsdom_objeto(ctx, (_Dash_Nodo *)DashArray_get(l, 0)) : JS_NULL;
}

/* Tarea 25: lo que necesita jQuery */

/* magic 0: nextSibling, 1: previousSibling, 2: nextElementSibling, 3: previousElementSibling */
static JSValue _jsdom_hermano(JSContext *ctx, JSValueConst this_val, int magic) {
    _JSDOM_ESTE;
    return _jsdom_objeto(ctx, jsdom_hermano(n, !(magic & 1), magic >= 2));
}

static JSValue _jsdom_insertBefore(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *h, *ref;
    _JSDOM_ESTE;
    h = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    ref = argc > 1 ? _jsdom_nodo(ctx, argv[1]) : NULL;
    if (!h) return JS_ThrowTypeError(ctx, "insertBefore: not a node");
    if (argc > 1 && !ref && !JS_IsNull(argv[1]) && !JS_IsUndefined(argv[1]))
        return JS_ThrowTypeError(ctx, "insertBefore: the reference is not a node");
    if (!jsdom_insertar_antes(n, h, ref)) return JS_ThrowRangeError(ctx, "insertBefore: cannot insert there");
    _jsdom_tocado(ctx, n);
    return JS_DupValue(ctx, argv[0]);
}

static JSValue _jsdom_replaceChild(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *h, *viejo;
    _JSDOM_ESTE;
    h = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    viejo = argc > 1 ? _jsdom_nodo(ctx, argv[1]) : NULL;
    if (!h || !viejo || jsdom_padre(viejo) != n) return JS_ThrowRangeError(ctx, "replaceChild: not a child of this node");
    if (h != viejo) {
        if (!jsdom_insertar_antes(n, h, viejo)) return JS_ThrowRangeError(ctx, "replaceChild: cannot insert there");
        jsdom_quitar(n, viejo);
    }
    _jsdom_tocado(ctx, n);
    return JS_DupValue(ctx, argv[1]);
}

static JSValue _jsdom_cloneNode(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JSDOM_ESTE;
    return _jsdom_objeto(ctx, jsdom_clonar(n, argc > 0 && JS_ToBool(ctx, argv[0])));
}

static JSValue _jsdom_contains(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *b;
    _JSDOM_ESTE;
    b = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    return JS_NewBool(ctx, b && jsdom_contiene(n, b));
}

static JSValue _jsdom_compareDocumentPosition(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *b;
    _JSDOM_ESTE;
    b = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    if (!b) return JS_ThrowTypeError(ctx, "compareDocumentPosition: not a node");
    return JS_NewInt32(ctx, jsdom_posicion(n, b));
}

static JSValue _jsdom_matches(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *s;
    BOOL r;
    _JSDOM_ESTE;
    s = _jsdom_arg(ctx, argc, argv, 0);
    if (!s) return JS_EXCEPTION;
    if (!jsdom_selector_valido((STRPTR)s)) {
        JSValue e = JS_ThrowSyntaxError(ctx, "'%s' is not a valid selector", s);
        _jsdom_soltar(s);
        return e;
    }
    r = n->tipo == DOM_ELEMENTO && jsdom_cumple(n, (STRPTR)s);
    _jsdom_soltar(s);
    return JS_NewBool(ctx, r);
}

/* the selector of getElementsByClassName(s) (malloc; free it), NULL without memory */
static char *_jsdom_clases_selector(const char *s) {
    const char *p;
    char *sel, *q;
    sel = (char *)malloc(strlen(s) * 6 + 2);
    if (!sel) return NULL;
    /* "a b" -> ".a.b"; una cifra al principio (o tras un "-"), escapada: ".\35 cm" (un selector no empieza por cifra) */
    for (p = s, q = sel; *p; ) {
        while (*p && (unsigned char)*p <= 32) p++;
        if (!*p) break;
        *q++ = '.';
        if (*p == '-') *q++ = *p++;
        if (*p >= '0' && *p <= '9') { *q++ = '\\'; *q++ = '3'; *q++ = *p++; *q++ = ' '; }
        while (*p && (unsigned char)*p > 32) {
            unsigned char c = (unsigned char)*p;
            /* (lo que no va en un nombre de CSS, escapado: getElementsByClassName("a.b") es la clase "a.b") */
            if (!(c >= 0x80 || (c >= '0' && c <= '9') || (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c == '_' || c == '-'))
                *q++ = '\\';
            *q++ = *p++;
        }
    }
    *q = 0;
    return sel;
}

/* HTMLCollection (tarea 41d, WPT dom/collections): viva, como en los navegadores. children, getElementsByTagName y
   getElementsByClassName dan una; su lista se rehace solo cuando cambia algún árbol (dom_version_actual de
   lib/dom.dash). Es un objeto exótico de QuickJS, como los "legacy platform objects" de WebIDL: los índices (de solo
   lectura) y los nombres (id, o name en los de HTML; no enumerables y solo si el prototipo no tiene esa propiedad)
   son propiedades propias que no se pueden poner ni borrar.
   Velocidad: la lista son los nodos en un array de C (sin Array de JS); c[i] y c.length van directos a él, y el
   objeto de JS de cada elemento sale de la tabla de _jsdom_objeto. Mientras dom_version no cambia, ningún nodo de la
   lista ha salido de su árbol (la raíz se retiene), así que los punteros valen sin retenerlos. */

typedef struct {
    _Dash_Nodo *raiz;
    int tipo;            /* 0: los hijos elemento; 1: los de raiz que casan con sel; 2: los de raiz que pasan filtro;
                            3: todos los hijos (childNodes: una NodeList, sin nombres); 5 a 9: jsdom_lista_form de
                            lib/jsdom.dash (5: los campos de un <form>, 6: las <option>, 7: las elegidas, 8: lo que el
                            documento da por su nombre, 9: los campos con el nombre sel) */
    char *sel;
    JSValue filtro;
    LONG version;        /* -1: sin lista */
    int arbol;           /* 1: solo depende de los hijos que entran o salen (dom_version_arbol; tarea 76a) */
    _Dash_Nodo **nodos;
    JSValue *objs;       /* el objeto de JS de cada uno, al pedirlo (JS_UNDEFINED hasta entonces) */
    uint32_t n, cap;
} _JsCol;

static void _col_soltar_objs(JSRuntime *rt, _JsCol *c) {
    uint32_t i;
    for (i = 0; i < c->n; i++) JS_FreeValueRT(rt, c->objs[i]);
}

static void _col_finalizar(JSRuntime *rt, JSValue val) {
    _JsCol *c = (_JsCol *)JS_GetOpaque(val, _col_clase);
    if (!c) return;
    JS_FreeValueRT(rt, c->filtro);
    _col_soltar_objs(rt, c);
    if (c->raiz) _dash_release(c->raiz);
    free(c->objs);
    free(c->nodos);
    free(c->sel);
    free(c);
}

static void _col_marcar(JSRuntime *rt, JSValueConst val, JS_MarkFunc *mark) {
    _JsCol *c = (_JsCol *)JS_GetOpaque(val, _col_clase);
    uint32_t i;
    if (!c) return;
    JS_MarkValue(rt, c->filtro, mark);
    for (i = 0; i < c->n; i++) JS_MarkValue(rt, c->objs[i], mark);
}

static int _col_meter(_JsCol *c, _Dash_Nodo *nd) {
    if (c->n == c->cap) {
        uint32_t cap = c->cap ? c->cap * 2 : 16;
        _Dash_Nodo **p = (_Dash_Nodo **)realloc(c->nodos, cap * sizeof(_Dash_Nodo *));
        JSValue *o;
        if (!p) return 0;
        c->nodos = p;
        o = (JSValue *)realloc(c->objs, cap * sizeof(JSValue));
        if (!o) return 0;
        c->objs = o;
        c->cap = cap;
    }
    c->objs[c->n] = JS_UNDEFINED;
    c->nodos[c->n++] = nd;
    return 1;
}

/* el objeto de JS del i-ésimo (i < n) */
static JSValue _col_obj(JSContext *ctx, _JsCol *c, uint32_t i) {
    if (JS_IsUndefined(c->objs[i])) c->objs[i] = _jsdom_objeto(ctx, c->nodos[i]);
    return JS_DupValue(ctx, c->objs[i]);
}

/* la versión de lo que mira la colección: los hijos (children, getElementsByTagName) o cualquier cambio */
static LONG _col_version(_JsCol *c) {
    return c->arbol ? dom_version_arbol_actual() : dom_version_actual();
}

/* la lista al día; -1 si falla (excepción puesta) */
static int _col_al_dia(JSContext *ctx, _JsCol *c) {
    LONG v = _col_version(c);
    DashArray *l;
    uint32_t i, k;
    if (c->version == v) return 0;
    _col_soltar_objs(JS_GetRuntime(ctx), c);
    c->n = 0;
    if (c->tipo == 0 || c->tipo == 3) {
        /* los hijos (elemento, o todos), directos de la lista de hijos (sin hacer otra en Dash) */
        l = c->raiz->hijos;
        k = l ? (uint32_t)DashArray_length(l) : 0;
        for (i = 0; i < k; i++) {
            _Dash_Nodo *nd = (_Dash_Nodo *)DashArray_get(l, i);
            if ((c->tipo == 3 || nd->tipo == DOM_ELEMENTO) && !_col_meter(c, nd)) { c->version = -1; JS_ThrowOutOfMemory(ctx); return -1; }
        }
        c->version = v;
        return 0;
    }
    if (c->tipo >= 5) {
        l = jsdom_lista_form(c->raiz, c->tipo, (STRPTR)(c->sel ? c->sel : ""));
        k = l ? (uint32_t)DashArray_length(l) : 0;
        for (i = 0; i < k; i++)
            if (!_col_meter(c, (_Dash_Nodo *)DashArray_get(l, i))) { c->version = -1; JS_ThrowOutOfMemory(ctx); return -1; }
        c->version = v;
        return 0;
    }
    l = c->sel && c->sel[0] ? jsdom_selector(c->raiz, (STRPTR)c->sel, TRUE) : NULL;
    k = l ? (uint32_t)DashArray_length(l) : 0;
    for (i = 0; i < k; i++) {
        _Dash_Nodo *nd = (_Dash_Nodo *)DashArray_get(l, i);
        if (c->tipo == 2) {
            JSValue e = _jsdom_objeto(ctx, nd), r;
            int si;
            r = JS_Call(ctx, c->filtro, JS_UNDEFINED, 1, (JSValueConst *)&e);
            JS_FreeValue(ctx, e);
            if (JS_IsException(r)) { c->version = -1; return -1; }
            si = JS_ToBool(ctx, r);
            JS_FreeValue(ctx, r);
            if (!si) continue;
        }
        if (!_col_meter(c, nd)) { c->version = -1; JS_ThrowOutOfMemory(ctx); return -1; }
    }
    /* (el filtro puede haber cambiado el árbol: entonces se rehará la próxima vez) */
    c->version = c->tipo == 2 ? v : _col_version(c);
    return 0;
}

/* prop es un índice de array (0 .. 2^32 - 2)? */
static int _col_indice(JSContext *ctx, JSAtom prop, uint32_t *i) {
    JSValue v;
    const char *s;
    int r = 0;
    if (prop & 0x80000000u) { *i = prop & 0x7fffffffu; return 1; }   /* (un átomo entero de QuickJS: JS_ATOM_TAG_INT) */
    v = JS_AtomToValue(ctx, prop);
    if (JS_IsString(v) && (s = JS_ToCString(ctx, v)) != NULL) {
        size_t n = strlen(s), k;
        if (n >= 1 && n <= 10 && (s[0] != '0' || n == 1)) {
            unsigned long long x = 0;
            for (k = 0; k < n && s[k] >= '0' && s[k] <= '9'; k++) x = x * 10 + (unsigned)(s[k] - '0');
            if (k == n && x <= 4294967294ULL) { *i = (uint32_t)x; r = 1; }
        }
        JS_FreeCString(ctx, s);
    }
    JS_FreeValue(ctx, v);
    return r;
}

/* el nodo es de HTML (namespaceURI de su objeto)? */
static int _col_de_html(JSContext *ctx, _Dash_Nodo *nd) {
    JSValue e = _jsdom_objeto(ctx, nd);
    JSValue ns = JS_GetPropertyStr(ctx, e, "namespaceURI");
    const char *s = JS_IsString(ns) ? JS_ToCString(ctx, ns) : NULL;
    int r = s && !strcmp(s, "http://www.w3.org/1999/xhtml");
    if (s) JS_FreeCString(ctx, s);
    JS_FreeValue(ctx, ns);
    JS_FreeValue(ctx, e);
    return r;
}

/* el primero de la lista con id k, o con name k si es de HTML; NULL si ninguno */
static _Dash_Nodo *_col_por_nombre(JSContext *ctx, _JsCol *c, const char *k) {
    uint32_t i;
    if (!k[0] || c->tipo == 3 || c->tipo == 9) return NULL;
    for (i = 0; i < c->n; i++) {
        _Dash_Nodo *nd = c->nodos[i];
        if ((jsdom_tiene_atributo(nd, (STRPTR)"id") && !strcmp((const char *)jsdom_atributo(nd, (STRPTR)"id"), k))
            || (jsdom_tiene_atributo(nd, (STRPTR)"name") && !strcmp((const char *)jsdom_atributo(nd, (STRPTR)"name"), k)
                && _col_de_html(ctx, nd)))
            return nd;
    }
    return NULL;
}

/* lo que da un nombre: el elemento; con varios (los radios de un <form>), lo que diga el preludio
   (__dashweb_protos['#varios']: una RadioNodeList); de un <iframe> con nombre del documento, su ventana */
static JSValue _col_valor(JSContext *ctx, _JsCol *c, _Dash_Nodo *nd, JSAtom prop) {
    JSValue v, r = JS_UNDEFINED;
    char *k;
    uint32_t i, n = 0;
    if (c->tipo != 5 && c->tipo != 8) return _jsdom_objeto(ctx, nd);
    v = JS_AtomToValue(ctx, prop);
    k = _js_texto(ctx, v);
    for (i = 0; k && i < c->n; i++) {
        _Dash_Nodo *x = c->nodos[i];
        if (!strcmp((const char *)jsdom_atributo(x, (STRPTR)"name"), k) || !strcmp((const char *)jsdom_atributo(x, (STRPTR)"id"), k)) n++;
    }
    if (k) _jsdom_soltar(k);
    if (n > 1) {
        JSValue g = JS_GetGlobalObject(ctx), pt = JS_GetPropertyStr(ctx, g, "__dashweb_protos");
        JSValue f = JS_IsObject(pt) ? JS_GetPropertyStr(ctx, pt, "#varios") : JS_UNDEFINED;
        if (JS_IsFunction(ctx, f)) {
            JSValue a[2];
            a[0] = _jsdom_objeto(ctx, c->raiz);
            a[1] = JS_DupValue(ctx, v);
            r = JS_Call(ctx, f, JS_UNDEFINED, 2, (JSValueConst *)a);
            JS_FreeValue(ctx, a[0]);
            JS_FreeValue(ctx, a[1]);
        }
        JS_FreeValue(ctx, f);
        JS_FreeValue(ctx, pt);
        JS_FreeValue(ctx, g);
    } else if (c->tipo == 8 && nd->nombre && !strcmp((const char *)nd->nombre, "iframe")) {
        JSValue e = _jsdom_objeto(ctx, nd);
        r = JS_GetPropertyStr(ctx, e, "contentWindow");
        JS_FreeValue(ctx, e);
    }
    JS_FreeValue(ctx, v);
    return JS_IsUndefined(r) ? _jsdom_objeto(ctx, nd) : r;
}

/* el prototipo de obj tiene prop? (-1 si falla) */
static int _col_en_proto(JSContext *ctx, JSValueConst obj, JSAtom prop) {
    JSValue proto = JS_GetPrototype(ctx, obj);
    int r = JS_IsObject(proto) ? JS_HasProperty(ctx, proto, prop) : 0;
    JS_FreeValue(ctx, proto);
    return r;
}

/* el elemento con el nombre prop, si se ve como propiedad (el prototipo no la tiene); NULL si no, y -1 en *error */
static _Dash_Nodo *_col_nombre_visible(JSContext *ctx, JSValueConst obj, _JsCol *c, JSAtom prop, int *error) {
    JSValue v;
    char *k;
    _Dash_Nodo *nd;
    int r = _col_en_proto(ctx, obj, prop);
    *error = 0;
    if (r) { *error = r < 0; return NULL; }
    v = JS_AtomToValue(ctx, prop);
    if (!JS_IsString(v)) { JS_FreeValue(ctx, v); return NULL; }
    k = _js_texto(ctx, v);
    JS_FreeValue(ctx, v);
    if (!k || _col_al_dia(ctx, c) < 0) { if (k) _jsdom_soltar(k); *error = 1; return NULL; }
    nd = _col_por_nombre(ctx, c, k);
    _jsdom_soltar(k);
    return nd;
}

static int _col_propia(JSContext *ctx, JSPropertyDescriptor *desc, JSValueConst obj, JSAtom prop) {
    _JsCol *c = (_JsCol *)JS_GetOpaque(obj, _col_clase);
    _Dash_Nodo *nd;
    uint32_t i;
    int error;
    if (!c) return 0;
    if (_col_indice(ctx, prop, &i)) {
        if (_col_al_dia(ctx, c) < 0) return -1;
        if (i >= c->n) return 0;
        if (desc) {
            desc->flags = JS_PROP_ENUMERABLE | JS_PROP_CONFIGURABLE;
            desc->value = _col_obj(ctx, c, i);
            desc->getter = desc->setter = JS_UNDEFINED;
        }
        return 1;
    }
    nd = _col_nombre_visible(ctx, obj, c, prop, &error);
    if (error) return -1;
    if (!nd) return 0;
    if (desc) {
        desc->flags = JS_PROP_CONFIGURABLE;
        desc->value = _col_valor(ctx, c, nd, prop);
        desc->getter = desc->setter = JS_UNDEFINED;
    }
    return 1;
}

/* leer, por el camino corto: un índice va directo a la lista; lo que tiene el prototipo (length, item...), a él; si no,
   un nombre */
static JSValue _col_leer(JSContext *ctx, JSValueConst obj, JSAtom prop, JSValueConst receptor) {
    _JsCol *c = (_JsCol *)JS_GetOpaque(obj, _col_clase);
    JSValue proto, r;
    _Dash_Nodo *nd;
    uint32_t i;
    int error;
    static JSAtom largo = JS_ATOM_NULL;   /* ("length" es un átomo fijo de QuickJS: el mismo en todos los runtimes) */
    if (largo == JS_ATOM_NULL) largo = JS_NewAtom(ctx, "length");
    /* (solo en la propia colección: en un objeto que hereda de ella, el getter da TypeError; WPT as-prototype) */
    if (c && prop == largo && JS_IsObject(receptor) && JS_VALUE_GET_PTR(receptor) == JS_VALUE_GET_PTR(obj)) {
        if (_col_al_dia(ctx, c) < 0) return JS_EXCEPTION;
        return JS_NewUint32(ctx, c->n);
    }
    if (c && (prop & 0x80000000u)) {
        i = prop & 0x7fffffffu;
        if (_col_al_dia(ctx, c) < 0) return JS_EXCEPTION;
        if (i < c->n) return _col_obj(ctx, c, i);
        return JS_UNDEFINED;   /* (un índice que no hay: ni el prototipo lo tiene) */
    }
    proto = JS_GetPrototype(ctx, obj);
    if (JS_IsObject(proto)) {
        int t = JS_HasProperty(ctx, proto, prop);
        if (t < 0) { JS_FreeValue(ctx, proto); return JS_EXCEPTION; }
        if (t) {
            r = JS_GetPropertyInternal(ctx, proto, prop, receptor, FALSE);
            JS_FreeValue(ctx, proto);
            return r;
        }
    }
    JS_FreeValue(ctx, proto);
    if (!c) return JS_UNDEFINED;
    if (_col_indice(ctx, prop, &i)) {
        if (_col_al_dia(ctx, c) < 0) return JS_EXCEPTION;
        return i < c->n ? _col_obj(ctx, c, i) : JS_UNDEFINED;
    }
    nd = _col_nombre_visible(ctx, obj, c, prop, &error);
    if (error) return JS_EXCEPTION;
    return nd ? _col_valor(ctx, c, nd, prop) : JS_UNDEFINED;
}

/* los índices y después los nombres, en orden del árbol (id, y name si es de HTML), sin repetir */
static int _col_nombres(JSContext *ctx, JSPropertyEnum **ptab, uint32_t *plen, JSValueConst obj) {
    _JsCol *c = (_JsCol *)JS_GetOpaque(obj, _col_clase);
    JSPropertyEnum *t;
    uint32_t i, k = 0, j, n;
    *ptab = NULL;
    *plen = 0;
    if (!c) return 0;
    if (_col_al_dia(ctx, c) < 0) return -1;
    n = c->n;
    t = (JSPropertyEnum *)js_malloc(ctx, sizeof(JSPropertyEnum) * (n * 3 + 1));
    if (!t) return -1;
    for (i = 0; i < n; i++) {
        t[k].is_enumerable = TRUE;
        t[k++].atom = JS_NewAtomUInt32(ctx, i);
    }
    for (i = 0; i < n && c->tipo != 3; i++) {
        _Dash_Nodo *nd = c->nodos[i];
        int m;
        for (m = 0; m < 2; m++) {
            const char *at = m ? "name" : "id";
            JSValue s;
            JSAtom x;
            if (!jsdom_tiene_atributo(nd, (STRPTR)at) || !((const char *)jsdom_atributo(nd, (STRPTR)at))[0]) continue;
            if (m && !_col_de_html(ctx, nd)) continue;
            s = _jsdom_cadena(ctx, jsdom_atributo(nd, (STRPTR)at));
            x = JS_ValueToAtom(ctx, s);
            JS_FreeValue(ctx, s);
            for (j = n; j < k && t[j].atom != x; j++) ;
            if (j < k || _col_en_proto(ctx, obj, x) > 0) { JS_FreeAtom(ctx, x); continue; }
            t[k].is_enumerable = FALSE;
            t[k++].atom = x;
        }
    }
    *ptab = t;
    *plen = k;
    return 0;
}

/* un índice que hay o un nombre visible no se borran */
static int _col_borrar(JSContext *ctx, JSValueConst obj, JSAtom prop) {
    int r = _col_propia(ctx, NULL, obj, prop);
    return r < 0 ? -1 : !r;
}

/* (en un objeto no extensible, define falla como debe: TypeError en modo estricto, false si no) */
static int _col_rechazar(JSContext *ctx, JSAtom prop, JSValueConst val, JSValueConst getter, JSValueConst setter, int flags) {
    JSValue b = JS_NewObject(ctx);
    int r;
    JS_PreventExtensions(ctx, b);
    r = JS_DefineProperty(ctx, b, prop, val, getter, setter, flags);
    JS_FreeValue(ctx, b);
    return r;
}

/* ni índices ni nombres visibles: lo demás, como en un objeto normal */
static int _col_definir(JSContext *ctx, JSValueConst obj, JSAtom prop, JSValueConst val, JSValueConst getter,
                        JSValueConst setter, int flags) {
    _JsCol *c = (_JsCol *)JS_GetOpaque(obj, _col_clase);
    uint32_t i;
    int error;
    if (c && _col_indice(ctx, prop, &i)) return _col_rechazar(ctx, prop, val, getter, setter, flags);
    if (c && _col_nombre_visible(ctx, obj, c, prop, &error)) return _col_rechazar(ctx, prop, val, getter, setter, flags);
    if (c && error) return -1;
    return JS_DefineProperty(ctx, obj, prop, val, getter, setter, flags | JS_PROP_NO_EXOTIC);
}

/* select[i] = opcion y select.options[i] = opcion (o null): __dashweb_protos['#poner'] del preludio */
static int _forma_opcion(JSContext *ctx, _Dash_Nodo *sel, uint32_t i, JSValueConst val) {
    JSValue g = JS_GetGlobalObject(ctx), pt = JS_GetPropertyStr(ctx, g, "__dashweb_protos");
    JSValue f = JS_IsObject(pt) ? JS_GetPropertyStr(ctx, pt, "#poner") : JS_UNDEFINED;
    int r = 1;
    if (JS_IsFunction(ctx, f)) {
        JSValue a[3], v;
        a[0] = _jsdom_objeto(ctx, sel);
        a[1] = JS_NewUint32(ctx, i);
        a[2] = JS_DupValue(ctx, val);
        v = JS_Call(ctx, f, JS_UNDEFINED, 3, (JSValueConst *)a);
        if (JS_IsException(v)) r = -1;
        JS_FreeValue(ctx, v);
        JS_FreeValue(ctx, a[0]);
        JS_FreeValue(ctx, a[2]);
    }
    JS_FreeValue(ctx, f);
    JS_FreeValue(ctx, pt);
    JS_FreeValue(ctx, g);
    return r;
}

/* poner: como WebIDL [[Set]], sin mirar los nombres (un objeto que hereda de la colección se queda con la suya:
   WPT HTMLCollection-as-prototype); un índice no se pone nunca */
static int _col_poner(JSContext *ctx, JSValueConst obj, JSAtom prop, JSValueConst val, JSValueConst receptor, int flags) {
    _JsCol *c = (_JsCol *)JS_GetOpaque(obj, _col_clase);
    JSValue proto;
    uint32_t i;
    int r;
    if (c && c->tipo == 6 && _col_indice(ctx, prop, &i)) return _forma_opcion(ctx, c->raiz, i, val);
    if (c && _col_indice(ctx, prop, &i))
        return _col_rechazar(ctx, prop, val, JS_UNDEFINED, JS_UNDEFINED, JS_PROP_HAS_VALUE | (flags & (JS_PROP_THROW | JS_PROP_THROW_STRICT)));
    proto = JS_GetPrototype(ctx, obj);
    if (JS_IsObject(proto)) {
        r = JS_SetPropertyInternal(ctx, proto, prop, JS_DupValue(ctx, val), receptor, flags);
        JS_FreeValue(ctx, proto);
        return r;
    }
    JS_FreeValue(ctx, proto);
    return JS_DefinePropertyValue(ctx, receptor, prop, JS_DupValue(ctx, val), JS_PROP_C_W_E | (flags & (JS_PROP_THROW | JS_PROP_THROW_STRICT)));
}

static JSClassExoticMethods _col_exotico = { _col_propia, _col_nombres, _col_borrar, _col_definir, NULL, _col_leer, _col_poner };

static JSValue _col_nueva(JSContext *ctx, _Dash_Nodo *raiz, int tipo, char *sel, JSValueConst filtro) {
    _JsCol *c = (_JsCol *)calloc(1, sizeof(_JsCol));
    JSValue o;
    if (!c) { free(sel); return JS_ThrowOutOfMemory(ctx); }
    o = JS_NewObjectClass(ctx, _col_clase);
    if (JS_IsException(o)) { free(sel); free(c); return o; }
    _dash_retain(raiz);
    c->raiz = raiz;
    c->tipo = tipo;
    c->sel = sel;
    c->filtro = JS_DupValue(ctx, filtro);
    c->version = -1;
    /* los hijos, o un nombre de etiqueta (o "*"): solo cambian si entra o sale alguno */
    c->arbol = tipo == 0 || tipo == 3;
    if (tipo == 1 && sel && sel[0]) {
        const char *q = sel;
        while (*q && ((*q >= 'a' && *q <= 'z') || (*q >= 'A' && *q <= 'Z') || (*q >= '0' && *q <= '9') || *q == '-' || *q == '_' || *q == '*')) q++;
        c->arbol = *q == 0;
    }
    JS_SetOpaque(o, c);
    return o;
}

static _JsCol *_col_de(JSContext *ctx, JSValueConst v) {
    _JsCol *c = (_JsCol *)JS_GetOpaque(v, _col_clase);
    if (!c) JS_ThrowTypeError(ctx, "not an HTMLCollection");
    return c;
}

static JSValue _col_length(JSContext *ctx, JSValueConst this_val) {
    _JsCol *c = _col_de(ctx, this_val);
    if (!c || _col_al_dia(ctx, c) < 0) return JS_EXCEPTION;
    return JS_NewUint32(ctx, c->n);
}

static JSValue _col_item(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsCol *c = _col_de(ctx, this_val);
    uint32_t i = 0;
    if (!c) return JS_EXCEPTION;
    if (argc > 0 && JS_ToUint32(ctx, &i, argv[0])) return JS_EXCEPTION;
    if (_col_al_dia(ctx, c) < 0) return JS_EXCEPTION;
    return i < c->n ? _col_obj(ctx, c, i) : JS_NULL;
}

static JSValue _col_namedItem(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsCol *c = _col_de(ctx, this_val);
    _Dash_Nodo *nd;
    char *k;
    if (!c) return JS_EXCEPTION;
    k = _jsdom_arg(ctx, argc, argv, 0);
    if (!k) return JS_EXCEPTION;
    if (_col_al_dia(ctx, c) < 0) { _jsdom_soltar(k); return JS_EXCEPTION; }
    nd = _col_por_nombre(ctx, c, k);
    _jsdom_soltar(k);
    return nd ? _jsdom_objeto(ctx, nd) : JS_NULL;
}

static JSValue _col_constructor(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    return JS_ThrowTypeError(ctx, "Illegal constructor");
}

static const JSCFunctionListEntry _col_metodos[] = {
    JS_CGETSET_DEF("length", _col_length, NULL),
    JS_CFUNC_DEF("item", 1, _col_item),
    JS_CFUNC_DEF("namedItem", 1, _col_namedItem),
    JS_PROP_STRING_DEF("[Symbol.toStringTag]", "HTMLCollection", JS_PROP_CONFIGURABLE),
};

/* la clase, su prototipo y el constructor HTMLCollection en global (el preludio le pone [Symbol.iterator]) */
static void _col_registrar(JSContext *ctx, JSValueConst global) {
    static const JSClassDef clase = { "HTMLCollection", _col_finalizar, _col_marcar, NULL, &_col_exotico };
    JSValue proto, ctor;
    JS_NewClassID(&_col_clase);
    if (!JS_IsRegisteredClass(JS_GetRuntime(ctx), _col_clase)) JS_NewClass(JS_GetRuntime(ctx), _col_clase, &clase);
    proto = JS_NewObject(ctx);
    JS_SetPropertyFunctionList(ctx, proto, _col_metodos, sizeof(_col_metodos) / sizeof(_col_metodos[0]));
    ctor = JS_NewCFunction2(ctx, _col_constructor, "HTMLCollection", 0, JS_CFUNC_constructor, 0);
    JS_SetConstructor(ctx, ctor, proto);
    JS_SetClassProto(ctx, _col_clase, proto);
    JS_SetPropertyStr(ctx, global, "HTMLCollection", ctor);
}

/* __dashweb_coleccion(raiz, filtro): una HTMLCollection viva con los elementos de dentro de raiz que pasan
   filtro(e) (getElementsByTagNameNS, nombres con prefijo; el preludio) */
static JSValue _col_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 1 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    if (!n || !JS_IsFunction(ctx, argv[1])) return JS_ThrowTypeError(ctx, "__dashweb_coleccion: (node, function)");
    return _col_nueva(ctx, n, 2, strdup("*"), argv[1]);
}

/* La coleccion de un <form> (sus campos), un <select> (sus <option>) o un documento (lo que da por su nombre), siempre la
   misma: se hace la primera vez, con el prototipo del preludio (__dashweb_protos) */
static JSValue _forma_col(JSContext *ctx, JSValueConst obj, _Dash_Nodo *n) {
    _Forma *f = (_Forma *)JS_GetOpaque(obj, _jsdom_forma);
    JSValue o, g, pt, p;
    int tipo = n->tipo == DOM_DOCUMENTO ? 8 : !strcmp((const char *)n->nombre, "form") ? 5 : 6;
    if (!f) return JS_UNDEFINED;
    if (!JS_IsUndefined(f->col)) return JS_DupValue(ctx, f->col);
    o = _col_nueva(ctx, n, tipo, NULL, JS_UNDEFINED);
    if (JS_IsException(o)) return o;
    g = JS_GetGlobalObject(ctx);
    pt = JS_GetPropertyStr(ctx, g, "__dashweb_protos");
    if (tipo != 8 && JS_IsObject(pt)) {
        p = JS_GetPropertyStr(ctx, pt, tipo == 5 ? "#campos" : "#opciones");
        if (JS_IsObject(p)) JS_SetPrototype(ctx, o, p);
        JS_FreeValue(ctx, p);
    }
    JS_FreeValue(ctx, pt);
    JS_FreeValue(ctx, g);
    f->col = JS_DupValue(ctx, o);
    return o;
}

/* Lo que un campo de un <form> tapa aunque el <form> ya lo tenga (WebIDL LegacyOverrideBuiltIns): un <input name=action>
   es form.action. Solo estos: con los demas (parentNode, getAttribute...), el preludio dejaria de entender el nodo */
static const char *_forma_tapa[] = { "name", "id", "title", "lang", "dir", "action", "method", "target", "enctype", "encoding",
    "autocomplete", "acceptCharset", "noValidate", "submit", "reset", "length", "elements", NULL };

static int _forma_propia(JSContext *ctx, JSPropertyDescriptor *desc, JSValueConst obj, JSAtom prop) {
    _Dash_Nodo *n = _jsdom_opaco(obj), *nd = NULL;
    _JsCol *c;
    JSValue col, v;
    char *k;
    uint32_t i;
    int r, t, doc, indice;
    if (!n || !JS_IsRegisteredClass(JS_GetRuntime(ctx), _col_clase)) return 0;
    doc = n->tipo == DOM_DOCUMENTO;
    indice = !doc && _col_indice(ctx, prop, &i);
    if (!indice) {
        if (!doc && !strcmp((const char *)n->nombre, "select")) return 0;
        r = _col_en_proto(ctx, obj, prop);
        if (r < 0) return -1;
        if (r && doc) return 0;
        v = JS_AtomToValue(ctx, prop);
        if (!JS_IsString(v)) { JS_FreeValue(ctx, v); return 0; }
        k = _js_texto(ctx, v);
        JS_FreeValue(ctx, v);
        if (!k) return -1;
        if (!k[0] || (k[0] == '_' && k[1] == '_')) { _jsdom_soltar(k); return 0; }
        if (r) {
            for (t = 0; _forma_tapa[t] && strcmp(_forma_tapa[t], k); t++) ;
            if (!_forma_tapa[t]) { _jsdom_soltar(k); return 0; }
        }
    } else k = NULL;
    col = _forma_col(ctx, obj, n);
    c = (_JsCol *)JS_GetOpaque(col, _col_clase);
    if (!c || _col_al_dia(ctx, c) < 0) { if (k) _jsdom_soltar(k); JS_FreeValue(ctx, col); return -1; }
    r = 0;
    if (indice) {
        r = i < c->n;
        if (r && desc) {
            desc->flags = JS_PROP_ENUMERABLE | JS_PROP_CONFIGURABLE;
            desc->value = _col_obj(ctx, c, i);
        }
    } else {
        nd = _col_por_nombre(ctx, c, k);
        _jsdom_soltar(k);
        r = nd != NULL;
        if (r && desc) {
            desc->flags = JS_PROP_CONFIGURABLE;
            desc->value = _col_valor(ctx, c, nd, prop);
        }
    }
    if (r && desc) desc->getter = desc->setter = JS_UNDEFINED;
    JS_FreeValue(ctx, col);
    return r;
}

static int _forma_nombres(JSContext *ctx, JSPropertyEnum **ptab, uint32_t *plen, JSValueConst obj) {
    _Dash_Nodo *n = _jsdom_opaco(obj);
    JSValue col;
    int r;
    *ptab = NULL;
    *plen = 0;
    if (!n || n->tipo == DOM_DOCUMENTO) return 0;
    col = _forma_col(ctx, obj, n);
    r = _col_nombres(ctx, ptab, plen, col);
    JS_FreeValue(ctx, col);
    return r;
}

static int _forma_borrar(JSContext *ctx, JSValueConst obj, JSAtom prop) {
    int r = _forma_propia(ctx, NULL, obj, prop);
    return r < 0 ? -1 : !r;
}

/* poner: select[i] = opcion; lo demas, como en un objeto normal, sin mirar los nombres (form.action = "x" sigue poniendo
   el action aunque haya un campo que se llame asi) */
static int _forma_poner(JSContext *ctx, JSValueConst obj, JSAtom prop, JSValueConst val, JSValueConst receptor, int flags) {
    _Dash_Nodo *n = _jsdom_opaco(obj);
    JSValue proto;
    uint32_t i;
    int r;
    if (n && n->tipo == DOM_ELEMENTO && !strcmp((const char *)n->nombre, "select") && _col_indice(ctx, prop, &i))
        return _forma_opcion(ctx, n, i, val);
    proto = JS_GetPrototype(ctx, obj);
    if (JS_IsObject(proto)) {
        r = JS_SetPropertyInternal(ctx, proto, prop, JS_DupValue(ctx, val), receptor, flags);
        JS_FreeValue(ctx, proto);
        return r;
    }
    JS_FreeValue(ctx, proto);
    return JS_DefinePropertyValue(ctx, receptor, prop, JS_DupValue(ctx, val), JS_PROP_C_W_E | (flags & (JS_PROP_THROW | JS_PROP_THROW_STRICT)));
}

static JSClassExoticMethods _forma_exotico = { _forma_propia, _forma_nombres, _forma_borrar, NULL, NULL, NULL, _forma_poner };

/* __dashweb_lista(n): la coleccion de un <form>, un <select> o un documento; __dashweb_lista(n, tipo, nombre): otra nueva */
static JSValue _forma_lista(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    int tipo = 0;
    char *k = NULL, *s = NULL;
    if (!n) return JS_ThrowTypeError(ctx, "__dashweb_lista: node");
    if (argc < 2) {
        if (!JS_GetOpaque(argv[0], _jsdom_forma)) return JS_ThrowTypeError(ctx, "__dashweb_lista: form or select");
        return _forma_col(ctx, argv[0], n);
    }
    if (JS_ToInt32(ctx, &tipo, argv[1])) return JS_EXCEPTION;
    if (tipo != 1 && (tipo < 5 || tipo > 9)) return JS_ThrowTypeError(ctx, "__dashweb_lista: kind");
    if (argc > 2) {
        k = _js_texto(ctx, argv[2]);
        if (!k) return JS_EXCEPTION;
        s = strdup(k);
        _jsdom_soltar(k);
    }
    return _col_nueva(ctx, n, tipo, s, JS_UNDEFINED);
}

/* magic 0: el <form> de un campo; 1: form.reset() sin avisar; 2: un <select> sin ninguna opcion elegida */
static JSValue _forma_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv, int magic) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    if (!n) return JS_NULL;
    if (magic == 0) return _jsdom_objeto(ctx, jsdom_form_de(n));
    if (magic == 1) jsdom_restablecer(n);
    else jsdom_sin_opcion(n);
    _jsdom_tocado(ctx, n);
    return JS_UNDEFINED;
}

static JSValue _jsdom_getElementsByClassName(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *s, *sel;
    _JSDOM_ESTE;
    s = _jsdom_arg(ctx, argc, argv, 0);
    if (!s) return JS_EXCEPTION;
    sel = _jsdom_clases_selector(s);
    _jsdom_soltar(s);
    if (!sel) return JS_ThrowOutOfMemory(ctx);
    return _col_nueva(ctx, n, 1, sel, JS_UNDEFINED);
}


static JSValue _jsdom_ownerDocument(JSContext *ctx, JSValueConst this_val) {
    _JSDOM_ESTE;
    _Dash_Nodo *p = n;
    if (n->tipo == DOM_DOCUMENTO) return JS_NULL;
    /* (el de un <iframe> o de createHTMLDocument si está en uno; tarea 41c) */
    while (p->padre) p = p->padre;
    if (p->tipo == DOM_DOCUMENTO) return _jsdom_objeto(ctx, p);
    return _jsdom_objeto(ctx, _jsdom_de(ctx)->doc);
}

static JSValue _jsdom_outerHTML(JSContext *ctx, JSValueConst this_val) {
    STRPTR u;
    _JSDOM_ESTE;
    u = jsdom_html_unicode(n, 1);
    if (u && *u) return JS_NewString(ctx, (const char *)u);
    return _jsdom_cadena(ctx, jsdom_html_fuera(n));
}

/* nodeValue / data: the text of a text or comment node (null for the others) */
static JSValue _jsdom_nodeValue(JSContext *ctx, JSValueConst this_val) {
    _JSDOM_ESTE;
    if (n->tipo != DOM_TEXTO && n->tipo != DOM_COMENTARIO && n->tipo != 7) return JS_NULL;
    if (n->tipo == DOM_TEXTO || n->tipo == DOM_COMENTARIO) return _jsdom_texto_js(ctx, n, n->texto);
    return _jsdom_cadena(ctx, n->texto);
}

static JSValue _jsdom_set_nodeValue(JSContext *ctx, JSValueConst this_val, JSValueConst v) {
    _JSDOM_ESTE_PONER("nodeValue");
    if (n->tipo != DOM_TEXTO && n->tipo != DOM_COMENTARIO && n->tipo != 7) return JS_UNDEFINED;
    return _jsdom_set_textContent(ctx, this_val, v);
}

/* defaultValue: the value attribute (the text of a textarea) */
static JSValue _jsdom_defaultValue(JSContext *ctx, JSValueConst this_val) {
    _JSDOM_ESTE;
    if (n->tipo == DOM_ELEMENTO && !strcmp((const char *)n->nombre, "textarea")) return _jsdom_cadena(ctx, jsdom_texto(n));
    return _jsdom_cadena(ctx, jsdom_atributo(n, (STRPTR)"value"));
}

/* Lo pone lib/documento.dash: si el JavaScript cambió el documento de ese árbol, maquetarlo ya (como hace un navegador
   al pedirle una medida). Se llama cuando se mide un elemento sin caja de la última maqueta: lo que estaba escondido
   y se acaba de enseñar (el diálogo de cookies de YouTube se centraba con su tamaño a 0; tarea 38c5) */
static int (*jsdom_al_pedir_caja)(_Dash_Nodo *doc, _Dash_Nodo *n) = 0;
/* (lo mismo para getComputedStyle: solo hace algo con documento_exacto; WPT tanda 9) */
/* Las de lib/documento.dash que usa el DOM, si el programa la trae (las pone _documento_enganchar): el enlazador del
   Amiga no tiene referencias weak */
static LONG (*_doc_desborde)(_Dash_Nodo *, _Dash_Nodo *, LONG);
static _Dash_Nodo *(*_doc_en_punto)(_Dash_Nodo *, LONG, LONG, LONG);
static int (*jsdom_al_pedir_estilo)(_Dash_Nodo *doc, _Dash_Nodo *n) = 0;
/* (devuelve el documento de su maqueta: el de la p�gina o el del <iframe> en que est�) */
static _Dash_Nodo *_jsdom_caja_al_dia(JSContext *ctx, _Dash_Nodo *n) {
    _JsDom *d = _jsdom_de(ctx);
    _Dash_Nodo *doc = d ? d->doc : NULL;
    if (doc && n) {
        doc = jsdom_doc_de_caja(n, doc);
        if (jsdom_al_pedir_caja) jsdom_al_pedir_caja(doc, n);
    }
    return doc;
}

/* offsetWidth/offsetHeight...: its box in the last layout (tarea 37b); before the first one, 0 if not shown
   (display: none here or above, or out of the document) and otherwise a nominal size (magic 0: width, 1: height) */
static JSValue _jsdom_tamano(JSContext *ctx, JSValueConst this_val, int magic) {
    _Dash_Nodo *doc;
    _JSDOM_ESTE;
    doc = _jsdom_caja_al_dia(ctx, n);
    if (n->tipo != DOM_ELEMENTO) return JS_NewInt32(ctx, 0);
    if (jsdom_caja_valida(n, doc)) return JS_NewInt32(ctx, jsdom_caja_libre(n, magic ? 3 : 2));
    if (doc->caja_pase || !jsdom_visible(n)) return JS_NewInt32(ctx, 0);
    return JS_NewInt32(ctx, magic ? 16 : 100);
}

/* __dashweb_modulo(código, nombre): un <script type="module"> que mete el JavaScript, ejecutado como módulo (con sus
   import); lanza su error */
static JSValue _jsdom_modulo(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    size_t largo;
    const char *codigo, *nombre;
    JSValue v;
    if (argc < 2) return JS_UNDEFINED;
    codigo = JS_ToCStringLen(ctx, &largo, argv[0]);
    if (!codigo) return JS_EXCEPTION;
    nombre = JS_ToCString(ctx, argv[1]);
    if (!nombre) { JS_FreeCString(ctx, codigo); return JS_EXCEPTION; }
    v = _js_modulo(ctx, codigo, largo, nombre, 0);
    JS_FreeCString(ctx, codigo);
    JS_FreeCString(ctx, nombre);
    return v;
}

/* __dashweb_definido(nombre): customElements.define de ese nombre, para :defined (jsdom_definido) */
static JSValue _jsdom_definido(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *t;
    if (argc < 1) return JS_UNDEFINED;
    t = _js_texto(ctx, argv[0]);
    if (!t) return JS_EXCEPTION;
    jsdom_definido((STRPTR)t);
    free(t);
    return JS_UNDEFINED;
}

/* __dashweb_caja(node): [x, y, width, height, fixed] of its box in the page (fixed: position: fixed, it goes with the
   window), or null (not laid out, or no layout yet) */
static JSValue _jsdom_caja(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    _Dash_Nodo *doc = _jsdom_caja_al_dia(ctx, n);
    JSValue a;
    if (!n || !jsdom_caja_valida(n, doc)) return JS_NULL;
    a = JS_NewArray(ctx);
    JS_SetPropertyUint32(ctx, a, 0, JS_NewInt32(ctx, jsdom_caja_libre(n, 0)));
    JS_SetPropertyUint32(ctx, a, 1, JS_NewInt32(ctx, jsdom_caja_libre(n, 1)));
    JS_SetPropertyUint32(ctx, a, 2, JS_NewInt32(ctx, jsdom_caja_libre(n, 2)));
    JS_SetPropertyUint32(ctx, a, 3, JS_NewInt32(ctx, jsdom_caja_libre(n, 3)));
    JS_SetPropertyUint32(ctx, a, 4, JS_NewBool(ctx, n->caja_fija));
    {
        /* el sticky más cercano hacia fuera (él incluido): [5..7] = su sitio, su top y lo más abajo que va */
        _Dash_Nodo *p = n;
        LONG pase = doc->caja_pase;
        while (p && p->pg_pase != pase) p = p->padre;
        if (p) {
            JS_SetPropertyUint32(ctx, a, 5, JS_NewInt32(ctx, p->pg_y0));
            JS_SetPropertyUint32(ctx, a, 6, JS_NewInt32(ctx, p->pg_top));
            JS_SetPropertyUint32(ctx, a, 7, JS_NewInt32(ctx, p->pg_fin));
        }
        /* [8]: los que llevan transform, de el hacia fuera (getBoundingClientRect les aplica la matriz) */
        p = jsdom_girado(n);
        if (p) {
            JSValue g = JS_NewArray(ctx);
            uint32_t i = 0;
            while (p) {
                JS_SetPropertyUint32(ctx, g, i++, _jsdom_objeto(ctx, p));
                p = p->padre ? jsdom_girado(p->padre) : NULL;
            }
            JS_SetPropertyUint32(ctx, a, 8, g);
        }
    }
    return a;
}

/* __dashweb_desborde(node, 0 or 1): the right or bottom end of what is inside (scrollWidth, scrollHeight); 2 to 5: its
   top, right, bottom or left border */
static JSValue _jsdom_desborde(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    _Dash_Nodo *doc = _jsdom_caja_al_dia(ctx, n);
    int32_t lado = 0;
    if (!n || argc < 2 || JS_ToInt32(ctx, &lado, argv[1]) || !_doc_desborde || !jsdom_caja_valida(n, doc)) return JS_NULL;
    return JS_NewInt32(ctx, _doc_desborde(doc, n, lado));
}

/* __dashweb_vista(): [width, height, scroll y, page height] (jsdom_vista) */
/* __dashweb_pedir(id, method, url, headers "k: v\n...", body): a request of XMLHttpRequest/fetch (jsdom_pedir) */
/* __dashweb_esperar(id): XMLHttpRequest síncrono; la petición id acaba (y se entrega) antes de volver */
static JSValue _jsdom_esperar(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsDom *d = _jsdom_de(ctx);
    int32_t id = 0;
    if (!d || argc < 1 || JS_ToInt32(ctx, &id, argv[0])) return JS_UNDEFINED;
    jsdom_esperar_peticion(d->motor, id);
    return JS_UNDEFINED;
}

/* __dashweb_dda(obj): el objeto se porta como document.all en los navegadores ([[IsHTMLDDA]], anexo B de ECMAScript):
   typeof da "undefined", es falso y == null, pero no === undefined (polymer-resin de YouTube lo distingue así) */
static JSValue _jsdom_dda(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    if (argc >= 1 && JS_IsObject(argv[0])) JS_SetIsHTMLDDA(ctx, argv[0]);
    return JS_UNDEFINED;
}

/* __dashweb_cancelar(id): abort() de XMLHttpRequest; la petición id se corta y deja su conexión libre */
static JSValue _jsdom_cancelar(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsDom *d = _jsdom_de(ctx);
    int32_t id = 0;
    if (!d || argc < 1 || JS_ToInt32(ctx, &id, argv[0])) return JS_UNDEFINED;
    jsdom_cancelar_peticion(d->motor, id);
    return JS_UNDEFINED;
}

static JSValue _jsdom_pedir(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsDom *d = _jsdom_de(ctx);
    int32_t id = 0;
    char *metodo, *url, *cab, *cuerpo;
    if (!d || argc < 5 || JS_ToInt32(ctx, &id, argv[0])) return JS_UNDEFINED;
    metodo = _jsdom_arg(ctx, argc, argv, 1);
    url = _jsdom_arg(ctx, argc, argv, 2);
    cab = _jsdom_arg(ctx, argc, argv, 3);
    cuerpo = _jsdom_arg(ctx, argc, argv, 4);
    if (metodo && url && cab && cuerpo)
        jsdom_pedir(d->motor, id, (STRPTR)metodo, (STRPTR)url, (STRPTR)cab, (STRPTR)cuerpo);
    if (metodo) _jsdom_soltar(metodo);
    if (url) _jsdom_soltar(url);
    if (cab) _jsdom_soltar(cab);
    if (cuerpo) _jsdom_soltar(cuerpo);
    return JS_UNDEFINED;
}

/* WebSocket (tarea 76b): __dashweb_ws_abrir(id, url, protocolos, clave), __dashweb_ws_enviar(id, bytes) y
   __dashweb_ws_cerrar(id); la conexión es de lib/jsdom.dash (jsdom_ws_*), los marcos del preludio */
static JSValue _jsdom_ws_abrir(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsDom *d = _jsdom_de(ctx);
    int32_t id = 0;
    char *url, *prot, *clave, *modo;
    if (!d || argc < 4 || JS_ToInt32(ctx, &id, argv[0])) return JS_UNDEFINED;
    url = _jsdom_arg(ctx, argc, argv, 1);
    prot = _jsdom_arg(ctx, argc, argv, 2);
    clave = _jsdom_arg(ctx, argc, argv, 3);
    modo = argc > 4 ? _jsdom_arg(ctx, argc, argv, 4) : NULL;
    if (url && prot && clave) jsdom_ws_abrir(d->motor, id, (STRPTR)url, (STRPTR)prot, (STRPTR)clave, (STRPTR)(modo ? modo : "ws"));
    if (modo) _jsdom_soltar(modo);
    if (url) _jsdom_soltar(url);
    if (prot) _jsdom_soltar(prot);
    if (clave) _jsdom_soltar(clave);
    return JS_UNDEFINED;
}
static JSValue _jsdom_ws_enviar(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsDom *d = _jsdom_de(ctx);
    int32_t id = 0;
    size_t off = 0, len = 0, por = 0, tam = 0;
    uint8_t *b;
    JSValue ab;
    if (!d || argc < 2 || JS_ToInt32(ctx, &id, argv[0])) return JS_UNDEFINED;
    ab = JS_GetTypedArrayBuffer(ctx, argv[1], &off, &len, &por);
    if (JS_IsException(ab)) return ab;
    b = JS_GetArrayBuffer(ctx, &tam, ab);
    if (b && off + len <= tam && len > 0) {
#ifdef __amigaos__
        jsdom_ws_enviar(d->motor, id, (LONG)(b + off), (LONG)len);
#else
        /* (en 64 bits la memoria de QuickJS no cabe en un Int: una copia en la baja; sin ella, el primer send() de un
           WebSocket cerraba el programa) */
        uint8_t *c = (uint8_t *)_BAJO_CALLOC(len);
        if (c) {
            memcpy(c, b + off, len);
            jsdom_ws_enviar(d->motor, id, (LONG)(size_t)c, (LONG)len);
            _BAJO_FREE(c);
        }
#endif
    }
    JS_FreeValue(ctx, ab);
    return JS_UNDEFINED;
}
static JSValue _jsdom_ws_cerrar(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsDom *d = _jsdom_de(ctx);
    int32_t id = 0;
    if (!d || argc < 1 || JS_ToInt32(ctx, &id, argv[0])) return JS_UNDEFINED;
    jsdom_ws_cerrar(d->motor, id);
    return JS_UNDEFINED;
}

/* TextEncoder and TextDecoder for UTF-8: the versions in the prelude go letter by letter in JavaScript, and Next.js passes
   the data of the whole page through both (dash.freemem.space on the Amiga: 2 s for each 80 KB). */
/* __dashweb_utf8(string): an ArrayBuffer with its UTF-8; a lone surrogate is U+FFFD (three bytes too) */
static JSValue _jsdom_utf8(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    size_t n = 0, i, tam = 0;
    const char *s;
    uint8_t *b;
    JSValue ab;
    if (argc < 1) return JS_UNDEFINED;
    s = JS_ToCStringLen(ctx, &n, argv[0]);
    if (!s) return JS_EXCEPTION;
    ab = JS_NewArrayBufferCopy(ctx, (const uint8_t *)s, n);
    JS_FreeCString(ctx, s);
    if (JS_IsException(ab)) return ab;
    b = JS_GetArrayBuffer(ctx, &tam, ab);
    if (b)
        for (i = 0; i + 2 < tam; i++)
            if (b[i] == 0xED && b[i + 1] >= 0xA0) { b[i] = 0xEF; b[i + 1] = 0xBF; b[i + 2] = 0xBD; i += 2; }
    return ab;
}
/* __dashweb_de_utf8(Uint8Array, from): the string, or undefined if something in it is not whole, valid UTF-8 (then the
   prelude's version says where, or keeps what is left for the next piece) */
static JSValue _jsdom_de_utf8(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    size_t off = 0, len = 0, por = 0, tam = 0, i, k, j;
    int32_t desde = 0;
    uint8_t *b, c;
    JSValue ab, r = JS_UNDEFINED;
    if (argc < 2 || JS_ToInt32(ctx, &desde, argv[1]) || desde < 0) return JS_UNDEFINED;
    ab = JS_GetTypedArrayBuffer(ctx, argv[0], &off, &len, &por);
    if (JS_IsException(ab)) return ab;
    b = JS_GetArrayBuffer(ctx, &tam, ab);
    if (b && off + len <= tam && (size_t)desde <= len) {
        b += off;
        for (i = desde; i < len; i += k + 1) {
            c = b[i];
            k = 0;
            if (c < 0x80) continue;
            k = c >= 0xC2 && c < 0xE0 ? 1 : c >= 0xE0 && c < 0xF0 ? 2 : c >= 0xF0 && c < 0xF5 ? 3 : 0;
            if (!k || i + k >= len) break;
            if (b[i + 1] < (c == 0xE0 ? 0xA0 : c == 0xF0 ? 0x90 : 0x80) || b[i + 1] > (c == 0xED ? 0x9F : c == 0xF4 ? 0x8F : 0xBF)) break;
            for (j = 2; j <= k && b[i + j] >= 0x80 && b[i + j] <= 0xBF; j++);
            if (j <= k) break;
        }
        if (i >= len) r = JS_NewStringLen(ctx, (const char *)b + desde, len - desde);
    }
    JS_FreeValue(ctx, ab);
    return r;
}

static JSValue _jsdom_vista(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsDom *d = _jsdom_de(ctx);
    JSValue a = JS_NewArray(ctx);
    int i;
    for (i = 0; i < 4; i++) JS_SetPropertyUint32(ctx, a, i, JS_NewInt32(ctx, d ? d->vista[i] : 0));
    return a;
}

/* attributes: [{name, value}] (a copy: changing it does not change the element) */
static JSValue _jsdom_attributes(JSContext *ctx, JSValueConst this_val) {
    JSValue a;
    LONG i, k;
    _JSDOM_ESTE;
    a = JS_NewArray(ctx);
    k = n->atributos ? DashArray_length(n->atributos) : 0;
    for (i = 0; i < k; i++) {
        _Dash_Atributo *at = (_Dash_Atributo *)DashArray_get(n->atributos, i);
        JSValue o = JS_NewObject(ctx);
        JS_SetPropertyStr(ctx, o, "name", _jsdom_cadena(ctx, at->nombre));
        JS_SetPropertyStr(ctx, o, "nodeName", _jsdom_cadena(ctx, at->nombre));
        JS_SetPropertyStr(ctx, o, "value", _jsdom_atributo_js(ctx, n, (const char *)at->nombre));
        JS_SetPropertyStr(ctx, o, "nodeValue", _jsdom_atributo_js(ctx, n, (const char *)at->nombre));
        JS_SetPropertyStr(ctx, o, "specified", JS_TRUE);
        JS_SetPropertyUint32(ctx, a, i, o);
    }
    return a;
}

/* __dashweb_media("(max-width: 600px)"): matchMedia, como lib/css.dash los @media */
static JSValue _jsdom_media(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *q = _jsdom_arg(ctx, argc, argv, 0);
    BOOL r;
    if (!q) return JS_EXCEPTION;
    r = css_media_vale((STRPTR)q);
    _jsdom_soltar(q);
    return JS_NewBool(ctx, r);
}

static JSValue _jsdom_localName(JSContext *ctx, JSValueConst this_val) {
    _JSDOM_ESTE;
    if (n->tipo != DOM_ELEMENTO) return JS_NULL;
    return _jsdom_cadena(ctx, n->nombre);
}

static const JSCFunctionListEntry _jsdom_metodos[] = {
    JS_CGETSET_MAGIC_DEF("nextSibling", _jsdom_hermano, NULL, 0),
    JS_CGETSET_MAGIC_DEF("previousSibling", _jsdom_hermano, NULL, 1),
    JS_CGETSET_MAGIC_DEF("nextElementSibling", _jsdom_hermano, NULL, 2),
    JS_CGETSET_MAGIC_DEF("previousElementSibling", _jsdom_hermano, NULL, 3),
    JS_CFUNC_DEF("insertBefore", 2, _jsdom_insertBefore),
    JS_CFUNC_DEF("replaceChild", 2, _jsdom_replaceChild),
    JS_CFUNC_DEF("cloneNode", 1, _jsdom_cloneNode),
    JS_CFUNC_DEF("contains", 1, _jsdom_contains),
    JS_CFUNC_DEF("compareDocumentPosition", 1, _jsdom_compareDocumentPosition),
    JS_CFUNC_DEF("matches", 1, _jsdom_matches),
    JS_CFUNC_DEF("webkitMatchesSelector", 1, _jsdom_matches),
    JS_CFUNC_DEF("getElementsByClassName", 1, _jsdom_getElementsByClassName),
    JS_CGETSET_DEF("ownerDocument", _jsdom_ownerDocument, NULL),
    JS_CGETSET_DEF("outerHTML", _jsdom_outerHTML, NULL),
    JS_CGETSET_DEF("nodeValue", _jsdom_nodeValue, _jsdom_set_nodeValue),
    JS_CGETSET_DEF("data", _jsdom_nodeValue, _jsdom_set_nodeValue),
    JS_CGETSET_DEF("defaultValue", _jsdom_defaultValue, NULL),
    JS_CGETSET_MAGIC_DEF("offsetWidth", _jsdom_tamano, NULL, 0),
    JS_CGETSET_MAGIC_DEF("offsetHeight", _jsdom_tamano, NULL, 1),
    JS_CGETSET_MAGIC_DEF("clientWidth", _jsdom_tamano, NULL, 0),
    JS_CGETSET_MAGIC_DEF("clientHeight", _jsdom_tamano, NULL, 1),
    JS_CGETSET_DEF("localName", _jsdom_localName, NULL),
    JS_CGETSET_DEF("attributes", _jsdom_attributes, NULL),
    JS_CGETSET_DEF("tagName", _jsdom_tagName, NULL),
    JS_CGETSET_DEF("nodeName", _jsdom_tagName, NULL),
    JS_CGETSET_DEF("nodeType", _jsdom_nodeType, NULL),
    JS_CGETSET_DEF("textContent", _jsdom_textContent, _jsdom_set_textContent),
    JS_CGETSET_DEF("innerHTML", _jsdom_innerHTML, _jsdom_set_innerHTML),
    JS_CGETSET_MAGIC_DEF("id", _jsdom_atr, _jsdom_set_atr, 0),
    JS_CGETSET_MAGIC_DEF("className", _jsdom_atr, _jsdom_set_atr, 1),
    JS_CGETSET_DEF("parentNode", _jsdom_parentNode, NULL),
    JS_CGETSET_DEF("value", _jsdom_value, _jsdom_set_value),
    JS_CGETSET_DEF("checked", _jsdom_checked, _jsdom_set_checked),
    JS_CGETSET_DEF("parentElement", _jsdom_parentNode, NULL),
    JS_CGETSET_MAGIC_DEF("children", _jsdom_hijos, NULL, 0),
    JS_CGETSET_MAGIC_DEF("childNodes", _jsdom_hijos, NULL, 1),
    JS_CGETSET_MAGIC_DEF("firstChild", _jsdom_extremo, NULL, 0),
    JS_CGETSET_MAGIC_DEF("lastChild", _jsdom_extremo, NULL, 1),
    JS_CFUNC_DEF("getAttribute", 1, _jsdom_getAttribute),
    JS_CFUNC_DEF("hasAttribute", 1, _jsdom_hasAttribute),
    JS_CFUNC_DEF("setAttribute", 2, _jsdom_setAttribute),
    JS_CFUNC_DEF("removeAttribute", 1, _jsdom_removeAttribute),
    JS_CFUNC_DEF("appendChild", 1, _jsdom_appendChild),
    JS_CFUNC_DEF("removeChild", 1, _jsdom_removeChild),
    JS_CFUNC_MAGIC_DEF("querySelector", 1, _jsdom_selector, 0),
    JS_CFUNC_MAGIC_DEF("querySelectorAll", 1, _jsdom_selector, 1),
    JS_CFUNC_MAGIC_DEF("getElementsByTagName", 1, _jsdom_selector, 2),
};

/* document.* (besides what every node has) */
static JSValue _jsdom_getElementById(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *id = _jsdom_arg(ctx, argc, argv, 0);
    JSValue v;
    if (!id) return JS_EXCEPTION;
    v = _jsdom_objeto(ctx, jsdom_por_id(_jsdom_de(ctx)->doc, (STRPTR)id));
    _jsdom_soltar(id);
    return v;
}

/* magic 0: createElement, 1: createTextNode, 2: createComment */
static JSValue _jsdom_crear(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv, int magic) {
    char *u = NULL, *t = magic && argc > 0 ? _js_texto_u(ctx, argv[0], &u) : _jsdom_arg(ctx, argc, argv, 0);
    _Dash_Nodo *n;
    JSValue v;
    if (!t) return JS_EXCEPTION;
    n = magic == 2 ? jsdom_crear_comentario((STRPTR)t) : magic ? jsdom_crear_texto((STRPTR)t) : jsdom_crear((STRPTR)t);
    v = _jsdom_objeto(ctx, n);    /* (antes de pasarlo a Dash: hasta que lo tiene su objeto, nadie lo retiene) */
    if (u) { jsdom_poner_unicode(n, (STRPTR)u); _jsdom_soltar(u); }
    _jsdom_soltar(t);
    return v;
}

static JSValue _jsdom_createDocumentFragment(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    return _jsdom_objeto(ctx, jsdom_crear_fragmento());
}

/* document.implementation.createHTMLDocument(title) */
static JSValue _jsdom_documento_nuevo(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *t = argc > 0 && !JS_IsUndefined(argv[0]) ? _js_texto(ctx, argv[0]) : strdup("");
    JSValue v;
    if (!t) return JS_EXCEPTION;
    v = _jsdom_objeto(ctx, jsdom_documento_nuevo((STRPTR)t));
    _jsdom_soltar(t);
    return v;
}

/* __dashweb_instruccion(destino, datos): document.createProcessingInstruction (tarea 41d) */
static JSValue _jsdom_instruccion(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *a = _jsdom_arg(ctx, argc, argv, 0), *b = _jsdom_arg(ctx, argc, argv, 1);
    JSValue v = JS_EXCEPTION;
    if (a && b) v = _jsdom_objeto(ctx, jsdom_crear_instruccion((STRPTR)a, (STRPTR)b));
    if (a) _jsdom_soltar(a);
    if (b) _jsdom_soltar(b);
    return v;
}

/* __dashweb_tipo_doc(nombre, publicId, systemId): document.implementation.createDocumentType (tarea 41c) */
static JSValue _jsdom_tipo_doc(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *a = _jsdom_arg(ctx, argc, argv, 0), *b = _jsdom_arg(ctx, argc, argv, 1), *c = _jsdom_arg(ctx, argc, argv, 2);
    JSValue v = JS_EXCEPTION;
    if (a && b && c) v = _jsdom_objeto(ctx, jsdom_crear_tipo_doc((STRPTR)a, (STRPTR)b, (STRPTR)c));
    if (a) _jsdom_soltar(a);
    if (b) _jsdom_soltar(b);
    if (c) _jsdom_soltar(c);
    return v;
}

/* __dashweb_documento_html(html): el documento de un <iframe> u <object> con lo que trajo (tarea 41c) */
static JSValue _jsdom_documento_html(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *u = NULL, *t = argc > 0 && !JS_IsUndefined(argv[0]) ? _js_texto_u(ctx, argv[0], &u) : strdup("");
    JSValue v;
    if (!t) return JS_EXCEPTION;
    /* (con algo que no cabe en Latin-1, desde el UTF-8: sus textos lo guardan como llegó) */
    v = _jsdom_objeto(ctx, u ? jsdom_documento_html_utf8((STRPTR)u) : jsdom_documento_html((STRPTR)t));
    if (u) _jsdom_soltar(u);
    _jsdom_soltar(t);
    return v;
}

/* __dashweb_marco(el, doc, base): el documento de un <iframe> que se pinta */
static JSValue _jsdom_marco(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *el = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL, *doc = argc > 1 ? _jsdom_nodo(ctx, argv[1]) : NULL;
    char *p;
    if (!el || !doc) return JS_UNDEFINED;
    p = _jsdom_arg(ctx, argc, argv, 2);
    if (!p) return JS_EXCEPTION;
    jsdom_marco(el, doc, (STRPTR)p);
    _jsdom_tocado(ctx, el);     /* (si no, un marco quieto no se pintaba hasta que cambiara otra cosa) */
    _jsdom_soltar(p);
    return JS_UNDEFINED;
}

/* __dashweb_calculado(el, "color"): lo calculado por lib/estilo.dash (getComputedStyle) */
static JSValue _jsdom_calculado(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    char *p;
    JSValue v;
    if (!n) return JS_NewString(ctx, "");
    p = _jsdom_arg(ctx, argc, argv, 1);
    if (!p) return JS_EXCEPTION;
    if (jsdom_al_pedir_estilo) {
        _JsDom *d = _jsdom_de(ctx);
        if (d && d->doc) jsdom_al_pedir_estilo(jsdom_doc_de_caja(n, d->doc), n);
    }
    {
        int32_t ps = 0;
        if (argc > 2) JS_ToInt32(ctx, &ps, argv[2]);
        v = _jsdom_cadena(ctx, ps ? jsdom_estilo_pseudo(n, (STRPTR)p, ps) : jsdom_estilo_calculado(n, (STRPTR)p));
    }
    _jsdom_soltar(p);
    return v;
}

/* __dashweb_color(text): alpha * 2^24 + 0xRRGGBB, or -1; a String with its space and components if it is not an rgb() */
static JSValue _jsdom_color(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *a = _jsdom_arg(ctx, argc, argv, 0);
    LONG c;
    double r = -1;
    if (!a) return JS_EXCEPTION;
    c = jsdom_color_css((STRPTR)a);
    if (c >= 0) {
        STRPTR t = jsdom_color_texto((STRPTR)a);
        if (t && ((const char *)t)[0]) {
            _jsdom_soltar(a);
            return _jsdom_cadena(ctx, t);
        }
    }
    if (c >= 0) r = (double)jsdom_alfa_css((STRPTR)a) * 16777216.0 + (double)c;
    _jsdom_soltar(a);
    return JS_NewFloat64(ctx, r);
}

/* __dashweb_en_punto(x, y): the element drawn on top at that point of the window */
static JSValue _jsdom_en_punto(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsDom *d = _jsdom_de(ctx);
    int32_t x = 0, y = 0;
    if (!d || !d->doc || !_doc_en_punto || argc < 2 || JS_ToInt32(ctx, &x, argv[0]) || JS_ToInt32(ctx, &y, argv[1])) return JS_NULL;
    _jsdom_caja_al_dia(ctx, d->doc);
    return _jsdom_objeto(ctx, _doc_en_punto(d->doc, x, y, d->vista[2]));
}

static JSValue _jsdom_selector_vale(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *a = _jsdom_arg(ctx, argc, argv, 0);
    BOOL r;
    if (!a) return JS_EXCEPTION;
    r = jsdom_selector_valido((STRPTR)a);
    _jsdom_soltar(a);
    return JS_NewBool(ctx, r);
}

/* __dashweb_foco(new or null, old or null, visible): :focus, :focus-within and :focus-visible */
static JSValue _jsdom_foco(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    jsdom_foco(argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL, argc > 1 ? _jsdom_nodo(ctx, argv[1]) : NULL,
               argc > 2 && JS_ToBool(ctx, argv[2]));
    _jsdom_tocado(ctx, NULL);
    return JS_UNDEFINED;
}

/* __dashweb_alta(el[, layer]): the top layer (0 none, 1 modal dialog, 2 popover) */
static JSValue _jsdom_alta(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    int32_t que = -1;
    if (!n) return JS_NewInt32(ctx, 0);
    if (argc > 1 && JS_ToInt32(ctx, &que, argv[1])) return JS_EXCEPTION;
    que = (int32_t)jsdom_alta(n, (LONG)que);
    if (argc > 1) _jsdom_tocado(ctx, NULL);
    return JS_NewInt32(ctx, que);
}

/* __dashweb_marco_desde(el[, y]): how far a painted frame is scrolled; with y, scrolls it */
static JSValue _jsdom_marco_desde(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    int32_t y = -1;
    if (!n) return JS_NewInt32(ctx, 0);
    if (argc > 1 && JS_ToInt32(ctx, &y, argv[1])) return JS_EXCEPTION;
    return JS_NewInt32(ctx, (int32_t)jsdom_marco_desde(n, (LONG)y));
}

/* __dashweb_soporta(condition): CSS.supports; __dashweb_css_vale(property, value) */
static JSValue _jsdom_soporta(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv, int magic) {
    char *a = _jsdom_arg(ctx, argc, argv, 0), *b = NULL;
    BOOL r;
    if (!a) return JS_EXCEPTION;
    if (magic) {
        b = _jsdom_arg(ctx, argc, argv, 1);
        if (!b) { _jsdom_soltar(a); return JS_EXCEPTION; }
        r = jsdom_valor_css_vale((STRPTR)a, (STRPTR)b);
        _jsdom_soltar(b);
    } else r = jsdom_soporta((STRPTR)a);
    _jsdom_soltar(a);
    return JS_NewBool(ctx, r);
}

/* magic 0: body, 1: documentElement, 2: head (of this document: also those of createHTMLDocument),
   3: currentScript (the <script> running now, or null) */
static JSValue _jsdom_parte(JSContext *ctx, JSValueConst this_val, int magic) {
    _Dash_Nodo *doc = _jsdom_nodo(ctx, this_val);
    if (!doc) doc = _jsdom_de(ctx)->doc;
    if (magic == 3) return _jsdom_objeto(ctx, jsdom_script_en_curso());
    return _jsdom_objeto(ctx, magic == 2 ? jsdom_cabeza(doc) : magic ? jsdom_raiz(doc) : jsdom_cuerpo(doc));
}

static JSValue _jsdom_title(JSContext *ctx, JSValueConst this_val) {
    return _jsdom_cadena(ctx, jsdom_titulo(_jsdom_de(ctx)->doc));
}

/* __dashweb_galletas(href) and __dashweb_galleta(href, "a=1; path=/"): document.cookie */
static JSValue _jsdom_galletas(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *u = _jsdom_arg(ctx, argc, argv, 0);
    JSValue v;
    if (!u) return JS_EXCEPTION;
    v = _jsdom_cadena(ctx, jsdom_galletas(_jsdom_de(ctx) ? _jsdom_de(ctx)->motor : -1, (STRPTR)u));
    _jsdom_soltar(u);
    return v;
}

static JSValue _jsdom_galleta(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *u = _jsdom_arg(ctx, argc, argv, 0), *t = _jsdom_arg(ctx, argc, argv, 1);
    if (u && t && _jsdom_de(ctx)) jsdom_galleta(_jsdom_de(ctx)->motor, (STRPTR)u, (STRPTR)t);
    _jsdom_soltar(u);
    _jsdom_soltar(t);
    return JS_UNDEFINED;
}

/* __dashweb_almacen(origen) y __dashweb_almacen_poner(origen, cambios, todo): localStorage que dura (lib/almacen.dash).
   Las cookies y el almacén van con el motor: Dash solo da los del origen de su página (aviso de seguridad del 31/10/2026) */
static JSValue _jsdom_almacen(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *o = _jsdom_arg(ctx, argc, argv, 0);
    JSValue v;
    if (!o) return JS_EXCEPTION;
    v = _jsdom_cadena(ctx, jsdom_almacen(_jsdom_de(ctx) ? _jsdom_de(ctx)->motor : -1, (STRPTR)o));
    _jsdom_soltar(o);
    return v;
}

static JSValue _jsdom_almacen_poner(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *o = _jsdom_arg(ctx, argc, argv, 0), *t = _jsdom_arg(ctx, argc, argv, 1);
    if (o && t && _jsdom_de(ctx)) jsdom_almacen_poner(_jsdom_de(ctx)->motor, (STRPTR)o, (STRPTR)t, argc > 2 && JS_ToBool(ctx, argv[2]));
    _jsdom_soltar(o);
    _jsdom_soltar(t);
    return JS_UNDEFINED;
}

/* __dashweb_navegar(url, sustituir): location.assign/replace/href = (jsdom_navegar) */
/* __dashweb_es_nodo(o): ¿un nodo de verdad (o solo algo que hereda de su prototipo, como el de una clase)? */
static JSValue _jsdom_es_nodo(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    return JS_NewBool(ctx, argc > 0 && _jsdom_opaco(argv[0]) != NULL);
}

static JSValue _jsdom_navegar(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *u = _jsdom_arg(ctx, argc, argv, 0);
    if (u) jsdom_navegar(_jsdom_de(ctx)->doc, (STRPTR)u, argc > 1 && JS_ToBool(ctx, argv[1]));
    _jsdom_soltar(u);
    return JS_UNDEFINED;
}

/* __dashweb_historia(texto): history.pushState/replaceState/go de la página ("push U", "replace U", "go N",
   "fuera N"; jsdom_historia, que Tachyon lee en el siguiente tic; tarea 64d) */
static JSValue _jsdom_historia(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *t = _jsdom_arg(ctx, argc, argv, 0);
    if (t) jsdom_historia(_jsdom_de(ctx)->doc, (STRPTR)t);
    _jsdom_soltar(t);
    return JS_UNDEFINED;
}

/* __dashweb_version(): dom_version de lib/dom.dash (sube con cada cambio de un árbol): lo que el preludio guarda
   mientras no cambie el DOM (document.baseURI; tarea 41d) */
static JSValue _jsdom_version(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    return JS_NewInt32(ctx, dom_version_actual());
}

/* __dashweb_img_suelta(img): una <img> fuera del documento con src (new Image()); lib/documento.dash la carga y le
   da load o error (jsdom_img_suelta; tarea 76b) */
static JSValue _jsdom_img_suelta_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsDom *d = _jsdom_de(ctx);
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    if (d && d->doc && n) jsdom_img_suelta(d->doc, n);
    return JS_UNDEFINED;
}

/* __dashweb_sombra(anfitrión, raíz): attachShadow() cuelga la raíz de sombra (un fragmento) de su anfitrión, que la
   pinta en lugar de sus hijos (jsdom_sombra; tarea 81a) */
static JSValue _jsdom_sombra_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *a = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    _Dash_Nodo *r = argc > 1 ? _jsdom_nodo(ctx, argv[1]) : NULL;
    if (a && r) jsdom_sombra(a, r);
    return JS_UNDEFINED;
}

/* milliseconds since the program started (Dash's time_ms) */
static JSValue _jsdom_reloj(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    return JS_NewInt32(ctx, _dash_time_ms());
}

/* __dashweb_traza(texto): a line in Tachyon's trace (lib/jsdom.dash jsdom_traza), if it is on */
static JSValue _jsdom_traza_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *t = _jsdom_arg(ctx, argc, argv, 0);
    if (t) { jsdom_traza((STRPTR)t); free(t); }
    return JS_UNDEFINED;
}

/* Calls the global function name with the arguments; the result, or undefined after
   writing the exception in one line */
static JSValue _jsdom_llamar(JSContext *ctx, const char *name, int argc, JSValueConst *argv) {
    JSValue global = JS_GetGlobalObject(ctx), f = JS_GetPropertyStr(ctx, global, name), r;
    _js_empieza();
    r = JS_Call(ctx, f, global, argc, argv);
    JS_FreeValue(ctx, f);
    JS_FreeValue(ctx, global);
    _js_trabajos(JS_GetRuntime(ctx));
    if (JS_IsException(r)) {
        char *e = _js_excepcion(ctx), *p;
        for (p = e; p && *p; p++) if (*p == '\n') *p = ' ';
        _js_poner("JS: ");
        _js_poner(e ? e : "error");
        _js_poner("\n");
        free(e);
        return JS_UNDEFINED;
    }
    return r;
}

static const JSCFunctionListEntry _jsdom_documento[] = {
    JS_CFUNC_DEF("getElementById", 1, _jsdom_getElementById),
    JS_CFUNC_MAGIC_DEF("createElement", 1, _jsdom_crear, 0),
    JS_CFUNC_MAGIC_DEF("createTextNode", 1, _jsdom_crear, 1),
    JS_CFUNC_MAGIC_DEF("createComment", 1, _jsdom_crear, 2),
    JS_CFUNC_DEF("createDocumentFragment", 0, _jsdom_createDocumentFragment),
    JS_CGETSET_MAGIC_DEF("body", _jsdom_parte, NULL, 0),
    JS_CGETSET_MAGIC_DEF("documentElement", _jsdom_parte, NULL, 1),
    JS_CGETSET_MAGIC_DEF("head", _jsdom_parte, NULL, 2),
    JS_CGETSET_MAGIC_DEF("currentScript", _jsdom_parte, NULL, 3),
    JS_CGETSET_DEF("title", _jsdom_title, NULL),
};
static JSClassID _lz_clase;

static void _lz_finalizar(JSRuntime *rt, JSValue v) {
    _lz_liberar((_Lienzo *)JS_GetOpaque(v, _lz_clase));
}

#define _LZ_ESTE _Lienzo *l = (_Lienzo *)JS_GetOpaque(this_val, _lz_clase); \
    if (!l) return JS_ThrowTypeError(ctx, "not a CanvasRenderingContext2D")

static double _lz_num(JSContext *ctx, int argc, JSValueConst *argv, int i) {
    double d = 0;
    if (i < argc) JS_ToFloat64(ctx, &d, argv[i]);
    return d != d ? 0 : d;     /* (NaN: 0) */
}
#define _LZ_A(i) _lz_num(ctx, argc, argv, i)

static JSValue _lz_fillRect(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_fill_rect(l, _LZ_A(0), _LZ_A(1), _LZ_A(2), _LZ_A(3)); return JS_UNDEFINED;
}
static JSValue _lz_clearRect(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_clear_rect(l, _LZ_A(0), _LZ_A(1), _LZ_A(2), _LZ_A(3)); return JS_UNDEFINED;
}
static JSValue _lz_strokeRect(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    double x = _LZ_A(0), y = _LZ_A(1), w = _LZ_A(2), h = _LZ_A(3);
    LONG n;
    _LZ_ESTE;
    n = l->n;
    l->n = 0;
    _lz_move(l, x, y); _lz_line(l, x + w, y); _lz_line(l, x + w, y + h); _lz_line(l, x, y + h); _lz_close(l);
    _lz_stroke(l);
    l->n = 0;
    (void)n;
    return JS_UNDEFINED;
}
static JSValue _lz_beginPath(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_begin(l); return JS_UNDEFINED;
}
static JSValue _lz_moveTo(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_move(l, _LZ_A(0), _LZ_A(1)); return JS_UNDEFINED;
}
static JSValue _lz_lineTo(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_line(l, _LZ_A(0), _LZ_A(1)); return JS_UNDEFINED;
}
static JSValue _lz_closePath(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_close(l); return JS_UNDEFINED;
}
static JSValue _lz_rect_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    double x = _LZ_A(0), y = _LZ_A(1), w = _LZ_A(2), h = _LZ_A(3);
    _LZ_ESTE;
    _lz_move(l, x, y); _lz_line(l, x + w, y); _lz_line(l, x + w, y + h); _lz_line(l, x, y + h); _lz_close(l);
    return JS_UNDEFINED;
}
static JSValue _lz_arc_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE;
    _lz_arc(l, _LZ_A(0), _LZ_A(1), _LZ_A(2), _LZ_A(2), _LZ_A(3), _LZ_A(4), argc > 5 && JS_ToBool(ctx, argv[5]));
    return JS_UNDEFINED;
}
static JSValue _lz_ellipse_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE;
    _lz_arc(l, _LZ_A(0), _LZ_A(1), _LZ_A(2), _LZ_A(3), _LZ_A(5), _LZ_A(6), argc > 7 && JS_ToBool(ctx, argv[7]));
    return JS_UNDEFINED;
}
static JSValue _lz_quadratic(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_bezier(l, _LZ_A(0), _LZ_A(1), _LZ_A(0), _LZ_A(1), _LZ_A(2), _LZ_A(3), 1); return JS_UNDEFINED;
}
static JSValue _lz_bezier_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_bezier(l, _LZ_A(0), _LZ_A(1), _LZ_A(2), _LZ_A(3), _LZ_A(4), _LZ_A(5), 0); return JS_UNDEFINED;
}
static JSValue _lz_arcTo(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_line(l, _LZ_A(0), _LZ_A(1)); return JS_UNDEFINED;
}
static JSValue _lz_stroke_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_stroke(l); return JS_UNDEFINED;
}
static JSValue _lz_fill_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_fill(l); return JS_UNDEFINED;
}
static JSValue _lz_setTransform(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE;
    if (argc >= 6) _lz_set_transform(l, _LZ_A(0), _LZ_A(1), _LZ_A(2), _LZ_A(3), _LZ_A(4), _LZ_A(5));
    else _lz_set_transform(l, 1, 0, 0, 1, 0, 0);
    return JS_UNDEFINED;
}
static JSValue _lz_resetTransform(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_set_transform(l, 1, 0, 0, 1, 0, 0); return JS_UNDEFINED;
}
static JSValue _lz_transform_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_transform(l, _LZ_A(0), _LZ_A(1), _LZ_A(2), _LZ_A(3), _LZ_A(4), _LZ_A(5)); return JS_UNDEFINED;
}
static JSValue _lz_scale(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_transform(l, _LZ_A(0), 0, 0, _LZ_A(1), 0, 0); return JS_UNDEFINED;
}
static JSValue _lz_translate(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_transform(l, 1, 0, 0, 1, _LZ_A(0), _LZ_A(1)); return JS_UNDEFINED;
}
static JSValue _lz_rotate(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    double a = _LZ_A(0), c = cos(a), s = sin(a);
    _LZ_ESTE; _lz_transform(l, c, s, -s, c, 0, 0); return JS_UNDEFINED;
}
static JSValue _lz_save_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_save(l); return JS_UNDEFINED;
}
static JSValue _lz_restore_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_restore(l); return JS_UNDEFINED;
}
/* __tam(ancho, alto): canvas.width/height (el preludio) */
static JSValue _lz_tam_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _LZ_ESTE; _lz_tam(l, (LONG)_LZ_A(0), (LONG)_LZ_A(1)); return JS_UNDEFINED;
}

/* fillStyle y strokeStyle: un texto de color (lo demás, un degradado o un patrón, se queda con el de antes) */
static JSValue _lz_estilo_get(JSContext *ctx, JSValueConst this_val, int magic) {
    char b[32];
    ULONG c;
    _LZ_ESTE;
    c = magic ? l->e.trazo : l->e.relleno;
    if ((c >> 24) == 255) sprintf(b, "#%02lx%02lx%02lx", (c >> 16) & 255, (c >> 8) & 255, c & 255);
    else sprintf(b, "rgba(%ld, %ld, %ld, %ld.%02ld)", (c >> 16) & 255, (c >> 8) & 255, c & 255, (c >> 24) / 255, ((c >> 24) % 255) * 100 / 255);
    return JS_NewString(ctx, b);
}
static JSValue _lz_estilo_set(JSContext *ctx, JSValueConst this_val, JSValueConst v, int magic) {
    const char *t;
    _LZ_ESTE;
    if (!JS_IsString(v)) return JS_UNDEFINED;
    t = JS_ToCString(ctx, v);
    if (!t) return JS_EXCEPTION;
    if (magic) l->e.trazo = _lz_color(l, t, l->e.trazo);
    else l->e.relleno = _lz_color(l, t, l->e.relleno);
    JS_FreeCString(ctx, t);
    return JS_UNDEFINED;
}
/* globalCompositeOperation: uno de _lz_modos (otro texto no lo cambia) */
static JSValue _lz_modo_get(JSContext *ctx, JSValueConst this_val) {
    _LZ_ESTE;
    return JS_NewString(ctx, _lz_modos[l->e.modo]);
}
static JSValue _lz_modo_set(JSContext *ctx, JSValueConst this_val, JSValueConst v) {
    const char *t;
    LONG i;
    _LZ_ESTE;
    if (!JS_IsString(v)) return JS_UNDEFINED;
    t = JS_ToCString(ctx, v);
    if (!t) return JS_EXCEPTION;
    for (i = 0; _lz_modos[i]; i++) if (!strcmp(t, _lz_modos[i])) { l->e.modo = i; break; }
    JS_FreeCString(ctx, t);
    return JS_UNDEFINED;
}
/* __leer(x, y, w, h): los píxeles de getImageData, RGBA sin alfa previo, en un ArrayBuffer (lo de fuera, transparente;
   el color se saca del búfer quitando el de detrás) */
static JSValue _lz_leer(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    LONG x = (LONG)floor(_LZ_A(0)), y = (LONG)floor(_LZ_A(1)), w = (LONG)_LZ_A(2), h = (LONG)_LZ_A(3), i, j, k, bx, by, a, c, f;
    UBYTE *d, *q, *p;
    JSValue r;
    _LZ_ESTE;
    if (w <= 0 || h <= 0 || (double)w * h > 16777216.0) return JS_ThrowRangeError(ctx, "getImageData: bad size");
    d = (UBYTE *)calloc((size_t)w * h, 4);
    if (!d) return JS_ThrowOutOfMemory(ctx);
    if (l->rgb)
        for (j = 0, q = d; j < h; j++)
            for (i = 0; i < w; i++, q += 4) {
                if (x + i < 0 || y + j < 0 || x + i >= l->w || y + j >= l->h) continue;
                bx = (x + i) / l->div; by = (y + j) / l->div;
                a = l->opaco[by * l->bw + bx];
                if (!a) continue;
                p = l->rgb + (by * l->bw + bx) * 3;
                for (k = 0; k < 3; k++) {
                    f = (l->fondo >> (16 - 8 * k)) & 255;
                    c = (p[k] * 255 - f * (255 - a) + a / 2) / a;
                    q[k] = (UBYTE)(c < 0 ? 0 : c > 255 ? 255 : c);
                }
                q[3] = (UBYTE)a;
            }
    r = JS_NewArrayBufferCopy(ctx, d, (size_t)w * h * 4);
    free(d);
    return r;
}
/* __poner(datos, w, h, dx, dy, x0, y0, x1, y1): putImageData; datos, el Uint8ClampedArray; solo el trozo
   [x0, x1) x [y0, y1) de la imagen; sin matriz ni mezcla (los píxeles tal cual, como dice HTML) */
static JSValue _lz_poner(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    /* (los números, en double antes de pasarlos a LONG: la página puede llamar a __poner con lo que quiera. Con w y h
       de hasta 16384 y w*h de hasta 16777216, como _lz_leer, w*h*4 y (j*w+i)*4 caben en 32 bits; si no, en el Amiga,
       con size_t de 32 bits, w=65536 y h=16384 daban 0 y se leía fuera de los datos) */
    double wd = _LZ_A(1), hd = _LZ_A(2), dxd = floor(_LZ_A(3)), dyd = floor(_LZ_A(4));
    double x0d = _LZ_A(5), y0d = _LZ_A(6), x1d = _LZ_A(7), y1d = _LZ_A(8);
    LONG w, h, dx, dy, x0, y0, x1, y1, i, j, k, bx, by, a, f;
    size_t off = 0, len = 0, por = 0, tam = 0;
    UBYTE *d, *q, *p;
    JSValue ab;
    _LZ_ESTE;
    if (!(wd >= 1 && wd <= 16384 && hd >= 1 && hd <= 16384) || wd * hd > 16777216.0) return JS_UNDEFINED;
    if (!(dxd >= -16777216.0 && dxd <= 16777216.0 && dyd >= -16777216.0 && dyd <= 16777216.0)) return JS_UNDEFINED;
    w = (LONG)wd; h = (LONG)hd; dx = (LONG)dxd; dy = (LONG)dyd;
    /* (el trozo, recortado a la imagen antes de pasarlo a LONG) */
    x0 = x0d < 0 ? 0 : x0d > w ? w : (LONG)x0d;
    y0 = y0d < 0 ? 0 : y0d > h ? h : (LONG)y0d;
    x1 = x1d < 0 ? 0 : x1d > w ? w : (LONG)x1d;
    y1 = y1d < 0 ? 0 : y1d > h ? h : (LONG)y1d;
    if (argc < 1 || !l->rgb) return JS_UNDEFINED;
    ab = JS_GetTypedArrayBuffer(ctx, argv[0], &off, &len, &por);
    if (JS_IsException(ab)) return ab;
    d = JS_GetArrayBuffer(ctx, &tam, ab);
    JS_FreeValue(ctx, ab);
    if (!d || (double)len < wd * hd * 4 || off + len > tam) return JS_UNDEFINED;
    d += off;
    for (j = y0; j < y1; j++)
        for (i = x0; i < x1; i++) {
            if (dx + i < 0 || dy + j < 0 || dx + i >= l->w || dy + j >= l->h) continue;
            q = d + (j * w + i) * 4;
            bx = (dx + i) / l->div; by = (dy + j) / l->div;
            p = l->rgb + (by * l->bw + bx) * 3;
            a = q[3];
            for (k = 0; k < 3; k++) {
                f = (l->fondo >> (16 - 8 * k)) & 255;
                p[k] = (UBYTE)((q[k] * a + f * (255 - a) + 127) / 255);
            }
            l->opaco[by * l->bw + bx] = (UBYTE)a;
        }
    if (x0 < x1 && y0 < y1)
        _lz_marcar(l, (dx + x0) / l->div, (dy + y0) / l->div, (dx + x1 - 1) / l->div, (dy + y1 - 1) / l->div);
    return JS_UNDEFINED;
}
/* lineWidth (0), globalAlpha (1), y el tamaño del lienzo, __w (2) y __h (3), solo de leer */
static JSValue _lz_num_get(JSContext *ctx, JSValueConst this_val, int magic) {
    _LZ_ESTE;
    if (magic == 0) return JS_NewFloat64(ctx, l->e.grosor);
    if (magic == 1) return JS_NewFloat64(ctx, l->e.alfa / 255.0);
    return JS_NewInt32(ctx, magic == 2 ? l->w : l->h);
}
static JSValue _lz_num_set(JSContext *ctx, JSValueConst this_val, JSValueConst v, int magic) {
    double d = 0;
    _LZ_ESTE;
    if (JS_ToFloat64(ctx, &d, v) || d != d) return JS_UNDEFINED;
    if (magic == 0 && d > 0) l->e.grosor = d;
    if (magic == 1 && d >= 0 && d <= 1) l->e.alfa = (LONG)(d * 255 + 0.5);
    return JS_UNDEFINED;
}

static const JSCFunctionListEntry _lz_metodos[] = {
    JS_CFUNC_DEF("fillRect", 4, _lz_fillRect),
    JS_CFUNC_DEF("clearRect", 4, _lz_clearRect),
    JS_CFUNC_DEF("strokeRect", 4, _lz_strokeRect),
    JS_CFUNC_DEF("beginPath", 0, _lz_beginPath),
    JS_CFUNC_DEF("moveTo", 2, _lz_moveTo),
    JS_CFUNC_DEF("lineTo", 2, _lz_lineTo),
    JS_CFUNC_DEF("closePath", 0, _lz_closePath),
    JS_CFUNC_DEF("rect", 4, _lz_rect_js),
    JS_CFUNC_DEF("arc", 6, _lz_arc_js),
    JS_CFUNC_DEF("ellipse", 8, _lz_ellipse_js),
    JS_CFUNC_DEF("quadraticCurveTo", 4, _lz_quadratic),
    JS_CFUNC_DEF("bezierCurveTo", 6, _lz_bezier_js),
    JS_CFUNC_DEF("arcTo", 5, _lz_arcTo),
    JS_CFUNC_DEF("stroke", 0, _lz_stroke_js),
    JS_CFUNC_DEF("fill", 0, _lz_fill_js),
    JS_CFUNC_DEF("setTransform", 6, _lz_setTransform),
    JS_CFUNC_DEF("resetTransform", 0, _lz_resetTransform),
    JS_CFUNC_DEF("transform", 6, _lz_transform_js),
    JS_CFUNC_DEF("scale", 2, _lz_scale),
    JS_CFUNC_DEF("translate", 2, _lz_translate),
    JS_CFUNC_DEF("rotate", 1, _lz_rotate),
    JS_CFUNC_DEF("save", 0, _lz_save_js),
    JS_CFUNC_DEF("restore", 0, _lz_restore_js),
    JS_CFUNC_DEF("__tam", 2, _lz_tam_js),
    JS_CFUNC_DEF("__leer", 4, _lz_leer),
    JS_CFUNC_DEF("__poner", 9, _lz_poner),
    JS_CGETSET_DEF("globalCompositeOperation", _lz_modo_get, _lz_modo_set),
    JS_CGETSET_MAGIC_DEF("fillStyle", _lz_estilo_get, _lz_estilo_set, 0),
    JS_CGETSET_MAGIC_DEF("strokeStyle", _lz_estilo_get, _lz_estilo_set, 1),
    JS_CGETSET_MAGIC_DEF("lineWidth", _lz_num_get, _lz_num_set, 0),
    JS_CGETSET_MAGIC_DEF("globalAlpha", _lz_num_get, _lz_num_set, 1),
    JS_CGETSET_MAGIC_DEF("__w", _lz_num_get, NULL, 2),
    JS_CGETSET_MAGIC_DEF("__h", _lz_num_get, NULL, 3),
};

/* __dashweb_lienzo(canvas, ancho, alto, "color de detrás"): su contexto 2D (el preludio lo guarda en el elemento) */
static JSValue _jsdom_lienzo(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    const char *fondo;
    ULONG c = 0xFFFFFFUL;
    _Lienzo *l;
    JSValue o;
    if (!n) return JS_NULL;
    if (argc > 3 && JS_IsString(argv[3]) && (fondo = JS_ToCString(ctx, argv[3]))) {
        c = _lz_leer_color(fondo, 0xFFFFFFFFUL);
        if ((c >> 24) == 0) c = 0xFFFFFFUL;
        JS_FreeCString(ctx, fondo);
    }
    l = _lz_nuevo((APTR)n, (LONG)_lz_num(ctx, argc, argv, 1), (LONG)_lz_num(ctx, argc, argv, 2), c);
    if (!l) return JS_NULL;
    o = JS_NewObjectClass(ctx, _lz_clase);
    if (JS_IsException(o)) { _lz_liberar(l); return o; }
    JS_SetOpaque(o, l);
    return o;
}

/* Worker (tarea 76): un contexto aparte en el mismo runtime (los objetos de uno se pueden usar desde el otro), para el
   script del Worker; el preludio hace el resto (lib/jsdom_preludio.js). Corre por turnos con la página, no a la vez.
   __dashweb_reino() da un objeto con global, evaluar(código, nombre) ("" o el error), copiarDentro(v) y
   copiarFuera(v) (como structuredClone, de un contexto al otro) y cerrar(); null si ya hay 8 */
static JSClassID _reino_clase;
typedef struct { JSContext *ctx; _JsMotor *m; } _Reino;

static _JsMotor *_reino_motor(JSContext *ctx) {
    _JsDom *d = _jsdom_de(ctx);
    return d ? (_JsMotor *)d->motor : NULL;
}
static void _reino_quitar(_Reino *r) {
    int i;
    if (!r->ctx) return;
    if (r->m)
        for (i = 0; i < r->m->n_reinos; i++)
            if (r->m->reinos[i] == r->ctx) { r->m->reinos[i] = r->m->reinos[--r->m->n_reinos]; break; }
    JS_FreeContext(r->ctx);
    r->ctx = NULL;
}
static void _reino_finalizar(JSRuntime *rt, JSValue v) {
    /* (el contexto lo suelta cerrar() o js_liberar: soltarlo aquí, en medio de la recogida de basura, no es seguro) */
    _Reino *r = (_Reino *)JS_GetOpaque(v, _reino_clase);
    free(r);
}
static JSValue _reino_nuevo(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsMotor *m = _reino_motor(ctx);
    _Reino *r;
    JSValue o;
    if (!m || m->n_reinos >= 8) return JS_NULL;
    r = (_Reino *)calloc(1, sizeof(_Reino));
    if (!r) return JS_NULL;
    r->ctx = JS_NewContext(JS_GetRuntime(ctx));
    if (!r->ctx) { free(r); return JS_NULL; }
    r->m = m;
    m->reinos[m->n_reinos++] = r->ctx;
    o = JS_NewObjectClass(ctx, _reino_clase);
    if (JS_IsException(o)) { _reino_quitar(r); free(r); return o; }
    JS_SetOpaque(o, r);
    JS_SetPropertyStr(ctx, o, "global", JS_GetGlobalObject(r->ctx));
    return o;
}
static _Reino *_reino_de(JSContext *ctx, JSValueConst v) {
    _Reino *r = (_Reino *)JS_GetOpaque(v, _reino_clase);
    if (!r || !r->ctx) { JS_ThrowTypeError(ctx, "worker closed"); return NULL; }
    return r;
}
static JSValue _reino_evaluar(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Reino *r = _reino_de(ctx, this_val);
    const char *codigo, *nombre;
    size_t largo;
    JSValue v;
    if (!r) return JS_EXCEPTION;
    codigo = argc > 0 ? JS_ToCStringLen(ctx, &largo, argv[0]) : NULL;
    if (!codigo) return JS_EXCEPTION;
    nombre = argc > 1 ? JS_ToCString(ctx, argv[1]) : NULL;
    _js_empieza();
    v = JS_Eval(r->ctx, codigo, largo, nombre ? nombre : "<worker>", JS_EVAL_TYPE_GLOBAL);
    JS_FreeCString(ctx, codigo);
    if (nombre) JS_FreeCString(ctx, nombre);
    if (JS_IsException(v)) {
        char *e = _js_excepcion(r->ctx);
        JSValue t = JS_NewString(ctx, e ? e : "error");
        free(e);
        return t;
    }
    JS_FreeValue(r->ctx, v);
    return JS_NewString(ctx, "");
}
/* de un contexto al otro: escrito con JS_WriteObject y leído en el de destino (objetos, arrays, ArrayBuffer, arrays
   con tipo, Date, RegExp; con referencias, como structuredClone; una función da error) */
static JSValue _reino_clonar(JSContext *de, JSContext *a, JSValueConst v) {
    size_t largo;
    uint8_t *b = JS_WriteObject(de, &largo, v, JS_WRITE_OBJ_REFERENCE);
    JSValue r;
    if (!b) return JS_EXCEPTION;
    r = JS_ReadObject(a, b, largo, JS_READ_OBJ_REFERENCE);
    js_free(de, b);
    return r;
}
static JSValue _reino_dentro(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Reino *r = _reino_de(ctx, this_val);
    if (!r) return JS_EXCEPTION;
    return _reino_clonar(ctx, r->ctx, argc > 0 ? argv[0] : JS_UNDEFINED);
}
static JSValue _reino_fuera(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Reino *r = _reino_de(ctx, this_val);
    if (!r) return JS_EXCEPTION;
    return _reino_clonar(r->ctx, ctx, argc > 0 ? argv[0] : JS_UNDEFINED);
}
static JSValue _reino_cerrar(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Reino *r = (_Reino *)JS_GetOpaque(this_val, _reino_clase);
    if (r) _reino_quitar(r);
    return JS_UNDEFINED;
}
static const JSCFunctionListEntry _reino_metodos[] = {
    JS_CFUNC_DEF("evaluar", 2, _reino_evaluar),
    JS_CFUNC_DEF("copiarDentro", 1, _reino_dentro),
    JS_CFUNC_DEF("copiarFuera", 1, _reino_fuera),
    JS_CFUNC_DEF("cerrar", 0, _reino_cerrar),
};
/* Los elementos con id, como variables globales (HTML, "named access on the Window object"): un objeto en la cadena de
   prototipos de window, entre Window.prototype y EventTarget.prototype, que solo contesta a "�tienes esta propiedad?".
   Se le pregunta cuando nadie de antes la tiene, y busca en el �ndice de ids del documento (dom_por_id); si no hay
   ninguno, QuickJS sigue la cadena y da su ReferenceError de siempre. WPT, tanda 8 */
static JSClassID _nom_clase;
static int _nom_propia(JSContext *ctx, JSPropertyDescriptor *desc, JSValueConst obj, JSAtom prop) {
    _JsDom *d = _jsdom_de(ctx);
    _Dash_Nodo *nd;
    JSValue v;
    char *k;
    int r;
    if ((prop & 0x80000000u) || !d || !d->doc) return 0;
    v = JS_AtomToValue(ctx, prop);
    if (!JS_IsString(v)) { JS_FreeValue(ctx, v); return 0; }
    k = _js_texto(ctx, v);
    JS_FreeValue(ctx, v);
    if (!k) return -1;
    nd = k[0] ? jsdom_por_id(d->doc, (STRPTR)k) : NULL;
    if (!nd && k[0] && !(k[0] == '_' && k[1] == '_')) {
        /* (o por su name: <form name=f>, <img name=i>, <iframe name=m>) */
        JSValue dc, col;
        _JsCol *c;
        r = _col_en_proto(ctx, obj, prop);
        if (r) { _jsdom_soltar(k); return r < 0 ? -1 : 0; }
        dc = _jsdom_objeto(ctx, d->doc);
        col = _forma_col(ctx, dc, d->doc);
        JS_FreeValue(ctx, dc);
        c = (_JsCol *)JS_GetOpaque(col, _col_clase);
        nd = c && _col_al_dia(ctx, c) == 0 ? _col_por_nombre(ctx, c, k) : NULL;
        _jsdom_soltar(k);
        if (nd && desc) {
            desc->flags = JS_PROP_CONFIGURABLE | JS_PROP_WRITABLE;
            desc->value = _col_valor(ctx, c, nd, prop);
            desc->getter = desc->setter = JS_UNDEFINED;
        }
        JS_FreeValue(ctx, col);
        return nd != NULL;
    }
    _jsdom_soltar(k);
    if (!nd) return 0;
    r = _col_en_proto(ctx, obj, prop);
    if (r) return r < 0 ? -1 : 0;
    if (desc) {
        desc->flags = JS_PROP_CONFIGURABLE | JS_PROP_WRITABLE;
        desc->value = _jsdom_objeto(ctx, nd);
        desc->getter = desc->setter = JS_UNDEFINED;
    }
    return 1;
}
static void _jsdom_nombres_clase(JSContext *ctx) {
    static JSClassExoticMethods exotico = { _nom_propia };
    static const JSClassDef clase = { "WindowProperties", NULL, NULL, NULL, &exotico };
    JSRuntime *rt = JS_GetRuntime(ctx);
    JSValue global = JS_GetGlobalObject(ctx);
    JS_NewClassID(&_nom_clase);
    if (!JS_IsRegisteredClass(rt, _nom_clase)) JS_NewClass(rt, _nom_clase, &clase);
    JS_SetPropertyStr(ctx, global, "__dashweb_nombres", JS_NewObjectClass(ctx, _nom_clase));
    JS_FreeValue(ctx, global);
}
static void _jsdom_reino_clase(JSContext *ctx) {
    static const JSClassDef clase = { "DashwebReino", _reino_finalizar };
    JSValue proto, global;
    JSRuntime *rt = JS_GetRuntime(ctx);
    JS_NewClassID(&_reino_clase);
    if (!JS_IsRegisteredClass(rt, _reino_clase)) JS_NewClass(rt, _reino_clase, &clase);
    proto = JS_NewObject(ctx);
    JS_SetPropertyFunctionList(ctx, proto, _reino_metodos, sizeof(_reino_metodos) / sizeof(_reino_metodos[0]));
    JS_SetClassProto(ctx, _reino_clase, proto);
    global = JS_GetGlobalObject(ctx);
    JS_SetPropertyStr(ctx, global, "__dashweb_reino", JS_NewCFunction(ctx, _reino_nuevo, "__dashweb_reino", 0));
    JS_FreeValue(ctx, global);
}

/* new CanvasRenderingContext2D(): como en los navegadores, no se puede */
static JSValue _lz_ilegal(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    return JS_ThrowTypeError(ctx, "Illegal constructor");
}

static void _jsdom_lienzo_clase(JSContext *ctx) {
    static const JSClassDef clase = { "CanvasRenderingContext2D", _lz_finalizar };
    JSValue proto, ctor, global;
    JSRuntime *rt = JS_GetRuntime(ctx);
    JS_NewClassID(&_lz_clase);
    if (!JS_IsRegisteredClass(rt, _lz_clase)) JS_NewClass(rt, _lz_clase, &clase);
    proto = JS_NewObject(ctx);
    JS_SetPropertyFunctionList(ctx, proto, _lz_metodos, sizeof(_lz_metodos) / sizeof(_lz_metodos[0]));
    /* (el constructor, en la ventana: getContext('2d') instanceof CanvasRenderingContext2D; html5test, 10 puntos;
       tarea 76) */
    ctor = JS_NewCFunction2(ctx, _lz_ilegal, "CanvasRenderingContext2D", 0, JS_CFUNC_constructor, 0);
    JS_SetConstructor(ctx, ctor, proto);
    global = JS_GetGlobalObject(ctx);
    JS_DefinePropertyValueStr(ctx, global, "CanvasRenderingContext2D", ctor, JS_PROP_CONFIGURABLE | JS_PROP_WRITABLE);
    JS_FreeValue(ctx, global);
    JS_SetClassProto(ctx, _lz_clase, proto);
}
void jsdom_motor_dom(LONG js, struct _Dash_Nodo * doc)
{
    _JsMotor *m = (_JsMotor *)js;
    _JsDom *d;
    JSValue proto, documento, global;
    static const JSClassDef clase = { "Node", _jsdom_finalizar };
    static const JSClassDef forma = { "Node", _forma_finalizar, _forma_marcar, NULL, &_forma_exotico };
    if (!m || m->extra) return;
    d = (_JsDom *)calloc(1, sizeof(_JsDom));
    if (!d) return;
    JS_NewClassID(&_jsdom_clase);
    if (!JS_IsRegisteredClass(m->rt, _jsdom_clase)) JS_NewClass(m->rt, _jsdom_clase, &clase);
    JS_NewClassID(&_jsdom_forma);
    if (!JS_IsRegisteredClass(m->rt, _jsdom_forma)) JS_NewClass(m->rt, _jsdom_forma, &forma);
    _dash_retain(doc);
    d->doc = doc;
    d->motor = (LONG)m;
    m->extra = d;
    m->liberar_extra = _jsdom_liberar;
    JS_SetContextOpaque(m->ctx, d);
    proto = JS_NewObject(m->ctx);
    JS_SetPropertyFunctionList(m->ctx, proto, _jsdom_metodos, sizeof(_jsdom_metodos) / sizeof(_jsdom_metodos[0]));
    JS_SetClassProto(m->ctx, _jsdom_clase, proto);
    JS_SetClassProto(m->ctx, _jsdom_forma, JS_DupValue(m->ctx, proto));
    documento = _jsdom_objeto(m->ctx, doc);
    JS_SetPropertyFunctionList(m->ctx, documento, _jsdom_documento, sizeof(_jsdom_documento) / sizeof(_jsdom_documento[0]));
    global = JS_GetGlobalObject(m->ctx);
    JS_SetPropertyStr(m->ctx, global, "document", documento);
    _col_registrar(m->ctx, global);
    JS_SetPropertyStr(m->ctx, global, "__dashweb_coleccion", JS_NewCFunction(m->ctx, _col_js, "__dashweb_coleccion", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_lista", JS_NewCFunction(m->ctx, _forma_lista, "__dashweb_lista", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_form_de", JS_NewCFunctionMagic(m->ctx, _forma_js, "__dashweb_form_de", 1, JS_CFUNC_generic_magic, 0));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_restablecer", JS_NewCFunctionMagic(m->ctx, _forma_js, "__dashweb_restablecer", 1, JS_CFUNC_generic_magic, 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_sin_opcion", JS_NewCFunctionMagic(m->ctx, _forma_js, "__dashweb_sin_opcion", 1, JS_CFUNC_generic_magic, 2));
    JS_SetPropertyStr(m->ctx, global, "window", JS_DupValue(m->ctx, global));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_reloj", JS_NewCFunction(m->ctx, _jsdom_reloj, "__dashweb_reloj", 0));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_traza", JS_NewCFunction(m->ctx, _jsdom_traza_js, "__dashweb_traza", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_version", JS_NewCFunction(m->ctx, _jsdom_version, "__dashweb_version", 0));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_galletas", JS_NewCFunction(m->ctx, _jsdom_galletas, "__dashweb_galletas", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_desborde", JS_NewCFunction(m->ctx, _jsdom_desborde, "__dashweb_desborde", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_caja", JS_NewCFunction(m->ctx, _jsdom_caja, "__dashweb_caja", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_modulo", JS_NewCFunction(m->ctx, _jsdom_modulo, "__dashweb_modulo", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_definido", JS_NewCFunction(m->ctx, _jsdom_definido, "__dashweb_definido", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_img_suelta", JS_NewCFunction(m->ctx, _jsdom_img_suelta_js, "__dashweb_img_suelta", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_sombra", JS_NewCFunction(m->ctx, _jsdom_sombra_js, "__dashweb_sombra", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_vista", JS_NewCFunction(m->ctx, _jsdom_vista, "__dashweb_vista", 0));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_pedir", JS_NewCFunction(m->ctx, _jsdom_pedir, "__dashweb_pedir", 5));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_ws_abrir", JS_NewCFunction(m->ctx, _jsdom_ws_abrir, "__dashweb_ws_abrir", 5));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_utf8", JS_NewCFunction(m->ctx, _jsdom_utf8, "__dashweb_utf8", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_de_utf8", JS_NewCFunction(m->ctx, _jsdom_de_utf8, "__dashweb_de_utf8", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_ws_enviar", JS_NewCFunction(m->ctx, _jsdom_ws_enviar, "__dashweb_ws_enviar", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_ws_cerrar", JS_NewCFunction(m->ctx, _jsdom_ws_cerrar, "__dashweb_ws_cerrar", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_esperar", JS_NewCFunction(m->ctx, _jsdom_esperar, "__dashweb_esperar", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_cancelar", JS_NewCFunction(m->ctx, _jsdom_cancelar, "__dashweb_cancelar", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_dda", JS_NewCFunction(m->ctx, _jsdom_dda, "__dashweb_dda", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_galleta", JS_NewCFunction(m->ctx, _jsdom_galleta, "__dashweb_galleta", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_almacen", JS_NewCFunction(m->ctx, _jsdom_almacen, "__dashweb_almacen", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_almacen_poner", JS_NewCFunction(m->ctx, _jsdom_almacen_poner, "__dashweb_almacen_poner", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_navegar", JS_NewCFunction(m->ctx, _jsdom_navegar, "__dashweb_navegar", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_historia", JS_NewCFunction(m->ctx, _jsdom_historia, "__dashweb_historia", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_es_nodo", JS_NewCFunction(m->ctx, _jsdom_es_nodo, "__dashweb_es_nodo", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_calculado", JS_NewCFunction(m->ctx, _jsdom_calculado, "__dashweb_calculado", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_color", JS_NewCFunction(m->ctx, _jsdom_color, "__dashweb_color", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_en_punto", JS_NewCFunction(m->ctx, _jsdom_en_punto, "__dashweb_en_punto", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_selector_vale", JS_NewCFunction(m->ctx, _jsdom_selector_vale, "__dashweb_selector_vale", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_marco_desde", JS_NewCFunction(m->ctx, _jsdom_marco_desde, "__dashweb_marco_desde", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_alta", JS_NewCFunction(m->ctx, _jsdom_alta, "__dashweb_alta", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_foco", JS_NewCFunction(m->ctx, _jsdom_foco, "__dashweb_foco", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_soporta", JS_NewCFunctionMagic(m->ctx, _jsdom_soporta, "__dashweb_soporta", 1, JS_CFUNC_generic_magic, 0));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_css_vale", JS_NewCFunctionMagic(m->ctx, _jsdom_soporta, "__dashweb_css_vale", 2, JS_CFUNC_generic_magic, 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_media", JS_NewCFunction(m->ctx, _jsdom_media, "__dashweb_media", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_documento_nuevo", JS_NewCFunction(m->ctx, _jsdom_documento_nuevo, "__dashweb_documento_nuevo", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_instruccion", JS_NewCFunction(m->ctx, _jsdom_instruccion, "__dashweb_instruccion", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_tipo_doc", JS_NewCFunction(m->ctx, _jsdom_tipo_doc, "__dashweb_tipo_doc", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_marco", JS_NewCFunction(m->ctx, _jsdom_marco, "__dashweb_marco", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_documento_html", JS_NewCFunction(m->ctx, _jsdom_documento_html, "__dashweb_documento_html", 1));
    _jsdom_lienzo_clase(m->ctx);
    _jsdom_reino_clase(m->ctx);
    _jsdom_nombres_clase(m->ctx);
    JS_SetPropertyStr(m->ctx, global, "__dashweb_lienzo", JS_NewCFunction(m->ctx, _jsdom_lienzo, "__dashweb_lienzo", 4));
    JS_FreeValue(m->ctx, global);
}
void jsdom_vista(LONG js, LONG ancho, LONG alto, LONG desde, LONG total)
{
    _JsMotor *m = (_JsMotor *)js;
    _JsDom *d;
    if (!m || !m->extra) return;
    d = (_JsDom *)m->extra;
    d->vista[0] = ancho;
    d->vista[1] = alto;
    d->vista[2] = desde;
    d->vista[3] = total;
}
LONG jsdom_desplazamiento(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
    JSValue g, v;
    int32_t y = -1;
    if (!m || !m->extra) return -1;
    g = JS_GetGlobalObject(m->ctx);
    v = JS_GetPropertyStr(m->ctx, g, "__dashweb_desplazar");
    if (JS_IsNumber(v)) {
        JS_ToInt32(m->ctx, &y, v);
        JS_SetPropertyStr(m->ctx, g, "__dashweb_desplazar", JS_UNDEFINED);
    }
    JS_FreeValue(m->ctx, v);
    JS_FreeValue(m->ctx, g);
    return y;
}
void jsdom_desplazado(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
    if (!m || !m->extra) return;
    JS_FreeValue(m->ctx, _jsdom_llamar(m->ctx, "__dashweb_desplazado", 0, NULL));
}
void jsdom_intersecciones(LONG js, LONG todo)
{
    _JsMotor *m = (_JsMotor *)js;
    JSValue a;
    if (!m || !m->extra) return;
    a = JS_NewBool(m->ctx, todo);
    JS_FreeValue(m->ctx, _jsdom_llamar(m->ctx, "__dashweb_intersecciones", 1, &a));
}
void _jsdom_responder(LONG js, LONG id, LONG estado, STRPTR razon, STRPTR cabeceras, STRPTR url, STRPTR cuerpo, STRPTR error)
{
    _JsMotor *m = (_JsMotor *)js;
    JSValue a[8];
    LONG n = cuerpo ? strlen((char *)cuerpo) : 0, k, j;
    const char *d = cuerpo ? (const char *)cuerpo : "";
    char *des = NULL;
    int i;
    if (!m || !m->extra) return;
    /* (el cuerpo llega escapado, lib/red.dash red_texto_escapado: el 0 es 1 2 y el 1, 1 1; aquí, sus bytes) */
    if (n > 0 && memchr(d, 1, n) && (des = (char *)malloc(n + 1)) != NULL) {
        for (j = 0, k = 0; j < n; j++) {
            unsigned char c = (unsigned char)d[j];
            if (c == 1 && j + 1 < n) { j++; c = d[j] == 2 ? 0 : 1; }
            des[k++] = (char)c;
        }
        des[k] = 0;
        d = des;
        n = k;
    }
    /* Un script con src que añadió la página y no es módulo (ejecutarScript del preludio): se compila y corre aquí,
       desde sus bytes en UTF-8 tal como llegaron, como los de la página (js_evaluar_utf8). Por JavaScript eran tres
       copias más, cada una un bloque seguido: su texto (el doble si lleva letras de fuera de Latin-1), su ArrayBuffer
       y otra vez UTF-8 para eval, y eval guardaba además su código. Con el de YouTube, de 9,7 MB, en un Coffin con 146
       MB libres pero troceados: "out of memory" (lo vio el usuario con la 0.13.6). Luego la respuesta va sin cuerpo:
       nadie más la lee. */
    if (n > 0 && !(error && *error) && estado >= 200 && estado < 300) {
        JSValue b[3], si;
        int corre;
        b[0] = JS_NewInt32(m->ctx, id);
        b[1] = JS_NewInt32(m->ctx, n);
        b[2] = _jsdom_cadena(m->ctx, cabeceras);
        si = _jsdom_llamar(m->ctx, "__dashweb_script_antes", 3, b);
        JS_FreeValue(m->ctx, b[2]);
        corre = JS_ToBool(m->ctx, si);
        JS_FreeValue(m->ctx, si);
        if (corre) {
            JSValue v = _js_compilar_correr(m, d, (size_t)n, url ? (const char *)url : "<script>");
            if (des) { free(des); des = NULL; }
            d = "";
            n = 0;
            b[2] = JS_IsException(v) ? JS_TRUE : JS_FALSE;
            b[1] = JS_IsException(v) ? JS_GetException(m->ctx) : JS_UNDEFINED;
            JS_FreeValue(m->ctx, v);
            JS_FreeValue(m->ctx, _jsdom_llamar(m->ctx, "__dashweb_script_despues", 3, b));
            JS_FreeValue(m->ctx, b[1]);
        }
    }
    a[0] = JS_NewInt32(m->ctx, id);
    a[1] = JS_NewInt32(m->ctx, estado);
    a[2] = _jsdom_cadena(m->ctx, razon);
    a[3] = _jsdom_cadena(m->ctx, cabeceras);
    a[4] = _jsdom_cadena(m->ctx, url);
    a[5] = JS_NewStringLen(m->ctx, d, n);
    a[6] = JS_NewArrayBufferCopy(m->ctx, (const uint8_t *)d, n);
    a[7] = _jsdom_cadena(m->ctx, error);
    if (des) free(des);
    JS_FreeValue(m->ctx, _jsdom_llamar(m->ctx, "__dashweb_respuesta", 8, a));
    for (i = 0; i < 8; i++) JS_FreeValue(m->ctx, a[i]);
}
/* Lo que llega de un WebSocket (lib/jsdom.dash): __dashweb_ws(id, tipo, bytes, texto); tipo "cabeceras" (texto, la
   respuesta al Upgrade), "datos" (los n bytes de buf, copiados antes de llamar), "error" (texto) o "cerrado" */
void _jsdom_ws_llegada(LONG js, LONG id, STRPTR tipo, LONG buf, LONG n, STRPTR texto)
{
    _JsMotor *m = (_JsMotor *)js;
    JSValue a[4];
    int i;
    if (!m || !m->extra) return;
    a[0] = JS_NewInt32(m->ctx, id);
    a[1] = _jsdom_cadena(m->ctx, tipo);
    a[2] = JS_NewArrayBufferCopy(m->ctx, (const uint8_t *)(buf && n > 0 ? (const char *)buf : ""), buf && n > 0 ? n : 0);
    a[3] = _jsdom_cadena(m->ctx, texto);
    JS_FreeValue(m->ctx, _jsdom_llamar(m->ctx, "__dashweb_ws", 4, a));
    for (i = 0; i < 4; i++) JS_FreeValue(m->ctx, a[i]);
}
LONG jsdom_cambios(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
    return m && m->extra ? ((_JsDom *)m->extra)->cambios : 0;
}
LONG jsdom_clic(LONG js, struct _Dash_Nodo * n)
{
    _JsMotor *m = (_JsMotor *)js;
    JSValue args[2], r;
    BOOL seguir = TRUE;
    if (!m || !m->extra || !n) return TRUE;
    args[0] = _jsdom_objeto(m->ctx, n);
    args[1] = JS_NewString(m->ctx, "click");
    r = _jsdom_llamar(m->ctx, "__dashweb_despachar", 2, args);
    if (JS_IsBool(r)) seguir = JS_ToBool(m->ctx, r);
    JS_FreeValue(m->ctx, r);
    JS_FreeValue(m->ctx, args[0]);
    JS_FreeValue(m->ctx, args[1]);
    return seguir;
}
void jsdom_raton(LONG js, struct _Dash_Nodo * nuevo, struct _Dash_Nodo * viejo, LONG x, LONG y)
{
    _JsMotor *m = (_JsMotor *)js;
    JSValue args[4], r;
    if (!m || !m->extra) return;
    args[0] = _jsdom_objeto(m->ctx, nuevo);
    args[1] = _jsdom_objeto(m->ctx, viejo);
    args[2] = JS_NewInt32(m->ctx, (int32_t)x);
    args[3] = JS_NewInt32(m->ctx, (int32_t)y);
    r = _jsdom_llamar(m->ctx, "__dashweb_raton", 4, args);
    JS_FreeValue(m->ctx, r);
    JS_FreeValue(m->ctx, args[0]);
    JS_FreeValue(m->ctx, args[1]);
}
LONG jsdom_temporizadores(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
    JSValue r;
    int32_t ms = -1;
    JSValue uno = JS_TRUE;
    int vueltas;
    if (!m || !m->extra) return -1;
    /* one timer per call, and the promises (run by _jsdom_llamar) between them, as between two HTML tasks; -2: more
       timers of this round are due */
    for (vueltas = 0; vueltas < 1000; vueltas++) {
        ms = -1;
        r = _jsdom_llamar(m->ctx, "__dashweb_tick", 1, &uno);
        if (JS_IsNumber(r)) JS_ToInt32(m->ctx, &ms, r);
        JS_FreeValue(m->ctx, r);
        if (ms != -2) break;
    }
    return ms == -2 ? 0 : ms;
}
LONG jsdom_evento(LONG js, struct _Dash_Nodo * n, STRPTR tipo)
{
    _JsMotor *m = (_JsMotor *)js;
    JSValue args[2], r;
    BOOL seguir = TRUE;
    if (!m || !m->extra || !n) return TRUE;
    args[0] = _jsdom_objeto(m->ctx, n);
    args[1] = JS_NewString(m->ctx, (const char *)tipo);
    r = _jsdom_llamar(m->ctx, "__dashweb_despachar", 2, args);
    if (JS_IsBool(r)) seguir = JS_ToBool(m->ctx, r);
    JS_FreeValue(m->ctx, r);
    JS_FreeValue(m->ctx, args[0]);
    JS_FreeValue(m->ctx, args[1]);
    return seguir;
}
struct _Dash_Nodo * jsdom_envio(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
    JSValue global, v;
    _Dash_Nodo *n = NULL;
    if (!m || !m->extra) return NULL;
    global = JS_GetGlobalObject(m->ctx);
    v = JS_GetPropertyStr(m->ctx, global, "__dashweb_envio");
    n = _jsdom_nodo(m->ctx, v);
    JS_FreeValue(m->ctx, v);
    if (n) JS_SetPropertyStr(m->ctx, global, "__dashweb_envio", JS_NULL);
    JS_FreeValue(m->ctx, global);
    return n;
}

/* ==== lib/html5.dash ==== */
#include <hubbub/hubbub.h>
#include <hubbub/parser.h>
#include <hubbub/tree.h>
/* lib/html5.dash: the tree Hubbub builds, as numbered nodes (1 = the document) */
typedef struct {
    short tipo;              /* DOM_ELEMENTO 1, DOM_TEXTO 3, DOM_COMENTARIO 8, DOM_DOCUMENTO 9, doctype 10 */
    char *nombre;            /* element: its name in lower case */
    char *texto;             /* text and comment (UTF-8) */
    LONG padre;
    LONG form;               /* un campo: el <form> abierto al llegar el */
    LONG *hijos;
    LONG nh, ch;
    char **an, **av;         /* attributes: names (lower case) and values */
    LONG na, ca;
} _H5Nodo;

typedef struct {
    _H5Nodo *n;
    LONG cuantos, cap;
    char *doctype;
    BOOL mal;                /* out of memory */
    int modo;                /* hubbub_quirks_mode: 0 no-quirks, 1 limited, 2 quirks */
} _H5;

static char *_h5_copia(const uint8_t *p, size_t len, BOOL minusculas) {
    char *r = (char *)malloc(len + 1);
    size_t i;
    if (!r) return NULL;
    for (i = 0; i < len; i++) r[i] = (minusculas && p[i] >= 'A' && p[i] <= 'Z') ? p[i] + 32 : p[i];
    r[len] = 0;
    return r;
}

static LONG _h5_nuevo(_H5 *h, int tipo) {
    _H5Nodo *x;
    if (h->cuantos + 1 >= h->cap) {
        LONG cap = h->cap ? h->cap * 2 : 1024;
        _H5Nodo *n = (_H5Nodo *)realloc(h->n, cap * sizeof(_H5Nodo));
        if (!n) { h->mal = TRUE; return 0; }
        h->n = n;
        h->cap = cap;
    }
    h->cuantos++;
    x = &h->n[h->cuantos];
    memset(x, 0, sizeof(*x));
    x->tipo = tipo;
    return h->cuantos;
}

#define _H5N(h, id) (&(h)->n[(LONG)(id)])

static void _h5_meter(_H5 *h, LONG padre, LONG hijo, LONG pos) {
    _H5Nodo *p = _H5N(h, padre);
    LONG i;
    if (p->nh + 1 > p->ch) {
        LONG ch = p->ch ? p->ch * 2 : 4;
        LONG *n = (LONG *)realloc(p->hijos, ch * sizeof(LONG));
        if (!n) { h->mal = TRUE; return; }
        p->hijos = n;
        p->ch = ch;
    }
    if (pos < 0 || pos > p->nh) pos = p->nh;
    for (i = p->nh; i > pos; i--) p->hijos[i] = p->hijos[i - 1];
    p->hijos[pos] = hijo;
    p->nh++;
    _H5N(h, hijo)->padre = padre;
}

static void _h5_sacar(_H5 *h, LONG hijo) {
    LONG padre = _H5N(h, hijo)->padre, i, j;
    _H5Nodo *p;
    if (!padre) return;
    p = _H5N(h, padre);
    for (i = 0, j = 0; i < p->nh; i++) if (p->hijos[i] != hijo) p->hijos[j++] = p->hijos[i];
    p->nh = j;
    _H5N(h, hijo)->padre = 0;
}

static LONG _h5_posicion(_H5 *h, LONG padre, LONG hijo) {
    _H5Nodo *p = _H5N(h, padre);
    LONG i;
    for (i = 0; i < p->nh; i++) if (p->hijos[i] == hijo) return i;
    return -1;
}

static void _h5_atributo(_H5 *h, LONG id, const hubbub_attribute *a) {
    _H5Nodo *x = _H5N(h, id);
    /* (los de SVG y MathML que hubbub deja sin prefijo, xlink:href, xml:lang, xmlns:xlink: con el, como los guarda el
       DOM en su nombre; el prefijo sigue delante en el texto. WPT dom/nodes Attr-prefix) */
    size_t pre = a->ns == HUBBUB_NS_XLINK ? 6 : a->ns == HUBBUB_NS_XML ? 4
               : a->ns == HUBBUB_NS_XMLNS && !(a->name.len == 5 && !memcmp(a->name.ptr, "xmlns", 5)) ? 6 : 0;
    char *nombre = _h5_copia(a->name.ptr - pre, a->name.len + pre, TRUE);
    LONG i;
    if (!nombre) { h->mal = TRUE; return; }
    for (i = 0; i < x->na; i++) if (!strcmp(x->an[i], nombre)) { free(nombre); return; }
    if (x->na + 1 > x->ca) {
        LONG ca = x->ca ? x->ca * 2 : 4;
        char **an = (char **)realloc(x->an, ca * sizeof(char *)), **av;
        if (!an) { free(nombre); h->mal = TRUE; return; }
        x->an = an;
        av = (char **)realloc(x->av, ca * sizeof(char *));
        if (!av) { free(nombre); h->mal = TRUE; return; }
        x->av = av;
        x->ca = ca;
    }
    x->an[x->na] = nombre;
    x->av[x->na] = _h5_copia(a->value.ptr, a->value.len, FALSE);
    x->na++;
}

static hubbub_error _h5_comentario(void *ctx, const hubbub_string *d, void **r) {
    _H5 *h = (_H5 *)ctx;
    LONG id = _h5_nuevo(h, 8);
    if (!id) return HUBBUB_NOMEM;
    _H5N(h, id)->texto = _h5_copia(d->ptr, d->len, FALSE);
    *r = (void *)id;
    return HUBBUB_OK;
}

static hubbub_error _h5_doctype(void *ctx, const hubbub_doctype *d, void **r) {
    _H5 *h = (_H5 *)ctx;
    LONG id = _h5_nuevo(h, 10);
    if (!id) return HUBBUB_NOMEM;
    if (!h->doctype && d->name.len) h->doctype = _h5_copia(d->name.ptr, d->name.len, FALSE);
    /* (el nodo: su nombre, y publicId y systemId en el texto separados por \n; tarea 41c) */
    _H5N(h, id)->nombre = _h5_copia(d->name.ptr, d->name.len, FALSE);
    {
        size_t lp = d->public_missing ? 0 : d->public_id.len, ls = d->system_missing ? 0 : d->system_id.len;
        char *t = (char *)malloc(lp + ls + 2);
        if (t) {
            if (lp) memcpy(t, d->public_id.ptr, lp);
            t[lp] = '\n';
            if (ls) memcpy(t + lp + 1, d->system_id.ptr, ls);
            t[lp + 1 + ls] = 0;
        }
        _H5N(h, id)->texto = t;
        if (!t || !_H5N(h, id)->nombre) h->mal = TRUE;
    }
    *r = (void *)id;
    return HUBBUB_OK;
}

static hubbub_error _h5_elemento(void *ctx, const hubbub_tag *t, void **r) {
    _H5 *h = (_H5 *)ctx;
    LONG id = _h5_nuevo(h, 1);
    uint32_t i;
    if (!id) return HUBBUB_NOMEM;
    _H5N(h, id)->nombre = _h5_copia(t->name.ptr, t->name.len, TRUE);
    for (i = 0; i < t->n_attributes; i++) _h5_atributo(h, id, &t->attributes[i]);
    *r = (void *)id;
    return h->mal ? HUBBUB_NOMEM : HUBBUB_OK;
}

static hubbub_error _h5_texto(void *ctx, const hubbub_string *d, void **r) {
    _H5 *h = (_H5 *)ctx;
    LONG id = _h5_nuevo(h, 3);
    if (!id) return HUBBUB_NOMEM;
    _H5N(h, id)->texto = _h5_copia(d->ptr, d->len, FALSE);
    *r = (void *)id;
    return HUBBUB_OK;
}

static hubbub_error _h5_ref(void *ctx, void *n) { return HUBBUB_OK; }

/* a text right after another text joins it (the parser expects that: result = the node that stays) */
static BOOL _h5_juntar(_H5 *h, LONG anterior, LONG hijo) {
    _H5Nodo *a, *b;
    char *t;
    if (anterior <= 0) return FALSE;
    a = _H5N(h, anterior);
    b = _H5N(h, hijo);
    if (a->tipo != 3 || b->tipo != 3 || b->padre) return FALSE;
    t = (char *)malloc(strlen(a->texto ? a->texto : "") + strlen(b->texto ? b->texto : "") + 1);
    if (!t) { h->mal = TRUE; return FALSE; }
    strcpy(t, a->texto ? a->texto : "");
    strcat(t, b->texto ? b->texto : "");
    free(a->texto);
    a->texto = t;
    return TRUE;
}

static hubbub_error _h5_agregar(void *ctx, void *padre, void *hijo, void **r) {
    _H5 *h = (_H5 *)ctx;
    _H5Nodo *p = _H5N(h, padre);
    LONG ultimo = p->nh ? p->hijos[p->nh - 1] : 0;
    if (_h5_juntar(h, ultimo, (LONG)hijo)) { *r = (void *)ultimo; return HUBBUB_OK; }
    _h5_sacar(h, (LONG)hijo);
    _h5_meter(h, (LONG)padre, (LONG)hijo, -1);
    *r = hijo;
    return h->mal ? HUBBUB_NOMEM : HUBBUB_OK;
}

static hubbub_error _h5_antes(void *ctx, void *padre, void *hijo, void *ref, void **r) {
    _H5 *h = (_H5 *)ctx;
    LONG pos = _h5_posicion(h, (LONG)padre, (LONG)ref);
    _H5Nodo *p = _H5N(h, padre);
    if (pos > 0 && _h5_juntar(h, p->hijos[pos - 1], (LONG)hijo)) { *r = (void *)p->hijos[pos - 1]; return HUBBUB_OK; }
    _h5_sacar(h, (LONG)hijo);
    pos = _h5_posicion(h, (LONG)padre, (LONG)ref);
    _h5_meter(h, (LONG)padre, (LONG)hijo, pos);
    *r = hijo;
    return h->mal ? HUBBUB_NOMEM : HUBBUB_OK;
}

static hubbub_error _h5_quitar(void *ctx, void *padre, void *hijo, void **r) {
    _h5_sacar((_H5 *)ctx, (LONG)hijo);
    *r = hijo;
    return HUBBUB_OK;
}

static LONG _h5_clonar(_H5 *h, LONG id, BOOL hondo) {
    LONG c = _h5_nuevo(h, _H5N(h, id)->tipo), i;
    _H5Nodo *o, *x;
    if (!c) return 0;
    o = _H5N(h, id);
    x = _H5N(h, c);
    if (o->nombre) x->nombre = strdup(o->nombre);
    if (o->texto) x->texto = strdup(o->texto);
    for (i = 0; i < o->na; i++) {
        hubbub_attribute a;
        o = _H5N(h, id);
        a.ns = HUBBUB_NS_NULL;
        a.name.ptr = (const uint8_t *)o->an[i]; a.name.len = strlen(o->an[i]);
        a.value.ptr = (const uint8_t *)o->av[i]; a.value.len = o->av[i] ? strlen(o->av[i]) : 0;
        _h5_atributo(h, c, &a);
    }
    if (hondo) {
        for (i = 0; i < _H5N(h, id)->nh; i++) {
            LONG k = _h5_clonar(h, _H5N(h, id)->hijos[i], TRUE);
            if (k) _h5_meter(h, c, k, -1);
        }
    }
    return c;
}

static hubbub_error _h5_clon(void *ctx, void *n, bool hondo, void **r) {
    LONG c = _h5_clonar((_H5 *)ctx, (LONG)n, hondo);
    if (!c) return HUBBUB_NOMEM;
    *r = (void *)c;
    return HUBBUB_OK;
}

static hubbub_error _h5_mudar(void *ctx, void *n, void *nuevo) {
    _H5 *h = (_H5 *)ctx;
    while (_H5N(h, n)->nh > 0) {
        LONG k = _H5N(h, n)->hijos[0];
        _h5_sacar(h, k);
        _h5_meter(h, (LONG)nuevo, k, -1);
        if (h->mal) return HUBBUB_NOMEM;
    }
    return HUBBUB_OK;
}

static hubbub_error _h5_padre(void *ctx, void *n, bool solo_elementos, void **r) {
    _H5 *h = (_H5 *)ctx;
    LONG p = _H5N(h, n)->padre;
    if (p && solo_elementos && _H5N(h, p)->tipo != 1) p = 0;
    *r = (void *)p;
    return HUBBUB_OK;
}

static hubbub_error _h5_tiene_hijos(void *ctx, void *n, bool *r) {
    *r = _H5N((_H5 *)ctx, n)->nh > 0;
    return HUBBUB_OK;
}

static hubbub_error _h5_formulario(void *ctx, void *f, void *n) {
    _H5N((_H5 *)ctx, n)->form = (LONG)f;
    return HUBBUB_OK;
}

static hubbub_error _h5_atributos(void *ctx, void *n, const hubbub_attribute *a, uint32_t k) {
    _H5 *h = (_H5 *)ctx;
    uint32_t i;
    for (i = 0; i < k; i++) _h5_atributo(h, (LONG)n, &a[i]);
    return h->mal ? HUBBUB_NOMEM : HUBBUB_OK;
}

static hubbub_error _h5_modo(void *ctx, hubbub_quirks_mode m) { ((_H5 *)ctx)->modo = (int)m; return HUBBUB_OK; }
static hubbub_error _h5_juego(void *ctx, const char *e) { return HUBBUB_OK; }
static hubbub_error _h5_script(void *ctx, void *s) { return HUBBUB_OK; }

static void _h5_liberar_todo(_H5 *h) {
    LONG i, k;
    if (!h) return;
    for (i = 1; i <= h->cuantos; i++) {
        _H5Nodo *x = &h->n[i];
        free(x->nombre);
        free(x->texto);
        free(x->hijos);
        for (k = 0; k < x->na; k++) { free(x->an[k]); free(x->av[k]); }
        free(x->an);
        free(x->av);
    }
    free(h->n);
    free(h->doctype);
    _BAJO_FREE(h);
}
LONG _h5_analizar(STRPTR texto, LONG utf8)
{
    _H5 *h = (_H5 *)_BAJO_CALLOC(sizeof(_H5));
    hubbub_parser *p = NULL;
    hubbub_tree_handler th;
    hubbub_parser_optparams o;
    char *recto;
    hubbub_error e;
    if (!h) return 0;
    if (_h5_nuevo(h, 9) != 1 || hubbub_parser_create(utf8 ? "UTF-8" : "ISO-8859-1", true, &p) != HUBBUB_OK) {
        _h5_liberar_todo(h);
        return 0;
    }
    th.create_comment = _h5_comentario;
    th.create_doctype = _h5_doctype;
    th.create_element = _h5_elemento;
    th.create_text = _h5_texto;
    th.ref_node = _h5_ref;
    th.unref_node = _h5_ref;
    th.append_child = _h5_agregar;
    th.insert_before = _h5_antes;
    th.remove_child = _h5_quitar;
    th.clone_node = _h5_clon;
    th.reparent_children = _h5_mudar;
    th.get_parent = _h5_padre;
    th.has_children = _h5_tiene_hijos;
    th.form_associate = _h5_formulario;
    th.add_attributes = _h5_atributos;
    th.set_quirks_mode = _h5_modo;
    th.encoding_change = _h5_juego;
    th.complete_script = _h5_script;
    th.ctx = h;
    o.tree_handler = &th;
    hubbub_parser_setopt(p, HUBBUB_PARSER_TREE_HANDLER, &o);
    o.document_node = (void *)1;
    hubbub_parser_setopt(p, HUBBUB_PARSER_DOCUMENT_NODE, &o);
    o.enable_scripting = true;
    hubbub_parser_setopt(p, HUBBUB_PARSER_ENABLE_SCRIPTING, &o);
    recto = utf8 ? _h5_enderezar((const char *)texto) : NULL;
    if (recto) texto = (STRPTR)recto;
    e = hubbub_parser_parse_chunk(p, (const uint8_t *)texto, strlen((const char *)texto));
    if (e == HUBBUB_OK) e = hubbub_parser_completed(p);
    hubbub_parser_destroy(p);
    free(recto);
    if (e != HUBBUB_OK || h->mal) {
        _h5_liberar_todo(h);
        return 0;
    }
    return (LONG)h;
}
void _h5_liberar(LONG h)
{
    _h5_liberar_todo((_H5 *)h);
}
LONG _h5_tipo(LONG h, LONG id)
{
    return _H5N((_H5 *)h, id)->tipo;
}
/* El procesador para el que se compila (lib/agente.dash) */
STRPTR _ag_procesador(void)
{
#if defined(__x86_64__) || defined(_M_X64)
    return (STRPTR)"x86_64";
#elif defined(__aarch64__)
    return (STRPTR)"aarch64";
#else
    return (STRPTR)"68k";
#endif
}

STRPTR _h5_nombre(LONG h, LONG id)
{
    char *t = _H5N((_H5 *)h, id)->nombre;
    return (STRPTR)(t ? t : "");
}
STRPTR _h5_texto_de(LONG h, LONG id)
{
    char *t = _H5N((_H5 *)h, id)->texto;
    return _dash_str_dup((STRPTR)(t ? t : ""), TRUE);
}
LONG _h5_nhijos(LONG h, LONG id)
{
    return _H5N((_H5 *)h, id)->nh;
}
LONG _h5_hijo(LONG h, LONG id, LONG i)
{
    return _H5N((_H5 *)h, id)->hijos[i];
}
LONG _h5_natributos(LONG h, LONG id)
{
    return _H5N((_H5 *)h, id)->na;
}
STRPTR _h5_atr_nombre(LONG h, LONG id, LONG i)
{
    return (STRPTR)_H5N((_H5 *)h, id)->an[i];
}
STRPTR _h5_atr_valor(LONG h, LONG id, LONG i)
{
    char *t = _H5N((_H5 *)h, id)->av[i];
    return _dash_str_dup((STRPTR)(t ? t : ""), TRUE);
}
STRPTR _h5_doctype_de(LONG h)
{
    char *t = ((_H5 *)h)->doctype;
    return (STRPTR)(t ? t : "");
}
LONG _h5_form_de(LONG h, LONG id)
{
    return _H5N((_H5 *)h, id)->form;
}
LONG _h5_modo_de(LONG h)
{
    return (LONG)((_H5 *)h)->modo;
}

/* ==== lib/documento.dash ==== */
static int _documento_por_js_c(_Dash_Nodo *doc, _Dash_Nodo *n) { return documento_maquetar_por_js(doc, n) ? 1 : 0; }
static int _documento_estilo_c(_Dash_Nodo *doc, _Dash_Nodo *n) { return documento_estilo_por_js(doc, n) ? 1 : 0; }
/* (por aqui y no directas: en el escritorio, un Int de Dash es de 64 bits y LONG, de 32) */
static LONG _documento_desborde_c(_Dash_Nodo *doc, _Dash_Nodo *n, LONG lado) { return (LONG)documento_desborde(doc, n, lado); }
static _Dash_Nodo *_documento_en_punto_c(_Dash_Nodo *doc, LONG x, LONG y, LONG desde) { return documento_en_punto(doc, x, y, desde); }
void _documento_enganchar(void)
{
    jsdom_al_pedir_caja = _documento_por_js_c;
    jsdom_al_pedir_estilo = _documento_estilo_c;
    _doc_desborde = _documento_desborde_c;
    _doc_en_punto = _documento_en_punto_c;
}
