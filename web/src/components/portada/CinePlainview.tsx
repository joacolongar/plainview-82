import { urlPoster, urlTmdb, validarCartelera, type Pelicula } from '../../lib/cine'

/**
 * El Cine Plainview (docs/cine-plainview/CINE.md): la marquesina y los afiches de las tendencias de la semana de TMDB,
 * entre la barra de secciones y la remera de tapa.
 * - Los datos los pone el servidor en <meta name="cine"> (functions/_middleware.ts, lib/cine-tmdb.ts): se leen al
 *   dibujar, sin pedido extra, así la franja aparece de entrada y no empuja la tapa. Sin datos, no hay franja.
 * - La fila solo se desliza (scroll-snap, data-no-swipe: no pasa de página). Cada afiche abre su página en TMDB.
 * - Los pósters vienen directo de image.tmdb.org, con prioridad baja (primero va la remera de tapa); los tres primeros
 *   enseguida y el resto cuando se acercan.
 * - Los focos se prenden en cadena (solo opacity, index.css); con movimiento reducido o en las copias de la entrada
 *   (`quieta`), prendidos y quietos.
 */
export default function CinePlainview({ quieta = false }: { quieta?: boolean }) {
  const peliculas = leerCartelera()
  if (!peliculas) return null
  return (
    <section aria-labelledby="cine-titulo" className={`cine mt-3 ${quieta ? 'cine-quieta' : ''}`}>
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

// Cada letra del cartel, apenas torcida y corrida, como colgada a mano (siempre igual: no cambia en cada visita)
const GIROS = [-3, 2, -1.5, 3, -2, 1, -3.5, 2.5, -1, 1.5, -2.5, 3, -2, 1]
function Letras({ texto }: { texto: string }) {
  return (
    <span aria-hidden className="inline-flex flex-wrap justify-center gap-x-[0.06em]">
      {[...texto].map((letra, i) =>
        letra === ' ' ? (
          <span key={i} className="w-[0.3em]" />
        ) : (
          <span key={i} className="inline-block" style={{ transform: `rotate(${GIROS[i % GIROS.length]}deg) translateY(${(i % 3) - 1}px)` }}>
            {letra}
          </span>
        ),
      )}
    </span>
  )
}

/** El tablero con foquitos y el cartel blanco iluminado: CINE PLAINVIEW / TENDENCIAS DE LA SEMANA */
function Marquesina() {
  return (
    <div className="cine-tablero relative rounded-[4px] p-[11px] md:p-[13px]">
      <div className="cine-cartel relative rounded-[2px] px-2 py-1.5 text-center font-headline uppercase leading-none md:py-2">
        <h2 id="cine-titulo" className="sr-only">
          Cine Plainview: tendencias de la semana
        </h2>
        <p className="text-[28px] tracking-[0.06em] text-red md:text-[34px]">
          <Letras texto="CINE PLAINVIEW" />
        </p>
        <p className="mt-1 text-[15px] tracking-[0.08em] text-print md:text-[17px]">
          <Letras texto="TENDENCIAS DE LA SEMANA" />
        </p>
      </div>
    </div>
  )
}

/** Un afiche: el póster en su marco dorado con foquitos. Solo el póster, sin textos (el título va en el alt) */
function Afiche({ p, enseguida }: { p: Pelicula; enseguida: boolean }) {
  return (
    <li className="snap-start">
      <a
        href={urlTmdb(p.id)}
        target="_blank"
        rel="noopener noreferrer"
        className="cine-marco block rounded-[3px] p-[9px] outline-offset-4 focus-visible:outline-2 focus-visible:outline-print md:p-[10px]"
      >
        <img
          src={urlPoster(p.poster, 185)}
          srcSet={`${urlPoster(p.poster, 185)} 185w, ${urlPoster(p.poster, 342)} 342w`}
          sizes="(min-width: 768px) 128px, 90px"
          alt={p.titulo}
          width={185}
          height={278}
          loading={enseguida ? 'eager' : 'lazy'}
          fetchPriority="low"
          decoding="async"
          draggable={false}
          className="block aspect-[2/3] w-[104px] bg-ink object-cover md:w-[128px]"
        />
      </a>
    </li>
  )
}
