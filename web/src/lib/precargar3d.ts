// Pedir de antemano el visor 3D de una remera (el JS del visor, el modelo, la luz y Draco), para que esté en la caché
// cuando se arme. Lo usan la ficha (Lamina.tsx, apenas llega la imagen fija) y los links a las fichas del catálogo y el
// tendedero, solo en la compu y con el mouse quieto un momento encima: en el celular no hay "pasar por encima", y un
// toque para deslizar el tendedero le bajaría 400 KB a cualquiera que solo mira.
import type { PointerEvent } from 'react'
import type { Product } from '../data/products'
import { archivos3d } from './archivos3d'

const pedidas = new Set<string>()

/** Baja el código del visor (sin armarlo) y los archivos de la remera, con prioridad baja. Una sola vez cada cosa */
export function precargar3d(p: Product) {
  const archivos = archivos3d(p)
  if (archivos.length === 0) return
  void import('../components/Visor3D').catch(() => {}) // si falla, la ficha lo vuelve a intentar
  for (const url of archivos.filter((u) => !pedidas.has(u))) {
    pedidas.add(url)
    // Mismo modo que el pedido de three (cors, credenciales same-origin): así lo encuentra en la caché
    fetch(url, { priority: 'low' }).catch(() => pedidas.delete(url))
  }
}

let espera: number | undefined // hay un solo mouse: alcanza con una espera para todos los links

/** Para el link a una ficha: con el mouse quieto 150 ms encima, precarga su 3D */
export function precargaAlPasar(p: Product) {
  return {
    onPointerEnter: (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      window.clearTimeout(espera)
      espera = window.setTimeout(() => precargar3d(p), 150)
    },
    onPointerLeave: () => window.clearTimeout(espera),
  }
}
