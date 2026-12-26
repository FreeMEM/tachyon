/* preludio_bc ENTRADA.js SALIDA.h [sin-lineas]: compila con el QuickJS de este PC el preludio (lib/jsdom_preludio.js, sin
   comentarios: tools/preludio.py) y deja su bytecode como un array de C, que src_c/preludio.c mete en libpegamento.a.
   El bytecode de QuickJS va siempre en little-endian y no depende de los 32 o 64 bits; solo el de las expresiones
   regulares va en el orden del procesador: para el Amiga, libregexp.c se compila con tools/preludio_be.h */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "quickjs.h"
int main(int argc, char **argv)
{
    FILE *f = argc > 2 ? fopen(argv[1], "rb") : NULL;
    long n;
    size_t largo = 0, i;
    char *t;
    uint8_t *b;
    JSRuntime *rt;
    JSContext *ctx;
    JSValue v;
    if (!f) { fprintf(stderr, "preludio_bc ENTRADA.js SALIDA.h [sin-lineas]\n"); return 2; }
    fseek(f, 0, SEEK_END); n = ftell(f); rewind(f);
    t = malloc(n + 1);
    if (!t || fread(t, 1, n, f) != (size_t)n) return 2;
    t[n] = 0;
    fclose(f);
    rt = JS_NewRuntime();
    ctx = JS_NewContextRaw(rt);
    JS_AddIntrinsicRegExpCompiler(ctx);
    JS_AddIntrinsicEval(ctx);
    /* sin el texto de sus funciones: dicen [native code], como las de un navegador */
    JS_SetStripInfo(rt, JS_STRIP_SOURCE | (argc > 3 ? JS_STRIP_DEBUG : 0));
    v = JS_Eval(ctx, t, n, "dashweb", JS_EVAL_TYPE_GLOBAL | JS_EVAL_FLAG_COMPILE_ONLY);
    if (JS_IsException(v)) {
        /* (en un contexto sin Error no hay texto de la excepción: el fallo se ve con node --check) */
        const char *e = JS_ToCString(ctx, JS_GetException(ctx));
        fprintf(stderr, "lib/jsdom_preludio.js no compila: %s\n", e ? e : "?");
        return 1;
    }
    b = JS_WriteObject(ctx, &largo, v, JS_WRITE_OBJ_BYTECODE);
    f = b ? fopen(argv[2], "w") : NULL;
    if (!f) return 1;
    fprintf(f, "/* Generado por tools/preludio.py: no editar */\n#define PRELUDIO_BC_LARGO %luUL\nconst unsigned char PRELUDIO_BC[PRELUDIO_BC_LARGO + 1] =", (unsigned long)largo);
    for (i = 0; i < largo; i++) {
        if (i % 40 == 0) fprintf(f, "%s\n\"", i ? "\"" : "");
        fprintf(f, "\\%03o", b[i]);
    }
    fprintf(f, "\";\n");
    return fclose(f) ? 1 : 0;
}
