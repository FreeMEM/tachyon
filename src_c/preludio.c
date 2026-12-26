/* El preludio (lib/jsdom_preludio.js) ya compilado a bytecode de QuickJS en el PC, en el orden de este procesador
   (tools/preludio.py). En su propio objeto: al cambiar el JavaScript solo se compila esto */
#include "preludio_bc.h"
const unsigned long PRELUDIO_LARGO = PRELUDIO_BC_LARGO;
