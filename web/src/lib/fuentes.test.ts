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
})
