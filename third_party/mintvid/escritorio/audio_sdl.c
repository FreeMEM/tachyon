/* El sonido de MintVID en un escritorio (Linux, Windows): la interfaz de amiga/mr_audio.h (la de Paula en el Amiga)
   sobre una corriente de sonido de SDL3, la misma librería con la que Dash abre las ventanas y el sonido en el
   escritorio. El PCM de 16 bits del decodificador va tal cual a la corriente; SDL lo convierte al formato de la
   tarjeta. El reloj maestro (audio_elapsed_ms) es lo que la corriente ya ha entregado: lo metido menos lo que aún
   tiene en cola. */
#include <stdlib.h>
#include <string.h>
#include <SDL3/SDL.h>
#include "mr_audio.h"

struct mr_audio {
    SDL_AudioStream *s;
    unsigned rate;
    int canales;          /* los de la salida (1 o 2) */
    int bits;             /* los del PCM de audio_write (8 o 16) */
    int sonando;
    int volumen;          /* 0..64, como Paula */
    uint64_t metidos;     /* bytes metidos en la corriente desde el principio (o desde audio_flush) */
    uint64_t base_us;     /* lo sonado hasta el último audio_flush */
};

/* (cuánto cabe en la cola antes de tirar, como la FIFO de Paula: el reproductor deja de leer paquetes antes) */
#define AUDIO_CAPACIDAD_MS 2000u

static unsigned long audio_bytes_ms(const mr_audio *a, uint64_t bytes)
{
    uint64_t por_s = (uint64_t)a->rate * (unsigned)a->canales * 2u;
    return por_s ? (unsigned long)(bytes * 1000u / por_s) : 0;
}

static uint64_t audio_en_cola(const mr_audio *a)
{
    int q = SDL_GetAudioStreamQueued(a->s);
    return q > 0 ? (uint64_t)q : 0;
}

mr_audio *audio_open(unsigned rate, int channels, int bits)
{
    mr_audio *a;
    SDL_AudioSpec spec;
    if (rate == 0 || channels < 1 || (bits != 8 && bits != 16)) return NULL;
    if (!(SDL_WasInit(SDL_INIT_AUDIO) & SDL_INIT_AUDIO) && !SDL_InitSubSystem(SDL_INIT_AUDIO)) return NULL;
    a = (mr_audio *)calloc(1, sizeof *a);
    if (!a) return NULL;
    a->rate = rate;
    a->canales = channels > 2 ? 2 : channels;
    a->bits = bits;
    a->volumen = 64;
    spec.format = SDL_AUDIO_S16;
    spec.channels = a->canales;
    spec.freq = (int)rate;
    /* (la corriente empieza parada: audio_set_running la pone en marcha cuando hay bastante en cola) */
    a->s = SDL_OpenAudioDeviceStream(SDL_AUDIO_DEVICE_DEFAULT_PLAYBACK, &spec, NULL, NULL);
    if (!a->s) { free(a); return NULL; }
    return a;
}

static void audio_meter(mr_audio *a, const short *pcm, unsigned frames)
{
    unsigned bytes = frames * (unsigned)a->canales * 2u;
    if (!bytes) return;
    if (audio_bytes_ms(a, audio_en_cola(a)) >= AUDIO_CAPACIDAD_MS) return;   /* lleno: se tira, como en Paula */
    if (SDL_PutAudioStreamData(a->s, pcm, (int)bytes)) a->metidos += bytes;
}

/* PCM de 16 bits con signo (MintAMP, Helix): de más de dos canales, los dos primeros */
void audio_write_s16(mr_audio *a, const short *pcm, unsigned frames, int channels)
{
    if (!a || !pcm || !frames || channels < 1) return;
    if (channels == a->canales) { audio_meter(a, pcm, frames); return; }
    {
        short tmp[2048];
        unsigned hecho = 0;
        while (hecho < frames) {
            unsigned n = frames - hecho, i;
            if (n > sizeof tmp / sizeof tmp[0] / 2) n = sizeof tmp / sizeof tmp[0] / 2;
            for (i = 0; i < n; i++) {
                const short *f = pcm + (size_t)(hecho + i) * (unsigned)channels;
                if (a->canales == 1) tmp[i] = channels >= 2 ? (short)(((int)f[0] + f[1]) / 2) : f[0];
                else { tmp[2 * i] = f[0]; tmp[2 * i + 1] = channels >= 2 ? f[1] : f[0]; }
            }
            audio_meter(a, tmp, n);
            hecho += n;
        }
    }
}

/* PCM del contenedor (WAV, AVI...): 8 bits sin signo o 16 bits con signo, en el orden de la máquina */
void audio_write(mr_audio *a, const unsigned char *pcm, unsigned bytes)
{
    if (!a || !pcm || !bytes) return;
    if (a->bits == 16) { audio_meter(a, (const short *)pcm, bytes / 2u / (unsigned)a->canales); return; }
    {
        short tmp[2048];
        unsigned hecho = 0;
        while (hecho < bytes) {
            unsigned n = bytes - hecho, i;
            if (n > sizeof tmp / sizeof tmp[0]) n = sizeof tmp / sizeof tmp[0];
            n -= n % (unsigned)a->canales;
            if (!n) break;
            for (i = 0; i < n; i++) tmp[i] = audio_pcm_u8_to_s16(pcm[hecho + i]);
            audio_meter(a, tmp, n / (unsigned)a->canales);
            hecho += n;
        }
    }
}

/* (SDL llena la tarjeta en su hilo: no hay nada que atender) */
void audio_service(mr_audio *a) { (void)a; }

uint64_t audio_elapsed_us(mr_audio *a)
{
    uint64_t q, sonado, por_s;
    if (!a) return 0;
    q = audio_en_cola(a);
    sonado = a->metidos > q ? a->metidos - q : 0;
    por_s = (uint64_t)a->rate * (unsigned)a->canales * 2u;
    return a->base_us + (por_s ? sonado * 1000000u / por_s : 0);
}

unsigned long audio_elapsed_ms(mr_audio *a) { return (unsigned long)(audio_elapsed_us(a) / 1000u); }

int audio_starved(mr_audio *a) { return !a || audio_en_cola(a) == 0; }

unsigned long audio_buffered_ms(mr_audio *a) { return a ? audio_bytes_ms(a, audio_en_cola(a)) : 0; }

unsigned long audio_capacity_ms(mr_audio *a) { (void)a; return AUDIO_CAPACIDAD_MS; }

void audio_diagnostics(mr_audio *a, mr_audio_diagnostics *diag)
{
    if (!diag) return;
    memset(diag, 0, sizeof *diag);
    if (!a) return;
    diag->audio_clock_us = audio_elapsed_us(a);
    diag->fifo_buffered_ms = audio_buffered_ms(a);
    diag->total_buffered_ms = diag->fifo_buffered_ms;
}

int audio_active_requests(mr_audio *a) { return a && a->sonando && audio_en_cola(a) ? 1 : 0; }

void audio_set_running(mr_audio *a, int running)
{
    if (!a) return;
    running = running != 0;
    if (running == a->sonando) return;
    if (running) SDL_ResumeAudioStreamDevice(a->s);
    else SDL_PauseAudioStreamDevice(a->s);
    a->sonando = running;
}

void audio_set_volume(mr_audio *a, int volume)
{
    if (!a) return;
    if (volume < 0) volume = 0;
    if (volume > 64) volume = 64;
    a->volumen = volume;
    SDL_SetAudioStreamGain(a->s, (float)volume / 64.0f);
}

/* Tira lo que hay en cola; el reloj sigue donde estaba (lo sonado hasta aquí) */
void audio_flush(mr_audio *a)
{
    if (!a) return;
    a->base_us = audio_elapsed_us(a);
    SDL_ClearAudioStream(a->s);
    a->metidos = 0;
}

void audio_close(mr_audio *a)
{
    if (!a) return;
    SDL_DestroyAudioStream(a->s);
    free(a);
}

void audio_set_timing_mode(int on) { (void)on; }
