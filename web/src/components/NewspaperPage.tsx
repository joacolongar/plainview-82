import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { BRAND, IS_PREVIEW } from '../config'
import { paginaDe, seccionSuelta } from '../data/paginas'
import { numeroEdicion } from '../lib/edicion'
import { entradaPendiente, terminarEntrada } from '../lib/entrada'
import { fechaCorta, fechaLarga } from '../lib/fecha'
import { metaDe } from '../lib/meta'
import { usePasarPagina } from '../lib/pasarPagina'
import { useFechaEdicion } from '../lib/useFechaEdicion'
import Entrada from './Entrada'
import { CLASES_HOJA } from './hoja'
import RotatingLogo from './RotatingLogo'
import { PiePaginas, TiraPaginas } from './NavegacionPaginas'
import SiteNav from './SiteNav'

type Pagina = ReturnType<typeof paginaDe>

/**
 * Layout común: todo el sitio es el diario THE PLAINVIEW impreso en la hoja crema.
 * - La portada trae su cabecera grande (Masthead); el resto lleva la cabecera chica con N° de página y sección.
 * - El pie pasa de página ("← pág. anterior · Índice · pág. siguiente →") y cierra con el pie de imprenta.
 * El orden y los números de página salen de src/data/paginas.ts. Se pasa de página deslizando, con ← → o
 * con el pie, con transición de hoja (src/lib/pasarPagina.ts + index.css).
 * Al entrar por la portada en una pestaña nueva, encima va la entrada (Entrada.tsx): mientras está, el sitio de abajo
 * no se puede tocar ni recorrer con el teclado (inert) y no se pasa de página.
 */
export default function NewspaperPage() {
  const { pathname } = useLocation()
  const pagina = paginaDe(pathname)
  const edicion = numeroEdicion(useFechaEdicion())
  const [entrada, setEntrada] = useState(entradaPendiente)
  const gestos = usePasarPagina(pagina, entrada)
  const hoja = useRef<HTMLDivElement>(null)

  // El título de la pestaña, el mismo que pone el servidor (lib/meta.ts): al pasar de página dentro del sitio
  // no se recarga el HTML, así que acá se actualiza a mano
  useEffect(() => {
    document.title = metaDe(pathname).titulo
  }, [pathname])

  return (
    <>
      <div className="flex min-h-screen flex-col" inert={entrada}>
        {IS_PREVIEW && (
          <p className="border-b border-line px-4 py-1.5 text-center font-mono text-[11px] uppercase tracking-wider text-muted md:tracking-[0.2em]">
            Edición N° {edicion} · <span className="text-red">Número de prueba</span> · Precios y fotos todavía no son reales
          </p>
        )}
        <main className="mx-auto w-full max-w-6xl flex-1 px-2 py-2 md:px-4 md:py-6">
          {/* `hoja` es lo que anima la transición (index.css). touch-pan-y + pinch-zoom: el navegador se queda con
              el scroll vertical y el zoom, y el gesto horizontal llega entero a los pointer events (deslizar) */}
          <div ref={hoja} className={`hoja ${CLASES_HOJA} touch-pan-y touch-pinch-zoom shadow-2xl`} {...gestos}>
            {pathname !== '/' && <CabeceraChica pagina={pagina} suelta={seccionSuelta(pathname)} />}
            <Outlet />
            <PieDePagina pagina={pagina} />
          </div>
        </main>
      </div>
      {entrada && (
        <Entrada
          hoja={hoja}
          alTerminar={() => {
            terminarEntrada()
            setEntrada(false)
          }}
        />
      )}
    </>
  )
}

function CabeceraChica({ pagina, suelta }: { pagina: Pagina; suelta: string | null }) {
  const edicion = numeroEdicion(useFechaEdicion())
  return (
    <header className="mb-5">
      {/* Mobile: el logo a la izquierda y nombre + página apilados a la derecha (en una línea no entran a 375 px) */}
      <div className="flex items-center justify-between gap-3 py-1">
        <RotatingLogo lado="izquierda" tamano="h-12 w-[46px] md:h-14 md:w-[54px]" />
        <div className="min-w-0 text-right md:flex md:items-baseline md:gap-6">
          <p className="font-masthead text-xl leading-tight md:text-3xl">The Plainview</p>
          <p className="font-display text-[11px] font-bold uppercase tracking-[0.15em]">{pagina ? `Pág. ${pagina.numero}` : suelta ? 'Suplemento' : 'Fe de erratas'}</p>
        </div>
      </div>
      <div className="mt-1 flex items-center justify-between gap-3 border-y-4 border-double border-print py-1 font-display text-[11px] font-bold uppercase tracking-[0.15em]">
        <span className="truncate">{pagina?.seccion ?? suelta ?? 'Esta página no existe'}</span>
        <span className="shrink-0">Edición N° {edicion}</span>
      </div>
      <SiteNav />
      <TiraPaginas />
    </header>
  )
}

function PieDePagina({ pagina }: { pagina: Pagina }) {
  // La misma fecha que arma la edición del día (useFechaEdicion: una sola vez al montar)
  const hoy = useFechaEdicion()
  const edicion = numeroEdicion(hoy)
  return (
    <footer className="mt-8 border-t-4 border-double border-print pt-1">
      <PiePaginas />
      {/* Pie de imprenta */}
      <div className="mt-1 border-t border-print/30 pt-2 text-center font-display text-xs leading-relaxed text-print-muted">
        <p>
          <time dateTime={hoy.toISOString().slice(0, 10)}>
            <span className="md:hidden">{fechaCorta.format(hoy)}</span>
            <span className="hidden md:inline">{fechaLarga.format(hoy)}</span>
          </time>
          {pagina && <> · Pág. {pagina.numero}</>}
        </p>
        <p>
          THE PLAINVIEW · Vol. 8 · No. 2 · Edición N° {edicion} · Córdoba · Redacción:{' '}
          <a href={BRAND.instagram} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-2">
            @plainview.82
          </a>
        </p>
        <p className="italic">{BRAND.slogan}</p>
        {/* Obligatorio a la vista en la portada (Res. 424/2020): va en el pie de todas las páginas */}
        <p>
          <Link to="/atencion-al-lector#arrepentimiento" className="inline-flex min-h-11 items-center font-bold text-print underline underline-offset-2">
            Botón de arrepentimiento
          </Link>
        </p>
        {/* Atribución de TMDB (la piden sus condiciones): de ahí salen los pósters del Cine Plainview. El logo, uno de los
            aprobados (public/logo/tmdb.svg), más chico que las marcas propias */}
        <p className="mx-auto flex max-w-md flex-col items-center gap-1 pb-2 text-[11px] leading-snug md:flex-row md:justify-center md:gap-2">
          <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center">
            <img src="/logo/tmdb.svg" alt="TMDB" width={78} height={10} loading="lazy" className="h-2.5 w-auto" />
          </a>
          <span>Este sitio usa TMDB y la API de TMDB, pero no está avalado, certificado ni aprobado de ningún otro modo por TMDB.</span>
        </p>
      </div>
    </footer>
  )
}
