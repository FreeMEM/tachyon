/* El vídeo en un escritorio (Dash 3.0), de momento: ninguno. Las funciones de dashweb_video.h dicen que no se
   puede abrir nada (tools/build_anfitrion.sh). MintVID en el escritorio, sin su ensamblador de 68k ni Paula, más
   adelante. */
#include "dashweb_video.h"
long dwv_abrir(const char *fichero) { (void)fichero; return 0; }
long dwv_abrir_bajando(const unsigned char *datos, long listos, long total) { (void)datos; (void)listos; (void)total; return 0; }
void dwv_bajado(long v, const unsigned char *datos, long listos) { (void)v; (void)datos; (void)listos; }
void dwv_bajado_fichero(long v, const char *fichero) { (void)v; (void)fichero; }
long dwv_trozos_nuevos(long total) { (void)total; return 0; }
void dwv_trozos_poner(long t, long i, const unsigned char *trozo) { (void)t; (void)i; (void)trozo; }
void dwv_trozos_listos(long t, long listos) { (void)t; (void)listos; }
long dwv_abrir_trozos(long t) { (void)t; return 0; }
void dwv_trozos_soltar(long t) { (void)t; }
long dwv_ancho(long v) { (void)v; return 0; }
long dwv_alto(long v) { (void)v; return 0; }
long dwv_fps_mil(long v) { (void)v; return 0; }
const char *dwv_codecs(long v) { (void)v; return ""; }
long dwv_pila_total(void) { return 0; }
void dwv_pila_pintar(void) {  }
long dwv_pila_minima(void) { return 0; }
const char *dwv_pila_informe(void) { return ""; }
const char *dwv_tareas(void) { return ""; }
void dwv_trampa_poner(const char *fichero) { (void)fichero; }
void dwv_trampa_quitar(void) {  }
void dwv_trampa_probar(void) {  }
const char *dwv_fallo_sonido(void) { return ""; }
long dwv_siguiente(long v) { (void)v; return 0; }
const unsigned char *dwv_rgb(long v) { (void)v; return 0; }
long dwv_paso(long v) { (void)v; return 0; }
long dwv_ms(long v) { (void)v; return 0; }
long dwv_rapido(long v, long modo) { (void)v; (void)modo; return 0; }
long dwv_reloj(long v) { (void)v; return 0; }
void dwv_servicio(long v) { (void)v; }
void dwv_pausa(long v, long pausa) { (void)v; (void)pausa; }
long dwv_con_sonido(long v) { (void)v; return 0; }
long dwv_ir(long v, long ms) { (void)v; (void)ms; return 0; }
long dwv_duracion(long v) { (void)v; return 0; }
void dwv_cerrar(long v) { (void)v; }
const char *dwv_youtube_id(const char *url) { (void)url; return ""; }
const char *dwv_youtube_mp4(const char *texto) { (void)texto; return ""; }
