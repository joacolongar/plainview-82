// Los archivos que baja el visor 3D de una ficha: el modelo, la luz y el decodificador de Draco. Los usa el visor y los
// pide de antemano lib/precargar3d.ts (en la ficha, apenas llega la imagen fija; en la compu, al pasar el mouse)
import { rendersDe, type Product } from '../data/products'

/** La luz de estudio (scripts/blender/estudio.py): la misma en el visor y en los renders de Blender */
export const LUZ_3D = '/3d/estudio.hdr'
/** El decodificador de Draco (copiado de three/examples/jsm/libs/draco/gltf/) */
export const CARPETA_DRACO = '/3d/draco/'

/** Lo que pide el visor para mostrar la remera en su primer color (el que muestra la ficha al abrir); vacío si no hay 3D */
export function archivos3d(p: Product): string[] {
  const glb = rendersDe(p)?.glb
  return glb ? [glb, LUZ_3D, `${CARPETA_DRACO}draco_wasm_wrapper.js`, `${CARPETA_DRACO}draco_decoder.wasm`] : []
}
