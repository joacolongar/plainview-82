// El Cine Plainview en el servidor (lo usa solo functions/_middleware.ts): consulta TMDB y guarda la cartelera en KV.
// El token (secreto TMDB_TOKEN de Cloudflare) llega como parámetro y solo viaja en el encabezado del pedido a TMDB:
// nunca se guarda, nunca se anota y nunca le llega al navegador.
//
// Caché en KV (namespace CINE): global y persistente, así una sola actualización sirve en todos los centros de datos.
// - Se actualiza cada 6 horas, por detrás (waitUntil): la página nunca espera a TMDB.
// - Mientras tanto se sigue mostrando lo guardado, hasta 7 días; más viejo, no se muestra (TMDB permite guardar hasta 6
//   meses). Si TMDB falla, queda lo anterior; si nunca hubo nada, no hay cartelera.
import { armarCartelera, MAXIMO, MINIMO, validarCartelera, type Pelicula } from './cine'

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

type Guardado = { actualizada: number; peliculas: Pelicula[] }

function leerGuardado(x: unknown): Guardado | null {
  if (typeof x !== 'object' || x === null) return null
  const { actualizada, peliculas } = x as Record<string, unknown>
  const validas = validarCartelera(peliculas)
  return typeof actualizada === 'number' && validas ? { actualizada, peliculas: validas } : null
}

/**
 * La cartelera para esta página (o null) y, si hace falta, la actualización para correr por detrás.
 * `ahora` se pasa para poder probarla.
 */
export async function cartelera(kv: KV, token: string, ahora: number): Promise<{ peliculas: Pelicula[] | null; actualizar?: () => Promise<void> }> {
  let guardado: Guardado | null = null
  try {
    // cacheTtl: el centro de datos guarda la lectura 5 minutos (KV es más lento la primera vez)
    guardado = leerGuardado(await kv.get(CLAVE, { type: 'json', cacheTtl: 300 }))
  } catch {
    // KV no responde: sin cartelera esta vez
  }
  const edad = guardado ? ahora - guardado.actualizada : Infinity
  const peliculas = guardado && edad < VIEJA ? guardado.peliculas : null
  if (edad < FRESCA) return { peliculas }
  return { peliculas, actualizar: () => actualizar(kv, token, ahora) }
}

async function actualizar(kv: KV, token: string, ahora: number): Promise<void> {
  try {
    if (await kv.get(BLOQUEO, { type: 'json' })) return
    await kv.put(BLOQUEO, '1', { expirationTtl: 60 }) // el mínimo de KV: si algo falla, se libera solo
    const peliculas = await consultarTmdb(token)
    if (peliculas.length >= MINIMO) await kv.put(CLAVE, JSON.stringify({ actualizada: ahora, peliculas } satisfies Guardado))
    else console.warn(`cine: TMDB dio ${peliculas.length} películas estrenadas en Argentina (mínimo ${MINIMO}); queda la cartelera anterior`)
  } catch (e) {
    // Solo el mensaje (un código de estado o "timeout"): nunca el pedido, que lleva el token
    console.warn('cine: no se pudo actualizar la cartelera:', e instanceof Error ? e.message : 'error')
  }
}

async function pedir(ruta: string, token: string): Promise<unknown> {
  const r = await fetch(`https://api.themoviedb.org/3${ruta}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(ESPERA_TMDB),
  })
  if (!r.ok) throw new Error(`TMDB respondió ${r.status} en ${ruta.split('?')[0]}`)
  return r.json()
}

/** Las tendencias de la semana (en castellano de Argentina), filtradas a las estrenadas o por estrenarse en Argentina */
export async function consultarTmdb(token: string): Promise<Pelicula[]> {
  let salida: Pelicula[] = []
  const tendencias: { id?: unknown }[] = []
  const fechas = new Map<number, object>()
  for (const pagina of [1, 2]) {
    const datos = (await pedir(`/trending/movie/week?language=es-AR&page=${pagina}`, token)) as { results?: unknown }
    const nuevas = Array.isArray(datos.results) ? (datos.results as { id?: unknown }[]) : []
    tendencias.push(...nuevas)
    // Las fechas de estreno de cada una, en paralelo (20 pedidos por página)
    const ids = nuevas.map((t) => t.id).filter((id): id is number => typeof id === 'number' && Number.isSafeInteger(id))
    const resultados = await Promise.allSettled(ids.map((id) => pedir(`/movie/${id}/release_dates`, token)))
    resultados.forEach((r, i) => {
      if (r.status === 'fulfilled' && typeof r.value === 'object' && r.value) fechas.set(ids[i], r.value)
    })
    salida = armarCartelera(tendencias, fechas)
    if (salida.length >= MINIMO) break // con la primera página suele alcanzar
  }
  return salida.slice(0, MAXIMO)
}
