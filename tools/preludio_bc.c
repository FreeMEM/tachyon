/* El bytecode del preludio (lib/jsdom_preludio.js) para el paquete, compilado en el PC con el mismo QuickJS que lleva
   Tachyon: lo escribe tools/preludio_bc.py. Igual que js_evaluar_guardado de src_c/tachyon.c: un motor con solo Eval
   y el compilador de expresiones regulares, sin el texto de las funciones (JS_STRIP_SOURCE), nombre "dashweb".
   El bytecode de QuickJS no depende del procesador (va en little-endian también en un 68k). Cabecera de 5 enteros
   en big-endian: "TPB3", largo del texto, su suma (h = h * 33 + byte desde 5381), la huella de QuickJS
   (tools/huella_qjs.py) y largo del bytecode.

     preludio_bc PRELUDIO.js SALIDA HUELLA */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include "quickjs.h"

static void be32(unsigned char *p, uint32_t v) { p[0] = v >> 24; p[1] = v >> 16; p[2] = v >> 8; p[3] = v; }

int main(int argc, char **argv)
{
    FILE *f;
    char *t;
    long n, i;
    uint32_t suma = 5381, huella;
    JSRuntime *rt;
    JSContext *ctx;
    JSValue fn;
    uint8_t *b;
    size_t largo;
    unsigned char cab[20];
    if (argc != 4) { fprintf(stderr, "uso: preludio_bc PRELUDIO.js SALIDA HUELLA\n"); return 2; }
    huella = (uint32_t)strtoul(argv[3], NULL, 0);
    f = fopen(argv[1], "rb");
    if (!f) { perror(argv[1]); return 1; }
    fseek(f, 0, SEEK_END); n = ftell(f); fseek(f, 0, SEEK_SET);
    t = malloc(n + 1);
    if (!t || fread(t, 1, n, f) != (size_t)n) { fprintf(stderr, "no puedo leer %s\n", argv[1]); return 1; }
    fclose(f);
    t[n] = 0;
    for (i = 0; i < n; i++) suma = suma * 33 + (unsigned char)t[i];
    rt = JS_NewRuntime();
    ctx = JS_NewContextRaw(rt);
    JS_AddIntrinsicRegExpCompiler(ctx);
    if (JS_AddIntrinsicEval(ctx)) { fprintf(stderr, "sin Eval\n"); return 1; }
    JS_SetStripInfo(rt, JS_GetStripInfo(rt) | JS_STRIP_SOURCE);
    fn = JS_Eval(ctx, t, n, "dashweb", JS_EVAL_TYPE_GLOBAL | JS_EVAL_FLAG_COMPILE_ONLY);
    if (JS_IsException(fn)) {
        JSValue ex = JS_GetException(ctx);
        const char *s = JS_ToCString(ctx, ex);
        fprintf(stderr, "el preludio no compila: %s\n", s ? s : "?");
        return 1;
    }
    b = JS_WriteObject(ctx, &largo, fn, JS_WRITE_OBJ_BYTECODE);
    if (!b) { fprintf(stderr, "JS_WriteObject\n"); return 1; }
    memcpy(cab, "TPB3", 4);
    be32(cab + 4, (uint32_t)n);
    be32(cab + 8, suma);
    be32(cab + 12, huella);
    be32(cab + 16, (uint32_t)largo);
    f = fopen(argv[2], "wb");
    if (!f || fwrite(cab, 1, 20, f) != 20 || fwrite(b, 1, largo, f) != largo || fclose(f)) { perror(argv[2]); return 1; }
    printf("%s: %lu bytes de bytecode (texto %ld, suma 0x%08lx, huella 0x%08lx)\n", argv[2], (unsigned long)largo, n,
           (unsigned long)suma, (unsigned long)huella);
    return 0;
}
