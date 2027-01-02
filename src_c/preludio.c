/* El preludio (lib/jsdom_preludio.js) ya compilado a bytecode de QuickJS en el PC, en el orden de este procesador
   (tools/preludio.py). En su propio objeto: al cambiar el JavaScript solo se compila esto */
#include "preludio_bc.h"
const unsigned long PRELUDIO_LARGO = PRELUDIO_BC_LARGO;
#ifdef PRELUDIO_BR_LARGO
/* En PowerPC va con Brotli: son 780 KB menos de ejecutable, y la 0.17.0 no se actualiza a uno de mas de 16 MB. Se abre una vez y se
   queda: sus funciones se leen de ahi en su primera llamada. NULL si no hay memoria */
#include <stdlib.h>
#include <brotli/decode.h>
const unsigned char *preludio_bc(void)
{
    static unsigned char *b = NULL;
    size_t n = PRELUDIO_BC_LARGO;
    if (b) return b;
    b = (unsigned char *)malloc(n);
    if (b && (BrotliDecoderDecompress(PRELUDIO_BR_LARGO, PRELUDIO_BR, &n, b) != BROTLI_DECODER_RESULT_SUCCESS || n != PRELUDIO_BC_LARGO)) {
        free(b);
        b = NULL;
    }
    return b;
}
#else
const unsigned char *preludio_bc(void) { return PRELUDIO_BC; }
#endif
