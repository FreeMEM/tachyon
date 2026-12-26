/* Con -include al compilar libregexp.c en el PC para tools/preludio_bc.c: el bytecode de las expresiones regulares en
   big-endian, el que lee el 68k */
#include "cutils.h"
static inline uint32_t _be_get_u32(const uint8_t *p) { return bswap32(get_u32(p)); }
static inline uint32_t _be_get_u16(const uint8_t *p) { return bswap16((uint16_t)get_u16(p)); }
static inline void _be_put_u32(uint8_t *p, uint32_t v) { put_u32(p, bswap32(v)); }
static inline void _be_put_u16(uint8_t *p, uint16_t v) { put_u16(p, bswap16(v)); }
static inline int _be_dbuf_u32(DynBuf *s, uint32_t v) { return dbuf_put_u32(s, bswap32(v)); }
static inline int _be_dbuf_u16(DynBuf *s, uint16_t v) { return dbuf_put_u16(s, bswap16(v)); }
#define get_u32 _be_get_u32
#define get_u16 _be_get_u16
#define put_u32 _be_put_u32
#define put_u16 _be_put_u16
#define dbuf_put_u32 _be_dbuf_u32
#define dbuf_put_u16 _be_dbuf_u16
