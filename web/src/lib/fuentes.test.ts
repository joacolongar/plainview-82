// Las tipografías son nuestras (public/fonts/). Lo que anuncia index.html (preload) tiene que ser exactamente lo que
// usan los @font-face de index.css: si no coinciden, el navegador baja el archivo anunciado y no lo usa
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const html = readFileSync('index.html', 'utf8')
const css = readFileSync('src/index.css', 'utf8')
const anunciadas = [...html.matchAll(/<link rel="preload" as="font"[^>]*href="([^"]+)"/g)].map((m) => m[1])
const usadas = [...css.matchAll(/src: url\('([^']+)'\) format\('woff2'\)/g)].map((m) => m[1])

describe('tipografías', () => {
  it('cada @font-face apunta a un archivo de public/fonts/', () => {
    expect(usadas.length).toBeGreaterThanOrEqual(5)
    for (const u of usadas) expect(existsSync(`public${u}`), u).toBe(true)
  })

  it('las anunciadas en index.html son de las que usa index.css, con crossorigin', () => {
    expect(anunciadas.length).toBe(5)
    for (const u of anunciadas) expect(usadas, u).toContain(u)
    expect(html.match(/<link rel="preload" as="font"[^>]*>/g)?.every((l) => l.includes('crossorigin'))).toBe(true)
  })

  it('no queda nada de Google Fonts', () => {
    for (const texto of [html, css, readFileSync('public/_headers', 'utf8')]) expect(texto).not.toMatch(/fonts\.(googleapis|gstatic)/)
  })

  it('las letras del cartel del cine están en sus tipografías (traen solo esas)', () => {
    const cine = readFileSync('src/components/portada/CinePlainview.tsx', 'utf8')
    const letrasDe = (familia: string) => {
      const cara = css.split('@font-face').find((c) => c.includes(`font-family: '${familia}'`))!
      const rango = cara.match(/unicode-range: ([^;]+);/)![1]
      return rango.split(', ').flatMap((r) => {
        const [desde, hasta = desde] = r.replace('U+', '').split('-').map((n) => parseInt(n, 16))
        return Array.from({ length: hasta - desde + 1 }, (_, i) => String.fromCodePoint(desde + i))
      })
    }
    const corona = cine.match(/cine-corona">\s*<span>([^<]+)</)![1]
    const renglones = [...cine.matchAll(/<Renglon texto="([^"]+)"/g)].map((m) => m[1])
    expect(renglones).toHaveLength(2)
    expect(letrasDe('Limelight')).toEqual(expect.arrayContaining([...corona]))
    expect(letrasDe('Oswald')).toEqual(expect.arrayContaining([...renglones.join('')]))
  })
})
