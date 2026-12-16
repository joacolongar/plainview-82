// El Cine Plainview en el servidor (lo usa solo functions/_middleware.ts): consulta TMDB y guarda la cartelera en KV.
// El token (secreto TMDB_TOKEN de Cloudflare) llega como parámetro y solo viaja en el encabezado del pedido a TMDB:
// nunca se guarda, nunca se anota y nunca le llega al navegador.
//
// Caché en KV (namespace CINE): global y persistente, así una sola actualización sirve en todos los centros de datos.
// - Se actualiza cada 6 horas, por detrás (waitUntil): la página nunca espera a TMDB.
// - Mientras tanto se sigue mostrando lo guardado, hasta 7 días; más viejo, no se muestra (TMDB permite guardar hasta 6
//   meses). Si TMDB falla, queda lo anterior; si nunca hubo nada, no hay cartelera.
// - Si cambian las listas de data/cartelera.ts, se actualiza en la primera visita, sin esperar las 6 horas.
import { DESTACADAS, OCULTAS } from '../data/cartelera'
import { armarCartelera, MINIMO, validarCartelera, validarPelicula, type Pelicula } from './cine'

/** Lo poco que usamos de KV (así no sumamos @cloudflare/workers-types) */
export type KV = {
  get(clave: string, opciones: { type: 'json'; cacheTtl?: number }): Promise<unknown>
  put(clave: string, valor: string, opciones?: { expirationTtl?: number }): Promise<void>
}

const CLAVE = 'tendencias'
const BLOQUEO = 'actualizando' // para que dos visitas al mismo tiempo no consulten TMDB las dos
const HORA = 60 * 60 * 1000
export const FRESCA = 6 * HORA
export const VIEJA = 7 * 24 * HORA
const ESPERA_TMDB = 3000 // ms por pedido
const JUNTOS = 5 // pedidos a la vez: Cloudflare deja 6 abiertos y los que esperan su turno también gastan ESPERA_TMDB
const PEDIDOS = 48 // por actualización: el plan gratis de Cloudflare corta en 50
const PAUSA = 400 // ms antes de reintentar lo que falló

/** Las listas elegidas a mano. Se pasan como parámetro para poder probarlas */
export type Listas = { destacadas: number[]; ocultas: number[] }
const LISTAS: Listas = { destacadas: DESTACADAS, ocultas: OCULTAS }

/** `listas`: con cuáles se armó, para darse cuenta de que cambiaron */
type Guardado = { actualizada: number; peliculas: Pelicula[]; listas?: string }

function leerGuardado(x: unknown): Guardado | null {
  if (typeof x !== 'object' || x === null) return null
  const { actualizada, peliculas, listas } = x as Record<string, unknown>
  const validas = validarCartelera(peliculas)
  return typeof actualizada === 'number' && validas ? { actualizada, peliculas: validas, listas: typeof listas === 'string' ? listas : undefined } : null
}

/**
 * La cartelera para esta página (o null) y, si hace falta, la actualización para correr por detrás.
 * `ahora` se pasa para poder probarla.
 */
export async function cartelera(
  kv: KV,
  token: string,
  ahora: number,
  listas: Listas = LISTAS,
): Promise<{ peliculas: Pelicula[] | null; actualizar?: () => Promise<void> }> {
  let guardado: Guardado | null = null
  try {
    // cacheTtl: el centro de datos guarda la lectura 5 minutos (KV es más lento la primera vez)
    guardado = leerGuardado(await kv.get(CLAVE, { type: 'json', cacheTtl: 300 }))
  } catch {
    // KV no responde: sin cartelera esta vez
  }
  const edad = guardado ? ahora - guardado.actualizada : Infinity
  // Las ocultas salen ya, sin esperar la actualización
  const peliculas = guardado && edad < VIEJA ? validarCartelera(guardado.peliculas.filter((p) => !listas.ocultas.includes(p.id))) : null
  if (edad < FRESCA && guardado?.listas === JSON.stringify(listas)) return { peliculas }
  return { peliculas, actualizar: () => actualizar(kv, token, ahora, listas, guardado?.peliculas ?? []) }
}

async function actualizar(kv: KV, token: string, ahora: number, listas: Listas, anterior: Pelicula[]): Promise<void> {
  try {
    if (await kv.get(BLOQUEO, { type: 'json' })) return
    await kv.put(BLOQUEO, '1', { expirationTtl: 60 }) // el mínimo de KV: si algo falla, se libera solo
    const peliculas = await consultarTmdb(token, listas, anterior)
    if (peliculas.length >= MINIMO) await kv.put(CLAVE, JSON.stringify({ actualizada: ahora, peliculas, listas: JSON.stringify(listas) } satisfies Guardado))
    else console.warn(`cine: TMDB dio ${peliculas.length} películas estrenadas en Argentina (mínimo ${MINIMO}); queda la cartelera anterior`)
  } catch (e) {
    console.warn('cine: no se pudo actualizar la cartelera:', motivo(e))
  }
}

/** Solo el mensaje (un código de estado o "timeout"): nunca el pedido, que lleva el token */
const motivo = (e: unknown) => (e instanceof Error ? e.message : 'error')

async function pedir(ruta: string, token: string): Promise<unknown> {
  const r = await fetch(`https://api.themoviedb.org/3${ruta}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(ESPERA_TMDB),
  })
  if (!r.ok) throw new Error(`TMDB respondió ${r.status} en ${ruta.split('?')[0]}`)
  return r.json()
}

/**
 * Pide algo de cada película, de a JUNTOS, y reintenta una vez lo que falló. Devuelve lo que llegó; lo que no, queda
 * anotado con su motivo (antes se descartaba en silencio y la película desaparecía de la cartelera)
 */
async function pedirDeCada(ids: number[], rutaDe: (id: number) => string, pedirUno: (ruta: string) => Promise<unknown>): Promise<Map<number, object>> {
  const llegaron = new Map<number, object>()
  const fallas = new Map<number, string>()
  const ronda = async (lista: number[]) => {
    for (let i = 0; i < lista.length; i += JUNTOS) {
      await Promise.all(
        lista.slice(i, i + JUNTOS).map(async (id) => {
          try {
            const datos = await pedirUno(rutaDe(id))
            if (typeof datos !== 'object' || datos === null) throw new Error('respuesta vacía')
            llegaron.set(id, datos)
            fallas.delete(id)
          } catch (e) {
            fallas.set(id, motivo(e))
          }
        }),
      )
    }
  }
  await ronda(ids)
  if (fallas.size) {
    await new Promise((listo) => setTimeout(listo, PAUSA))
    await ronda([...fallas.keys()])
  }
  for (const [id, por] of fallas) console.warn(`cine: no se pudo consultar la película ${id}: ${por}`)
  return llegaron
}

/**
 * La cartelera: las destacadas y después las tendencias de la semana (en castellano de Argentina) estrenadas o por
 * estrenarse en Argentina, sin las ocultas. `anterior`: la que estaba, por si la consulta de alguna película falla
 */
export async function consultarTmdb(token: string, { destacadas, ocultas }: Listas, anterior: Pelicula[]): Promise<Pelicula[]> {
  let quedan = PEDIDOS
  const pedirUno = (ruta: string) => (quedan-- > 0 ? pedir(ruta, token) : Promise.reject(new Error('sin pedidos disponibles')))

  // Las destacadas se piden por su id: no hace falta que sean tendencia
  const elegidas = [...new Set(destacadas)].filter((id) => !ocultas.includes(id))
  const fichas = await pedirDeCada(elegidas, (id) => `/movie/${id}?language=es-AR`, pedirUno)
  const primeras = elegidas.flatMap((id) => {
    const f = fichas.get(id) as { title?: unknown; poster_path?: unknown } | undefined
    const p = f ? validarPelicula({ id, titulo: f.title, poster: f.poster_path }) : anterior.find((a) => a.id === id)
    return p ? [p] : []
  })

  let salida: Pelicula[] = []
  const tendencias: { id?: unknown }[] = []
  const fechas = new Map<number, object>()
  const seQuedan = new Set(anterior.map((p) => p.id))
  for (const pagina of [1, 2]) {
    const datos = (await pedirUno(`/trending/movie/week?language=es-AR&page=${pagina}`)) as { results?: unknown }
    const nuevas = Array.isArray(datos.results) ? (datos.results as { id?: unknown }[]) : []
    tendencias.push(...nuevas)
    const ids = nuevas
      .map((t) => t.id)
      .filter((id): id is number => typeof id === 'number' && Number.isSafeInteger(id) && !fechas.has(id) && !ocultas.includes(id) && !elegidas.includes(id))
    for (const [id, f] of await pedirDeCada(ids, (n) => `/movie/${n}/release_dates`, pedirUno)) fechas.set(id, f)
    salida = armarCartelera(tendencias, fechas, { destacadas: primeras, ocultas, seQuedan })
    if (salida.length >= MINIMO) break // con la primera página suele alcanzar
  }
  return salida
}
