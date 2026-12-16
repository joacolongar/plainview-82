// El Cine Plainview (docs/cine-plainview/CINE.md): las tendencias de la semana de TMDB que se estrenaron o se van a
// estrenar en Argentina. Lo comparten el servidor (lib/cine-tmdb.ts, que consulta TMDB) y la portada (CinePlainview.tsx,
// que lo lee del <meta name="cine"> que pone el middleware): no puede importar nada del navegador.

/** Lo único que le llega al sitio de cada película: id de TMDB, título y póster */
export type Pelicula = { id: number; titulo: string; poster: string }

export const MINIMO = 8 // con menos, no hay cartelera (CINE.md: entre 8 y 12 afiches)
export const MAXIMO = 12

/** El póster en el tamaño pedido, directo del CDN de imágenes de TMDB (permitido en la CSP: img-src) */
export const urlPoster = (poster: string, ancho: 185 | 342) => `https://image.tmdb.org/t/p/w${ancho}${poster}`
/** La página de la película en TMDB (se abre en otra pestaña) */
export const urlTmdb = (id: number) => `https://www.themoviedb.org/movie/${id}`

// Un camino de póster de TMDB: "/abc123.jpg". Nada más: va dentro de una URL
const POSTER = /^\/[A-Za-z0-9_-]{1,64}\.(jpg|png)$/
// Saltos de línea, caracteres de control y marcas invisibles de dirección del texto: afuera
const INVISIBLES = /[\p{Cc}\p{Cf}]/gu

/** Una película válida, o null: lo que viene de afuera (TMDB o el <meta>) se revisa campo por campo */
export function validarPelicula(x: unknown): Pelicula | null {
  if (typeof x !== 'object' || x === null) return null
  const { id, titulo, poster } = x as Record<string, unknown>
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) return null
  if (typeof poster !== 'string' || !POSTER.test(poster)) return null
  if (typeof titulo !== 'string') return null
  const limpio = titulo.replace(INVISIBLES, '').trim().slice(0, 120)
  return limpio ? { id, titulo: limpio, poster } : null
}

/** La cartelera completa (entre MINIMO y MAXIMO películas válidas, sin repetir), o null si no alcanza */
export function validarCartelera(x: unknown): Pelicula[] | null {
  if (!Array.isArray(x)) return null
  const vistas = new Set<number>()
  const peliculas: Pelicula[] = []
  for (const item of x) {
    const p = validarPelicula(item)
    if (p && !vistas.has(p.id)) {
      vistas.add(p.id)
      peliculas.push(p)
    }
  }
  return peliculas.length >= MINIMO ? peliculas.slice(0, MAXIMO) : null
}

/** Tipos de estreno de TMDB que cuentan: en cines (2 limitado, 3 normal) o en plataformas (4 digital) */
const TIPOS = new Set([2, 3, 4])

type Fechas = { results?: { iso_3166_1?: string; release_dates?: { type?: number }[] }[] }

/** Si la película tiene (o va a tener) estreno en Argentina, según /movie/{id}/release_dates */
export function seEstrenaEnArgentina(fechas: Fechas): boolean {
  const ar = fechas.results?.find((r) => r.iso_3166_1 === 'AR')
  return !!ar?.release_dates?.some((f) => typeof f.type === 'number' && TIPOS.has(f.type))
}

type Tendencia = { id?: unknown; title?: unknown; poster_path?: unknown; adult?: unknown }

/** Lo que se elige a mano (data/cartelera.ts) y lo que no se pudo consultar */
type Extras = {
  /** Van primero, en este orden, sin mirar las fechas */
  destacadas?: Pelicula[]
  /** Ids que no aparecen nunca */
  ocultas?: number[]
  /** Ids cuya fecha no se pudo consultar, pero que ya estaban en la cartelera anterior: se quedan */
  seQuedan?: Set<number>
}

/** De las tendencias (en su orden) y sus fechas de estreno, la cartelera: las destacadas y las estrenadas en Argentina */
export function armarCartelera(tendencias: Tendencia[], fechasDe: Map<number, Fechas>, { destacadas = [], ocultas = [], seQuedan }: Extras = {}): Pelicula[] {
  const salida: Pelicula[] = []
  const sumar = (p: Pelicula | null) => {
    if (p && !ocultas.includes(p.id) && !salida.some((s) => s.id === p.id) && salida.length < MAXIMO) salida.push(p)
  }
  destacadas.forEach(sumar)
  for (const t of tendencias) {
    if (t.adult === true || typeof t.id !== 'number') continue
    const fechas = fechasDe.get(t.id)
    if (fechas ? !seEstrenaEnArgentina(fechas) : !seQuedan?.has(t.id)) continue
    sumar(validarPelicula({ id: t.id, titulo: t.title, poster: t.poster_path }))
  }
  return salida
}
