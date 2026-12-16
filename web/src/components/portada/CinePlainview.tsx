import { Fragment } from 'react'
import { urlPoster, urlTmdb, validarCartelera, type Pelicula } from '../../lib/cine'

/**
 * El Cine Plainview (docs/cine-plainview/CINE.md): la marquesina y los afiches de las tendencias de la semana de TMDB,
 * entre la barra de secciones y la remera de tapa. El aspecto es el de un cine de los años 60, el Plainview Theatre
 * (anios-60/ESTILO-60.md): letras corpóreas, tablero de listones y vitrinas con los pósters de colores apagados.
 * - Los datos los pone el servidor en <meta name="cine"> (functions/_middleware.ts, lib/cine-tmdb.ts): se leen al
 *   dibujar, sin pedido extra, así la franja aparece de entrada y no empuja la tapa. Sin datos, no hay franja.
 * - La fila solo se desliza (scroll-snap, data-no-swipe: no pasa de página). Cada afiche abre su página en TMDB.
 * - Los pósters vienen directo de image.tmdb.org, con prioridad baja (primero va la remera de tapa); los tres primeros
 *   enseguida y el resto cuando se acercan.
 * - Los focos del alero titilan suave (solo opacity, index.css); con movimiento reducido o en las copias de la entrada
 *   (`quieta`), prendidos y quietos.
 */
export default function CinePlainview({ quieta = false }: { quieta?: boolean }) {
  const peliculas = leerCartelera()
  if (!peliculas) return null
  return (
    <section aria-labelledby="cine-titulo" className={`cine mt-3 md:border-b-2 md:border-print ${quieta ? 'cine-quieta' : ''}`}>
      <Marquesina />
      <div data-no-swipe className="tendedero-fila -mx-2 mt-3 snap-x snap-mandatory overflow-x-auto scroll-px-2 md:-mx-4 md:scroll-px-4">
        <ul className="flex w-max gap-3 px-2 pb-3 md:gap-4 md:px-4">
          {peliculas.map((p, i) => (
            <Afiche key={p.id} p={p} enseguida={i < 3} />
          ))}
        </ul>
      </div>
    </section>
  )
}

/** La cartelera del <meta> (revisada: viene del servidor, pero igual es texto de afuera) */
let leida: Pelicula[] | null | undefined
function leerCartelera(): Pelicula[] | null {
  if (leida !== undefined) return leida
  try {
    const texto = document.querySelector('meta[name="cine"]')?.getAttribute('content')
    leida = texto ? validarCartelera(JSON.parse(texto)) : null
  } catch {
    leida = null
  }
  return leida
}

/** Un renglón del tablero, palabra por palabra: el CSS corre apenas algunas, como colgadas a mano */
function Renglon({ texto, grande = false }: { texto: string; grande?: boolean }) {
  return (
    <p className={`cine-renglon ${grande ? 'grande' : ''}`}>
      {texto.split(' ').map((palabra, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span>{palabra}</span>
        </Fragment>
      ))}
    </p>
  )
}

/**
 * Las letras corpóreas sobre la marquesina. Los carteles van en inglés, como en los cines de época, y solo se ven: para
 * el lector de pantalla está el título en castellano. Ojo al cambiar un texto: las tipografías traen solo estas letras
 * (index.css, fuentes.test.ts)
 */
function Marquesina() {
  return (
    <>
      <h2 id="cine-titulo" className="sr-only">
        Plainview Theatre: las películas de las que todos hablan
      </h2>
      <div aria-hidden>
        <div className="cine-corona">
          <span>PLAINVIEW THEATRE</span>
        </div>
        <div className="cine-marquesina">
          <span className="cine-pilastra" />
          <div className="cine-tablero">
            <Renglon texto="CONTINUOUS SHOWS DAILY" />
            <Renglon texto="THE TALK OF THE TOWN" grande />
          </div>
          <span className="cine-pilastra" />
          <span className="cine-alero" />
        </div>
      </div>
    </>
  )
}

/** Un afiche: el póster de colores apagados, con trama de imprenta (index.css), en su vitrina. Solo el póster, sin textos (el título va en el alt) */
function Afiche({ p, enseguida }: { p: Pelicula; enseguida: boolean }) {
  return (
    <li className="snap-start">
      <a
        href={urlTmdb(p.id)}
        target="_blank"
        rel="noopener noreferrer"
        className="cine-vitrina block outline-offset-4 focus-visible:outline-2 focus-visible:outline-print"
      >
        <div className="cine-poster">
          <img
            src={urlPoster(p.poster, 185)}
            srcSet={`${urlPoster(p.poster, 185)} 185w, ${urlPoster(p.poster, 342)} 342w`}
            sizes="(min-width: 768px) 134px, 90px"
            alt={p.titulo}
            width={185}
            height={278}
            loading={enseguida ? 'eager' : 'lazy'}
            fetchPriority="low"
            decoding="async"
            draggable={false}
            className="block aspect-[2/3] w-[107px] object-cover md:w-[134px]"
          />
        </div>
      </a>
    </li>
  )
}
