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
#pragma weak documento_rodar
#pragma weak documento_rodado
#pragma weak documento_letras
#pragma weak documento_lienzo_letra
#pragma weak documento_lienzo_version
#pragma weak documento_lienzo_imagen
#pragma weak documento_lienzo_estado
#pragma weak dom_olvidar_toques
#pragma weak jsdom_modulo_url
#pragma weak jsdom_modulo_traer
#pragma weak jsdom_modulo_pedir
#pragma weak jsdom_red_tic
#pragma weak jsdom_leido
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

/* is a program with that number (temporal_marca) still running? In doubt, yes: its files stay */
#ifdef _WIN32
__declspec(dllimport) void *__stdcall OpenProcess(unsigned long, int, unsigned long);
__declspec(dllimport) int __stdcall GetExitCodeProcess(void *, unsigned long *);
__declspec(dllimport) int __stdcall CloseHandle(void *);
__declspec(dllimport) unsigned long __stdcall GetLastError(void);
#elif !defined(__amigaos__)
#include <errno.h>
#include <signal.h>
#endif
#ifdef __amigaos4__
/* (its exec has no TaskReady and TaskWait to walk: dos.library tells its processes) */
static LONG temporal_es(struct Hook *h, APTR marca, struct Process *p) {
    return (LONG)(((ULONG)p >> 3) % 100000) == (LONG)marca;
}
#endif
LONG temporal_vivo(LONG marca) {
#ifdef __amigaos4__
    struct Hook h;
    memset(&h, 0, sizeof h);
    h.h_Entry = (HOOKFUNC)temporal_es;
    return marca == temporal_marca() || ProcessScan(&h, (APTR)marca, 0) != 0;
#elif defined(__amigaos__)
    struct List *l[2];
    struct Node *n;
    LONG hay = marca == temporal_marca(), i;
    l[0] = &SysBase->TaskReady;
    l[1] = &SysBase->TaskWait;
    Disable();
    for (i = 0; i < 2 && !hay; i++)
        for (n = l[i]->lh_Head; n->ln_Succ && !hay; n = n->ln_Succ) hay = (LONG)(((ULONG)n >> 3) % 100000) == marca;
    Enable();
    return hay;
#elif defined(_WIN32)
    unsigned long k;
    for (k = 0; k < 12; k++) {
        unsigned long que = 0;
        void *p = OpenProcess(0x1000, 0, ((unsigned long)marca + k * 100000) * 4);   /* QUERY_LIMITED_INFORMATION */
        if (!p) {
            if (GetLastError() == 5) return 1;   /* (de otro usuario) */
            continue;
        }
        if (!GetExitCodeProcess(p, &que)) que = 259;
        CloseHandle(p);
        if (que == 259) return 1;                /* STILL_ACTIVE */
    }
    return 0;
#else
    long k;
    for (k = 0; k < 42; k++) {                   /* (el mayor n�mero de proceso de Linux: 4194304) */
        long p = marca + k * 100000L;
        if (p > 0 && (kill((pid_t)p, 0) == 0 || errno == EPERM)) return 1;
    }
    return 0;
#endif
}

/* ==== lib/privado.dash ==== */
/* a file (crear 1) or a drawer (2) of the program that only its owner can read or change; made empty if it is not there
   (0: only if it is). Only Linux and macOS have other users in the permissions of a file; elsewhere, nothing to do */
#if !defined(__amigaos__) && !defined(_WIN32)
#include <sys/stat.h>
#endif
LONG privado_poner(const char *nombre, LONG crear) {
#if defined(__amigaos__) || defined(_WIN32)
    return 1;
#else
    char real[1024];
    struct stat st;
    BPTR l = Lock((CONST_STRPTR)nombre, ACCESS_READ), f;
    LONG bien;
    if (!l) {
        mode_t antes;
        if (!crear) return 0;
        antes = umask(077);
        if (crear == 2) l = CreateDir((CONST_STRPTR)nombre);
        else if ((f = Open((CONST_STRPTR)nombre, MODE_NEWFILE))) {
            Close(f);
            l = Lock((CONST_STRPTR)nombre, ACCESS_READ);
        }
        umask(antes);
        if (!l) return 0;
    }
    bien = NameFromLock(l, (STRPTR)real, sizeof real) && stat(real, &st) == 0;
    UnLock(l);
    if (!bien) return 0;
    return !(st.st_mode & 077) || chmod(real, st.st_mode & 0700) == 0;
#endif
}

/* ==== lib/datos.dash ==== */
/* Can this drawer be written? On the Amiga, what its disk says of itself (Info): only write-protected is no; a full one or
   one still validating is yes. On Linux and macOS, the permissions and the mount; Windows only knows by trying */
LONG cajon_escribible(const char *cajon) {
#ifdef __amigaos__
    struct InfoData *id;
    LONG bien = 0;
    BPTR l = Lock((CONST_STRPTR)cajon, ACCESS_READ);
    if (!l) return 0;
    /* (InfoData, on a multiple of 4) */
    id = (struct InfoData *)AllocVec(sizeof *id, MEMF_PUBLIC | MEMF_CLEAR);
    if (id) {
        bien = !Info(l, id) || id->id_DiskState != ID_WRITE_PROTECTED;
        FreeVec(id);
    }
    UnLock(l);
    return bien;
#elif defined(_WIN32)
    char f[600];
    size_t n = strlen(cajon);
    BPTR fh;
    if (!n || n > sizeof f - 40) return 0;
    sprintf(f, "%s%sTachyon-%lu.tmp", cajon, cajon[n - 1] == ':' || cajon[n - 1] == '/' ? "" : "/",
            (unsigned long)GetCurrentProcessId());
    fh = Open((CONST_STRPTR)f, MODE_NEWFILE);
    if (!fh) return 0;
    Close(fh);
    DeleteFile((CONST_STRPTR)f);
    return 1;
#else
    char real[1024];
    LONG bien;
    BPTR l = Lock((CONST_STRPTR)cajon, ACCESS_READ);
    if (!l) return 0;
    bien = NameFromLock(l, (STRPTR)real, sizeof real) && access(real, W_OK) == 0;
    UnLock(l);
    return bien;
#endif
}
/* Is this drawer on the same volume as RAM:? (Amiga; elsewhere, no) */
LONG cajon_en_ram(const char *cajon) {
#ifdef __amigaos__
    LONG si = 0;
    BPTR r = Lock((CONST_STRPTR)"RAM:", ACCESS_READ), l;
    if (!r) return 0;
    l = Lock((CONST_STRPTR)cajon, ACCESS_READ);
    if (l) {
        si = SameLock(l, r) != LOCK_DIFFERENT;
        UnLock(l);
    }
    UnLock(r);
    return si;
#else
    return 0;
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
#if !defined(__amigaos__) || defined(__PPC__)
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
#ifdef __amigaos__
#define JS_MEMORIA_MAX (256L * 1024 * 1024)
#else
/* (Linux and Windows: a YouTube video page goes past 256 MB, and Tachyon said "low memory" on a PC with 62 GB) */
#define JS_MEMORIA_MAX (1024L * 1024 * 1024)
#endif
static size_t _js_memoria_tope(void) {
    ULONG libre = AvailMem(MEMF_ANY), tope = libre / 3 * 2;
    if (tope < (ULONG)JS_MEMORIA) tope = JS_MEMORIA;
    if (tope > (ULONG)JS_MEMORIA_MAX) tope = JS_MEMORIA_MAX;
    return (size_t)tope & ~(size_t)1;
}
static size_t _js_pila_tope(void) {
#ifdef __amigaos__
    struct Task *yo = FindTask(NULL);
#ifdef __MORPHOS__
    /* (la del código de PowerPC: tc_SPLower y tc_SPUpper son allí la del 68000) */
    ULONG pila = (ULONG)yo->tc_ETask->PPCSPUpper - (ULONG)yo->tc_ETask->PPCSPLower;
#else
    ULONG pila = (ULONG)yo->tc_SPUpper - (ULONG)yo->tc_SPLower;
#endif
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
/* Le queda poca pila a lo que se maqueta? (lib/maqueta.dash deja de bajar por lo anidado antes de quedarse sin ella) */
#if !defined(__amigaos__) && !defined(_WIN32)
#include <pthread.h>
extern int pthread_getattr_np(pthread_t, pthread_attr_t *);
#endif
LONG pila_justa(void) {
#ifdef __amigaos__
    struct Task *yo = FindTask(NULL);
#ifdef __MORPHOS__
    ULONG bajo = (ULONG)yo->tc_ETask->PPCSPLower;
#else
    ULONG bajo = (ULONG)yo->tc_SPLower;
#endif
    ULONG sp = (ULONG)__builtin_frame_address(0), queda = 96 * 1024, toda = (ULONG)yo->tc_SPUpper - bajo;
    if (toda < 4 * queda) queda = toda / 4;
    return sp > bajo && sp - bajo < queda;
#elif defined(_WIN32)
    ULONG_PTR bajo = 0, alto = 0, sp = (ULONG_PTR)__builtin_frame_address(0);
    GetCurrentThreadStackLimits(&bajo, &alto);
    return sp > bajo && sp - bajo < (alto - bajo) / 4;
#else
    static char *bajo = NULL;
    static size_t toda = 0;
    char *sp = (char *)__builtin_frame_address(0);
    if (!toda) {
        pthread_attr_t a;
        void *p = NULL;
        if (!pthread_getattr_np(pthread_self(), &a)) {
            pthread_attr_getstack(&a, &p, &toda);
            pthread_attr_destroy(&a);
        }
        bajo = (char *)p;
        if (!toda) toda = 1;
    }
    return bajo && sp > bajo && (size_t)(sp - bajo) < toda / 4;
#endif
}
typedef struct _JsMotorS {
    JSRuntime *rt;
    JSContext *ctx;
    char *error;
    void *extra;                                  /* other modules' data (lib/jsdom.dash) */
    void (*liberar_extra)(struct _JsMotorS *m);   /* called before the context is freed */
    APTR pool;                                    /* where its memory comes from (_jm_malloc) */
    struct _JsMotorS *otro;                       /* los dem�s motores vivos (_js_vivos) */
} _JsMotor;
static _JsMotor *_js_vivos = NULL;
static STRPTR (*_js_blob_de)(STRPTR) = NULL;
static LONG (*_js_patron_de)(STRPTR, STRPTR) = NULL;
static STRPTR _js_blob_datos(STRPTR direccion);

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
/* The limit counts from the last change the script made to the page (_js_obra, _jsdom_cambio): a long job that is building
   the page goes on (YouTube's took more than 120 s on a PiStorm; cut half way, only its empty boxes were left) and a loop
   that does nothing is cut as before. In all, no more than JS_VECES times the limit. js_parar: the user asked for it */
#define JS_VECES 8
static ULONG _js_obra = 0, _js_obra_vista = 0, _js_avance = 0, _js_corte = 0;
static int _js_pedido = 0;
static void _js_empieza(void) { _js_desde = _js_avance = _js_ms(); _js_obra_vista = _js_obra; _js_pedido = 0; _js_avisado = 0; _js_extra = 0; _jm_marca = _jm_sin_memoria; }
/* El tiempo que la página ha tenido el JavaScript ocupado de un tirón (vueltas de JS_ATASCO ms o más: un script de
   900 KB en un PiStorm son 15 s; la prueba de trabajo de un reCAPTCHA, 50): mientras, no entran ni sus mensajes, ni
   sus respuestas, ni sus otros temporizadores. Los límites de espera de la página (setTimeout largos) no lo cuentan:
   __dashweb_atasco(), en lib/jsdom_preludio.js. Cada entrada desde fuera va entre _js_entra y _js_sale */
#define JS_ATASCO 500
static ULONG _js_atasco = 0, _js_entro = 0;
static int _js_hondo = 0;
static void _js_entra(void) { if (_js_hondo++ == 0) _js_entro = _js_ms(); }
static void _js_sale(void)
{
    if (--_js_hondo == 0) {
        ULONG t = _js_ms() - _js_entro;
        if (t >= JS_ATASCO) _js_atasco += t;
    }
}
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
static ULONG _js_margen_t = 0;
static void _js_margen(JSRuntime *rt);
#if defined(JS_PERFIL) && !defined(__amigaos__)
static void _jp_mirar(JSRuntime *rt);
#endif
static int _js_interrumpir(JSRuntime *rt, void *o) {
    ULONG t;
#if defined(JS_PERFIL) && !defined(__amigaos__)
    _jp_mirar(rt);
#endif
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
    t = _js_ms();
    if (t - _js_margen_t >= 250UL) {
        _js_margen_t = t;
        _js_margen(rt);
    }
    if (_js_tope <= 0 && !_js_pedido)
        return 0;
    if (_js_avisado) {
        if (t - _js_corte <= 5000UL)
            return 0;
        JS_SetInterruptCatchable(rt, 0);
        return 1;
    }
    if (_js_obra != _js_obra_vista) {
        _js_obra_vista = _js_obra;
        _js_avance = t;
    }
    if (!_js_pedido && t - _js_avance <= (ULONG)(_js_tope + _js_extra) * 1000UL &&
        t - _js_desde <= (ULONG)(_js_tope * JS_VECES + _js_extra) * 1000UL)
        return 0;
    _js_cortado = 1;
    _js_avisado = 1;
    _js_corte = t;
    JS_SetInterruptCatchable(rt, 1);
    return 1;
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
    struct Node *h;
    /* (AmigaOS 4 y MorphOS, exec 50 o m�s: sus charcos son de otra forma, y mirarlos por dentro tumba el programa) */
    if (((struct Library *)SysBase)->lib_Version >= 50) return;
    h = (struct Node *)((struct MinList *)pool)->mlh_Head;
    if (h->ln_Succ && h->ln_Type == NT_MEMORY
        && (UBYTE *)((struct MemHeader *)h)->mh_Lower == (UBYTE *)h + sizeof(struct MemHeader) + 4)
        *(ULONG *)((UBYTE *)h + sizeof(struct MemHeader)) = 0;
}
#endif
static ULONG _jm_reserva = 0, _jm_desde = 0;
/* (la chip no cuenta, si hay fast: es de la pantalla y del sonido; como memoria_libre de lib/memoria.dash) */
static ULONG _jm_cual = MEMF_ANY;
static int _jm_hay(size_t n) {
    if (_jm_reserva == 0) {
        ULONG r;
#ifdef __amigaos__
        if (AvailMem(MEMF_FAST | MEMF_TOTAL) > 0) _jm_cual = MEMF_FAST;
#endif
        r = AvailMem(_jm_cual | MEMF_TOTAL) / 16;
        _jm_reserva = r < 512UL * 1024 ? 512UL * 1024 : r > 6UL * 1024 * 1024 ? 6UL * 1024 * 1024 : r;
    }
    _jm_desde += n;
    if (_jm_desde < 64UL * 1024 && n < 16UL * 1024) return 1;
    _jm_desde = 0;
    return AvailMem(_jm_cual) > _jm_reserva + n;
}
/* Dos pools por motor: el de siempre (charcos de 512 KB) y, si un charco nuevo de esos ya no cabe seguido (la memoria
   del Amiga troceada: con YouTube, 57 MB libres pero ningún bloque de más de ~800 KB, y QuickJS daba decenas de "out
   of memory"; tarea 66), otro de charcos de 64 KB. El bit alto del tamaño de la cabecera dice de cuál es cada bloque. */
#define _JM_CHICO 0x80000000UL
#define _JM_CHARCO_CHICO (64UL * 1024)
#define _JM_SOLO_CHICO (16UL * 1024)
/* (estado: el JSMallocState de su motor, el último que pasó QuickJS; js_memoria lee de ahí lo que lleva) */
typedef struct {
    APTR grande, chico;
    JSMallocState *estado;
    size_t maximo;          /* lo más que ha llevado: lo que suelta QuickJS se queda casi todo en los charcos (js_hueco) */
} _JmPools;
/* La basura espera a que el motor crezca la mitad de lo que lleva. Con 30 MB eran 15 más, y con poca memoria se paraba el
   JavaScript de la página sin haberla recogido: como mucho, un cuarto de lo que queda libre */
static void _js_margen(JSRuntime *rt) {
    ULONG libre = AvailMem(_jm_cual), m;
    m = libre > _jm_reserva ? (libre - _jm_reserva) / 4 : 0;
    JS_SetGCMargin(rt, m < 512UL * 1024 ? 512UL * 1024 : m);
}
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
/* (js_fallar, para las pruebas: una de cada tantas peticiones de QuickJS, como si no cupiera) */
static ULONG _jm_falla = 0, _jm_falla_n = 0;
void js_fallar(LONG cada, LONG desde) { _jm_falla = cada > 0 ? (ULONG)cada : 0; _jm_falla_n = desde > 0 ? (ULONG)desde : 0; }
static int _jm_cabe(JSMallocState *s, size_t n) {
    ULONG libre;
    if (_jm_falla && ++_jm_falla_n % _jm_falla == 0) return 0;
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
    if (s->malloc_size > ((_JmPools *)s->opaque)->maximo) ((_JmPools *)s->opaque)->maximo = s->malloc_size;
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

static int _js_rechazos_decir(void);
static int _js_rech_n;
/* The jobs waiting (Promise.then, async functions): run them all, up to a limit */
static void _js_trabajos(JSRuntime *rt) {
    JSContext *c;
    int i, v;
    ULONG marca = _jm_marca;
    _js_empieza();
    for (v = 0; v < 20; v++) {
        for (i = 0; i < 10000 && JS_ExecutePendingJob(rt, &c) > 0; i++) ;
        if (!_js_rech_n) break;
        /* (what a page does in unhandledrejection leaves jobs) */
        _jm_marca = marca;
        if (!_js_rechazos_decir()) break;
    }
    /* (la marca de lo que se evalu� antes, que a�n dir� su error: si se qued� sin memoria, que lo diga as�) */
    _jm_marca = marca;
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

/* Lo m�s largo que pasa a Dash, como RED_TEXTO de lib/red.dash: un texto de Dash de m�s de 16 MB acaba el programa, y una
   p�gina lo hace con 'a'.repeat(2e7). Lo que no cabe llega vac�o */
#define _JS_TEXTO_MAX 16000000
#define _js_enorme(v) (JS_TextLength(v) > _JS_TEXTO_MAX)

/* El texto de v si ya es Latin-1 (casi siempre), copiado de una vez (malloc); NULL si no lo es */
static char *_js_texto_ya(JSContext *ctx, JSValueConst v) {
    const char *s;
    size_t n;
    char *r;
    if (_js_enorme(v)) return (char *)calloc(1, 1);
    s = JS_ToLatin1(ctx, v);
    if (!s) return NULL;
    n = strlen(s) + 1;
    r = n > _JS_TEXTO_MAX ? (char *)calloc(1, 1) : (char *)malloc(n);      /* (un objeto: no se sabe hasta aqu�) */
    if (r && n <= _JS_TEXTO_MAX) memcpy(r, s, n);
    JS_FreeCString(ctx, s);
    return r;
}

/* A JS value as a Latin-1 C string (malloc; free it) */
static char *_js_texto(JSContext *ctx, JSValueConst v) {
    const char *s;
    char *r = _js_texto_ya(ctx, v);
    if (r) return r;
    s = JS_ToCString(ctx, v);
    if (!s) return NULL;
    r = (char *)malloc(strlen(s) + 1);
    if (r) { strcpy(r, s); _js_latin1(r); if (strlen(r) > _JS_TEXTO_MAX) *r = 0; }
    JS_FreeCString(ctx, s);
    return r;
}

/* Para lo que se compara y no se pinta (clases, id, nombres, selectores): en Latin-1 y lo que no cabe, con su marca ("_u53F0_"),
   como utf8_a_marcas de lib/texto.dash. selector: un caracter nulo es U+FFFD, como en el CSS; si no, el nulo tiene la suya
   (malloc) */
static char *_js_marcas(JSContext *ctx, JSValueConst v, int selector) {
    const unsigned char *p;
    const char *s;
    char *r, *q;
    size_t n = 0, i;
    int largo;
    r = _js_texto_ya(ctx, v);
    if (r) {
        largo = JS_TextLength(v);
        if (largo < 0 || largo > _JS_TEXTO_MAX || (size_t)largo <= strlen(r)) return r;
        free(r);
    }
    s = JS_ToCStringLen(ctx, &n, v);
    if (!s) return NULL;
    r = q = (char *)malloc(n * 8 + 1);
    p = (const unsigned char *)s;
    for (i = 0; r && i < n; ) {
        unsigned long c = p[i++];
        int mas = c >= 0xF0 ? 3 : c >= 0xE0 ? 2 : c >= 0xC0 ? 1 : 0;
        if (mas) c &= 0x3F >> mas;
        while (mas-- > 0 && i < n && (p[i] & 0xC0) == 0x80) c = (c << 6) | (p[i++] & 0x3F);
        if (!c && selector) c = 0xFFFD;
        if (c && c < 0x100) *q++ = (char)c;
        else q += sprintf(q, c > 0xFFFF ? "_u%06lX_" : "_u%04lX_", c);
    }
    if (r && q - r > _JS_TEXTO_MAX) q = r;
    if (r) *q = 0;
    JS_FreeCString(ctx, s);
    return r;
}

/* Lo mismo y, si algo no cabe en Latin-1 (desde U+0100: un primer byte desde 0xC4), también tal cual en UTF-8 en *u
   (malloc; si no, NULL), para el DOM (Nodo.unicode: lo lee así el JavaScript; WPT xhr responsedocument-decoding).
   Con un surrogate suelto (0xED 0xA0...), no: se queda como siempre (Acid3 68) */
static char *_js_texto_u(JSContext *ctx, JSValueConst v, char **u) {
    const char *s;
    const unsigned char *p;
    char *r = _js_texto_ya(ctx, v);
    *u = NULL;
    if (r) return r;
    s = JS_ToCString(ctx, v);
    if (!s) return NULL;
    for (p = (const unsigned char *)s; *p && *p < 0xC4; p++) ;
    if (*p) {
        for (; *p && !(p[0] == 0xED && p[1] >= 0xA0); p++) ;
        if (!*p && (const char *)p - s <= _JS_TEXTO_MAX) *u = strdup(s);
    }
    r = (char *)malloc(strlen(s) + 1);
    if (r) { strcpy(r, s); _js_latin1(r); if (strlen(r) > _JS_TEXTO_MAX) *r = 0; }
    JS_FreeCString(ctx, s);
    return r;
}

/* El texto de v en UTF-8 si lleva algun caracter nulo (malloc), con cada uno como C0 80 (y 1 y 2, que separan los atributos en
   Nodo.unicode, como C0 81 y C0 82); si no, NULL. t: el mismo en Latin-1, que se corta ahi. Los atributos lo guardan en
   Nodo.unicode, que es de donde los lee el JavaScript */
static char *_js_con_nulos(JSContext *ctx, JSValueConst v, const char *t) {
    const char *s;
    char *r = NULL;
    size_t n, i, k = 0, q = 0;
    int largo = JS_TextLength(v);
    if (largo < 0 || largo > _JS_TEXTO_MAX || !t || (size_t)largo <= strlen(t)) return NULL;
    s = JS_ToCStringLen(ctx, &n, v);
    if (!s) return NULL;
    for (i = 0; i < n; i++) if (s[i] >= 0 && s[i] < 3) k++;
    if (k && n + k <= _JS_TEXTO_MAX && memchr(s, 0, n) && (r = (char *)malloc(n + k + 1)) != NULL) {
        for (i = 0; i < n; i++) {
            if (s[i] < 0 || s[i] > 2) r[q++] = s[i];
            else { r[q++] = (char)0xC0; r[q++] = (char)(0x80 + s[i]); }
        }
        r[q] = 0;
    }
    JS_FreeCString(ctx, s);
    return r;
}

/* Y al reves: la cadena de JavaScript de un UTF-8 que puede llevar C0 80 */
static JSValue _js_de_unicode(JSContext *ctx, const char *u) {
    const char *p = strchr(u, 0xC0);
    size_t n = strlen(u), i, q = 0;
    char *b;
    JSValue r;
    if (!p) return JS_NewStringLen(ctx, u, n);
    b = (char *)malloc(n);
    if (!b) return JS_NewStringLen(ctx, u, n);
    for (i = 0; i < n; i++) {
        if ((unsigned char)u[i] == 0xC0 && u[i + 1]) b[q++] = (char)(u[++i] & 0x3F);
        else b[q++] = u[i];
    }
    r = JS_NewStringLen(ctx, b, q);
    free(b);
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
    {   /* (la excepción, para window.onerror: __dashweb_script_error la recoge) */
        JSValue g = JS_GetGlobalObject(ctx), f = JS_GetPropertyStr(ctx, g, "__dashweb_script_error");
        if (JS_IsFunction(ctx, f)) JS_DefinePropertyValueStr(ctx, g, "__dashweb_excepcion", JS_DupValue(ctx, ex), JS_PROP_CONFIGURABLE | JS_PROP_WRITABLE);
        JS_FreeValue(ctx, f);
        JS_FreeValue(ctx, g);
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
/* (para src_c/compresion.c, que va en su propio objeto) */
JSContext *js_contexto(LONG js) { return js ? ((_JsMotor *)js)->ctx : NULL; }
typedef struct { _JsMotor *m; JSContext *ctx; JSValue promesa, motivo; ULONG serie; } _JSRechazo;
static _JSRechazo _js_rech[_JS_RECHAZOS];
static int _js_rech_n;
static ULONG _js_rech_serie = 0;
static int _js_rech_dichas = 0;      /* (some told already: when somebody catches one, rejectionhandled) */
static void _js_rech_fuera(int i) {
    JS_FreeValue(_js_rech[i].ctx, _js_rech[i].promesa);
    JS_FreeValue(_js_rech[i].ctx, _js_rech[i].motivo);
    JS_FreeContext(_js_rech[i].ctx);
    _js_rech_n--;
    memmove(_js_rech + i, _js_rech + i + 1, sizeof(_JSRechazo) * (_js_rech_n - i));
}
static char *_js_rech_texto(JSContext *ctx, JSValueConst motivo);
/* call a function of the prelude with these: 1 if it returned true */
static int _js_rech_llamar(JSContext *ctx, const char *nombre, int argc, JSValueConst *argv) {
    JSValue g = JS_GetGlobalObject(ctx), f = JS_GetPropertyStr(ctx, g, nombre), r;
    int si = 0;
    if (JS_IsFunction(ctx, f)) {
        r = JS_Call(ctx, f, g, argc, argv);
        if (JS_IsException(r)) JS_FreeValue(ctx, JS_GetException(ctx));
        else si = JS_ToBool(ctx, r) == 1;
        JS_FreeValue(ctx, r);
    }
    JS_FreeValue(ctx, f);
    JS_FreeValue(ctx, g);
    return si;
}
/* the ones noted until now: unhandledrejection in the window, and to the output if the page does not cancel it. How many */
static int _js_rechazos_decir(void) {
    ULONG hasta = _js_rech_serie;
    int n = 0;
    while (_js_rech_n && (LONG)(_js_rech[0].serie - hasta) < 0) {
        _JSRechazo r = _js_rech[0];
        JSContext *c = r.m->ctx;
        JSValueConst a[2];
        char *s;
        r.ctx = JS_DupContext(r.ctx);
        r.promesa = JS_DupValue(r.ctx, r.promesa);
        r.motivo = JS_DupValue(r.ctx, r.motivo);
        _js_rech_fuera(0);
        n++;
        s = _js_rech_texto(r.ctx, r.motivo);
        a[0] = r.promesa;
        a[1] = r.motivo;
        /* (the ones of a Worker are only said) */
        if (c == r.ctx) _js_rech_dichas = 1;
        if (c != r.ctx || !_js_rech_llamar(c, "__dashweb_rechazo", 2, a)) {
            PutStr((CONST_STRPTR)"JS (promesa sin capturar): ");
            PutStr((CONST_STRPTR)(s ? s : "?"));
            PutStr((CONST_STRPTR)"\n");
        }
        free(s);
        JS_FreeValue(r.ctx, r.promesa);
        JS_FreeValue(r.ctx, r.motivo);
        JS_FreeContext(r.ctx);
    }
    return n;
}
/* the ones of a runtime that goes */
static void _js_rech_soltar(_JsMotor *m) {
    int i;
    for (i = 0; i < _js_rech_n; ) if (_js_rech[i].m == m) _js_rech_fuera(i); else i++;
}
/* what is said of a rejection: its reason and where it comes from */
static char *_js_rech_texto(JSContext *ctx, JSValueConst motivo) {
    char *t, *lugar = NULL, *p, *r;
    JSValue pila;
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
    return r;
}
/* the ones noted since the n0th with this reason, out: the promises inside a module that failed, whose error is told by
   the module itself */
static void _js_rech_quitar(JSContext *ctx, int n0, JSValueConst motivo) {
    int i;
    for (i = n0; i < _js_rech_n; ) if (JS_StrictEq(ctx, _js_rech[i].motivo, motivo)) _js_rech_fuera(i); else i++;
}
static void _js_rechazo(JSContext *ctx, JSValueConst promesa, JSValueConst motivo, JS_BOOL atendida, void *op) {
    int i;
    if (atendida) {
        for (i = 0; i < _js_rech_n; i++)
            if (JS_VALUE_GET_PTR(_js_rech[i].promesa) == JS_VALUE_GET_PTR(promesa)) { _js_rech_fuera(i); return; }
        if (_js_rech_dichas && ctx == ((_JsMotor *)op)->ctx) _js_rech_llamar(ctx, "__dashweb_recogida", 1, &promesa);
        return;
    }
    if (_js_rech_n == _JS_RECHAZOS) _js_rechazos_decir();
    if (_js_rech_n == _JS_RECHAZOS) return;
    _js_rech[_js_rech_n].m = op;
    _js_rech[_js_rech_n].ctx = JS_DupContext(ctx);
    _js_rech[_js_rech_n].promesa = JS_DupValue(ctx, promesa);
    _js_rech[_js_rech_n].motivo = JS_DupValue(ctx, motivo);
    _js_rech[_js_rech_n++].serie = _js_rech_serie++;
}
#ifdef JS_PERFIL
/* the profile's samples: a VBlank interrupt server (50 a second) while a runtime lives */
#ifndef __amigaos__
/* (on a PC, a timer of the main thread's CPU time, 1000 a second. TACHYON_JS_PERFIL=from,to in seconds since the start: only
   those are counted, and at the end of them the heaviest functions are written) */
#include <signal.h>
#include <time.h>
#include <unistd.h>
#include <sys/syscall.h>
static JSRuntime *volatile _jp_rt = NULL;
static ULONG _jp_t0 = 0, _jp_de = 0, _jp_a = 0;
static int _jp_ya = 0;
static void _jp_senal(int s) {
    ULONG t = _js_ms() - _jp_t0;
    (void)s;
    if (_jp_rt && t >= _jp_de && t < _jp_a) JS_PerfilMuestra(_jp_rt);
}
static void _jp_empezar(JSRuntime *rt) {
    struct sigevent ev;
    struct itimerspec it;
    timer_t tm;
    const char *e = getenv("TACHYON_JS_PERFIL");
    double a = 0, b = 1e6;
    if (!_jp_t0) {
        _jp_t0 = _js_ms();
        if (e) sscanf(e, "%lf,%lf", &a, &b);
        _jp_de = (ULONG)(a * 1000); _jp_a = (ULONG)(b * 1000);
        signal(SIGPROF, _jp_senal);
        memset(&ev, 0, sizeof ev);
        ev.sigev_notify = SIGEV_THREAD_ID;
        ev.sigev_signo = SIGPROF;
        ev._sigev_un._tid = (int)syscall(SYS_gettid);
        if (!timer_create(CLOCK_THREAD_CPUTIME_ID, &ev, &tm)) {
            it.it_interval.tv_sec = it.it_value.tv_sec = 0;
            it.it_interval.tv_nsec = it.it_value.tv_nsec = 1000000;
            timer_settime(tm, 0, &it, NULL);
        }
    }
    _jp_rt = rt;
}
static void _jp_parar(JSRuntime *rt) { if (_jp_rt == rt) _jp_rt = NULL; }
static void _jp_mirar(JSRuntime *rt) {
    _JsMotor *m;
    if (_jp_ya || rt != _jp_rt || _js_ms() - _jp_t0 < _jp_a) return;
    _jp_ya = 1;
    for (m = _js_vivos; m && m->rt != rt; m = m->otro) ;
    if (m && m->ctx) JS_PerfilVolcar(m->ctx, 60);
    fflush(stdout);
}
#else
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
#endif
void js_perfil_volcar(LONG js, LONG cuantas)
{
#ifdef JS_PERFIL
    _JsMotor *m = (_JsMotor *)js;
    if (m) JS_PerfilVolcar(m->ctx, (int)cuantas);
#endif
}
static char *_js_mod_normalizar(JSContext *ctx, const char *base, const char *nombre, void *opaque);
static JSModuleDef *_js_mod_cargar(JSContext *ctx, const char *nombre, void *opaque, JSValueConst atributos);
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
        JS_SetHostPromiseRejectionTracker(m->rt, _js_rechazo, m);
        JS_SetInterruptHandler(m->rt, _js_interrumpir, NULL);
        /* las funciones largas de los scripts de más de 4 KB, al llamarlas por primera vez (quickjs/js_perezosa.h): una
           página llama a una parte de lo que trae. TACHYON_JS_ENTERO (variable de entorno), todo de una vez */
        JS_SetLazyFunctions(m->rt, getenv("TACHYON_JS_ENTERO") ? 0 : 4096);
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
    _js_blob_de = _js_blob_datos;
    m->otro = _js_vivos;
    _js_vivos = m;
    return (LONG)m;
}
/* lib/temporal.dash: lo de una direcci�n blob: (URL.createObjectURL) como direcci�n data: en base64, para lo que no pide el
   JavaScript (una <img>, un fondo, una hoja, un import); "" si no existe. La tiene uno de los motores vivos: cada una
   lleva un n�mero al azar, y las de otra pesta�a no se confunden */
static const char _js_b64[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
static size_t _js_a_base64(char *t, const uint8_t *d, size_t len)
{
    size_t i, k = 0;
    for (i = 0; i < len; i += 3) {
        ULONG x = (ULONG)d[i] << 16 | (i + 1 < len ? (ULONG)d[i + 1] << 8 : 0) | (i + 2 < len ? d[i + 2] : 0);
        t[k++] = _js_b64[x >> 18];
        t[k++] = _js_b64[x >> 12 & 63];
        t[k++] = i + 1 < len ? _js_b64[x >> 6 & 63] : '=';
        t[k++] = i + 2 < len ? _js_b64[x & 63] : '=';
    }
    t[k] = 0;
    return k;
}
static STRPTR _js_blob_datos(STRPTR direccion)
{
    _JsMotor *m;
    STRPTR r = NULL;
    for (m = _js_vivos; m && !r; m = m->otro) {
        JSContext *ctx = m->ctx;
        JSValue g = JS_GetGlobalObject(ctx), f = JS_GetPropertyStr(ctx, g, "__dashweb_blob_datos"), a, v;
        if (JS_IsFunction(ctx, f)) {
            a = JS_NewString(ctx, (const char *)direccion);
            v = JS_Call(ctx, f, g, 1, &a);
            JS_FreeValue(ctx, a);
            if (JS_IsException(v)) JS_FreeValue(ctx, JS_GetException(ctx));
            else if (JS_IsObject(v)) {
                JSValue tv = JS_GetPropertyUint32(ctx, v, 0), bv = JS_GetPropertyUint32(ctx, v, 1), ab;
                const char *tipo = JS_ToCString(ctx, tv);
                size_t off = 0, len = 0, por = 0, tam = 0;
                uint8_t *d = NULL;
                ab = JS_GetTypedArrayBuffer(ctx, bv, &off, &len, &por);
                if (JS_IsException(ab)) JS_FreeValue(ctx, JS_GetException(ctx));
                else { d = JS_GetArrayBuffer(ctx, &tam, ab); JS_FreeValue(ctx, ab); }
                if (tipo && (d || !len) && len < _JS_TEXTO_MAX / 4 * 3 - 1000 && strlen(tipo) < 1000) {
                    char *t = (char *)malloc(strlen(tipo) + 16 + (len + 2) / 3 * 4);
                    if (t) {
                        sprintf(t, "data:%s;base64,", tipo);
                        _js_a_base64(t + strlen(t), d ? d + off : (uint8_t *)"", len);
                        r = _dash_str_dup((STRPTR)t, TRUE);
                        free(t);
                    }
                }
                if (tipo) JS_FreeCString(ctx, tipo);
                JS_FreeValue(ctx, tv);
                JS_FreeValue(ctx, bv);
            }
            JS_FreeValue(ctx, v);
        }
        JS_FreeValue(ctx, f);
        JS_FreeValue(ctx, g);
    }
    return r ? r : _dash_str_dup((STRPTR)"", TRUE);
}
/* (por un puntero que pone js_nuevo: as� un programa sin JavaScript, con lib/temporal.dash, no pide QuickJS al enlazar) */
STRPTR js_blob_datos(STRPTR direccion)
{
    return _js_blob_de ? _js_blob_de(direccion) : _dash_str_dup((STRPTR)"", TRUE);
}
/* campo_patron(pattern, value) (lib/estilo.dash, :invalid): 1, the whole value matches the pattern of an <input>; 0, it
   does not; -1, not a valid expression, or a program without lib/documento.dash (which sets the pointer: the others do
   not ask for QuickJS when linking). With the regular expressions of QuickJS (the v flag, as HTML says), on a small
   engine of its own: the style of a page is worked out before its scripts, or without them. The last few answers are
   kept: a style is worked out many times */
LONG campo_patron(STRPTR patron, STRPTR valor)
{
    return _js_patron_de ? _js_patron_de(patron, valor) : -1;
}
#include "libregexp.h"
static LONG _js_patron_probar(JSContext *ctx, const char *patron, const char *valor, int solo)
{
    size_t n = strlen(patron);
    char *u = (char *)malloc(2 * n + 7), *q = u, err[64];
    uint8_t *bc, **cap;
    LONG r = -1;
    int len = 0;
    if (!u) return -1;
    if (!solo) { memcpy(q, "^(?:", 4); q += 4; }
    for (; *patron; patron++) {
        unsigned char c = (unsigned char)*patron;
        if (c < 128) *q++ = (char)c;
        else { *q++ = (char)(0xC0 | c >> 6); *q++ = (char)(0x80 | (c & 63)); }
    }
    if (!solo) { memcpy(q, ")$", 2); q += 2; }
    *q = 0;
    bc = lre_compile(&len, err, sizeof(err), u, (size_t)(q - u), LRE_FLAG_UNICODE_SETS, ctx);
    free(u);
    if (!bc) return -1;
    if (solo) r = 1;
    else if ((cap = (uint8_t **)calloc((size_t)lre_get_alloc_count(bc) + 1, sizeof(*cap)))) {
        r = lre_exec(cap, bc, (const uint8_t *)valor, 0, (int)strlen(valor), 0, ctx);
        if (r < 0) r = -1;
        free(cap);
    }
    lre_realloc(ctx, bc, 0);
    return r;
}
/* (an expression that goes round and round: as if it matched) */
static ULONG _js_patron_t0 = 0;
static int _js_patron_corta(JSRuntime *rt, void *o) { return _js_ms() - _js_patron_t0 > 250UL; }
static LONG _js_patron(STRPTR patron, STRPTR valor)
{
    static JSRuntime *rt = NULL;
    static JSContext *ctx = NULL;
    static struct { char *p, *v; LONG r; } sabidos[8];
    static int cual = 0;
    const char *p = (const char *)patron, *v = (const char *)valor;
    LONG r;
    int i;
    if (!p || !v) return -1;
    for (i = 0; i < 8; i++) if (sabidos[i].p && !strcmp(sabidos[i].p, p) && !strcmp(sabidos[i].v, v)) return sabidos[i].r;
    if (!ctx) {
        if (!rt && !(rt = JS_NewRuntime())) return -1;
        JS_SetMaxStackSize(rt, _js_pila_tope());
        JS_SetInterruptHandler(rt, _js_patron_corta, NULL);
        if (!(ctx = JS_NewContextRaw(rt))) return -1;
    }
    JS_UpdateStackTop(rt);
    _js_patron_t0 = _js_ms();
    /* (the pattern on its own first: "a)|(b" is not one, though it is between the brackets) */
    r = _js_patron_probar(ctx, p, v, 1);
    if (r > 0) r = _js_patron_probar(ctx, p, v, 0);
    i = cual;
    cual = (cual + 1) & 7;
    free(sabidos[i].p);
    free(sabidos[i].v);
    sabidos[i].p = strdup(p);
    sabidos[i].v = strdup(v);
    if (!sabidos[i].p || !sabidos[i].v) { free(sabidos[i].p); free(sabidos[i].v); sabidos[i].p = sabidos[i].v = NULL; }
    sabidos[i].r = r;
    return r;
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
/* El motor de quien importa, también desde un Worker (otro contexto, el mismo runtime): el módulo se pide con el origen
   de su página. 0 si no se sabe */
static LONG _js_mod_motor(JSContext *ctx)
{
    _JsMotor *m;
    for (m = _js_vivos; m; m = m->otro)
        if (m->rt == JS_GetRuntime(ctx)) return (LONG)m;
    return 0;
}
/* (los que se van a cargar en seguida, ya: llegan todos a la vez) */
static void _js_mod_pedir(JSContext *ctx, const char *nombre)
{
    if (jsdom_modulo_pedir) jsdom_modulo_pedir(_js_mod_motor(ctx), (STRPTR)nombre);
}
/* La clase de un import por su atributo type (HTML, "module type from module request"): 0 JavaScript, 1 json, 2 css,
   3 text; -1 si no vale */
static int _js_mod_clase(JSContext *ctx, JSValueConst atributos)
{
    static const char *const clases[] = { "", "json", "css", "text" };
    JSValue v;
    const char *t;
    int i, r = -1;
    if (!JS_IsObject(atributos)) return 0;
    v = JS_GetPropertyStr(ctx, atributos, "type");
    if (JS_IsUndefined(v)) return 0;
    t = JS_ToCString(ctx, v);
    JS_FreeValue(ctx, v);
    if (!t) return -1;
    for (i = 1; i < 4; i++) if (!strcmp(t, clases[i])) r = i;
    JS_FreeCString(ctx, t);
    return r;
}
static int _js_mod_atributos(JSContext *ctx, void *opaque, JSValueConst atributos)
{
    JSPropertyEnum *tab;
    uint32_t i, n;
    int r = 0;
    if (JS_GetOwnPropertyNames(ctx, &tab, &n, atributos, JS_GPN_ENUM_ONLY | JS_GPN_STRING_MASK)) return -1;
    for (i = 0; i < n; i++) {
        const char *k = JS_AtomToCString(ctx, tab[i].atom);
        if (!r && (!k || strcmp(k, "type"))) { r = -1; if (k) JS_ThrowTypeError(ctx, "Invalid attribute key \"%s\".", k); }
        if (k) JS_FreeCString(ctx, k);
    }
    JS_FreePropertyEnum(ctx, tab, n);
    if (!r && _js_mod_clase(ctx, atributos) < 0) { r = -1; JS_ThrowTypeError(ctx, "Import attribute \"type\" is not a valid module type"); }
    return r;
}
static int _js_mod_dato(JSContext *ctx, JSModuleDef *md)
{
    return JS_SetModuleExport(ctx, md, "default", JS_GetModulePrivateValue(ctx, md));
}
static JSModuleDef *_js_mod_cargar_dato(JSContext *ctx, const char *nombre, const char *t, int clase)
{
    JSModuleDef *md;
    JSValue v;
    if (clase == 1) v = JS_ParseJSON(ctx, t, strlen(t), nombre);
    else v = JS_NewString(ctx, t);
    if (clase == 2 && !JS_IsException(v)) {
        JSValue g = JS_GetGlobalObject(ctx), f = JS_GetPropertyStr(ctx, g, "__dashweb_modulo_css"), s = v;
        v = JS_Call(ctx, f, g, 1, &s);
        JS_FreeValue(ctx, s);
        JS_FreeValue(ctx, f);
        JS_FreeValue(ctx, g);
    }
    if (JS_IsException(v)) return NULL;
    md = JS_NewCModule(ctx, nombre, _js_mod_dato);
    if (!md) { JS_FreeValue(ctx, v); return NULL; }
    JS_AddModuleExport(ctx, md, "default");
    JS_SetModulePrivateValue(ctx, md, v);
    return md;
}
/* (un import de los últimos no llegó: su <script> avisa con error, no con load) */
static LONG _js_mod_falta = 0;
LONG js_modulo_falta(void) { return _js_mod_falta; }
static JSModuleDef *_js_mod_cargar(JSContext *ctx, const char *nombre, void *opaque, JSValueConst atributos)
{
    STRPTR t;
    char *fuente;
    JSValue v;
    JSModuleDef *md;
    int clase = _js_mod_clase(ctx, atributos);
    if (!jsdom_modulo_traer) { JS_ThrowReferenceError(ctx, "import sin documento: %s", nombre); return NULL; }
    t = jsdom_modulo_traer(_js_mod_motor(ctx), (STRPTR)nombre, clase < 0 ? 0 : clase);
    if (!t || (t[0] == 1 && !t[1])) {
        _js_mod_falta = 1;
        JS_ThrowTypeError(ctx, "Failed to fetch dynamically imported module: %s", nombre);
        return NULL;
    }
    if (clase > 0) return _js_mod_cargar_dato(ctx, nombre, (const char *)t, clase);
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
    JSValue v;
    int n0 = _js_rech_n;
    _js_mod_falta = 0;
    /* (uno que ya está, porque otro lo importó o por estar dos veces en la página, se ejecuta una sola vez: el trozo
       principal de Vite, que sus otros trozos importan, salía por duplicado) */
    if (JS_IsModuleLoaded(ctx, nombre)) v = JS_LoadModule(ctx, nombre, nombre);
    else {
        v = _jsc_compilar(ctx, fuente, largo, nombre, JS_EVAL_TYPE_MODULE);
        if (JS_IsException(v)) return v;
        _js_mod_meta(ctx, JS_VALUE_GET_PTR(v), nombre);
        v = JS_EvalFunction(ctx, v);
    }
    if (JS_IsException(v)) return v;
    if ((int)JS_PromiseState(ctx, v) == JS_PROMISE_REJECTED) {
        JSValue e = JS_PromiseResult(ctx, v);
        _js_rech_quitar(ctx, n0, e);
        JS_FreeValue(ctx, e);
    }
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
    _js_entra();
    _js_empieza();
    v = _js_modulo(m->ctx, fuente, strlen(fuente), nombre ? (const char *)nombre : "<module>", 1);
    free(fuente);
    _js_trabajos(m->rt);
    _js_sale();
    if (JS_IsException(v)) {
        m->error = _js_excepcion(m->ctx);
        if (!m->error) m->error = strdup("error");
        return (STRPTR)"";
    }
    return _dash_str_dup((STRPTR)"", TRUE);
}
/* Cach� en disco de los scripts ya compilados (JIT_PLAN.md, J0a: compilar es lo que m�s pesa en el Amiga; el
   reproductor de YouTube, 41 s de compilar en cada visita en el emulado como 68040). En PROGDIR:Tachyon.js/, un fichero
   por script, con su direcci�n y su suma por nombre: 512 como mucho y 32 MB (TACHYON_CACHE_JS_MB, variable de entorno);
   al pasarse, fuera los m�s viejos. Cabecera "TJS2", largo del texto, su suma, la compilaci�n de Tachyon, largo de la
   direcci�n y del bytecode; luego la direcci�n y el bytecode. Solo vale si coinciden la direcci�n entera (otra web no
   puede dejar un script para la de otro sitio aunque su suma coincida), el largo y la suma. Solo scripts de
   _JSC_MINIMO o m�s con direcci�n http(s); TACHYON_SIN_CACHE_JS (variable de entorno) la apaga.
   El bytecode va sin el texto del script (se tiene ya al leerlo: JS_ReadObjectText) y se guarda despu�s, con la p�gina
   quieta (js_cache_guardar, desde jsdom_temporizadores): as� lleva tambi�n las funciones a las que se ha llamado, que
   se compilan en su primera llamada (js_perezosa.h), y no se escribe en el disco mientras carga la p�gina. */
#define _JSC_FICHEROS 512
#define _JSC_MINIMO 16384
static ULONG _js_bc_compilacion(void);
static int _jsc_estado = -1;   /* -1: sin mirar; 0: apagada o sin carpeta; 1: lista */
static LONG _js_cache_js_leidos = 0;   /* scripts le�dos de la cach� (para las pruebas) */
/* Lo que est� por guardar: cada script o m�dulo compilado (o le�do, por si luego se compilan muchas m�s de sus
   funciones), con su funci�n de antes de ejecutarlo */
typedef struct _JscPendiente {
    struct _JscPendiente *sig;
    JSRuntime *rt;
    JSContext *ctx;
    JSValue obj, func;
    ULONG n, suma;
    int leido;
    char url[1];
} _JscPendiente;
static _JscPendiente *_jsc_pend = NULL;
static ULONG _jsc_ultimo = 0;          /* la hora de lo �ltimo compilado o le�do */
static int _jsc_escritos = 0;          /* desde el �ltimo repaso de la carpeta */
LONG js_cache_leidos(void) { return _js_cache_js_leidos; }
/* Ni leerla ni escribirla (la ventana privada, tarea 82i: sus ficheros dicen qu� webs se vieron) */
void js_cache_apagar(void) { _jsc_estado = 0; }
/* Otra carpeta para ella (lib/datos.dash: junto al programa no se puede escribir), antes de usarla */
static char _jsc_carpeta[80] = "PROGDIR:Tachyon.js";
void js_cache_en(const char *carpeta)
{
    if (strlen(carpeta) < sizeof(_jsc_carpeta)) strcpy(_jsc_carpeta, carpeta);
}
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
        l = Lock((STRPTR)_jsc_carpeta, ACCESS_READ);
        if (!l) l = CreateDir((STRPTR)_jsc_carpeta);
        if (l) { UnLock(l); _jsc_estado = 1; }
    }
    return _jsc_estado;
}
static void _jsc_fichero(char *f, const char *url, ULONG suma)
{
    ULONG h = suma;
    const char *p;
    for (p = url; *p; p++) h = h * 33 + (unsigned char)*p;
    sprintf(f, "%s/%08lx.bc", _jsc_carpeta, (unsigned long)h);
}
/* El script de esa direcci�n, ya compilado (una funci�n para JS_EvalFunction), o JS_UNDEFINED */
static JSValue _jsc_leer(JSContext *ctx, const char *url, const char *fuente, size_t n, ULONG suma)
{
    char f[112];
    BPTR fh;
    ULONG cab[6];
    size_t lu = strlen(url);
    JSValue v = JS_UNDEFINED;
    _jsc_fichero(f, url, suma);
    fh = Open((STRPTR)f, MODE_OLDFILE);
    if (!fh) return v;
    if (Read(fh, cab, sizeof(cab)) == sizeof(cab) && cab[0] == 0x544a5332UL && cab[1] == (ULONG)n && cab[2] == suma
        && cab[3] == _js_bc_compilacion() && cab[4] == (ULONG)lu && cab[5] > 0 && cab[5] < 64000000UL) {
        char *u = (char *)malloc(lu + 1);
        uint8_t *bc = NULL;
        if (u && Read(fh, u, (LONG)lu) == (LONG)lu) {
            u[lu] = 0;
            if (strcmp(u, url) == 0) {
                bc = (uint8_t *)malloc(cab[5]);
                if (bc && Read(fh, bc, (LONG)cab[5]) == (LONG)cab[5]) {
                    v = JS_ReadObjectText(ctx, bc, cab[5], JS_READ_OBJ_BYTECODE, fuente, n);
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
    int k = 0, i, quedan;
    BPTR l;
    if (v && *v >= '0' && *v <= '9')
        for (mb = 0; *v >= '0' && *v <= '9' && mb < 100000; v++) mb = mb * 10 + (*v - '0');
    if (mb < 1) mb = 1;
    tope = (ULONG)mb * 1048576UL;
    e = (struct Fichero *)malloc(sizeof(*e) * (_JSC_FICHEROS * 2));
    fib = (struct FileInfoBlock *)AllocDosObject(DOS_FIB, NULL);
    l = Lock((STRPTR)_jsc_carpeta, ACCESS_READ);
    if (e && fib && l && Examine(l, fib)) {
        while (k < _JSC_FICHEROS * 2 && ExNext(l, fib)) {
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
    quedan = k;
    while (e && (total > tope || quedan > _JSC_FICHEROS)) {
        int viejo = -1;
        char nom[112];
        for (i = 0; i < k; i++) {
            if (e[i].fuera) continue;
            if (viejo < 0 || e[i].f.ds_Days < e[viejo].f.ds_Days || (e[i].f.ds_Days == e[viejo].f.ds_Days
                && (e[i].f.ds_Minute < e[viejo].f.ds_Minute || (e[i].f.ds_Minute == e[viejo].f.ds_Minute
                && e[i].f.ds_Tick < e[viejo].f.ds_Tick)))) viejo = i;
        }
        if (viejo < 0) break;
        e[viejo].fuera = 1;
        total -= e[viejo].tam;
        quedan--;
        sprintf(nom, "%s/%s", _jsc_carpeta, e[viejo].n);
        DeleteFile((STRPTR)nom);
    }
    if (fib) FreeDosObject(DOS_FIB, fib);
    free(e);
}
/* Uno de los pendientes a su fichero, por un nombre aparte y luego al de verdad (dos Tachyon a la vez) */
static void _jsc_guardar(_JscPendiente *p)
{
    JSContext *ctx = p->ctx;
    char nom[112], nuevo[120];
    size_t largo = 0, lu = strlen(p->url);
    uint8_t *b;
    BPTR fh;
    ULONG cab[6];
    LONG bien;
    b = JS_WriteCompiled(ctx, &largo, p->obj, p->func, JS_WRITE_OBJ_NO_TEXT);
    if (!b) {
        JSValue x = JS_GetException(ctx);
        JS_FreeValue(ctx, x);
        return;
    }
    _jsc_fichero(nom, p->url, p->suma);
    strcpy(nuevo, nom);
    strcat(nuevo, ".nuevo");
    fh = Open((STRPTR)nuevo, MODE_NEWFILE);
    if (fh) {
        cab[0] = 0x544a5332UL; cab[1] = p->n; cab[2] = p->suma; cab[3] = _js_bc_compilacion(); cab[4] = (ULONG)lu;
        cab[5] = (ULONG)largo;
        bien = Write(fh, cab, sizeof(cab)) == sizeof(cab) && Write(fh, (APTR)p->url, (LONG)lu) == (LONG)lu
            && Write(fh, b, (LONG)largo) == (LONG)largo;
        Close(fh);
        if (bien) {
            DeleteFile((STRPTR)nom);
            bien = Rename((STRPTR)nuevo, (STRPTR)nom);
        }
        if (!bien) DeleteFile((STRPTR)nuevo);
        else _jsc_escritos++;
    }
    js_free(ctx, b);
}
/* Apunta un script reci�n compilado (o le�do) para guardarlo luego */
static void _jsc_apuntar(JSContext *ctx, JSValueConst v, const char *url, size_t n, ULONG suma, int leido)
{
    size_t lu = strlen(url);
    _JscPendiente *p = (_JscPendiente *)malloc(sizeof(*p) + lu), **q;
    _jsc_ultimo = _js_ms();
    if (!p) return;
    p->func = JS_CompiledFunction(ctx, v);
    if (JS_IsUndefined(p->func)) { free(p); return; }
    p->sig = NULL;
    p->rt = JS_GetRuntime(ctx);
    p->ctx = JS_DupContext(ctx);
    p->obj = JS_DupValue(ctx, v);
    p->n = (ULONG)n;
    p->suma = suma;
    p->leido = leido;
    strcpy(p->url, url);
    for (q = &_jsc_pend; *q; q = &(*q)->sig) ;
    *q = p;
}
/* El primero de los pendientes de rt, guardado y fuera de la lista: FALSE si no hab�a. El que sali� de la cach�, solo si
   desde entonces se ha compilado un buen trozo m�s de sus funciones; con memoria de sobra para el bytecode */
static int _jsc_siguiente(JSRuntime *rt, int guardar)
{
    _JscPendiente *p, **q;
    for (q = &_jsc_pend; *q && (*q)->rt != rt; q = &(*q)->sig) ;
    p = *q;
    if (!p) return FALSE;
    *q = p->sig;
    if (guardar && _jsc_lista() && (!p->leido || JS_LazyCompiled(p->func) > p->n / 32 + 2048)
        && AvailMem(MEMF_ANY | MEMF_LARGEST) > 2 * p->n + 4UL * 1024 * 1024)
        _jsc_guardar(p);
    JS_FreeValue(p->ctx, p->func);
    JS_FreeValue(p->ctx, p->obj);
    JS_FreeContext(p->ctx);
    free(p);
    if (_jsc_escritos) {
        for (p = _jsc_pend; p && p->rt != rt; p = p->sig) ;
        if (!p) { _jsc_escritos = 0; _jsc_recortar(); }
    }
    return TRUE;
}
/* Con la p�gina quieta (2 s sin compilar nada), uno de los que faltan por guardar en cada vuelta de los temporizadores.
   ms, lo que falta para el siguiente temporizador; devuelve lo que hay que esperar */
static LONG _jsc_reposo(JSRuntime *rt, LONG ms)
{
    _JscPendiente *p;
    LONG falta;
    for (p = _jsc_pend; p && p->rt != rt; p = p->sig) ;
    if (!p) return ms;
    falta = 2000 - (LONG)(_js_ms() - _jsc_ultimo);
    if (falta <= 0) {
        _jsc_siguiente(rt, TRUE);
        falta = 40;
    }
    return ms < 0 || falta < ms ? falta : ms;
}
/* Al irse la p�gina: los que faltan, mientras no pase de un segundo */
static void _jsc_acabar(JSRuntime *rt)
{
    ULONG t0 = _js_ms();
    while (_jsc_siguiente(rt, _js_ms() - t0 < 1000)) ;
}
/* Compilar (sin ejecutar) un script o un m�dulo (tipo: JS_EVAL_TYPE_GLOBAL o _MODULE) pasando por la cach�: lo de la
   cach� si est�; si no, lo compila y lo apunta para guardarlo */
static JSValue _jsc_compilar(JSContext *ctx, const char *fuente, size_t n, const char *nombre, int tipo)
{
    int cache = n >= _JSC_MINIMO && (strncmp(nombre, "http:", 5) == 0 || strncmp(nombre, "https:", 6) == 0) && _jsc_lista();
    ULONG suma = 0;
    JSValue v;
    if (cache) {
        _JscPendiente *p;
        /* (un m�dulo y un script del mismo texto se compilan distinto: otra suma) */
        suma = _jsc_suma(fuente, n) ^ (tipo == JS_EVAL_TYPE_MODULE ? 0x4d4f4455UL : 0);
        /* (hasta la 0.18, los de mas de 1 MB se guardaban sin su texto) */
        if (n > 1048576) suma ^= 0x54585431UL;
        /* (el mismo, ya compilado en esta p�gina para otro de sus contextos: un marco, un Worker) */
        for (p = _jsc_pend; p && !(p->rt == JS_GetRuntime(ctx) && p->suma == suma && p->n == (ULONG)n && strcmp(p->url, nombre) == 0); p = p->sig) ;
        v = p ? JS_CloneCompiled(ctx, p->ctx, p->obj, p->func) : _jsc_leer(ctx, nombre, fuente, n, suma);
        if (JS_IsException(v)) { JS_FreeValue(ctx, JS_GetException(ctx)); v = JS_UNDEFINED; }
        if (!JS_IsUndefined(v)) {
            if (!p) _jsc_apuntar(ctx, v, nombre, n, suma, TRUE);
            if (tipo == JS_EVAL_TYPE_MODULE && JS_ResolveModule(ctx, v) < 0) {
                JS_FreeValue(ctx, v);
                return JS_EXCEPTION;
            }
            _js_cache_js_leidos++;
            return v;
        }
    }
    v = JS_Eval(ctx, fuente, n, nombre, tipo | JS_EVAL_FLAG_COMPILE_ONLY);
    if (cache && !JS_IsException(v)) _jsc_apuntar(ctx, v, nombre, n, suma, FALSE);
    return v;
}

/* Compila y ejecuta un script en UTF-8 (fuente[n] a 0, como pide JS_Eval): el valor, o JS_EXCEPTION. Uno de mas de 1 MB, con 20 s
   mas por MB. Su texto se guarda como el de los demas (es uno para todas sus funciones, JSTexto): amazon.es mira con toString() si
   una funcion suya llama a la de su clase base. Compilar y ejecutar por separado, para js_ms_compilar (como JS_Eval sin
   COMPILE_ONLY). Lo usan js_evaluar y los scripts que anade la pagina (_jsdom_responder). */
static JSValue _js_compilar_correr(JSContext *ctx, const char *fuente, size_t n, const char *nombre)
{
    ULONG t0;
    JSValue v;
    if (n > 1048576)
        _js_extra = (LONG)(n / 1048576) * 20;
    t0 = _js_ms();
    /* (de la cach� en disco si ya se compil� otra vez; si no, se compila y se guarda) */
    v = _jsc_compilar(ctx, fuente, n, nombre, JS_EVAL_TYPE_GLOBAL);
    _js_compilado_ms = (LONG)(_js_ms() - t0);
    if (!JS_IsException(v))
        v = JS_EvalFunction(ctx, v);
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
/* ¿La excepción es que el código no está en UTF-8? Entonces se quita (no ha corrido nada) */
static int _js_mal_utf8(JSContext *ctx)
{
    JSValue e = JS_GetException(ctx), t = JS_IsObject(e) ? JS_GetPropertyStr(ctx, e, "message") : JS_UNDEFINED;
    const char *s = JS_IsString(t) ? JS_ToCString(ctx, t) : NULL;
    int si = s && !strcmp(s, "invalid UTF-8 sequence");
    if (s) JS_FreeCString(ctx, s);
    JS_FreeValue(ctx, t);
    if (si) JS_FreeValue(ctx, e);
    else JS_Throw(ctx, e);
    return si;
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
    _js_entra();
    _js_empieza();
    {
        /* con la memoria del JavaScript llena, una orden corta (un evento, vaciar algo) tiene 64 KB mas: sin ellos no cabia
           ni ella, y la pagina no podia ni soltar lo suyo */
        size_t tope, lleva, n = strlen(fuente);
        int justo;
        JS_GetMemoryLimit(m->rt, &tope, &lleva);
        justo = n < 2048 && tope < (size_t)-1 - 65536 && lleva + 65536 > tope;
        if (justo) JS_SetMemoryLimit(m->rt, tope + 65536);
        v = _js_compilar_correr(m->ctx, fuente, n, nombre ? (const char *)nombre : "<js>");
        if (justo) JS_SetMemoryLimit(m->rt, tope);
    }
    if (copia) free(fuente);
    _js_trabajos(m->rt);
    _js_sale();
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
extern const unsigned char *preludio_bc(void);
extern const unsigned long PRELUDIO_LARGO;
void js_preludio(LONG js)
{
    static int borrado = 0;
    _JsMotor *m = (_JsMotor *)js;
    const unsigned char *bc;
    JSValue f, v;
    if (!m) return;
    free(m->error);
    m->error = NULL;
    bc = preludio_bc();
    if (!bc) { m->error = strdup("out of memory"); return; }
    if (!borrado) {
        /* (hasta la 0.13.15 se compilaba aqui y se guardaba en ese fichero: ya no sirve) */
        BPTR l = Lock((STRPTR)"PROGDIR:Tachyon.bc", ACCESS_READ);
        borrado = 1;
        if (l) { UnLock(l); DeleteFile((STRPTR)"PROGDIR:Tachyon.bc"); }
    }
    _js_empieza();
    /* (sus funciones se leen en su primera llamada; y sin recolector: casi todo lo que crea se queda) */
    JS_HoldGC(m->rt, TRUE);
    f = JS_ReadObject(m->ctx, bc, PRELUDIO_LARGO, JS_READ_OBJ_BYTECODE | JS_READ_OBJ_DEFERRED);
    v = JS_IsException(f) ? f : JS_EvalFunction(m->ctx, f);
    JS_HoldGC(m->rt, FALSE);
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
/* js_recoger(js): la basura del motor, ya; los bytes que ha soltado */
LONG js_recoger(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
    size_t tope, antes, ahora;
    ULONG libre;
    if (!m) return 0;
    libre = AvailMem(_jm_cual);
    JS_GetMemoryLimit(m->rt, &tope, &antes);
    JS_RunGC(m->rt);
    JS_GetMemoryLimit(m->rt, &tope, &ahora);
#ifndef _JS_GUARDAS
    if (m->pool) {
        /* (los charcos que han quedado vacíos ya son del sistema) */
        _JmPools *p = (_JmPools *)m->pool;
        ULONG mas = AvailMem(_jm_cual);
        mas = mas > libre ? mas - libre : 0;
        p->maximo = p->maximo > ahora + mas ? p->maximo - mas : ahora;
    }
#endif
    _js_margen(m->rt);
    return ahora < antes ? (LONG)(antes - ahora) : 0;
}
/* js_apretar(js, bytes): aprieta los textos de los scripts hasta soltar esos bytes; los que ha soltado, que casi todos vuelven
   al sistema (son bloques grandes, sin charco) */
LONG js_apretar(LONG js, LONG bytes)
{
    _JsMotor *m = (_JsMotor *)js;
    LONG n;
    if (!m || bytes <= 0) return 0;
    n = (LONG)JS_PackSources(m->rt, (size_t)bytes);
#ifndef _JS_GUARDAS
    if (m->pool && n > 0) {
        _JmPools *p = (_JmPools *)m->pool;
        p->maximo = p->maximo > (size_t)n ? p->maximo - n : 0;
        if (p->estado && p->maximo < p->estado->malloc_size) p->maximo = p->estado->malloc_size;
    }
#endif
    return n;
}
/* js_hueco(js): los bytes que el motor puede volver a pedir sin quitárselos al sistema (más o menos) */
LONG js_hueco(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
#ifndef _JS_GUARDAS
    if (m && m->pool && ((_JmPools *)m->pool)->estado) {
        _JmPools *p = (_JmPools *)m->pool;
        return p->maximo > p->estado->malloc_size ? (LONG)(p->maximo - p->estado->malloc_size) : 0;
    }
#endif
    return 0;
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
    if (m && m->rt) {
        JS_SetModuleLoaderFunc2(m->rt, _js_mod_normalizar, _js_mod_cargar, _js_mod_atributos, NULL);
        JS_SetModuleAskFunc(m->rt, _js_mod_pedir);
    }
    _js_red_tic = (void (*)(void))jsdom_red_tic;
}
void js_red(LONG si)
{
    _js_red = si != 0;
}
/* The script that is running is cut at its next look (from the function of js_red: nothing else runs meanwhile) */
void js_parar(void)
{
    _js_pedido = 1;
}
LONG js_faltas_memoria(void)
{
    return (LONG)_jm_sin_memoria;
}
/* El JSON de t[desde:fin], en UTF-8, a la variable global "nombre" (de DeltaSoft-Amiga, tachyon-zorro). JS_ParseJSON
   quiere un cero al final: va una copia */
LONG js_json(LONG js, STRPTR nombre, STRPTR t, LONG desde, LONG fin)
{
    _JsMotor *m = (_JsMotor *)js;
    JSValue v, g;
    char *c;
    if (!m || !t || desde < 0 || fin <= desde || (size_t)fin > strlen((const char *)t)) return 0;
    c = (char *)malloc((size_t)(fin - desde) + 1);
    if (!c) return 0;
    memcpy(c, (const char *)t + desde, (size_t)(fin - desde));
    c[fin - desde] = 0;
    _js_empieza();
    v = JS_ParseJSON(m->ctx, c, (size_t)(fin - desde), "<json>");
    free(c);
    if (JS_IsException(v)) {
        /* (el motivo, para js_error) */
        if (m->error) free(m->error);
        m->error = _js_excepcion(m->ctx);
        return 0;
    }
    g = JS_GetGlobalObject(m->ctx);
    JS_SetPropertyStr(m->ctx, g, (const char *)nombre, v);
    JS_FreeValue(m->ctx, g);
    return 1;
}
STRPTR js_error(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
    return (STRPTR)(m && m->error ? m->error : "");
}
void js_liberar(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
    _JsMotor **q;
    if (!m) return;
    for (q = &_js_vivos; *q; q = &(*q)->otro) if (*q == m) { *q = m->otro; break; }
    _jsc_acabar(m->rt);
#ifndef JS_PERFIL
    /* (con todo en su pool, nada de ir soltando objeto a objeto: el recolector entero y miles de FreePooled, que con
       GitHub pesaban un 4 % de la visita; solo los finalizadores de aqu�, que sueltan los nodos y los lienzos) */
    if (m->pool) JS_AbandonRuntime(m->rt);
#endif
    _js_rech_soltar(m);
    if (m->liberar_extra) m->liberar_extra(m);
#ifndef JS_PERFIL
    if (m->pool) {
        JS_AbandonRuntime(m->rt);
        _jm_pool_borrar(m->pool);
        free(m->error);
        _BAJO_FREE(m);
        return;
    }
#endif
#ifdef JS_PERFIL
    _jp_parar(m->rt);
#endif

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
#include "letras_disco.c"
#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif
#define LZ_CACHE 8
#define LZ_RAYAS 32
/* Lo que comparten varios estados (save) o varios lienzos: con su cuenta de usos (src_c/lienzo.c) */
typedef struct { LONG refs, w, h; UBYTE *p; } _LzImagen;             /* RGBA sin alfa previo */
typedef struct {
    LONG refs, tipo;             /* 1 lineal, 2 radial, 3 conico, 4 patron */
    double c[6], m[6];
    LONG n, cap;
    double *pos;                 /* las paradas del degradado */
    ULONG *col;
    _LzImagen *im;               /* la del patron, y si se repite */
    LONG rx, ry;
    void *obj;                   /* su objeto de JavaScript, mientras viva */
} _LzPintura;
typedef struct { LONG refs; UBYTE m[4]; } _LzRecorte;                /* lo que deja pasar clip(), un byte por punto */
typedef struct { LONG refs, n; double v[4]; } _LzFiltro;                /* las cuentas de ctx.filter, seguidas (_lz_filtrar) */
typedef struct {
    double mu[6];
    ULONG relleno, trazo, sombra;
    double grosor, inglete, raya0, sdif, sox, soy, alfad;
    LONG cap, join, suave, nraya;
    double raya[LZ_RAYAS];
    _LzPintura *rp, *tp;         /* el degradado o patron de fillStyle y strokeStyle (NULL: su color) */
    _LzRecorte *rec;
    _LzFiltro *filtro;
    LONG alfa;
    LONG modo;                   /* globalCompositeOperation: su número en _lz_modos (0: source-over) */
} _LzEstado;
typedef struct _Lienzo {
    struct _Lienzo *sig;
    APTR nodo;
    LONG w, h, div, bw, bh;
    LONG solido;                 /* getContext("2d", {alpha: false}): nunca transparente, negro de salida */
    LONG w0, h0;                 /* los de width y height, que pueden ser 0 */
    UBYTE *rgb;
    UBYTE *opaco;                /* lo que tapa cada píxel (0: transparente, 255: opaco); rgb ya va mezclado con fondo */
    ULONG fondo;
    double m[6];                 /* la del usuario con el 1/div */
    _LzEstado e;
    _LzEstado *pila;
    LONG npila, cpila;
    double *px, *py;             /* el camino, en coordenadas del búfer */
    UBYTE *nuevo;                /* 1: empieza un subcamino; 2: lo cierra */
    LONG n, cap;
    double *ax, *ay;             /* el camino apartado mientras se pinta un Path2D */
    UBYTE *an;
    LONG apn, apc, hayap;
    LONG sucio, sx0, sy0, sx1, sy1;
    char clave[LZ_CACHE][48];
    ULONG valor[LZ_CACHE];
    LONG prox;
} _Lienzo;
static _Lienzo *_lienzos = NULL;
static LONG _lz_fino = 0;        /* (lo pone lienzo_fino, en src_c/lienzo.c) */

static void _lz_matriz(_Lienzo *l) {
    double k = 1.0 / l->div;
    LONG i;
    for (i = 0; i < 6; i++) l->m[i] = l->e.mu[i] * k;
}

static void _lz_e_coger(_LzEstado *e);
static void _lz_e_soltar(_LzEstado *e);

static void _lz_inicial(_Lienzo *l) {
    while (l->npila > 0) _lz_e_soltar(&l->pila[--l->npila]);
    _lz_e_soltar(&l->e);
    l->e.sombra = 0;
    l->e.inglete = 10; l->e.raya0 = 0; l->e.sdif = 0; l->e.sox = 0; l->e.soy = 0; l->e.alfad = 1;
    l->e.cap = 0; l->e.join = 0; l->e.suave = 1; l->e.nraya = 0;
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
    l->w0 = w < 0 ? 0 : w;
    l->h0 = h < 0 ? 0 : h;
    if (w < 1) w = 1;
    if (h < 1) h = 1;
    if (w > 4096) w = 4096;
    if (h > 4096) h = 4096;
    l->w = w;
    l->h = h;
    l->div = !_lz_fino && w * h > LZ_GRANDE ? 2 : 1;
    l->bw = (w + l->div - 1) / l->div;
    l->bh = (h + l->div - 1) / l->div;
    if (l->rgb) _BAJO_FREE(l->rgb);
    if (l->opaco) free(l->opaco);
    n = l->bw * l->bh;
    l->rgb = (UBYTE *)_BAJO_CALLOC(n * 3);
    l->opaco = (UBYTE *)calloc(n, 1);
    if (!l->opaco && l->rgb) { _BAJO_FREE(l->rgb); l->rgb = NULL; }
    if (l->solido && l->opaco) memset(l->opaco, 255, n);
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
    free(l->ax); free(l->ay); free(l->an);
    while (l->npila > 0) _lz_e_soltar(&l->pila[--l->npila]);
    _lz_e_soltar(&l->e);
    free(l->pila);
    _BAJO_FREE(l);
}

/* === Colores: "#rgb", "#rrggbb", "#rrggbbaa", rgb()/rgba() (con % o decimales), transparent y unos nombres === */

static LONG _lz_hex(char c) {
    if (c >= '0' && c <= '9') return c - '0';
    if (c >= 'a' && c <= 'f') return c - 'a' + 10;
    if (c >= 'A' && c <= 'F') return c - 'A' + 10;
    return -1;
}

/* Un color de CSS bien escrito, y no inherit ni nada que dependa del elemento */
static int _lz_color_vale(const char *s) {
    static const char *no[] = {"inherit", "initial", "unset", "revert", "revert-layer", NULL};
    LONG i;
    for (i = 0; no[i]; i++) if (!strncmp(s, no[i], strlen(no[i]))) return 0;
    /* (ni un punto sin cifra detras ni una coma de mas) */
    for (i = 0; s[i]; i++) {
        if (s[i] == '.' && (s[i + 1] < '0' || s[i + 1] > '9')) return 0;
        if (s[i] == ',') { LONG j = i + 1; while (s[j] == ' ') j++; if (s[j] == ')') return 0; }
    }
    return jsdom_valor_css_vale((STRPTR)"color", (STRPTR)s) != 0;
}

static ULONG _lz_leer_color2(const char *s, ULONG antes);
static ULONG _lz_leer_color(const char *s, ULONG antes) {
    const char *z = strchr(s, '(');
    if (z && !strchr(z, ')') && strlen(s) < 200) {
        /* (sin cerrar: CSS lo da por cerrado) */
        char b[204];
        sprintf(b, "%s)", s);
        return _lz_leer_color(b, antes);
    }
    return _lz_leer_color2(s, antes);
}
static ULONG _lz_leer_color2(const char *s, ULONG antes) {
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
                while (*q == ' ') q++;
                if ((*q < '0' || *q > '9') && !(*q == '.' && k == 3)) { ok = 0; break; }
                for (v[k] = 0; *q >= '0' && *q <= '9'; q++) if (v[k] < 100000) v[k] = v[k] * 10 + (*q - '0');
                f = 0; d = 1;
                if (*q == '.') {
                    q++;
                    if (*q < '0' || *q > '9') { ok = 0; break; }
                    for (; *q >= '0' && *q <= '9'; q++) if (d < 10000) { f = f * 10 + (*q - '0'); d *= 10; }
                }
                while (*q == ' ') q++;
                v[k] = k == 3 ? (v[k] * 255 + (f * 255 + d / 2) / d) : (v[k] + (f * 2 >= d ? 1 : 0));
                if (v[k] > 255) v[k] = 255;
                if (*q == ')') { k++; break; }
                if (*q != ',' || k == 3) { ok = 0; break; }
                q++;
            }
            if (ok && k >= 3 && *q == ')' && !q[1]) {
                if (k == 3) v[3] = 255;
                return ((ULONG)v[3] << 24) | (v[0] << 16) | (v[1] << 8) | v[2];
            }
        }
    }
    if (!strcmp(s, "transparent")) return 0;
    for (i = 0; i < (LONG)(sizeof(nombres) / sizeof(nombres[0])); i++)
        if (!strcmp(s, nombres[i].n)) return 0xFF000000UL | nombres[i].v;
    /* (hsl(), oklch(), color-mix()...: lib/color5.dash) */
    if (!_lz_color_vale(s)) return antes;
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
    LONG a = ((LONG)(c >> 24) * l->e.alfa + 127) / 255;
    return a + (a >> 7);
}

/* globalCompositeOperation (Compositing and Blending 1): los de Porter-Duff, lighter y copy, y los modos de mezcla
   (hue, saturation, color y luminosity, solo en src_c/lienzo.c: _lz_componer_fino) */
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
    LONG modo = l->e.modo, sa = a >= 256 ? 255 : (a * 255 + 128) >> 8, da = *o, fa, fb, oa, k, cs, cb, f;
    LONG src[3], fon[3];
    src[0] = r; src[1] = g; src[2] = b;
    fon[0] = (l->fondo >> 16) & 255; fon[1] = (l->fondo >> 8) & 255; fon[2] = l->fondo & 255;
    if (modo == LZ_BORRAR) { p[0] = (UBYTE)fon[0]; p[1] = (UBYTE)fon[1]; p[2] = (UBYTE)fon[2]; *o = l->solido ? 255 : 0; return; }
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
            for (i = 0; i < 256; i++) tabla[i] = (UBYTE)((i * ia + 127) >> 8);   /* (127: con lo de encima, nunca pasa de 255) */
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
    *o = (UBYTE)(((*o * (256 - a) + 127) >> 8) + ((255 * a + 128) >> 8));
    p[0] = (UBYTE)((p[0] * (256 - a) + r * a + 128) >> 8);
    p[1] = (UBYTE)((p[1] * (256 - a) + g * a + 128) >> 8);
    p[2] = (UBYTE)((p[2] * (256 - a) + b * a + 128) >> 8);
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
    if (nuevo) for (i = 1; i < n; i++) if (nuevo[i] & 1) ns++;
    ns++;
    if (ns > 1) {
        sub = (LONG *)malloc(ns * 2 * sizeof(LONG));
        sy = (double *)malloc(ns * 2 * sizeof(double));
        if (!sub || !sy) { free(sub); free(sy); return; }
    }
    for (ini = 0, s = 0; ini < n; ini = fin, s++) {
        for (fin = ini + 1; fin < n && !(nuevo && (nuevo[fin] & 1)); fin++) ;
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
    /* (tras closePath, el siguiente trazo empieza otro subcamino donde empezaba el cerrado) */
    if (!nuevo && l->n > 0 && (l->nuevo[l->n - 1] & 2)) _lz_anadir_b(l, l->px[l->n - 1], l->py[l->n - 1], 1);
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
    if (l->n < 2 || (l->nuevo[i] & 2)) return;
    while (i > 0 && !(l->nuevo[i] & 1)) i--;
    i = i == l->n - 1 ? i : (_lz_anadir_b(l, l->px[i], l->py[i], 0), l->n - 1);
    l->nuevo[i] |= 2;
}

/* Un arco de elipse, girada rot, como tramos rectos (mas cuanto mas grande en el bufer) */
static void _lz_elipse(_Lienzo *l, double cx, double cy, double rx, double ry, double rot, double a0, double a1, int contra) {
    double d = a1 - a0, r = (rx > ry ? rx : ry) * sqrt(fabs(l->m[0] * l->m[3] - l->m[1] * l->m[2])), t, cr = 1, sr = 0, x, y;
    LONG n, i;
    if (contra) d = -d;
    if (d >= 2 * M_PI) d = 2 * M_PI;
    else if (d < 0) d = 2 * M_PI - fmod(-d, 2 * M_PI);      /* (de -2 pi a 0, la vuelta entera, como los navegadores) */
    if (contra) d = -d;
    if (_lz_fino) { t = fabs(d) * sqrt(r) * 2.1; n = t > 2000 ? 2000 : (LONG)t; if (n < 8) n = 8; }
    else { t = fabs(d) * r / 3.0; n = t > 96 ? 96 : (LONG)t; if (n < 6) n = 6; }
    if (d == 0 || (rx == 0 && ry == 0)) n = 1;
    if (rot != 0) { cr = cos(rot); sr = sin(rot); }
    for (i = 0; i <= n; i++) {
        t = a0 + d * i / n;
        x = rx * cos(t); y = ry * sin(t);
        _lz_anadir(l, cx + x * cr - y * sr, cy + x * sr + y * cr, i == 0 && l->n == 0);
    }
}
static void _lz_arc(_Lienzo *l, double cx, double cy, double rx, double ry, double a0, double a1, int contra) {
    _lz_elipse(l, cx, cy, rx, ry, 0, a0, a1, contra);
}

/* Una curva de Bézier cúbica (o cuadrática, con c2 = c1) en 12 tramos */
static void _lz_bezier(_Lienzo *l, double c1x, double c1y, double c2x, double c2y, double x, double y, int cuadratica) {
    double x0, y0, t, u, bx, by;
    LONG i, n = 12;
    double inv[6], det;
    if (l->n == 0) { _lz_anadir(l, c1x, c1y, 1); }
    /* el punto de partida, en coordenadas del usuario: deshaciendo la matriz */
    det = l->m[0] * l->m[3] - l->m[1] * l->m[2];
    if (det == 0) return;
    inv[0] = l->m[3] / det; inv[1] = -l->m[1] / det; inv[2] = -l->m[2] / det; inv[3] = l->m[0] / det;
    bx = l->px[l->n - 1] - l->m[4]; by = l->py[l->n - 1] - l->m[5];
    x0 = inv[0] * bx + inv[2] * by;
    y0 = inv[1] * bx + inv[3] * by;
    if (_lz_fino) {
        /* (segun lo que se dobla: la segunda diferencia de sus puntos, en el bufer) */
        double ax = x0 - 2 * c1x + (cuadratica ? x : c2x), ay = y0 - 2 * c1y + (cuadratica ? y : c2y);
        double ex = c1x - 2 * c2x + x, ey = c1y - 2 * c2y + y, k = fabs(ax) + fabs(ay), q = fabs(ex) + fabs(ey);
        if (!cuadratica && q > k) k = q;
        k = sqrt(k * sqrt(fabs(det)) * 6);
        n = k > 500 ? 500 : k < 4 ? 4 : (LONG)k + 1;
    }
    for (i = 1; i <= n; i++) {
        t = i / (double)n; u = 1 - t;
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
        if (l->nuevo[i] & 1) continue;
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

static void _lz_save(_Lienzo *l) {
    if (l->npila >= l->cpila) {
        LONG n = l->cpila ? l->cpila * 2 : 4;
        _LzEstado *p = n > 4096 ? NULL : (_LzEstado *)realloc(l->pila, n * sizeof(_LzEstado));
        if (!p) return;
        l->pila = p; l->cpila = n;
    }
    l->pila[l->npila++] = l->e;
    _lz_e_coger(&l->e);
}
static void _lz_restore(_Lienzo *l) {
    if (l->npila <= 0) return;
    _lz_e_soltar(&l->e);
    l->e = l->pila[--l->npila];
    _lz_matriz(l);
}
#include "lienzo.c"
#include "lienzo_letras.c"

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
    _js_obra++;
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
       solo en las suyas; tarea 38c5); un texto, un comentario o un fragmento, con el suyo */
    {
        const char *clave = n->tipo == DOM_ELEMENTO ? (const char *)n->nombre : n->tipo == DOM_TEXTO ? "#text"
                          : n->tipo == DOM_COMENTARIO ? "#comment" : n->tipo == DOM_FRAGMENTO ? "#document-fragment" : NULL;
        JSValue g, pt;
        if (clave && !*clave) clave = NULL;
        g = clave ? JS_GetGlobalObject(ctx) : JS_UNDEFINED;
        pt = clave ? JS_GetPropertyStr(ctx, g, "__dashweb_protos") : JS_UNDEFINED;
        if (JS_IsObject(pt)) {
            JSValue p = JS_GetPropertyStr(ctx, pt, clave);
            if (!JS_IsObject(p) && n->tipo == DOM_ELEMENTO) { JS_FreeValue(ctx, p); p = JS_GetPropertyStr(ctx, pt, "#elemento"); }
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
    JS_ReplaceContextOpaque(m->rt, d, NULL);
}

static _Dash_Nodo *_jsdom_nodo(JSContext *ctx, JSValueConst v) {
    return _jsdom_opaco(v);
}

/* A JS string from a Latin-1 text */
static JSValue _jsdom_cadena(JSContext *ctx, STRPTR s) {
    return JS_NewStringLatin1(ctx, s ? (const char *)s : "", s ? strlen((const char *)s) : 0);
}

/* argument i as a Latin-1 text (malloc; free it) */
static char *_jsdom_arg(JSContext *ctx, int argc, JSValueConst *argv, int i) {
    return i < argc ? _js_texto(ctx, argv[i]) : strdup("undefined");
}

/* Un texto de Dash para el JavaScript, con las marcas de _js_marcas, y los escapes de texto_css ("\\002192 "), otra vez como sus letras */
static JSValue _jsdom_cadena_marcas(JSContext *ctx, STRPTR t) {
    const char *s = (const char *)t, *m = s ? strstr(s, "_u") : NULL;
    char *r, *q;
    JSValue v;
    if (s && !m) m = strstr(s, "\\0");
    if (!m) return _jsdom_cadena(ctx, t);
    r = q = (char *)malloc(strlen(s) * 2 + 1);
    if (!r) return JS_ThrowOutOfMemory(ctx);
    while (*s) {
        unsigned long c = (unsigned char)*s;
        int k = 0;
        if (c == '_' && s[1] == 'u') {
            unsigned long x = 0;
            for (k = 2; k < 8 && ((s[k] >= '0' && s[k] <= '9') || (s[k] >= 'A' && s[k] <= 'F')); k++) x = x * 16 + (s[k] <= '9' ? s[k] - '0' : s[k] - 'A' + 10);
            if ((k == 6 || k == 8) && s[k] == '_' && x) c = x; else k = 0;
        } else if (c == '\\' && s[1] == '0') {
            unsigned long x = 0;
            for (k = 1; k < 7 && ((s[k] >= '0' && s[k] <= '9') || (s[k] >= 'A' && s[k] <= 'F')); k++) x = x * 16 + (s[k] <= '9' ? s[k] - '0' : s[k] - 'A' + 10);
            if (k == 7 && s[k] == ' ' && x > 255) c = x; else k = 0;
        }
        s += k + 1;
        if (c < 0x80) *q++ = (char)c;
        else {
            if (c < 0x800) *q++ = (char)(0xC0 | (c >> 6));
            else {
                if (c < 0x10000) *q++ = (char)(0xE0 | (c >> 12));
                else { *q++ = (char)(0xF0 | (c >> 18)); *q++ = (char)(0x80 | ((c >> 12) & 0x3F)); }
                *q++ = (char)(0x80 | ((c >> 6) & 0x3F));
            }
            *q++ = (char)(0x80 | (c & 0x3F));
        }
    }
    *q = 0;
    v = JS_NewString(ctx, r);
    free(r);
    return v;
}

static char *_jsdom_arg_marcas(JSContext *ctx, int argc, JSValueConst *argv, int i, int selector) {
    return i < argc ? _js_marcas(ctx, argv[i], selector) : strdup("undefined");
}

/* Un nombre de etiqueta o de atributo. El DOM los tiene como en la página, en UTF-8 (y de sus mayúsculas solo cambian las inglesas): el
   que no es todo ASCII se da y se pide así, no en Latin-1 como los textos */
static JSValue _jsdom_nombre_js(JSContext *ctx, STRPTR s) {
    const char *p = (const char *)s;
    for (; p && *p; p++) if (*p & 0x80) return JS_NewString(ctx, (const char *)s);
    return _jsdom_cadena(ctx, s);
}

static char *_jsdom_arg_nombre(JSContext *ctx, int argc, JSValueConst *argv, int i) {
    char *a = _jsdom_arg(ctx, argc, argv, i), *p;
    const char *u;
    /* (lo que no cabe en Latin-1 llega como "?") */
    for (p = a; p && *p && !(*p & 0x80) && *p != '?'; p++);
    if (!p || !*p || i >= argc) return a;
    u = JS_ToCString(ctx, argv[i]);
    if (!u) return a;
    p = strdup(u);
    JS_FreeCString(ctx, u);
    if (!p) return a;
    _jsdom_soltar(a);
    return p;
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
    { STRPTR s = dom_nombre_svg(n); if (s && *s) return _jsdom_cadena(ctx, s); }   /* (SVG names keep their case) */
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

/* El valor de un atributo de n, en su sitio y sin copiarlo (NULL: no lo tiene). Por Dash eran dos llamadas (si lo tiene y
   cuál es), con el nombre en minúsculas cada vez y una copia del valor: buscar un teclado en Amazon lee 13.000 atributos de
   6 KB de media, 83 MB de copias */
static STRPTR _jsdom_atr_de(_Dash_Nodo *n, const char *a) {
    char b[64];
    LONG i, k = n->atributos ? DashArray_length(n->atributos) : 0;
    if (!k) return NULL;
    for (i = 0; a[i]; i++) {
        if (i == 63) return jsdom_tiene_atributo(n, (STRPTR)a) ? jsdom_atributo(n, (STRPTR)a) : NULL;
        b[i] = a[i] >= 'A' && a[i] <= 'Z' ? a[i] + 32 : a[i];
    }
    b[i] = 0;
    for (i = 0; i < k; i++) {
        _Dash_Atributo *at = (_Dash_Atributo *)DashArray_get(n->atributos, i);
        const char *t = (const char *)at->nombre;
        if (t && t[0] == b[0] && !strcmp(t, b)) return at->valor ? at->valor : (STRPTR)"";
    }
    return NULL;
}

/* ¿El atributo a de n vale k? */
static int _jsdom_atr_es(_Dash_Nodo *n, const char *a, const char *k) {
    STRPTR v = _jsdom_atr_de(n, a);
    return v && !strcmp((const char *)v, k);
}

/* un atributo de n: como lleg�, en UTF-8, si algo no cabe en Latin-1 (Nodo.unicode de lib/dom.dash) */
static JSValue _jsdom_atributo_js(JSContext *ctx, _Dash_Nodo *n, const char *a) {
    if (n->unicode) {
        STRPTR u = jsdom_atributo_unicode(n, (STRPTR)a);
        if (u && *u) return _js_de_unicode(ctx, (const char *)u);
    }
    return _jsdom_cadena(ctx, _jsdom_atr_de(n, a));
}

/* id and className: getters and setters of an attribute (magic 0: id, 1: class) */
static const char *_jsdom_atr_nombres[] = { "id", "class" };

static JSValue _jsdom_atr(JSContext *ctx, JSValueConst this_val, int magic) {
    _JSDOM_ESTE;
    return _jsdom_atributo_js(ctx, n, _jsdom_atr_nombres[magic]);
}

static JSValue _jsdom_set_atr(JSContext *ctx, JSValueConst this_val, JSValueConst v, int magic) {
    char *t, *u = NULL;
    _JSDOM_ESTE_PONER((magic == 0 ? "id" : "className"));
    _js_sin_parecidos = 1;   /* (id y className: ver _jsdom_setAttribute) */
    t = _js_texto_u(ctx, v, &u);
    _js_sin_parecidos = 0;
    {
        char *w = _js_con_nulos(ctx, v, t);
        if (w) { free(u); u = w; }
    }
    if (u) jsdom_poner_atributo_unicode(n, (STRPTR)_jsdom_atr_nombres[magic], (STRPTR)u);
    else jsdom_poner_atributo(n, (STRPTR)_jsdom_atr_nombres[magic], (STRPTR)(t ? t : ""));
    free(u);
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

/* isConnected: por dentro se sale tambi�n de las sombras (el padre de su ra�z es el anfitri�n) */
static JSValue _jsdom_conectado(JSContext *ctx, JSValueConst this_val) {
    _JSDOM_ESTE;
    while (n->padre) n = n->padre;
    return JS_NewBool(ctx, n->tipo == DOM_DOCUMENTO);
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
    a = _jsdom_arg_nombre(ctx, argc, argv, 0);
    v = JS_NULL;
    if (a) {
        STRPTR t = _jsdom_atr_de(n, a);
        if (t) v = n->unicode ? _jsdom_atributo_js(ctx, n, a) : _jsdom_cadena(ctx, t);
    }
    _jsdom_soltar(a);
    return v;
}

static JSValue _jsdom_hasAttribute(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *a;
    BOOL r;
    _JSDOM_ESTE;
    a = _jsdom_arg_nombre(ctx, argc, argv, 0);
    r = a && _jsdom_atr_de(n, a) != NULL;
    _jsdom_soltar(a);
    return JS_NewBool(ctx, r);
}

static JSValue _jsdom_setAttribute(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *a, *v, *u = NULL;
    int propio;
    _JSDOM_ESTE;
    a = _jsdom_arg_nombre(ctx, argc, argv, 0);
    /* (en class e id, nada de letras parecidas: un espacio de U+2003 partía la clase en dos y ".f\2003g" no casaba; Acid3 33.
       Lo que no cabe en Latin-1 va con su marca, dom_valor_latin1) */
    propio = _js_sin_parecidos = a && (!strcmp(a, "class") || !strcmp(a, "id"));
    v = argc > 1 ? _js_texto_u(ctx, argv[1], &u) : _jsdom_arg(ctx, argc, argv, 1);
    _js_sin_parecidos = 0;
    if (argc > 1) {
        char *w = _js_con_nulos(ctx, argv[1], v);
        if (w) { if (u) _jsdom_soltar(u); u = w; }
    }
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
    a = _jsdom_arg_nombre(ctx, argc, argv, 0);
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

/* un selector que no vale: un DOMException SyntaxError, no un SyntaxError de JavaScript (__dashweb_lanzar del preludio) */
static JSValue _jsdom_selector_malo(JSContext *ctx, JSValueConst v) {
    const char *s = JS_ToCString(ctx, v);
    char *t = (char *)malloc(strlen(s ? s : "") + 40);
    JSValue g = JS_GetGlobalObject(ctx), f = JS_GetPropertyStr(ctx, g, "__dashweb_lanzar"), a[2], e;
    if (t) sprintf(t, "'%s' is not a valid selector", s ? s : "");
    if (t && JS_IsFunction(ctx, f)) {
        a[0] = JS_NewString(ctx, "SyntaxError");
        a[1] = JS_NewString(ctx, t);
        e = JS_Call(ctx, f, JS_UNDEFINED, 2, a);
        JS_FreeValue(ctx, a[0]);
        JS_FreeValue(ctx, a[1]);
        if (!JS_IsException(e)) { JS_FreeValue(ctx, e); e = JS_ThrowSyntaxError(ctx, "%s", t); }
    } else e = JS_ThrowSyntaxError(ctx, "%s", t ? t : "");
    JS_FreeValue(ctx, f);
    JS_FreeValue(ctx, g);
    free(t);
    if (s) JS_FreeCString(ctx, s);
    return e;
}

/* magic 0: querySelector, 1: querySelectorAll, 2: getElementsByTagName */
static JSValue _jsdom_selector(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv, int magic) {
    char *s;
    DashArrayLong *l;
    _JSDOM_ESTE;
    if (argc < 1) return JS_ThrowTypeError(ctx, "1 argument required, but only 0 present.");
    s = _jsdom_arg_marcas(ctx, argc, argv, 0, 1);
    if (!s) return JS_EXCEPTION;
    if (magic != 2 && !jsdom_selector_valido((STRPTR)s)) {
        JSValue e = _jsdom_selector_malo(ctx, argv[0]);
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
    if (!h || !viejo) return JS_ThrowTypeError(ctx, "replaceChild: not a node");
    if (jsdom_padre(viejo) != n) return JS_ThrowRangeError(ctx, "replaceChild: not a child of this node");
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
    LONG r;
    _JSDOM_ESTE;
    if (argc < 1) return JS_ThrowTypeError(ctx, "1 argument required, but only 0 present.");
    s = _jsdom_arg_marcas(ctx, argc, argv, 0, 1);
    if (!s) return JS_EXCEPTION;
    r = jsdom_casa(n, (STRPTR)s);
    if (r < 0) {
        JSValue e = _jsdom_selector_malo(ctx, argv[0]);
        _jsdom_soltar(s);
        return e;
    }
    _jsdom_soltar(s);
    return JS_NewBool(ctx, r > 0);
}

/* closest(): the first of n and its parents that matches */
static JSValue _jsdom_closest(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *s;
    LONG r;
    _JSDOM_ESTE;
    if (argc < 1) return JS_ThrowTypeError(ctx, "1 argument required, but only 0 present.");
    s = _jsdom_arg_marcas(ctx, argc, argv, 0, 1);
    if (!s) return JS_EXCEPTION;
    r = jsdom_cerca(n, (STRPTR)s);
    if (r < -1) {
        JSValue e = _jsdom_selector_malo(ctx, argv[0]);
        _jsdom_soltar(s);
        return e;
    }
    _jsdom_soltar(s);
    if (r < 0) return JS_NULL;
    while (r-- > 0) n = n->padre;
    return _jsdom_objeto(ctx, n);
}

#define _JS_BLANCO(c) ((c) == ' ' || (c) == '\t' || (c) == '\n' || (c) == '\f' || (c) == '\r')
/* the selector of getElementsByClassName(s) (malloc; free it), NULL without memory */
static char *_jsdom_clases_selector(const char *s) {
    const char *p;
    char *sel, *q;
    sel = (char *)malloc(strlen(s) * 6 + 2);
    if (!sel) return NULL;
    /* "a b" -> ".a.b"; una cifra al principio (o tras un "-"), escapada: ".\35 cm" (un selector no empieza por cifra) */
    for (p = s, q = sel; *p; ) {
        while (_JS_BLANCO(*p)) p++;
        if (!*p) break;
        *q++ = '.';
        if (*p == '-') *q++ = *p++;
        if (*p >= '0' && *p <= '9') { *q++ = '\\'; *q++ = '3'; *q++ = *p++; *q++ = ' '; }
        while (*p && !_JS_BLANCO(*p)) {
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
    LONG version_uno;    /* la versión en que se ha buscado solo el primero (_col_leer) */
    int arbol;           /* 1: solo depende de los hijos que entran o salen (dom_version_arbol; tarea 76a);
                            2: y de las clases (dom_version_clases);
                            3: y de los name e id (dom_version_nombres) */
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
    return c->arbol == 3 ? dom_version_nombres() : c->arbol == 2 ? dom_version_clases() : c->arbol ? dom_version_arbol_actual() : dom_version_actual();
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
/* si nd se da con ese nombre: por su id o su name. En document (tipo 8), por el id solo un <object>, o una <img> que tenga
   tambien name (HTML, "named elements" de Document) */
static int _col_se_llama(_JsCol *c, _Dash_Nodo *nd, const char *k) {
    if (_jsdom_atr_es(nd, "name", k)) return 2;
    if (!_jsdom_atr_es(nd, "id", k)) return 0;
    if (c->tipo == 8 && nd->nombre && strcmp((const char *)nd->nombre, "object")) {
        STRPTR s = strcmp((const char *)nd->nombre, "img") ? NULL : _jsdom_atr_de(nd, "name");
        return s && *s;
    }
    return 1;
}

static _Dash_Nodo *_col_por_nombre(JSContext *ctx, _JsCol *c, const char *k) {
    uint32_t i;
    if (!k[0] || c->tipo == 3 || c->tipo == 9) return NULL;
    for (i = 0; i < c->n; i++) {
        _Dash_Nodo *nd = c->nodos[i];
        int s = _col_se_llama(c, nd, k);
        if (s == 1 || (s == 2 && (_col_de_html(ctx, nd) || _jsdom_atr_es(nd, "id", k))))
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
    k = _js_marcas(ctx, v, 0);
    for (i = 0; k && i < c->n; i++) {
        _Dash_Nodo *x = c->nodos[i];
        if (_col_se_llama(c, x, k)) n++;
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
    k = _js_marcas(ctx, v, 0);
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
        /* getElementsByTagName('script')[0], lo que hacen todos los scripts que meten otro: solo se busca el primero, y no
           la lista entera otra vez por cada script metido (la segunda vez sin cambios, sí) */
        if (i == 0 && c->tipo == 1 && c->sel && c->sel[0]) {
            LONG v = _col_version(c);
            if (c->version != v && c->version_uno != v) {
                DashArray *l = jsdom_selector(c->raiz, (STRPTR)c->sel, FALSE);
                c->version_uno = v;
                return l && DashArray_length(l) ? _jsdom_objeto(ctx, (_Dash_Nodo *)DashArray_get(l, 0)) : JS_UNDEFINED;
            }
        }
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
            STRPTR de = _jsdom_atr_de(nd, at);
            if (!de || !((const char *)de)[0]) continue;
            if (m && !_col_de_html(ctx, nd)) continue;
            s = _jsdom_atributo_js(ctx, nd, at);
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
    c->version = c->version_uno = -1;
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
    k = _jsdom_arg_marcas(ctx, argc, argv, 0, 0);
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
    /* (document.algo y window.algo: con cualquier atributo que cambiara se recorría la página entera) */
    if (tipo == 8) ((_JsCol *)JS_GetOpaque(o, _col_clase))->arbol = 3;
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
        k = _js_marcas(ctx, v, 0);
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
        k = _js_marcas(ctx, argv[2], 0);
        if (!k) return JS_EXCEPTION;
        s = strdup(k);
        _jsdom_soltar(k);
    }
    return _col_nueva(ctx, n, tipo, s, JS_UNDEFINED);
}

/* magic 0: el <form> de un campo; 1: form.reset() sin avisar; 2: un <select> sin ninguna opcion elegida; 3: la direccion que le toca a una <img> */
static JSValue _forma_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv, int magic) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    if (!n) return JS_NULL;
    if (magic == 0) return _jsdom_objeto(ctx, jsdom_form_de(n));
    if (magic == 3) return _jsdom_cadena(ctx, jsdom_img_src(n));
    if (magic == 1) jsdom_restablecer(n);
    else jsdom_sin_opcion(n);
    _jsdom_tocado(ctx, n);
    return JS_UNDEFINED;
}

static JSValue _jsdom_getElementsByClassName(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *s, *sel;
    JSValue v;
    _JSDOM_ESTE;
    s = _jsdom_arg_marcas(ctx, argc, argv, 0, 0);
    if (!s) return JS_EXCEPTION;
    sel = _jsdom_clases_selector(s);
    _jsdom_soltar(s);
    if (!sel) return JS_ThrowOutOfMemory(ctx);
    v = _col_nueva(ctx, n, 1, sel, JS_UNDEFINED);
    if (!JS_IsException(v)) ((_JsCol *)JS_GetOpaque(v, _col_clase))->arbol = 2;
    return v;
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
static int (*_doc_rodar)(_Dash_Nodo *, _Dash_Nodo *, LONG, LONG);
static LONG (*_doc_rodado)(_Dash_Nodo *, LONG);
static STRPTR (*_doc_letras)(_Dash_Nodo *, _Dash_Nodo *, LONG);
static _Dash_Nodo *(*_doc_en_punto)(_Dash_Nodo *, LONG, LONG, LONG);
static _Dash_Nodo *(*_doc_forma_en)(_Dash_Nodo *, _Dash_Nodo *, LONG, LONG, LONG, LONG);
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
    if (n->tipo != DOM_ELEMENTO || (n->nombre && !strcmp((const char *)n->nombre, "br"))) return JS_NewInt32(ctx, 0);
    if (jsdom_caja_valida(n, doc)) {
        /* (sin su zoom de CSS; CSSOM View) */
        LONG v = jsdom_caja_libre(n, magic ? 3 : 2), z = v && _doc_desborde ? _doc_desborde(doc, n, 6) : 1000;
        return JS_NewInt32(ctx, z == 1000 || z <= 0 ? v : (v * 1000 + z / 2) / z);
    }
    if (doc->caja_pase || !jsdom_visible(n)) return JS_NewInt32(ctx, 0);
    return JS_NewInt32(ctx, magic ? 16 : 100);
}

/* __dashweb_modulo(código, nombre): un <script type="module"> que mete el JavaScript, ejecutado como módulo (con sus
   import); lanza su error */
static JSValue _jsdom_modulo_falta(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) { return JS_NewBool(ctx, _js_mod_falta != 0); }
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

/* __dashweb_guion(codigo, nombre): un <script> en linea que mete el JavaScript (y el texto de un setTimeout o de un javascript:),
   como los de la pagina: sus let, const y class de arriba los ven los demas, y en modo estricto tambien sus var y function, que con
   eval se quedan dentro; lanza su error */
static JSValue _jsdom_guion(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    size_t largo;
    const char *codigo, *nombre;
    JSValue v;
    if (argc < 2) return JS_UNDEFINED;
    codigo = JS_ToCStringLen(ctx, &largo, argv[0]);
    if (!codigo) return JS_EXCEPTION;
    nombre = JS_ToCString(ctx, argv[1]);
    if (!nombre) { JS_FreeCString(ctx, codigo); return JS_EXCEPTION; }
    v = _js_compilar_correr(ctx, codigo, largo, nombre);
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
    JS_SetPropertyUint32(ctx, a, 4, JS_NewBool(ctx, n->raro->caja_fija));
    {
        /* el sticky más cercano hacia fuera (él incluido): [5..7] = su sitio, su top y lo más abajo que va */
        _Dash_Nodo *p = n;
        LONG pase = doc->caja_pase;
        while (p && p->raro->pg_pase != pase) p = p->padre;
        if (p) {
            JS_SetPropertyUint32(ctx, a, 5, JS_NewInt32(ctx, p->raro->pg_y0));
            JS_SetPropertyUint32(ctx, a, 6, JS_NewInt32(ctx, p->raro->pg_top));
            JS_SetPropertyUint32(ctx, a, 7, JS_NewInt32(ctx, p->raro->pg_fin));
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

/* __dashweb_rodar(node, x, y): scrolls what is inside a box with overflow; true if it moved (lib/documento.dash) */
static JSValue _jsdom_rodar(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    _Dash_Nodo *doc = _jsdom_caja_al_dia(ctx, n);
    int32_t x = 0, y = 0;
    if (!n || !doc || argc < 3 || JS_ToInt32(ctx, &x, argv[1]) || JS_ToInt32(ctx, &y, argv[2]) || !_doc_rodar) return JS_FALSE;
    return JS_NewBool(ctx, _doc_rodar(doc, n, x, y));
}

/* __dashweb_letras(node): where each letter of its own texts is (maqueta_letras) */
static JSValue _jsdom_letras(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    _Dash_Nodo *doc = _jsdom_caja_al_dia(ctx, n);
    STRPTR t = n && doc && _doc_letras ? _doc_letras(doc, n, argc > 1) : NULL;
    return JS_NewString(ctx, t ? (const char *)t : "");
}

/* __dashweb_rodado(node, 0 or 1): how far it is scrolled (x, y); 2: whether it is a scroll container */
static JSValue _jsdom_rodado(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    int32_t lado = 0;
    if (!n || argc < 2 || JS_ToInt32(ctx, &lado, argv[1]) || !_doc_rodado) return JS_NewInt32(ctx, 0);
    _jsdom_caja_al_dia(ctx, n);
    return JS_NewInt32(ctx, _doc_rodado(n, lado));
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
/* __dashweb_perezosa(objeto, nombre, f, se lista): una propiedad que vale lo que devuelva f(nombre), llamada la primera vez que alguien la
   mira: lo que casi ninguna página usa no se monta al empezar */
static JSValue _jsdom_perezosa(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    JSAtom k;
    int r;
    if (argc < 3) return JS_UNDEFINED;
    k = JS_ValueToAtom(ctx, argv[1]);
    if (k == JS_ATOM_NULL) return JS_EXCEPTION;
    r = JS_DefineLazyProperty(ctx, argv[0], k, argv[2], JS_PROP_CONFIGURABLE | JS_PROP_WRITABLE | (argc > 3 && JS_ToBool(ctx, argv[3]) ? JS_PROP_ENUMERABLE : 0));
    JS_FreeAtom(ctx, k);
    return r < 0 ? JS_EXCEPTION : JS_UNDEFINED;
}

/* __dashweb_repartir(a, de, no): en a, las propiedades de "de" menos las que tenga "no" y las de dentro (__x) y las constantes (X_Y) */
static JS_BOOL _jsdom_no_reparte(JSContext *ctx, void *o, JSAtom k, const uint8_t *t, uint32_t n) {
    uint32_t i;
    if (!t) return 0;
    if (n > 1 && t[0] == '_' && t[1] == '_') return 1;
    for (i = 0; i < n && ((t[i] >= 'A' && t[i] <= 'Z') || t[i] == '_'); i++) {}
    if (n && i == n) return 1;
    return JS_GetOwnProperty(ctx, NULL, *(JSValueConst *)o, k) > 0;
}

static JSValue _jsdom_repartir(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    if (argc < 3 || !JS_IsObject(argv[2])) return JS_UNDEFINED;
    return JS_CopyOwnProperties(ctx, argv[0], argv[1], _jsdom_no_reparte, &argv[2]) < 0 ? JS_EXCEPTION : JS_UNDEFINED;
}

/* __dashweb_nombra(f, nombre, largo): f, con su name y, si se da, su length */
static JSValue _jsdom_nombra(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    if (argc < 2 || !JS_IsObject(argv[0])) return JS_UNDEFINED;
    if (JS_DefinePropertyValueStr(ctx, argv[0], "name", JS_DupValue(ctx, argv[1]), JS_PROP_CONFIGURABLE) < 0) return JS_EXCEPTION;
    if (argc > 2 && JS_DefinePropertyValueStr(ctx, argv[0], "length", JS_DupValue(ctx, argv[2]), JS_PROP_CONFIGURABLE) < 0) return JS_EXCEPTION;
    return JS_DupValue(ctx, argv[0]);
}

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
    int svg;
    _JSDOM_ESTE;
    a = JS_NewArray(ctx);
    k = n->atributos ? DashArray_length(n->atributos) : 0;
    { STRPTR s = dom_nombre_svg(n); svg = s && *s; }
    for (i = 0; i < k; i++) {
        _Dash_Atributo *at = (_Dash_Atributo *)DashArray_get(n->atributos, i);
        JSValue o = JS_NewObject(ctx);
        JS_SetPropertyStr(ctx, o, "name", _jsdom_nombre_js(ctx, svg ? dom_atributo_svg(at->nombre) : at->nombre));
        JS_SetPropertyStr(ctx, o, "nodeName", _jsdom_nombre_js(ctx, svg ? dom_atributo_svg(at->nombre) : at->nombre));
        JS_SetPropertyStr(ctx, o, "value", _jsdom_atributo_js(ctx, n, (const char *)at->nombre));
        JS_SetPropertyStr(ctx, o, "nodeValue", _jsdom_atributo_js(ctx, n, (const char *)at->nombre));
        JS_SetPropertyStr(ctx, o, "specified", JS_TRUE);
        JS_SetPropertyUint32(ctx, a, i, o);
    }
    return a;
}

/* __dashweb_media("(max-width: 600px)", que, ancho, alto): css_media_js (lib/css.dash) */
static JSValue _jsdom_media(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *q = _jsdom_arg(ctx, argc, argv, 0);
    BOOL r;
    int que = 0, ancho = -1, alto = -1;
    if (!q) return JS_EXCEPTION;
    if (argc > 1) JS_ToInt32(ctx, &que, argv[1]);
    if (argc > 3) { JS_ToInt32(ctx, &ancho, argv[2]); JS_ToInt32(ctx, &alto, argv[3]); }
    r = css_media_js((STRPTR)q, que, ancho, alto);
    _jsdom_soltar(q);
    return JS_NewBool(ctx, r);
}

static JSValue _jsdom_localName(JSContext *ctx, JSValueConst this_val) {
    _JSDOM_ESTE;
    STRPTR s;
    if (n->tipo != DOM_ELEMENTO) return JS_NULL;
    s = dom_nombre_svg(n);
    return _jsdom_nombre_js(ctx, s && *s ? s : n->nombre);
}

/* __dashweb_es_svg(el, 1 | -1): made by createElementNS for SVG, or an HTML element that happens to be called svg */
static JSValue _jsdom_es_svg(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    int32_t que = 1;
    if (argc > 1) JS_ToInt32(ctx, &que, argv[1]);
    if (n) dom_poner_svg(n, que);
    return JS_UNDEFINED;
}

/* (como JS_CFUNC_DEF y JS_CGETSET_DEF, y se listan: en el DOM, lo que no es interno sale en un for in) */
#define DW_CFUNC_DEF(name, length, func1) { name, JS_PROP_WRITABLE | JS_PROP_CONFIGURABLE | JS_PROP_ENUMERABLE, JS_DEF_CFUNC, 0, .u = { .func = { length, JS_CFUNC_generic, { .generic = func1 } } } }
#define DW_CFUNC_MAGIC_DEF(name, length, func1, magic) { name, JS_PROP_WRITABLE | JS_PROP_CONFIGURABLE | JS_PROP_ENUMERABLE, JS_DEF_CFUNC, magic, .u = { .func = { length, JS_CFUNC_generic_magic, { .generic_magic = func1 } } } }
#define DW_CGETSET_DEF(name, fgetter, fsetter) { name, JS_PROP_CONFIGURABLE | JS_PROP_ENUMERABLE, JS_DEF_CGETSET, 0, .u = { .getset = { .get = { .getter = fgetter }, .set = { .setter = fsetter } } } }
#define DW_CGETSET_MAGIC_DEF(name, fgetter, fsetter, magic) { name, JS_PROP_CONFIGURABLE | JS_PROP_ENUMERABLE, JS_DEF_CGETSET_MAGIC, magic, .u = { .getset = { .get = { .getter_magic = fgetter }, .set = { .setter_magic = fsetter } } } }
static const JSCFunctionListEntry _jsdom_metodos[] = {
    DW_CGETSET_MAGIC_DEF("nextSibling", _jsdom_hermano, NULL, 0),
    DW_CGETSET_MAGIC_DEF("previousSibling", _jsdom_hermano, NULL, 1),
    DW_CGETSET_MAGIC_DEF("nextElementSibling", _jsdom_hermano, NULL, 2),
    DW_CGETSET_MAGIC_DEF("previousElementSibling", _jsdom_hermano, NULL, 3),
    DW_CFUNC_DEF("insertBefore", 2, _jsdom_insertBefore),
    DW_CFUNC_DEF("replaceChild", 2, _jsdom_replaceChild),
    DW_CFUNC_DEF("cloneNode", 1, _jsdom_cloneNode),
    DW_CFUNC_DEF("contains", 1, _jsdom_contains),
    DW_CFUNC_DEF("compareDocumentPosition", 1, _jsdom_compareDocumentPosition),
    DW_CFUNC_DEF("matches", 1, _jsdom_matches),
    DW_CFUNC_DEF("webkitMatchesSelector", 1, _jsdom_matches),
    DW_CFUNC_DEF("closest", 1, _jsdom_closest),
    DW_CFUNC_DEF("getElementsByClassName", 1, _jsdom_getElementsByClassName),
    DW_CGETSET_DEF("ownerDocument", _jsdom_ownerDocument, NULL),
    DW_CGETSET_DEF("outerHTML", _jsdom_outerHTML, NULL),
    DW_CGETSET_DEF("nodeValue", _jsdom_nodeValue, _jsdom_set_nodeValue),
    DW_CGETSET_DEF("data", _jsdom_nodeValue, _jsdom_set_nodeValue),
    DW_CGETSET_DEF("defaultValue", _jsdom_defaultValue, NULL),
    DW_CGETSET_MAGIC_DEF("offsetWidth", _jsdom_tamano, NULL, 0),
    DW_CGETSET_MAGIC_DEF("offsetHeight", _jsdom_tamano, NULL, 1),
    DW_CGETSET_MAGIC_DEF("clientWidth", _jsdom_tamano, NULL, 0),
    DW_CGETSET_MAGIC_DEF("clientHeight", _jsdom_tamano, NULL, 1),
    DW_CGETSET_DEF("localName", _jsdom_localName, NULL),
    DW_CGETSET_DEF("attributes", _jsdom_attributes, NULL),
    DW_CGETSET_DEF("tagName", _jsdom_tagName, NULL),
    DW_CGETSET_DEF("nodeName", _jsdom_tagName, NULL),
    DW_CGETSET_DEF("nodeType", _jsdom_nodeType, NULL),
    DW_CGETSET_DEF("textContent", _jsdom_textContent, _jsdom_set_textContent),
    DW_CGETSET_DEF("innerHTML", _jsdom_innerHTML, _jsdom_set_innerHTML),
    DW_CGETSET_MAGIC_DEF("id", _jsdom_atr, _jsdom_set_atr, 0),
    DW_CGETSET_MAGIC_DEF("className", _jsdom_atr, _jsdom_set_atr, 1),
    DW_CGETSET_DEF("parentNode", _jsdom_parentNode, NULL),
    DW_CGETSET_DEF("isConnected", _jsdom_conectado, NULL),
    DW_CGETSET_DEF("value", _jsdom_value, _jsdom_set_value),
    DW_CGETSET_DEF("checked", _jsdom_checked, _jsdom_set_checked),
    DW_CGETSET_DEF("parentElement", _jsdom_parentNode, NULL),
    DW_CGETSET_MAGIC_DEF("children", _jsdom_hijos, NULL, 0),
    DW_CGETSET_MAGIC_DEF("childNodes", _jsdom_hijos, NULL, 1),
    DW_CGETSET_MAGIC_DEF("firstChild", _jsdom_extremo, NULL, 0),
    DW_CGETSET_MAGIC_DEF("lastChild", _jsdom_extremo, NULL, 1),
    DW_CFUNC_DEF("getAttribute", 1, _jsdom_getAttribute),
    DW_CFUNC_DEF("hasAttribute", 1, _jsdom_hasAttribute),
    DW_CFUNC_DEF("setAttribute", 2, _jsdom_setAttribute),
    DW_CFUNC_DEF("removeAttribute", 1, _jsdom_removeAttribute),
    DW_CFUNC_DEF("appendChild", 1, _jsdom_appendChild),
    DW_CFUNC_DEF("removeChild", 1, _jsdom_removeChild),
    DW_CFUNC_MAGIC_DEF("querySelector", 1, _jsdom_selector, 0),
    DW_CFUNC_MAGIC_DEF("querySelectorAll", 1, _jsdom_selector, 1),
    DW_CFUNC_MAGIC_DEF("getElementsByTagName", 1, _jsdom_selector, 2),
};

/* document.* (besides what every node has) */
static JSValue _jsdom_getElementById(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *id = _jsdom_arg_marcas(ctx, argc, argv, 0, 0);
    JSValue v;
    if (!id) return JS_EXCEPTION;
    v = _jsdom_objeto(ctx, jsdom_por_id(_jsdom_de(ctx)->doc, (STRPTR)id));
    _jsdom_soltar(id);
    return v;
}

/* magic 0: createElement, 1: createTextNode, 2: createComment */
static JSValue _jsdom_crear(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv, int magic) {
    char *u = NULL, *t = magic && argc > 0 ? _js_texto_u(ctx, argv[0], &u) : _jsdom_arg_nombre(ctx, argc, argv, 0);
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
    p = _jsdom_arg_marcas(ctx, argc, argv, 1, 0);
    if (!p) return JS_EXCEPTION;
    /* ("@antes color": lo que valia la ultima vez que se calculo, sin ponerlo al dia) */
    if (jsdom_al_pedir_estilo && strncmp(p, "@antes", 6)) {
        _JsDom *d = _jsdom_de(ctx);
        if (d && d->doc) jsdom_al_pedir_estilo(jsdom_doc_de_caja(n, d->doc), n);
    }
    {
        int32_t ps = 0;
        if (argc > 2) JS_ToInt32(ctx, &ps, argv[2]);
        v = _jsdom_cadena_marcas(ctx, ps ? jsdom_estilo_pseudo(n, (STRPTR)p, ps) : jsdom_estilo_calculado(n, (STRPTR)p));
        /* (element.animate() just gave this element its values for now) */
        if (!strncmp(p, "@pinta ", 7)) _jsdom_tocado(ctx, n);
    }
    _jsdom_soltar(p);
    return v;
}

/* __dashweb_base64(bytes): un Uint8Array en base64 */
static JSValue _jsdom_base64(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    size_t off = 0, len = 0, por = 0, tam = 0;
    uint8_t *d;
    char *t;
    JSValue ab, v;
    if (argc < 1) return JS_UNDEFINED;
    ab = JS_GetTypedArrayBuffer(ctx, argv[0], &off, &len, &por);
    if (JS_IsException(ab)) return ab;
    d = JS_GetArrayBuffer(ctx, &tam, ab);
    JS_FreeValue(ctx, ab);
    t = (char *)malloc((len + 2) / 3 * 4 + 1);
    if (!t) return JS_ThrowOutOfMemory(ctx);
    v = JS_NewStringLen(ctx, t, _js_a_base64(t, d && len ? d + off : (uint8_t *)"", d ? len : 0));
    free(t);
    return v;
}
/* __dashweb_png(rgba, ancho, alto): el PNG de esos puntos (canvas.toDataURL y toBlob), en un ArrayBuffer. Cada línea, lo que
   cambia de la de arriba (filtro 2), y de eso solo se comprimen las repeticiones, con los códigos fijos de deflate: un canvas
   casi vacío (el que miran las webs de WordPress para saber si hay emojis, varias veces) son 2 KB y no 180 */
static ULONG _png_crc(ULONG c, const uint8_t *p, size_t n) {
    static ULONG tabla[256];
    size_t i;
    if (!tabla[1]) { ULONG k, x; int j; for (k = 0; k < 256; k++) { for (x = k, j = 0; j < 8; j++) x = x & 1 ? 0xEDB88320UL ^ (x >> 1) : x >> 1; tabla[k] = x; } }
    for (i = 0; i < n; i++) c = tabla[(c ^ p[i]) & 255] ^ ((c >> 8) & 0xFFFFFFUL);
    return c;
}
static uint8_t *_png_u32(uint8_t *q, ULONG v) { q[0] = v >> 24; q[1] = v >> 16; q[2] = v >> 8; q[3] = v; return q + 4; }
/* (el trozo que empieza en ini, con su largo ya en su sitio, acaba en q) */
static uint8_t *_png_fin(uint8_t *ini, uint8_t *q) { _png_u32(ini, (ULONG)(q - ini - 8)); return _png_u32(q, ~_png_crc(0xFFFFFFFFUL, ini + 4, q - ini - 4) & 0xFFFFFFFFUL); }
/* Los bits de deflate que van saliendo, y la repetición que está abierta */
typedef struct { uint8_t *q; ULONG bits; int n; int ultimo; ULONG veces; } _PngBits;
static void _png_bits(_PngBits *z, ULONG v, int n) {
    z->bits |= v << z->n;
    z->n += n;
    while (z->n >= 8) { *z->q++ = z->bits; z->bits >>= 8; z->n -= 8; }
}
/* (un código de Huffman va del revés) */
static void _png_codigo(_PngBits *z, ULONG v, int n) {
    ULONG r = 0;
    int i;
    for (i = 0; i < n; i++) { r = r << 1 | (v & 1); v >>= 1; }
    _png_bits(z, r, n);
}
static void _png_byte(_PngBits *z, int c) { if (c < 144) _png_codigo(z, 48 + c, 8); else _png_codigo(z, 400 + c - 144, 9); }
/* (veces bytes iguales al último: tramos de hasta 258 a distancia 1) */
static void _png_suelta(_PngBits *z) {
    while (z->veces >= 3) {
        ULONG k = z->veces > 258 ? 258 : z->veces, v = k - 3;
        int e = 0, s;
        z->veces -= k;
        if (k == 258) s = 285;
        else if (v < 8) s = 257 + v;
        else { while (v >> (e + 3)) e++; s = 257 + e * 4 + (v >> e); }
        if (s < 280) _png_codigo(z, s - 256, 7); else _png_codigo(z, 192 + s - 280, 8);
        if (e) _png_bits(z, v & ((1UL << e) - 1), e);
        _png_bits(z, 0, 5);
    }
    while (z->veces) { _png_byte(z, z->ultimo); z->veces--; }
}
static JSValue _jsdom_png(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    size_t off = 0, len = 0, por = 0, tam = 0, linea, total, i;
    int32_t w = 0, h = 0, y;
    uint8_t *d, *b, *q, *ini;
    _PngBits z;
    ULONG s1 = 1, s2 = 0;
    JSValue ab, v;
    if (argc < 3 || JS_ToInt32(ctx, &w, argv[1]) || JS_ToInt32(ctx, &h, argv[2])) return JS_UNDEFINED;
    ab = JS_GetTypedArrayBuffer(ctx, argv[0], &off, &len, &por);
    if (JS_IsException(ab)) return ab;
    d = JS_GetArrayBuffer(ctx, &tam, ab);
    JS_FreeValue(ctx, ab);
    if (!d || w <= 0 || h <= 0 || len / 4 / w < (size_t)h) return JS_NULL;
    d += off;
    linea = (size_t)w * 4 + 1;
    total = linea * h;
    b = (uint8_t *)malloc(total + total / 8 + 80);
    if (!b) return JS_ThrowOutOfMemory(ctx);
    memcpy(b, "\x89PNG\r\n\x1a\n", 8);
    ini = b + 8;
    memcpy(ini + 4, "IHDR", 4);
    q = _png_u32(_png_u32(ini + 8, w), h);
    memcpy(q, "\x08\x06\0\0\0", 5);
    q = _png_fin(ini, q + 5);
    ini = q;
    memcpy(ini + 4, "IDAT\x78\x01", 6);
    z.q = ini + 10; z.bits = 3; z.n = 3; z.ultimo = -1; z.veces = 0;   /* (el único trozo, con los códigos fijos) */
    for (y = 0; y < h; y++) {
        const uint8_t *f = d + (size_t)y * w * 4, *p = y ? f - (size_t)w * 4 : NULL;
        i = 0;
        _png_suelta(&z);
        _png_byte(&z, 2);
        z.ultimo = 2;
        s1 += 2;
        if (s1 >= 65521) s1 -= 65521;
        s2 += s1;
        if (s2 >= 65521) s2 -= 65521;
        linea = (size_t)w * 4;
        while (i < linea) {
            size_t de = i;
            ULONG u = 0, v4 = 0;
            int c;
            /* (lo que no cambia de arriba a abajo, de cuatro en cuatro) */
            while (i < linea && i - de < 32768) {
                memcpy(&v4, f + i, 4);
                if (p) memcpy(&u, p + i, 4);
                if (v4 != u) break;
                i += 4;
            }
            if (i > de) {
                if (z.ultimo != 0) { _png_suelta(&z); _png_byte(&z, 0); z.ultimo = 0; z.veces = i - de - 1; }
                else z.veces += i - de;
                s2 = (s2 + (ULONG)(i - de) * s1) % 65521;
                continue;
            }
            for (de = i + 4; i < de; i++) {
                c = (f[i] - (p ? p[i] : 0)) & 255;
                if (c == z.ultimo) z.veces++;
                else { _png_suelta(&z); _png_byte(&z, c); z.ultimo = c; }
                s1 += c;
                if (s1 >= 65521) s1 -= 65521;
                s2 += s1;
                if (s2 >= 65521) s2 -= 65521;
            }
        }
    }
    _png_suelta(&z);
    _png_codigo(&z, 0, 7);
    if (z.n) _png_bits(&z, 0, 8 - z.n);
    q = _png_fin(ini, _png_u32(z.q, s2 << 16 | s1));
    ini = q;
    memcpy(ini + 4, "IEND", 4);
    q = _png_fin(ini, ini + 8);
    v = JS_NewArrayBufferCopy(ctx, b, q - b);
    free(b);
    return v;
}

/* __dashweb_leido(elemento): su innerText, o undefined si lo tiene que leer el preludio (lib/jsdom.dash jsdom_leido) */
static JSValue _jsdom_leido_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    STRPTR t;
    if (!n || !jsdom_leido) return JS_UNDEFINED;
    t = jsdom_leido(n);
    if (!t || !*t) return JS_UNDEFINED;
    return *t == 'U' ? JS_NewString(ctx, (const char *)t + 1) : _jsdom_cadena(ctx, t + 1);
}

/* __dashweb_oculto(elemento, hondo): �l o uno de fuera tiene display: none (hondo: tambi�n por fuera de su sombra) */
static JSValue _jsdom_oculto_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    if (!n) return JS_FALSE;
    if (jsdom_al_pedir_estilo) {
        _JsDom *d = _jsdom_de(ctx);
        if (d && d->doc) jsdom_al_pedir_estilo(jsdom_doc_de_caja(n, d->doc), n);
    }
    return JS_NewBool(ctx, jsdom_oculto(n, argc > 1 && JS_ToBool(ctx, argv[1])));
}

/* __dashweb_se_ve(elemento, que): Element.checkVisibility() (lib/jsdom.dash jsdom_se_ve); que: 1, opacity; 2, visibility */
static JSValue _jsdom_se_ve_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    int32_t que = 0;
    if (!n) return JS_NewInt32(ctx, 0);
    if (argc > 1) JS_ToInt32(ctx, &que, argv[1]);
    if (jsdom_al_pedir_estilo) {
        _JsDom *d = _jsdom_de(ctx);
        if (d && d->doc) jsdom_al_pedir_estilo(jsdom_doc_de_caja(n, d->doc), n);
    }
    return JS_NewInt32(ctx, jsdom_se_ve(n, que & 1, (que & 2) != 0));
}

/* __dashweb_pide_modulo(direcci�n): el de un <link rel=modulepreload> que mete la p�gina, por adelantado */
static JSValue _jsdom_pide_modulo(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *a = _jsdom_arg(ctx, argc, argv, 0);
    if (!a) return JS_EXCEPTION;
    if (jsdom_modulo_pedir && !JS_IsModuleLoaded(ctx, a)) jsdom_modulo_pedir(_js_mod_motor(ctx), (STRPTR)a);
    free(a);
    return JS_UNDEFINED;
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

/* __dashweb_svg_transform(el): the transform of an element inside a <svg>, the CSS one or its attribute, as an attribute;
   with a second argument, "x y w h" of its transform-box */
static JSValue _jsdom_svg_transform(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsDom *d = _jsdom_de(ctx);
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    if (!n) return JS_NewString(ctx, "");
    if (d && d->doc) _jsdom_caja_al_dia(ctx, d->doc);
    return _jsdom_cadena(ctx, jsdom_svg_transform(n, argc > 1));
}

/* __dashweb_svg_texto(el): the characters of a SVG text, "x y advance rotation ascent descent shift shown", separated by commas */
static JSValue _jsdom_svg_texto(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsDom *d = _jsdom_de(ctx);
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    if (!n) return JS_NewString(ctx, "");
    if (d && d->doc) _jsdom_caja_al_dia(ctx, d->doc);
    return _jsdom_cadena(ctx, jsdom_svg_texto(n));
}

/* __dashweb_formas(svg, x, y): the shapes of a <svg> at that point of the window, the top one first (any other element: itself, if no clip-path hides it there) */
static JSValue _jsdom_formas(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsDom *d = _jsdom_de(ctx);
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL, *f;
    int32_t x = 0, y = 0;
    LONG i;
    JSValue a = JS_NewArray(ctx);
    /* (without documento.dash, nothing hides anything) */
    if (n && !_doc_forma_en) JS_SetPropertyUint32(ctx, a, 0, _jsdom_objeto(ctx, n));
    if (!d || !d->doc || !n || !_doc_forma_en || argc < 3 || JS_ToInt32(ctx, &x, argv[1]) || JS_ToInt32(ctx, &y, argv[2])) return a;
    _jsdom_caja_al_dia(ctx, d->doc);
    for (i = 0; i < 200 && (f = _doc_forma_en(d->doc, n, x, y, d->vista[2], i)) != NULL; i++) JS_SetPropertyUint32(ctx, a, i, _jsdom_objeto(ctx, f));
    return a;
}

/* __dashweb_cerca(ra�z, x, y): los elementos desde ella que pueden estar en ese punto de la ventana (jsdom_punto), en el
   orden del �rbol; null sin maqueta */
static JSValue _jsdom_cerca_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _JsDom *d = _jsdom_de(ctx);
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    double x = 0, y = 0;
    LONG c, i;
    JSValue a;
    if (!d || !d->doc || !n || argc < 3 || JS_ToFloat64(ctx, &x, argv[1]) || JS_ToFloat64(ctx, &y, argv[2])) return JS_NULL;
    _jsdom_caja_al_dia(ctx, d->doc);
    c = jsdom_punto(n, d->doc, (LONG)x, (LONG)y, d->vista[2]);
    if (c < 0) return JS_NULL;
    a = JS_NewArray(ctx);
    for (i = 0; i < c; i++) JS_SetPropertyUint32(ctx, a, (uint32_t)i, _jsdom_objeto(ctx, jsdom_punto_n(i)));
    jsdom_punto_n(-1);
    return a;
}

static JSValue _jsdom_selector_vale(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *a = _jsdom_arg_marcas(ctx, argc, argv, 0, 1);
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

/* __dashweb_cursor(el): [start, end, direction] of a text field, null if it has none yet; (el, i, f, d) sets it */
static JSValue _jsdom_cursor(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    int32_t v[3] = {0, 0, 0};
    int k;
    JSValue r;
    if (!n) return JS_NULL;
    if (argc > 1) {
        for (k = 0; k < 3 && k + 1 < argc; k++) if (JS_ToInt32(ctx, &v[k], argv[k + 1])) return JS_EXCEPTION;
        jsdom_cursor(n, 3, (LONG)v[0], (LONG)v[1], (LONG)v[2]);
        _jsdom_tocado(ctx, NULL);
        return JS_NULL;
    }
    if (jsdom_cursor(n, 0, 0, 0, 0) < 0) return JS_NULL;
    r = JS_NewArray(ctx);
    for (k = 0; k < 3; k++) JS_SetPropertyUint32(ctx, r, (uint32_t)k, JS_NewInt32(ctx, (int32_t)jsdom_cursor(n, (LONG)k, 0, 0, 0)));
    return r;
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

/* The order of a dictionary: String.prototype.localeCompare and Intl.Collator. The letter counts first, then its accent and
   then its case ("arbol" < "Zorro"); punctuation < digits < letters. n with tilde is a letter of its own in Spanish, and so are the
   last ones of the Nordic alphabets and those of Polish. QuickJS compares the codes. */
typedef struct { ULONG letra, acento; int alta; } _Coteja;
static const char _coteja_base[] = "aaaaaaaceeeeiiiidnooooo.ouuuuytsaaaaaaaceeeeiiiidnooooo.ouuuuyty"
    "aaaaaacccccccc" "dddd" "eeeeeeeeee" "gggggggg" "hhhh" "iiiiiiiiiiii" "jj" "kkk" "llllllllll" "nnnnnnnnn" "oooooooo" "rrrrrr" "ssssssss" "tttttt"
    "uuuuuuuuuuuu" "ww" "yyy" "zzzzzz" "s";

static int _coteja_lengua(const char *l) {
    static const char *const son[] = {"es", "sv", "fi", "da", "nb", "no", "nn", "pl"};
    static const UBYTE cual[] = {1, 2, 2, 5, 3, 3, 3, 4};
    int i;
    for (i = 0; l && l[0] && i < 8; i++)
        if ((l[0] | 32) == son[i][0] && (l[1] | 32) == son[i][1] && (!l[2] || l[2] == '-' || l[2] == '_')) return cual[i];
    return 0;
}

static ULONG _coteja_codigo(const UBYTE **s, const UBYTE *fin) {
    const UBYTE *p = *s;
    ULONG c = *p++;
    int n = c >= 0xf0 ? 3 : c >= 0xe0 ? 2 : c >= 0xc0 ? 1 : 0;
    if (n) c &= 0x3f >> n;
    while (n-- > 0 && p < fin) c = c << 6 | (*p++ & 0x3f);
    *s = p;
    return c;
}

/* The weight of a character; returns the letter that goes after it when it stands for two (0, one) */
static ULONG _coteja_peso(ULONG c, int lengua, _Coteja *r) {
    static const char signos[] = "_-,;:!?.'\"()[]{}@*/\\&#%`^+<=>|~$";
    char b = 0;
    r->acento = 0; r->alta = 0;
    if (c >= 'a' && c <= 'z') b = (char)c;
    else if (c >= 'A' && c <= 'Z') { b = (char)(c + 32); r->alta = 1; }
    else if (c >= '0' && c <= '9') { r->letra = 0xe0 + c - '0'; return 0; }
    else if (c < 128) {
        const char *q = c > 32 ? strchr(signos, (int)c) : NULL;
        r->letra = q ? (ULONG)(q - signos) * 2 + 4 : c == 32 || (c >= 9 && c <= 13) ? 1 : 0;
        return 0;
    } else if (c == 0xa0) { r->letra = 1; return 0; }
    else if (c == 0xa1) { r->letra = 15; return 0; }
    else if (c == 0xbf) { r->letra = 17; return 0; }
    else if (c == 0xaa || c == 0xba) { b = c == 0xaa ? 'a' : 'o'; r->acento = c; }
    else if (c < 0xc0 || c == 0xd7 || c == 0xf7) { r->letra = 0x60 + (c & 0x3f); return 0; }
    else if (c < 0x180) {
        b = _coteja_base[c - 0xc0];
        if (c < 0xdf) r->alta = 1;
        else if (c == 0x178) r->alta = 1;
        else if (c >= 0x100 && c != 0x131 && c != 0x138 && c != 0x149 && c != 0x17f) r->alta = (c >= 0x139 && c <= 0x148) || c >= 0x179 ? (int)(c & 1) : !(c & 1);
        if (r->alta) c = c < 0xdf ? c + 32 : c == 0x178 ? 0xff : c + 1;
        /* (acute before grave) */
        r->acento = c == 0xe0 || c == 0xe8 || c == 0xec || c == 0xf2 || c == 0xf9 ? c + 1 : c == 0xe1 || c == 0xe9 || c == 0xed || c == 0xf3 || c == 0xfa ? c - 1 : c;
        r->letra = 0x100 + 8 * (ULONG)(b - 'a');
        if (c == 0xdf) return 's';
        if (c == 0x153 || (c == 0xe6 && !(lengua & 2) && lengua != 5)) return 'e';
        if (lengua == 1 && c == 0xf1) { r->letra += 4; r->acento = 0; }
        else if (lengua == 2 || lengua == 3 || lengua == 5) {
            int k = c == 0xe5 ? 1 : c == 0xe4 || c == 0xe6 ? 2 : c == 0xf6 || c == 0xf8 ? 3 : 0;
            if (k) r->letra = 0x100 + 8 * 25 + 3 + (ULONG)(lengua == 2 ? k : k == 1 ? 3 : k - 1);
        } else if (lengua == 4) {
            if (c == 0x105 || c == 0x107 || c == 0x119 || c == 0x142 || c == 0x144 || c == 0xf3 || c == 0x15b || c == 0x17a) r->letra += 4;
            else if (c == 0x17c) r->letra += 5;
        }
        return 0;
    } else if (c >= 0x2000 && c < 0x2c00) {
        r->letra = c >= 0x2010 && c <= 0x2015 ? 7 : c == 0x2018 || c == 0x2019 ? 21 : c == 0x201c || c == 0x201d ? 23 : c == 0x2026 ? 19 : c == 0x2022 ? 49 : 0xa0;
        r->acento = c;
        return 0;
    }
    else {
        ULONG d = c;
        if (c >= 0x386 && c <= 0x3ce) {
            static const UWORD griegas[] = {0x386, 0x3ac, 0x3b1, 0x388, 0x3ad, 0x3b5, 0x389, 0x3ae, 0x3b7, 0x38a, 0x3af, 0x3b9, 0x38c, 0x3cc, 0x3bf, 0x38e, 0x3cd, 0x3c5, 0x38f, 0x3ce, 0x3c9};
            int i;
            for (i = 0; i < 21; i += 3) if (c == griegas[i] || c == griegas[i + 1]) { r->alta = c == griegas[i]; r->acento = griegas[i + 1]; d = griegas[i + 2]; }
            if (d == c && c >= 0x391 && c <= 0x3a9) { d = c + 32; r->alta = 1; }
            if (d == 0x3c2) { d = 0x3c3; r->acento = 1; }
        } else if (c >= 0x400 && c <= 0x45f) {
            if (c < 0x410) { d = c + 80; r->alta = 1; } else if (c < 0x430) { d = c + 32; r->alta = 1; }
            if (d == 0x451) { d = 0x435; r->acento = 1; }
        }
        r->letra = 0x1000 + d;
        return 0;
    }
    r->letra = 0x100 + 8 * (ULONG)(b - 'a');
    return 0;
}

static BOOL _coteja_si(JSContext *ctx, JSValueConst o, const char *que, const char *vale) {
    JSValue v = JS_IsObject(o) ? JS_GetPropertyStr(ctx, o, que) : JS_UNDEFINED;
    BOOL r = FALSE;
    if (JS_IsException(v)) JS_FreeValue(ctx, JS_GetException(ctx));
    else if (!vale) r = JS_ToBool(ctx, v) > 0;
    else if (JS_IsString(v)) { const char *s = JS_ToCString(ctx, v); r = s && !strcmp(s, vale); if (s) JS_FreeCString(ctx, s); }
    JS_FreeValue(ctx, v);
    return r;
}

/* a.localeCompare(b, language, options) */
static JSValue _jsdom_cotejar(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv, int magic, JSValue *datos) {
    size_t la, lb;
    const char *a, *b;
    const UBYTE *p, *q, *pf, *qf;
    JSValueConst o = argc > 2 ? argv[2] : JS_UNDEFINED;
    ULONG p2 = 0, q2 = 0;
    int r = 0, acento = 0, alta = 0, lengua = magic & 15, compuesta = 0;
    BOOL numeros = FALSE, base = FALSE, sin_alta = FALSE, sin_acento = FALSE;
    if (JS_IsNull(this_val) || JS_IsUndefined(this_val)) return JS_ThrowTypeError(ctx, "String.prototype.localeCompare called on null or undefined");
    a = JS_ToCStringLen(ctx, &la, this_val);
    if (!a) return JS_EXCEPTION;
    b = JS_ToCStringLen(ctx, &lb, argc > 0 ? argv[0] : JS_UNDEFINED);
    if (!b) { JS_FreeCString(ctx, a); return JS_EXCEPTION; }
    if (argc > 1 && JS_IsString(argv[1])) {
        const char *l = JS_ToCString(ctx, argv[1]);
        if (l) { lengua = _coteja_lengua(l); JS_FreeCString(ctx, l); }
    }
    if (JS_IsObject(o)) {
        numeros = _coteja_si(ctx, o, "numeric", NULL);
        base = _coteja_si(ctx, o, "sensitivity", "base");
        sin_alta = base || _coteja_si(ctx, o, "sensitivity", "accent");
        sin_acento = base || _coteja_si(ctx, o, "sensitivity", "case");
    }
    p = (const UBYTE *)a; pf = p + la; q = (const UBYTE *)b; qf = q + lb;
    while (!r && (p < pf || q < qf || p2 || q2)) {
        _Coteja x = {0, 0, 0}, y = {0, 0, 0};
        const UBYTE *p0 = p, *q0 = q;
        BOOL hp = p2 || p < pf, hq = q2 || q < qf;
        ULONG c = p2 ? p2 : p < pf ? _coteja_codigo(&p, pf) : 0, d = q2 ? q2 : q < qf ? _coteja_codigo(&q, qf) : 0;
        if ((c >= 0x300 && c < 0x370) || (d >= 0x300 && d < 0x370)) { compuesta = 1; break; }
        if (numeros && c >= '0' && c <= '9' && d >= '0' && d <= '9') {
            const UBYTE *p1, *q1;
            while (p0 < pf && *p0 == '0') p0++;
            while (q0 < qf && *q0 == '0') q0++;
            for (p1 = p0; p1 < pf && *p1 >= '0' && *p1 <= '9'; p1++) ;
            for (q1 = q0; q1 < qf && *q1 >= '0' && *q1 <= '9'; q1++) ;
            r = p1 - p0 != q1 - q0 ? (p1 - p0 < q1 - q0 ? -1 : 1) : memcmp(p0, q0, (size_t)(p1 - p0));
            p = p1; q = q1;
            continue;
        }
        p2 = hp ? _coteja_peso(c, lengua, &x) : 0;
        q2 = hq ? _coteja_peso(d, lengua, &y) : 0;
        /* (a control character does not count) */
        if (hp && !x.letra && y.letra) { if (q == q0) q2 = d; else { q = q0; q2 = 0; } continue; }
        if (hq && !y.letra && x.letra) { if (p == p0) p2 = c; else { p = p0; p2 = 0; } continue; }
        if (x.letra != y.letra) r = x.letra < y.letra ? -1 : 1;
        else {
            if (!acento && x.acento != y.acento) acento = x.acento < y.acento ? -1 : 1;
            if (!alta && x.alta != y.alta) alta = x.alta < y.alta ? -1 : 1;
        }
    }
    JS_FreeCString(ctx, a);
    JS_FreeCString(ctx, b);
    if (compuesta && !(magic & 16)) {
        /* (accents on their own: both, composed first) */
        JSValue s[2], c[3], v;
        int i;
        s[0] = JS_ToString(ctx, this_val); s[1] = JS_ToString(ctx, argc > 0 ? argv[0] : JS_UNDEFINED);
        for (i = 0; i < 2; i++) {
            JSValue f = JS_GetPropertyStr(ctx, s[i], "normalize");
            v = JS_Call(ctx, f, s[i], 0, NULL);
            JS_FreeValue(ctx, f); JS_FreeValue(ctx, s[i]);
            s[i] = v;
        }
        c[0] = s[1]; c[1] = argc > 1 ? argv[1] : JS_UNDEFINED; c[2] = o;
        v = JS_IsException(s[0]) || JS_IsException(s[1]) ? JS_EXCEPTION : _jsdom_cotejar(ctx, s[0], 3, (JSValueConst *)c, magic | 16, datos);
        JS_FreeValue(ctx, s[0]); JS_FreeValue(ctx, s[1]);
        return v;
    }
    if (!r && !sin_acento) r = acento;
    if (!r && !sin_alta) r = lengua == 5 || _coteja_si(ctx, o, "caseFirst", "upper") ? -alta : alta;
    return JS_NewInt32(ctx, r < 0 ? -1 : r > 0);
}

/* __dashweb_coteja(language): localeCompare, for the pages of that language */
static JSValue _jsdom_coteja(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    const char *l = argc > 0 ? JS_ToCString(ctx, argv[0]) : NULL;
    JSValue f = JS_NewCFunctionData(ctx, _jsdom_cotejar, 1, _coteja_lengua(l), 0, NULL);
    if (l) JS_FreeCString(ctx, l);
    return f;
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
    int cabe = 0;
    if (o && t && _jsdom_de(ctx)) cabe = jsdom_almacen_poner(_jsdom_de(ctx)->motor, (STRPTR)o, (STRPTR)t, argc > 2 && JS_ToBool(ctx, argv[2])) != 0;
    _jsdom_soltar(o);
    _jsdom_soltar(t);
    return JS_NewBool(ctx, cabe);
}

/* __dashweb_navegar(url, sustituir): location.assign/replace/href = (jsdom_navegar) */
/* __dashweb_es_nodo(o): ¿un nodo de verdad (o solo algo que hereda de su prototipo, como el de una clase)? */
static JSValue _jsdom_script_hecho(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 0 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    return JS_NewBool(ctx, n && jsdom_script_hecho(n, argc > 1 ? JS_ToBool(ctx, argv[1]) : -1));
}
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

/* __dashweb_objetivo(fragmento): the element of the address's #fragment is :target (dom_objetivo) */
static JSValue _jsdom_objetivo(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *t = _jsdom_arg(ctx, argc, argv, 0);
    if (t) { dom_objetivo(_jsdom_de(ctx)->doc, (STRPTR)t); _jsdom_tocado(ctx, NULL); }
    _jsdom_soltar(t);
    return JS_UNDEFINED;
}

/* __dashweb_version(): dom_version de lib/dom.dash (sube con cada cambio de un árbol): lo que el preludio guarda
   mientras no cambie el DOM (document.baseURI; tarea 41d) */
static JSValue _jsdom_version(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    return JS_NewInt32(ctx, dom_version_actual());
}

/* __dashweb_hojas_num(): sube con cada cambio del texto de algún <style> */
static JSValue _jsdom_hojas_num(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) { return JS_NewInt32(ctx, dom_version_de_hojas() & 0x3fffffff); }

/* __dashweb_hoja_texto(n, address): the text of a style sheet that came from outside (a <link>, an @import) of n's document;
   undefined if it is not here yet */
static JSValue _jsdom_hoja_texto(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 1 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    char *u = n ? _jsdom_arg(ctx, argc, argv, 1) : NULL;
    STRPTR t;
    if (!u) return JS_UNDEFINED;
    t = jsdom_hoja_texto(n, (STRPTR)u);
    _jsdom_soltar(u);
    return t && *t ? _jsdom_cadena_marcas(ctx, t) : JS_UNDEFINED;
}

/* __dashweb_hoja_poner(link, head, keep, tail): what the page changed in the rules of a <link>'s sheet (HojaJS, lib/dom.dash) */
static JSValue _jsdom_hoja_poner(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    _Dash_Nodo *n = argc > 3 ? _jsdom_nodo(ctx, argv[0]) : NULL;
    char *a, *b;
    if (!n) return JS_UNDEFINED;
    a = _jsdom_arg(ctx, argc, argv, 1);
    b = _jsdom_arg(ctx, argc, argv, 3);
    if (a && b) { jsdom_hoja_poner(n, (STRPTR)a, JS_ToBool(ctx, argv[2]), (STRPTR)b); _jsdom_tocado(ctx, n); }
    _jsdom_soltar(a);
    _jsdom_soltar(b);
    return JS_UNDEFINED;
}

/* __dashweb_calc_num(): sube con todo lo que puede cambiar un estilo o una caja mientras corre un script (un cambio del DOM, una maqueta, o algo
   que se apunta como cambio sin tocarlo: el foco, lo marcado). getComputedStyle recuerda con el lo que ya calculo */
static JSValue _jsdom_calc_num(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    return JS_NewInt32(ctx, (jsdom_calc_num() + _jsdom_de(ctx)->cambios) & 0x3fffffff);
}

/* __dashweb_url_facil(v, origen, carpeta, pagina): la dirección completa de v (un href, un src) cuando es de las de
   siempre y se sabe sin analizarla: "/a/b?c", "#x", "b.html" o "https://sitio/a", con caracteres que van tal cual y sin
   "." ni ".." que quitar. undefined si no, y la analiza el URL del preludio. origen, "" si la página no es http ni https.
   Leer a.href costaba 60 veces lo que su atributo: Menéame tiene 800 enlaces y un script de Cloudflare de 1 KB que los
   mira todos tardaba 2,3 s en el Amiga */
#define _UF_RUTA 1
#define _UF_CONSULTA 2
#define _UF_ANCLA 4
static int _url_facil_clase(unsigned char c) {
    if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || (c >= 'A' && c <= 'Z')) return 7;
    switch (c) {
    case '-': case '_': case '~': case '!': case '$': case '&': case '(': case ')': case '*': case '+':
    case ',': case ';': case '=': case ':': case '@': case '/': case '.': case '%': return 7;
    case '?': return _UF_CONSULTA | _UF_ANCLA;
    }
    return 0;
}
/* ¿Desde s, una ruta con su consulta y su ancla que no cambian al analizarlas? */
static int _url_facil_resto(const char *s, const char *fin) {
    int donde = _UF_RUTA;
    for (; s < fin; s++) {
        unsigned char c = (unsigned char)*s;
        if (donde == _UF_RUTA && c == '?') { donde = _UF_CONSULTA; continue; }
        if (donde != _UF_ANCLA && c == '#') { donde = _UF_ANCLA; continue; }
        if (!(_url_facil_clase(c) & donde)) return 0;
        if (donde == _UF_RUTA) {
            if (c == '/' && s + 1 < fin && s[1] == '.') return 0;
            if (c == '%' && s + 2 < fin && s[1] == '2' && (s[2] == 'e' || s[2] == 'E')) return 0;
        }
    }
    return 1;
}
static JSValue _jsdom_url_facil(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    size_t n = 0, nd = 0;
    const char *s, *fin, *d = NULL;
    JSValue r = JS_UNDEFINED;
    int cual = 0;
    if (argc < 4 || !JS_IsString(argv[0])) return r;
    s = JS_ToCStringLen(ctx, &n, argv[0]);
    if (!s) return JS_EXCEPTION;
    fin = s + n;
    if (n > 0 && *s == '/') {
        if (!(n > 1 && s[1] == '/') && _url_facil_resto(s, fin)) cual = 1;
    } else if (n > 0 && *s == '#') {
        if (_url_facil_resto(s, fin)) cual = 3;
    } else if (n > 8 && !memcmp(s, "http", 4) && (!memcmp(s + 4, "://", 3) || !memcmp(s + 4, "s://", 4))) {
        /* (un servidor en minúsculas, sin puerto ni nada raro, y con su ruta) */
        const char *h = s + (s[4] == 's' ? 8 : 7), *p = h, *parte = h;
        int bien = 1;
        for (; p < fin && *p != '/'; p++) {
            if (*p == '.') {
                if (p == parte) { bien = 0; break; }
                parte = p + 1;
            } else if (!((*p >= 'a' && *p <= 'z') || (*p >= '0' && *p <= '9') || *p == '-')) { bien = 0; break; }
            else if (p == parte && fin - p > 4 && !memcmp(p, "xn--", 4)) { bien = 0; break; }
        }
        /* (la última parte no puede empezar por cifra: sería una dirección IPv4) */
        if (bien && p < fin && p > parte && !(*parte >= '0' && *parte <= '9') && _url_facil_resto(p, fin)) cual = 4;
    } else if (n > 0 && ((*s >= 'a' && *s <= 'z') || (*s >= 'A' && *s <= 'Z') || (*s >= '0' && *s <= '9'))) {
        const char *p = s;
        while (p < fin && *p != ':' && *p != '/' && *p != '?' && *p != '#') p++;
        if (!(p < fin && *p == ':') && _url_facil_resto(s, fin)) cual = 2;
    }
    if (cual == 4) r = JS_DupValue(ctx, argv[0]);
    else if (cual && JS_IsString(argv[cual])) {
        d = JS_ToCStringLen(ctx, &nd, argv[cual]);
        if (d && nd > 0) {
            char *j = js_malloc(ctx, nd + n + 1);
            if (j) {
                memcpy(j, d, nd); memcpy(j + nd, s, n);
                r = JS_NewStringLen(ctx, j, nd + n);
                js_free(ctx, j);
            }
        }
        if (d) JS_FreeCString(ctx, d);
    }
    JS_FreeCString(ctx, s);
    return r;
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
/* alert(texto): se guarda para la barra de estado (js_aviso, src/dashweb.dash); el primero, hasta que se lee */
static char *_js_alerta = NULL;
static JSValue _jsdom_alerta(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *t = _js_alerta ? NULL : _jsdom_arg(ctx, argc, argv, 0), *p;
    if (t) {
        for (p = t; *p; p++) if ((unsigned char)*p < 32) *p = ' ';
        _js_alerta = t;
    }
    return JS_UNDEFINED;
}
STRPTR js_aviso(void)
{
    STRPTR r;
    if (!_js_alerta) return (STRPTR)"";
    r = _dash_str_dup((STRPTR)_js_alerta, TRUE);
    free(_js_alerta);
    _js_alerta = NULL;
    return r;
}
/* __dashweb_atasco(): los ms de _js_atasco, con lo que lleva la vuelta de ahora */
static JSValue _jsdom_atasco(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    return JS_NewInt64(ctx, (int64_t)(_js_atasco + (_js_hondo > 0 ? _js_ms() - _js_entro : 0)));
}

/* __dashweb_traza(texto): a line in Tachyon's trace (lib/jsdom.dash jsdom_traza), if it is on */
static JSValue _jsdom_traza_js(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    char *t = _jsdom_arg(ctx, argc, argv, 0);
    if (t) { jsdom_traza((STRPTR)t); free(t); }
    return JS_UNDEFINED;
}

/* __dashweb_marcar(x0, y0, x1, y1): the script's selection, to be marked in the window (-1, none) */
static JSValue _jsdom_marcar(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    int32_t v[4] = {-1, -1, -1, -1};
    int i;
    for (i = 0; i < 4 && i < argc; i++) if (JS_ToInt32(ctx, &v[i], argv[i])) return JS_EXCEPTION;
    jsdom_seleccionar((LONG)v[0], (LONG)v[1], (LONG)v[2], (LONG)v[3]);
    return JS_UNDEFINED;
}

/* __dashweb_copiar(text): text for the clipboard (UTF-8); the window puts it there */
static JSValue _jsdom_copiar(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    const char *t = argc > 0 ? JS_ToCString(ctx, argv[0]) : NULL;
    if (!t) return JS_EXCEPTION;
    jsdom_copiar((STRPTR)t);
    JS_FreeCString(ctx, t);
    return JS_UNDEFINED;
}

/* Calls the global function name with the arguments; the result, or undefined after
   writing the exception in one line */
static JSValue _jsdom_llamar(JSContext *ctx, const char *name, int argc, JSValueConst *argv) {
    JSValue global = JS_GetGlobalObject(ctx), f = JS_GetPropertyStr(ctx, global, name), r;
    _js_entra();
    _js_empieza();
    r = JS_Call(ctx, f, global, argc, argv);
    JS_FreeValue(ctx, f);
    JS_FreeValue(ctx, global);
    _js_trabajos(JS_GetRuntime(ctx));
    _js_sale();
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

#include "lienzo_js.c"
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
static const JSCFunctionListEntry _lz_metodos[] = {
    DW_CFUNC_DEF("fillRect", 4, _lz_fillRect),
    DW_CFUNC_DEF("clearRect", 4, _lz_clearRect),
    DW_CFUNC_DEF("strokeRect", 4, _lz_strokeRect),
    DW_CFUNC_DEF("beginPath", 0, _lz_beginPath),
    DW_CFUNC_DEF("moveTo", 2, _lz_moveTo),
    DW_CFUNC_DEF("lineTo", 2, _lz_lineTo),
    DW_CFUNC_DEF("closePath", 0, _lz_closePath),
    DW_CFUNC_DEF("rect", 4, _lz_rect_js),
    DW_CFUNC_DEF("arc", 5, _lz_arc_js),
    DW_CFUNC_DEF("ellipse", 7, _lz_ellipse_js),
    DW_CFUNC_DEF("quadraticCurveTo", 4, _lz_quadratic),
    DW_CFUNC_DEF("bezierCurveTo", 6, _lz_bezier_js),
    DW_CFUNC_DEF("arcTo", 5, _lz_arcTo),
    DW_CFUNC_MAGIC_DEF("stroke", 0, _lz_hacer, 1),
    DW_CFUNC_MAGIC_DEF("fill", 0, _lz_hacer, 0),
    DW_CFUNC_MAGIC_DEF("clip", 0, _lz_hacer, 2),
    DW_CFUNC_MAGIC_DEF("isPointInPath", 2, _lz_hacer, 3),
    DW_CFUNC_MAGIC_DEF("isPointInStroke", 2, _lz_hacer, 4),
    JS_CFUNC_MAGIC_DEF("__guarda", 0, _lz_aparta, 0),
    JS_CFUNC_MAGIC_DEF("__repone", 0, _lz_aparta, 1),
    DW_CFUNC_DEF("setLineDash", 1, _lz_setLineDash),
    DW_CFUNC_DEF("getLineDash", 0, _lz_getLineDash),
    DW_CFUNC_MAGIC_DEF("createLinearGradient", 4, _lz_degradado, 1),
    DW_CFUNC_MAGIC_DEF("createRadialGradient", 6, _lz_degradado, 2),
    DW_CFUNC_MAGIC_DEF("createConicGradient", 3, _lz_degradado, 3),
    JS_CFUNC_DEF("__patron", 3, _lz_patron),
    JS_CFUNC_DEF("__imagen", 0, _lz_imagen_js),
    JS_CFUNC_DEF("__dibuja", 9, _lz_dibuja_js),
    JS_CFUNC_DEF("__m", 0, _lz_m_js),
    JS_CFUNC_DEF("__filtro", 1, _lz_filtro_js),
    JS_CFUNC_DEF("__solido", 0, _lz_solido_js),
    JS_CFUNC_DEF("__letras", 13, _lz_letras_js),
    DW_CFUNC_DEF("setTransform", 0, _lz_setTransform),
    DW_CFUNC_DEF("resetTransform", 0, _lz_resetTransform),
    DW_CFUNC_DEF("transform", 6, _lz_transform_js),
    DW_CFUNC_DEF("scale", 2, _lz_scale),
    DW_CFUNC_DEF("translate", 2, _lz_translate),
    DW_CFUNC_DEF("rotate", 1, _lz_rotate),
    DW_CFUNC_DEF("save", 0, _lz_save_js),
    DW_CFUNC_DEF("restore", 0, _lz_restore_js),
    JS_CFUNC_DEF("__tam", 2, _lz_tam_js),
    JS_CFUNC_DEF("__leer", 4, _lz_leer),
    JS_CFUNC_DEF("__poner", 9, _lz_poner),
    DW_CGETSET_MAGIC_DEF("globalCompositeOperation", _lz_modo_get, _lz_modo_set, 0),
    DW_CGETSET_MAGIC_DEF("lineCap", _lz_modo_get, _lz_modo_set, 1),
    DW_CGETSET_MAGIC_DEF("lineJoin", _lz_modo_get, _lz_modo_set, 2),
    DW_CGETSET_MAGIC_DEF("fillStyle", _lz_estilo_get, _lz_estilo_set, 0),
    DW_CGETSET_MAGIC_DEF("strokeStyle", _lz_estilo_get, _lz_estilo_set, 1),
    DW_CGETSET_MAGIC_DEF("shadowColor", _lz_estilo_get, _lz_estilo_set, 2),
    DW_CGETSET_MAGIC_DEF("lineWidth", _lz_num_get, _lz_num_set, 0),
    DW_CGETSET_MAGIC_DEF("globalAlpha", _lz_num_get, _lz_num_set, 1),
    JS_CGETSET_MAGIC_DEF("__w", _lz_num_get, NULL, 2),
    JS_CGETSET_MAGIC_DEF("__h", _lz_num_get, NULL, 3),
    DW_CGETSET_MAGIC_DEF("miterLimit", _lz_num_get, _lz_num_set, 4),
    DW_CGETSET_MAGIC_DEF("lineDashOffset", _lz_num_get, _lz_num_set, 5),
    DW_CGETSET_MAGIC_DEF("shadowBlur", _lz_num_get, _lz_num_set, 6),
    DW_CGETSET_MAGIC_DEF("shadowOffsetX", _lz_num_get, _lz_num_set, 7),
    DW_CGETSET_MAGIC_DEF("shadowOffsetY", _lz_num_get, _lz_num_set, 8),
    DW_CGETSET_MAGIC_DEF("imageSmoothingEnabled", _lz_num_get, _lz_num_set, 9),
};
static const JSCFunctionListEntry _lzp_metodos[] = {
    DW_CFUNC_DEF("addColorStop", 2, _lzp_parada),
};
static const JSCFunctionListEntry _lzq_metodos[] = {
    DW_CFUNC_DEF("setTransform", 0, _lzp_matriz),
};
static const JSCFunctionListEntry _lzi_metodos[] = {
    JS_CGETSET_MAGIC_DEF("width", _lzi_medida, NULL, 0),
    JS_CGETSET_MAGIC_DEF("height", _lzi_medida, NULL, 1),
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

/* A la traza, lo que ha costado un script grande de un marco o de un Worker (los de la p�gina los apunta lib/jsdom.dash) */
static void _marco_traza(const char *nombre, size_t largo, ULONG t0, LONG leidos) {
    char b[320];
    if (largo < _JSC_MINIMO) return;
    sprintf(b, "script de un marco o Worker de %lu bytes en %lu ms (compilar %ld%s): %.150s", (unsigned long)largo, (unsigned long)(_js_ms() - t0),
        (long)_js_compilado_ms, _js_cache_js_leidos != leidos ? ", ya compilado" : "", nombre ? nombre : "");
    jsdom_traza((STRPTR)b);
}
/* La ventana de un marco (lib/jsdom_preludio.js marcoNuevo): un contexto con su propio global, que hereda del de la
   p�gina, y el resto de los objetos de ella (JS_NewContextShared). __dashweb_ventana() da una funci�n: sin argumentos,
   ese global; con (c�digo, nombre), ejecuta un script en �l, por la cach� de compilados (o un m�dulo,
   si hay un tercero que vale true). El contexto vive mientras viva
   ella o alguna funci�n del marco */
static JSValue _marco_evaluar(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    const char *codigo, *nombre;
    size_t largo;
    ULONG t0;
    LONG leidos = _js_cache_js_leidos;
    JSValue v;
    if (argc < 1) return JS_GetGlobalObject(ctx);
    codigo = JS_ToCStringLen(ctx, &largo, argv[0]);
    if (!codigo) return JS_EXCEPTION;
    nombre = argc > 1 ? JS_ToCString(ctx, argv[1]) : NULL;
    _js_empieza();
    t0 = _js_ms();
    if (argc > 2 && JS_ToBool(ctx, argv[2]) > 0) v = _js_modulo(ctx, codigo, largo, nombre ? nombre : "<marco>", 0);
    else v = _js_compilar_correr(ctx, codigo, largo, nombre ? nombre : "<marco>");
    _marco_traza(nombre, largo, t0, leidos);
    JS_FreeCString(ctx, codigo);
    if (nombre) JS_FreeCString(ctx, nombre);
    return v;
}
static JSValue _marco_ventana(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    JSContext *c = JS_NewContextShared(ctx);
    JSValue f;
    if (!c) return JS_ThrowOutOfMemory(ctx);
    f = JS_NewCFunction(c, _marco_evaluar, "", 2);
    JS_FreeContext(c);
    return f;
}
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
    k = _js_marcas(ctx, v, 0);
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
static void _jsdom_marco_clase(JSContext *ctx) {
    JSValue global = JS_GetGlobalObject(ctx);
    JS_SetPropertyStr(ctx, global, "__dashweb_ventana", JS_NewCFunction(ctx, _marco_ventana, "__dashweb_ventana", 0));
    JS_FreeValue(ctx, global);
}

/* new CanvasRenderingContext2D(): como en los navegadores, no se puede */
static JSValue _lz_ilegal(JSContext *ctx, JSValueConst this_val, int argc, JSValueConst *argv) {
    return JS_ThrowTypeError(ctx, "Illegal constructor");
}

static void _lz_una_clase(JSContext *ctx, JSClassID *id, const char *nombre, JSClassFinalizer *fin, const JSCFunctionListEntry *m, int n) {
    JSClassDef clase = { nombre, fin };
    JSValue proto, ctor, global;
    JSRuntime *rt = JS_GetRuntime(ctx);
    JS_NewClassID(id);
    if (!JS_IsRegisteredClass(rt, *id)) JS_NewClass(rt, *id, &clase);
    proto = JS_NewObject(ctx);
    JS_SetPropertyFunctionList(ctx, proto, m, n);
    /* (el constructor, en la ventana: getContext('2d') instanceof CanvasRenderingContext2D; html5test, 10 puntos) */
    ctor = JS_NewCFunction2(ctx, _lz_ilegal, nombre, 0, JS_CFUNC_constructor, 0);
    JS_SetConstructor(ctx, ctor, proto);
    global = JS_GetGlobalObject(ctx);
    if (nombre[0] != '_') JS_DefinePropertyValueStr(ctx, global, nombre, ctor, JS_PROP_CONFIGURABLE | JS_PROP_WRITABLE);
    else JS_FreeValue(ctx, ctor);
    JS_FreeValue(ctx, global);
    JS_SetClassProto(ctx, *id, proto);
}

#define _LZ_CLASE(id, nombre, fin, m) _lz_una_clase(ctx, &id, nombre, fin, m, sizeof(m) / sizeof(m[0]))
static void _jsdom_lienzo_clase(JSContext *ctx) {
    _LZ_CLASE(_lz_clase, "CanvasRenderingContext2D", _lz_finalizar, _lz_metodos);
    _LZ_CLASE(_lzp_clase, "CanvasGradient", _lzp_finalizar, _lzp_metodos);
    _LZ_CLASE(_lzq_clase, "CanvasPattern", _lzp_finalizar, _lzq_metodos);
    _LZ_CLASE(_lzi_clase, "__Imagen", _lzi_finalizar, _lzi_metodos);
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
    JS_SetPropertyStr(m->ctx, global, "__dashweb_img_src", JS_NewCFunctionMagic(m->ctx, _forma_js, "__dashweb_img_src", 1, JS_CFUNC_generic_magic, 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_sin_opcion", JS_NewCFunctionMagic(m->ctx, _forma_js, "__dashweb_sin_opcion", 1, JS_CFUNC_generic_magic, 2));
    JS_SetPropertyStr(m->ctx, global, "window", JS_DupValue(m->ctx, global));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_reloj", JS_NewCFunction(m->ctx, _jsdom_reloj, "__dashweb_reloj", 0));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_alerta", JS_NewCFunction(m->ctx, _jsdom_alerta, "__dashweb_alerta", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_atasco", JS_NewCFunction(m->ctx, _jsdom_atasco, "__dashweb_atasco", 0));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_traza", JS_NewCFunction(m->ctx, _jsdom_traza_js, "__dashweb_traza", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_version", JS_NewCFunction(m->ctx, _jsdom_version, "__dashweb_version", 0));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_calc_num", JS_NewCFunction(m->ctx, _jsdom_calc_num, "__dashweb_calc_num", 0));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_hoja_texto", JS_NewCFunction(m->ctx, _jsdom_hoja_texto, "__dashweb_hoja_texto", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_hoja_poner", JS_NewCFunction(m->ctx, _jsdom_hoja_poner, "__dashweb_hoja_poner", 4));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_hojas_num", JS_NewCFunction(m->ctx, _jsdom_hojas_num, "__dashweb_hojas_num", 0));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_url_facil", JS_NewCFunction(m->ctx, _jsdom_url_facil, "__dashweb_url_facil", 4));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_galletas", JS_NewCFunction(m->ctx, _jsdom_galletas, "__dashweb_galletas", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_desborde", JS_NewCFunction(m->ctx, _jsdom_desborde, "__dashweb_desborde", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_rodar", JS_NewCFunction(m->ctx, _jsdom_rodar, "__dashweb_rodar", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_letras", JS_NewCFunction(m->ctx, _jsdom_letras, "__dashweb_letras", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_rodado", JS_NewCFunction(m->ctx, _jsdom_rodado, "__dashweb_rodado", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_caja", JS_NewCFunction(m->ctx, _jsdom_caja, "__dashweb_caja", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_guion", JS_NewCFunction(m->ctx, _jsdom_guion, "__dashweb_guion", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_modulo", JS_NewCFunction(m->ctx, _jsdom_modulo, "__dashweb_modulo", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_modulo_falta", JS_NewCFunction(m->ctx, _jsdom_modulo_falta, "__dashweb_modulo_falta", 0));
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
    JS_SetPropertyStr(m->ctx, global, "__dashweb_repartir", JS_NewCFunction(m->ctx, _jsdom_repartir, "__dashweb_repartir", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_nombra", JS_NewCFunction(m->ctx, _jsdom_nombra, "__dashweb_nombra", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_perezosa", JS_NewCFunction(m->ctx, _jsdom_perezosa, "__dashweb_perezosa", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_galleta", JS_NewCFunction(m->ctx, _jsdom_galleta, "__dashweb_galleta", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_almacen", JS_NewCFunction(m->ctx, _jsdom_almacen, "__dashweb_almacen", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_almacen_poner", JS_NewCFunction(m->ctx, _jsdom_almacen_poner, "__dashweb_almacen_poner", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_navegar", JS_NewCFunction(m->ctx, _jsdom_navegar, "__dashweb_navegar", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_objetivo", JS_NewCFunction(m->ctx, _jsdom_objetivo, "__dashweb_objetivo", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_historia", JS_NewCFunction(m->ctx, _jsdom_historia, "__dashweb_historia", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_script_hecho", JS_NewCFunction(m->ctx, _jsdom_script_hecho, "__dashweb_script_hecho", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_es_nodo", JS_NewCFunction(m->ctx, _jsdom_es_nodo, "__dashweb_es_nodo", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_base64", JS_NewCFunction(m->ctx, _jsdom_base64, "__dashweb_base64", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_imagen_de", JS_NewCFunction(m->ctx, _lzi_de_nodo, "__dashweb_imagen_de", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_letra_pide", JS_NewCFunction(m->ctx, _lz_letra_pide, "__dashweb_letra_pide", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_puntos", JS_NewCFunction(m->ctx, _lzi_de_puntos, "__dashweb_puntos", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_png", JS_NewCFunction(m->ctx, _jsdom_png, "__dashweb_png", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_se_ve", JS_NewCFunction(m->ctx, _jsdom_se_ve_js, "__dashweb_se_ve", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_leido", JS_NewCFunction(m->ctx, _jsdom_leido_js, "__dashweb_leido", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_oculto", JS_NewCFunction(m->ctx, _jsdom_oculto_js, "__dashweb_oculto", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_pide_modulo", JS_NewCFunction(m->ctx, _jsdom_pide_modulo, "__dashweb_pide_modulo", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_calculado", JS_NewCFunction(m->ctx, _jsdom_calculado, "__dashweb_calculado", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_color", JS_NewCFunction(m->ctx, _jsdom_color, "__dashweb_color", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_es_svg", JS_NewCFunction(m->ctx, _jsdom_es_svg, "__dashweb_es_svg", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_svg_transform", JS_NewCFunction(m->ctx, _jsdom_svg_transform, "__dashweb_svg_transform", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_svg_texto", JS_NewCFunction(m->ctx, _jsdom_svg_texto, "__dashweb_svg_texto", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_formas", JS_NewCFunction(m->ctx, _jsdom_formas, "__dashweb_formas", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_en_punto", JS_NewCFunction(m->ctx, _jsdom_en_punto, "__dashweb_en_punto", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_cerca", JS_NewCFunction(m->ctx, _jsdom_cerca_js, "__dashweb_cerca", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_selector_vale", JS_NewCFunction(m->ctx, _jsdom_selector_vale, "__dashweb_selector_vale", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_marco_desde", JS_NewCFunction(m->ctx, _jsdom_marco_desde, "__dashweb_marco_desde", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_cursor", JS_NewCFunction(m->ctx, _jsdom_cursor, "__dashweb_cursor", 4));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_alta", JS_NewCFunction(m->ctx, _jsdom_alta, "__dashweb_alta", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_marcar", JS_NewCFunction(m->ctx, _jsdom_marcar, "__dashweb_marcar", 4));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_copiar", JS_NewCFunction(m->ctx, _jsdom_copiar, "__dashweb_copiar", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_foco", JS_NewCFunction(m->ctx, _jsdom_foco, "__dashweb_foco", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_soporta", JS_NewCFunctionMagic(m->ctx, _jsdom_soporta, "__dashweb_soporta", 1, JS_CFUNC_generic_magic, 0));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_css_vale", JS_NewCFunctionMagic(m->ctx, _jsdom_soporta, "__dashweb_css_vale", 2, JS_CFUNC_generic_magic, 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_coteja", JS_NewCFunction(m->ctx, _jsdom_coteja, "__dashweb_coteja", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_media", JS_NewCFunction(m->ctx, _jsdom_media, "__dashweb_media", 4));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_documento_nuevo", JS_NewCFunction(m->ctx, _jsdom_documento_nuevo, "__dashweb_documento_nuevo", 1));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_instruccion", JS_NewCFunction(m->ctx, _jsdom_instruccion, "__dashweb_instruccion", 2));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_tipo_doc", JS_NewCFunction(m->ctx, _jsdom_tipo_doc, "__dashweb_tipo_doc", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_marco", JS_NewCFunction(m->ctx, _jsdom_marco, "__dashweb_marco", 3));
    JS_SetPropertyStr(m->ctx, global, "__dashweb_documento_html", JS_NewCFunction(m->ctx, _jsdom_documento_html, "__dashweb_documento_html", 1));
    _jsdom_lienzo_clase(m->ctx);
    _jsdom_marco_clase(m->ctx);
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
LONG jsdom_intersecciones(LONG js, LONG todo)
{
    _JsMotor *m = (_JsMotor *)js;
    JSValue a;
    LONG n;
    if (!m || !m->extra) return 0;
    a = JS_NewBool(m->ctx, todo);
    a = _jsdom_llamar(m->ctx, "__dashweb_intersecciones", 1, &a);
    n = JS_ToBool(m->ctx, a) == 1;
    JS_FreeValue(m->ctx, a);
    return n;
}
void _jsdom_responder(LONG js, LONG id, LONG estado, STRPTR razon, STRPTR cabeceras, STRPTR url, STRPTR cuerpo, STRPTR error)
{
    _JsMotor *m = (_JsMotor *)js;
    JSValue a[8];
    LONG n = cuerpo ? strlen((char *)cuerpo) : 0, k, j;
    const char *d = cuerpo ? (const char *)cuerpo : "";
    char *des = NULL;
    int i;
    /* (un script de otro origen sin su permiso: su texto y sus errores no llegan al JavaScript) */
    int ciega = cabeceras && !strncmp((const char *)cabeceras, "x-tachyon-ciega:", 16);
    if (!m || !m->extra) return;
    _js_entra();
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
        JSValue b[4], si;
        LONG leidos = _js_cache_js_leidos;
        int corre;
        b[0] = JS_NewInt32(m->ctx, id);
        b[1] = JS_NewInt32(m->ctx, ciega ? 0 : n);
        b[2] = _jsdom_cadena(m->ctx, cabeceras);
        if (ciega) {
            char t[320];
            snprintf(t, sizeof t, "script de otro origen %.200s: %ld bytes", url ? (const char *)url : "", (long)n);
            jsdom_traza((STRPTR)t);
        }
        si = _jsdom_llamar(m->ctx, "__dashweb_script_antes", 3, b);
        JS_FreeValue(m->ctx, b[2]);
        corre = JS_ToBool(m->ctx, si);
        JS_FreeValue(m->ctx, si);
        if (corre) {
            JSValue v = _js_compilar_correr(m->ctx, d, (size_t)n, url ? (const char *)url : "<script>");
            /* (con bytes sueltos que no son UTF-8, cada uno como su letra: js_evaluar) */
            if (JS_IsException(v) && _js_mal_utf8(m->ctx)) {
                char *recto = strlen(d) == (size_t)n ? _h5_enderezar(d) : NULL;
                v = _js_compilar_correr(m->ctx, recto ? recto : d, recto ? strlen(recto) : (size_t)n, url ? (const char *)url : "<script>");
                free(recto);
            }
            if (des) { free(des); des = NULL; }
            d = "";
            n = 0;
            b[2] = JS_IsException(v) ? JS_TRUE : JS_FALSE;
            b[1] = JS_IsException(v) ? JS_GetException(m->ctx) : JS_UNDEFINED;
            JS_FreeValue(m->ctx, v);
            if (ciega && JS_ToBool(m->ctx, b[2])) {
                const char *e = JS_ToCString(m->ctx, b[1]);
                char t[600];
                snprintf(t, sizeof t, "script de otro origen %.200s: %.300s", url ? (const char *)url : "", e ? e : "?");
                jsdom_traza((STRPTR)t);
                if (e) JS_FreeCString(m->ctx, e);
                else JS_FreeValue(m->ctx, JS_GetException(m->ctx));
                JS_FreeValue(m->ctx, b[1]);
                b[1] = JS_NewString(m->ctx, "Script error.");
            }
            b[3] = JS_NewInt32(m->ctx, _js_cache_js_leidos != leidos ? -1 - _js_compilado_ms : _js_compilado_ms);
            JS_FreeValue(m->ctx, _jsdom_llamar(m->ctx, "__dashweb_script_despues", 4, b));
            JS_FreeValue(m->ctx, b[1]);
        }
    }
    if (ciega) { d = ""; n = 0; }      /* (haya corrido o no) */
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
    _js_sale();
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
#define JS_TURNO 250UL
LONG jsdom_temporizadores(LONG js)
{
    _JsMotor *m = (_JsMotor *)js;
    JSValue r;
    int32_t ms = -1;
    JSValue uno = JS_TRUE;
    int vueltas;
    ULONG t0;
    if (!m || !m->extra) return -1;
    /* one timer per call, and the promises (run by _jsdom_llamar) between them, as between two HTML tasks; -2: more
       timers of this round are due. Past JS_TURNO ms the rest wait for the next call: in between, the window answers
       and what came from the network gets in (a round of a reCAPTCHA in a PiStorm took 54 s) */
    t0 = _js_ms();
    for (vueltas = 0; vueltas < 1000 && _js_ms() - t0 < JS_TURNO; vueltas++) {
        ms = -1;
        r = _jsdom_llamar(m->ctx, "__dashweb_tick", 1, &uno);
        if (JS_IsNumber(r)) JS_ToInt32(m->ctx, &ms, r);
        JS_FreeValue(m->ctx, r);
        if (ms != -2) break;
    }
    return _jsc_reposo(m->rt, ms == -2 ? 0 : ms);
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
/* Los nombres y los valores de los atributos se repiten sin parar (Wikipedia: 40.000 atributos): cada texto distinto,
   una vez, con su numero; lib/html5.dash hace asi un solo texto de Dash de cada uno */
typedef struct _H5Cadena {
    struct _H5Cadena *sig;
    ULONG suma;
    LONG num;                /* desde 1, por orden de llegada */
    LONG largo;
    BOOL ascii;
    char s[1];
} _H5Cadena;

typedef struct {
    short tipo;              /* DOM_ELEMENTO 1, DOM_TEXTO 3, DOM_COMENTARIO 8, DOM_DOCUMENTO 9, doctype 10 */
    char *nombre;            /* element: its name in lower case */
    char *texto;             /* text and comment (UTF-8) */
    LONG padre;
    LONG hondo;              /* a cuantos del documento (_h5_agregar) */
    LONG form;               /* un campo: el <form> abierto al llegar el */
    LONG *hijos;
    LONG nh, ch;
    _H5Cadena **at;          /* attributes: name (lower case) and value, one after another */
    LONG na, ca;
    LONG lt, ct;             /* de un texto: lo que mide y lo que cabe en su sitio (_h5_juntar) */
} _H5Nodo;

typedef struct {
    _H5Nodo *n;
    LONG cuantos, cap;
    _H5Cadena **cadenas;     /* por su suma */
    LONG ncad, ccad;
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

static _H5Cadena *_h5_cadena(_H5 *h, const uint8_t *p, size_t len, BOOL minusculas) {
    ULONG suma = 5381;
    unsigned char o = 0;
    size_t i;
    _H5Cadena *c, **sitio;
    for (i = 0; i < len; i++) {
        uint8_t k = (minusculas && p[i] >= 'A' && p[i] <= 'Z') ? p[i] + 32 : p[i];
        suma = suma * 33 + k;
        o |= k;
    }
    if (h->ncad >= h->ccad) {
        LONG cap = h->ccad ? h->ccad * 4 : 1024, j;
        _H5Cadena **t = (_H5Cadena **)calloc(cap, sizeof(_H5Cadena *));
        if (!t) { h->mal = TRUE; return NULL; }
        for (j = 0; j < h->ccad; j++) {
            while ((c = h->cadenas[j]) != NULL) {
                h->cadenas[j] = c->sig;
                c->sig = t[c->suma & (ULONG)(cap - 1)];
                t[c->suma & (ULONG)(cap - 1)] = c;
            }
        }
        free(h->cadenas);
        h->cadenas = t;
        h->ccad = cap;
    }
    sitio = &h->cadenas[suma & (ULONG)(h->ccad - 1)];
    for (c = *sitio; c; c = c->sig) {
        if (c->suma != suma || c->largo != (LONG)len) continue;
        if (!minusculas) { if (!memcmp(c->s, p, len)) return c; continue; }
        for (i = 0; i < len && c->s[i] == (char)((p[i] >= 'A' && p[i] <= 'Z') ? p[i] + 32 : p[i]); i++) ;
        if (i == len) return c;
    }
    c = (_H5Cadena *)malloc(sizeof(_H5Cadena) + len);
    if (!c) { h->mal = TRUE; return NULL; }
    for (i = 0; i < len; i++) c->s[i] = (minusculas && p[i] >= 'A' && p[i] <= 'Z') ? p[i] + 32 : p[i];
    c->s[len] = 0;
    c->suma = suma;
    c->largo = (LONG)len;
    c->ascii = o < 128;
    c->num = ++h->ncad;
    c->sig = *sitio;
    *sitio = c;
    return c;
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
    _H5N(h, hijo)->hondo = p->hondo + 1;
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
    _H5Cadena *nombre = _h5_cadena(h, a->name.ptr - pre, a->name.len + pre, TRUE), *valor;
    LONG i;
    if (!nombre) return;
    for (i = 0; i < x->na; i++) if (x->at[i * 2] == nombre) return;
    valor = _h5_cadena(h, a->value.ptr, a->value.len, FALSE);
    if (!valor) return;
    if (x->na + 1 > x->ca) {
        LONG ca = x->ca ? x->ca * 2 : 4;
        _H5Cadena **at = (_H5Cadena **)realloc(x->at, ca * 2 * sizeof(_H5Cadena *));
        if (!at) { h->mal = TRUE; return; }
        x->at = at;
        x->ca = ca;
    }
    x->at[x->na * 2] = nombre;
    x->at[x->na * 2 + 1] = valor;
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

/* a text right after another text joins it (the parser expects that: result = the node that stays). Hubbub cuts the text
   at every entity: the place grows to the double, so a long listing full of &lt; is not copied whole at each one */
static BOOL _h5_juntar(_H5 *h, LONG anterior, LONG hijo) {
    _H5Nodo *a, *b;
    LONG lb;
    if (anterior <= 0) return FALSE;
    a = _H5N(h, anterior);
    b = _H5N(h, hijo);
    if (a->tipo != 3 || b->tipo != 3 || b->padre) return FALSE;
    if (!b->texto) return TRUE;
    lb = strlen(b->texto);
    if (!a->ct) a->lt = a->texto ? strlen(a->texto) : 0;
    if (a->lt + lb + 1 > a->ct) {
        LONG ct = (a->lt + lb + 1) * 2;
        char *t = (char *)realloc(a->texto, ct);
        if (!t) { h->mal = TRUE; return FALSE; }
        a->texto = t;
        a->ct = ct;
    }
    memcpy(a->texto + a->lt, b->texto, lb + 1);
    a->lt += lb;
    /* (el que se junta no se usa mas) */
    free(b->texto);
    b->texto = NULL;
    return TRUE;
}

/* Lo mas hondo que se anidan las etiquetas: lo que pasa de ahi queda al lado, como en los navegadores (512) */
#ifdef __amigaos__
#define _H5_HONDO 256
#else
#define _H5_HONDO 512
#endif

static hubbub_error _h5_agregar(void *ctx, void *padre, void *hijo, void **r) {
    _H5 *h = (_H5 *)ctx;
    _H5Nodo *p = _H5N(h, padre);
    if (p->hondo >= _H5_HONDO && _H5N(h, hijo)->nombre) {
        while (p->hondo >= _H5_HONDO && p->padre) { padre = (void *)p->padre; p = _H5N(h, padre); }
    }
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
        a.name.ptr = (const uint8_t *)o->at[i * 2]->s; a.name.len = o->at[i * 2]->largo;
        a.value.ptr = (const uint8_t *)o->at[i * 2 + 1]->s; a.value.len = o->at[i * 2 + 1]->largo;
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
    LONG i;
    _H5Cadena *c;
    if (!h) return;
    for (i = 1; i <= h->cuantos; i++) {
        _H5Nodo *x = &h->n[i];
        free(x->nombre);
        free(x->texto);
        free(x->hijos);
        free(x->at);
    }
    for (i = 0; i < h->ccad; i++) while ((c = h->cadenas[i]) != NULL) { h->cadenas[i] = c->sig; free(c); }
    free(h->cadenas);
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
#elif defined(__powerpc__) || defined(__PPC__)
    return (STRPTR)"ppc";
#else
    return (STRPTR)"68k";
#endif
}

STRPTR _h5_nombre(LONG h, LONG id)
{
    char *t = _H5N((_H5 *)h, id)->nombre;
    return (STRPTR)(t ? t : "");
}
/* (is the last text given pure ASCII? Said here, so nobody has to look at its letters again) */
static BOOL _h5_es_ascii;
static STRPTR _h5_dar(const char *t) {
    const unsigned char *p = (const unsigned char *)(t ? t : "");
    unsigned char o = 0;
    while (*p) o |= *p++;
    _h5_es_ascii = o < 128;
    return _dash_str_dup((STRPTR)(t ? t : ""), TRUE);
}
LONG _h5_ascii(void) { return _h5_es_ascii; }
STRPTR _h5_texto_de(LONG h, LONG id)
{
    return _h5_dar(_H5N((_H5 *)h, id)->texto);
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
    return (STRPTR)_H5N((_H5 *)h, id)->at[i * 2]->s;
}
STRPTR _h5_atr_valor(LONG h, LONG id, LONG i)
{
    _H5Cadena *c = _H5N((_H5 *)h, id)->at[i * 2 + 1];
    _h5_es_ascii = c->ascii;
    return _dash_str_dup((STRPTR)c->s, TRUE);
}
LONG _h5_ncadenas(LONG h)
{
    return ((_H5 *)h)->ncad;
}
LONG _h5_atr_num(LONG h, LONG id, LONG i)
{
    return _H5N((_H5 *)h, id)->at[i * 2]->num;
}
/* (el de su valor; 0 si no es ASCII, que segun el atributo pasa a Latin-1 de una manera o de otra) */
LONG _h5_atr_valor_num(LONG h, LONG id, LONG i)
{
    _H5Cadena *c = _H5N((_H5 *)h, id)->at[i * 2 + 1];
    return c->ascii ? c->num : 0;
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
static int _documento_rodar_c(_Dash_Nodo *doc, _Dash_Nodo *n, LONG x, LONG y) { return documento_rodar(doc, n, x, y) ? 1 : 0; }
static LONG _documento_rodado_c(_Dash_Nodo *n, LONG lado) { return (LONG)documento_rodado(n, lado); }
static _Dash_Nodo *_documento_forma_en_c(_Dash_Nodo *doc, _Dash_Nodo *n, LONG x, LONG y, LONG desde, LONG k) { return documento_forma_en(doc, n, x, y, desde, k); }
static _Dash_Nodo *_documento_en_punto_c(_Dash_Nodo *doc, LONG x, LONG y, LONG desde) { return documento_en_punto(doc, x, y, desde); }
static LONG _documento_lienzo_letra_c(const char *f, LONG peso, LONG cursiva, LONG tam) { return (LONG)documento_lienzo_letra((STRPTR)f, peso, cursiva, tam); }
static LONG _documento_lienzo_version_c(void) { return (LONG)documento_lienzo_version(); }
static LONG _documento_lienzo_imagen_c(_Dash_Nodo *doc, _Dash_Nodo *n) { return (LONG)documento_lienzo_imagen(doc, n); }
static LONG _documento_lienzo_estado_c(_Dash_Nodo *doc, const char *f, LONG peso, LONG cursiva) { return (LONG)documento_lienzo_estado(doc, (STRPTR)f, peso, cursiva); }
void _documento_enganchar(void)
{
    _lz_da_estado = _documento_lienzo_estado_c;
    _lz_da_letra = _documento_lienzo_letra_c;
    _lz_da_version = _documento_lienzo_version_c;
    _lz_da_imagen = _documento_lienzo_imagen_c;
    jsdom_al_pedir_caja = _documento_por_js_c;
    jsdom_al_pedir_estilo = _documento_estilo_c;
    _js_patron_de = _js_patron;
    _doc_desborde = _documento_desborde_c;
    _doc_en_punto = _documento_en_punto_c;
    _doc_forma_en = _documento_forma_en_c;
    _doc_rodar = _documento_rodar_c;
    _doc_rodado = _documento_rodado_c;
    _doc_letras = (STRPTR (*)(_Dash_Nodo *, _Dash_Nodo *, LONG))documento_letras;
}
