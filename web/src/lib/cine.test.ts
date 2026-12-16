// Pruebas del Cine Plainview: qué datos pasan (lib/cine.ts) y la caché en KV con TMDB simulado (lib/cine-tmdb.ts)
import { afterEach, describe, expect, it, vi } from 'vitest'
import { armarCartelera, seEstrenaEnArgentina, validarCartelera, validarPelicula } from './cine'
import { cartelera, FRESCA, VIEJA, type KV, type Listas } from './cine-tmdb'
import { DESTACADAS, OCULTAS } from '../data/cartelera'

const peli = (id: number) => ({ id, titulo: `Película ${id}`, poster: `/poster${id}.jpg` })
const ocho = Array.from({ length: 8 }, (_, i) => peli(i + 1))
const conAR = (tipo: number) => ({ results: [{ iso_3166_1: 'US', release_dates: [{ type: 3 }] }, { iso_3166_1: 'AR', release_dates: [{ type: tipo }] }] })

describe('validar lo que viene de afuera', () => {
  it('una película necesita id entero, título y un póster con forma de póster', () => {
    expect(validarPelicula(peli(1))).toEqual(peli(1))
    expect(validarPelicula({ ...peli(1), id: 1.5 })).toBeNull()
    expect(validarPelicula({ ...peli(1), id: '1' })).toBeNull()
    expect(validarPelicula({ ...peli(1), poster: 'https://otro.sitio/x.jpg' })).toBeNull()
    expect(validarPelicula({ ...peli(1), poster: '/../x.jpg' })).toBeNull()
    expect(validarPelicula({ ...peli(1), poster: null })).toBeNull()
    expect(validarPelicula({ ...peli(1), titulo: '   ' })).toBeNull()
  })

  it('el título pierde saltos de línea y marcas invisibles, y se corta en 120', () => {
    expect(validarPelicula({ ...peli(1), titulo: 'Hola\n‮mundo' })?.titulo).toBe('Holamundo')
    expect(validarPelicula({ ...peli(1), titulo: 'x'.repeat(300) })?.titulo).toHaveLength(120)
  })

  it('la cartelera: de 8 a 12, sin repetidas; con menos de 8 no hay', () => {
    expect(validarCartelera(ocho)).toHaveLength(8)
    expect(validarCartelera(ocho.slice(0, 7))).toBeNull()
    expect(validarCartelera([...ocho, peli(1)])).toHaveLength(8)
    expect(validarCartelera(Array.from({ length: 20 }, (_, i) => peli(i + 1)))).toHaveLength(12)
    expect(validarCartelera('[]')).toBeNull()
  })
})

describe('estrenadas en Argentina', () => {
  it('cuentan los estrenos en cines (2, 3) y en plataformas (4), no los festivales ni otros países', () => {
    expect(seEstrenaEnArgentina(conAR(3))).toBe(true)
    expect(seEstrenaEnArgentina(conAR(2))).toBe(true)
    expect(seEstrenaEnArgentina(conAR(4))).toBe(true)
    expect(seEstrenaEnArgentina(conAR(1))).toBe(false)
    expect(seEstrenaEnArgentina({ results: [{ iso_3166_1: 'US', release_dates: [{ type: 3 }] }] })).toBe(false)
    expect(seEstrenaEnArgentina({})).toBe(false)
  })

  it('arma la cartelera en el orden de las tendencias, sin las de adultos ni las que no tienen póster', () => {
    const tendencias = [
      { id: 5, title: 'Cinco', poster_path: '/5.jpg' },
      { id: 6, title: 'Seis', poster_path: '/6.jpg', adult: true },
      { id: 7, title: 'Siete', poster_path: null },
      { id: 8, title: 'Ocho', poster_path: '/8.jpg' },
      { id: 9, title: 'Nueve', poster_path: '/9.jpg' },
    ]
    const fechas = new Map([5, 6, 7, 8].map((id) => [id, conAR(3)] as const))
    fechas.set(9, conAR(1))
    expect(armarCartelera(tendencias, fechas).map((p) => p.id)).toEqual([5, 8])
    // Las destacadas primero y sin repetir; las ocultas nunca; la 9 no tiene estreno en Argentina
    expect(armarCartelera(tendencias, fechas, { destacadas: [peli(99), peli(8)] }).map((p) => p.id)).toEqual([99, 8, 5])
    expect(armarCartelera(tendencias, fechas, { destacadas: [peli(99)], ocultas: [99, 5] }).map((p) => p.id)).toEqual([8])
  })

  it('las listas a mano (data/cartelera.ts): ids enteros, sin repetir, y las destacadas entran', () => {
    for (const lista of [DESTACADAS, OCULTAS]) {
      expect(lista.every((id) => Number.isSafeInteger(id) && id > 0)).toBe(true)
      expect(new Set(lista).size).toBe(lista.length)
    }
    expect(DESTACADAS.length).toBeLessThanOrEqual(12)
  })
})

/** Un KV en memoria */
function kvFalso(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial))
  const kv: KV = {
    get: async (clave) => (datos.has(clave) ? JSON.parse(datos.get(clave)!) : null),
    put: async (clave, valor) => void datos.set(clave, valor),
  }
  return { kv, datos }
}
const SIN_LISTAS: Listas = { destacadas: [], ocultas: [] }
const guardada = (actualizada: number, listas = SIN_LISTAS) => ({ tendencias: JSON.stringify({ actualizada, peliculas: ocho, listas: JSON.stringify(listas) }) })

describe('la caché en KV', () => {
  afterEach(() => vi.unstubAllGlobals())
  const AHORA = 1_800_000_000_000

  it('fresca: la usa y no consulta TMDB', async () => {
    const { kv } = kvFalso(guardada(AHORA - FRESCA + 1000))
    const r = await cartelera(kv, 'token', AHORA, SIN_LISTAS)
    expect(r.peliculas).toHaveLength(8)
    expect(r.actualizar).toBeUndefined()
  })

  it('vieja: la sigue mostrando y la actualiza por detrás; muy vieja o ausente, no muestra nada', async () => {
    expect((await cartelera(kvFalso(guardada(AHORA - FRESCA - 1000)).kv, 't', AHORA)).peliculas).toHaveLength(8)
    const muyVieja = await cartelera(kvFalso(guardada(AHORA - VIEJA - 1000)).kv, 't', AHORA)
    expect(muyVieja.peliculas).toBeNull()
    expect(muyVieja.actualizar).toBeDefined()
    const vacia = await cartelera(kvFalso().kv, 't', AHORA)
    expect(vacia.peliculas).toBeNull()
    expect(vacia.actualizar).toBeDefined()
  })

  it('actualiza con TMDB: tendencias de la semana en es-AR y las fechas de cada una, con el token en el encabezado', async () => {
    const pedidos: { url: string; auth: string | null }[] = []
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      pedidos.push({ url, auth: new Headers(init.headers).get('Authorization') })
      if (url.includes('/trending/')) return Response.json({ results: Array.from({ length: 10 }, (_, i) => ({ id: i + 1, title: `P${i + 1}`, poster_path: `/p${i + 1}.jpg` })) })
      return Response.json(conAR(3))
    })
    const { kv, datos } = kvFalso()
    const r = await cartelera(kv, 'secreto', AHORA, SIN_LISTAS)
    await r.actualizar!()
    expect(pedidos[0].url).toBe('https://api.themoviedb.org/3/trending/movie/week?language=es-AR&page=1')
    expect(pedidos.filter((p) => p.url.endsWith('/release_dates'))).toHaveLength(10)
    expect(pedidos.every((p) => p.auth === 'Bearer secreto')).toBe(true)
    const nueva = JSON.parse(datos.get('tendencias')!)
    expect(nueva.actualizada).toBe(AHORA)
    expect(nueva.peliculas).toHaveLength(10)
  })

  it('al cambiar las listas: las ocultas salen ya y se actualiza aunque esté fresca', async () => {
    const nueve = [...ocho, peli(9)]
    const { kv } = kvFalso({ tendencias: JSON.stringify({ actualizada: AHORA - 1000, peliculas: nueve, listas: JSON.stringify(SIN_LISTAS) }) })
    const r = await cartelera(kv, 't', AHORA, { destacadas: [], ocultas: [3] })
    expect(r.peliculas?.map((p) => p.id)).toEqual([1, 2, 4, 5, 6, 7, 8, 9])
    expect(r.actualizar).toBeDefined()
  })

  it('las destacadas van primero aunque no sean tendencia; de a 5 pedidos como mucho', async () => {
    let abiertos = 0
    let maximo = 0
    vi.stubGlobal('fetch', async (url: string) => {
      maximo = Math.max(maximo, ++abiertos)
      await new Promise((r) => setTimeout(r, 1))
      abiertos--
      if (url.includes('/trending/')) return Response.json({ results: Array.from({ length: 20 }, (_, i) => ({ id: i + 1, title: `P${i + 1}`, poster_path: `/p${i + 1}.jpg` })) })
      if (url.includes('/movie/500?')) return Response.json({ title: 'Elegida', poster_path: '/e.jpg' })
      return Response.json(conAR(3))
    })
    const { kv, datos } = kvFalso()
    await (await cartelera(kv, 't', AHORA, { destacadas: [500], ocultas: [1] })).actualizar!()
    const ids = JSON.parse(datos.get('tendencias')!).peliculas.map((p: { id: number }) => p.id)
    expect(ids).toEqual([500, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(maximo).toBeLessThanOrEqual(5)
  })

  it('si falla la fecha de una película: reintenta, la deja si ya estaba y lo anota', async () => {
    const intentos: Record<string, number> = {}
    vi.stubGlobal('fetch', async (url: string) => {
      if (url.includes('/trending/')) return Response.json({ results: Array.from({ length: 10 }, (_, i) => ({ id: i + 1, title: `P${i + 1}`, poster_path: `/p${i + 1}.jpg` })) })
      const id = url.match(/movie\/(\d+)/)![1]
      intentos[id] = (intentos[id] ?? 0) + 1
      // La 2 falla una vez; la 1 (ya estaba) y la 10 (no estaba) fallan siempre
      if (id === '1' || id === '10' || (id === '2' && intentos[id] === 1)) return new Response('', { status: 429 })
      return Response.json(conAR(3))
    })
    const avisos: string[] = []
    vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => void avisos.push(a.join(' ')))
    const { kv, datos } = kvFalso(guardada(AHORA - FRESCA - 1000))
    await (await cartelera(kv, 'secreto-123', AHORA, SIN_LISTAS)).actualizar!()
    expect(JSON.parse(datos.get('tendencias')!).peliculas.map((p: { id: number }) => p.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(avisos).toHaveLength(2)
    expect(avisos.join(' ')).toContain('429')
    expect(avisos.join(' ')).not.toContain('secreto-123')
  })

  it('si TMDB falla, queda la anterior y el aviso no lleva el token', async () => {
    vi.stubGlobal('fetch', async () => new Response('no', { status: 401 }))
    const avisos: string[] = []
    vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => void avisos.push(a.join(' ')))
    const { kv, datos } = kvFalso(guardada(AHORA - FRESCA - 1000))
    await (await cartelera(kv, 'secreto-123', AHORA)).actualizar!()
    expect(JSON.parse(datos.get('tendencias')!).actualizada).toBe(AHORA - FRESCA - 1000)
    expect(avisos.join(' ')).toContain('401')
    expect(avisos.join(' ')).not.toContain('secreto-123')
  })
})
