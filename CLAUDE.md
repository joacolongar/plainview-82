# Plainview 8:2 — sitio web

Marca de remeras con referencias sutiles a películas. Slogan: "Watch closer."
Sitio: el diario **THE PLAINVIEW** (concepto "La Edición", ver `docs/ROADMAP.md`): primera plana con noticias,
un aviso comercial por remera, pasatiempos y pedidos por WhatsApp (sin pasarela de pago).
Online en https://plainview82.com.ar (Cloudflare Pages; las vistas previas en `*.plainview-82.pages.dev`, deploy automático en cada push a `main`).

## Cómo trabajamos
- El dueño del proyecto es estudiante de programación (React, Python, websockets) y trabaja en
  **sesiones de 1 a 2 horas**. Cada sesión cierra con algo que funciona y un commit.
- El plan vive en `docs/ROADMAP.md`. Al empezar, leelo y tomá la próxima sesión sin tildar.
  Al terminar, tildá lo hecho y anotá en "Bitácora" qué quedó pendiente.
- Explicá las decisiones cuando introduzcas algo nuevo: el proyecto también es para aprender.
  Preferí soluciones simples antes que librerías nuevas; preguntá antes de sumar dependencias.
- **Las respuestas, en español** (rioplatense, de vos): explicaciones, planes, resúmenes y mensajes de commit.
- Textos de la interfaz en español rioplatense (vos), tono irónico y cinéfilo.
- **Commit y push solo con el OK del dueño.** Antes de commitear: `git add -A` (sin rutas a mano: un `git add`
  con una ruta que ya no existe falla y no agrega nada) y revisar `git status` / `git show --stat` que entre todo.
- **Archivos que llegan en un zip** (diseños, maquetas, ilustraciones, en la carpeta de diseño del Escritorio):
  descomprimir aparte, revisar (los SVG sin scripts ni recursos externos), copiar al proyecto **sin pisar nada** y,
  si algo ya existe, preguntar. Los zip y los HTML de demo no van a git (`.gitignore`).
  Los zips y archivos de diseño que me pasan están en la carpeta plainview, dentro de 1 DISEÑO en mi escritorio de
  Windows: `"/mnt/c/Users/Usuario/Desktop/1 DISEÑO/plainview"`. La ruta tiene espacios y Ñ, así que siempre entre
  comillas. `unzip` no está instalado: se descomprime con el módulo `zipfile` de Python (`python3 -I`), chequeando
  que ninguna ruta del zip se salga de la carpeta de destino.

## Estructura
- `web/` — frontend: Vite + React 19 + TypeScript + Tailwind v4 + React Router 7.
  - `src/data/products.ts` catálogo (por ahora estático, en el repo)
  - `src/data/game.ts` rondas del juego
  - `src/lib/whatsapp.ts` arma el mensaje del pedido y el link wa.me
  - `functions/api/pedido.ts` endpoint `POST /api/pedido` (Cloudflare Pages Functions, corre en el servidor; tipos en
    `tsconfig.functions.json`); `src/lib/pedido.ts` valida el pedido contra el catálogo y arma resumen y total
    (lo comparten servidor y boleta: no puede importar `config.ts` ni nada del navegador)
  - `src/pages/Boleta.tsx` la boleta de pedido (`/carrito`, con datos de entrega y Turnstile); `src/lib/boleta.ts` la
    envía a `/api/pedido` y guarda la última boleta enviada (sessionStorage); `src/lib/whatsapp.ts` arma el mensaje con
    la respuesta del servidor; `src/components/Turnstile.tsx` el widget; `src/lib/cupon.ts` el cupón de la edición
    vigente que compara el servidor (**al publicar una edición de pasatiempos nueva, actualizar su import**)
  - `src/context/CartContext.tsx` carrito (estado + localStorage con try/catch)
  - `src/App.tsx` rutas con el router de datos (`createBrowserRouter`, necesario para la transición de hoja)
  - `src/components/NewspaperPage.tsx` layout común: todo el sitio impreso en la hoja del diario (cabecera chica + pie);
    `src/lib/pasarPagina.ts` pasa de página deslizando o con ← → (los juegos se protegen con `data-no-swipe`)
  - `functions/_middleware.ts` **Open Graph**: le cambia en el servidor el título, la descripción y las etiquetas `og:`
    del `index.html` a cada página (WhatsApp e Instagram no ejecutan JS), con `HTMLRewriter` y `setAttribute`, sin
    armar HTML con texto; los datos salen de `src/lib/meta.ts` (`metaDe(ruta)`, que también da el título de la pestaña).
    `og:url`, `og:image` y el `<link rel="canonical">` se arman siempre con `SITIO` (`lib/meta.ts`,
    `https://plainview82.com.ar`), aunque se entre por una vista previa; `meta.test.ts` chequea que `index.html` use el mismo.
    `public/_routes.json` deja afuera de las Functions los archivos estáticos (al sumar una carpeta de `public/`, sumarla). Imágenes 1200×630 en `public/og/`
    (`portada.jpg` y una por remera), generadas con `python3 -I scripts/og/generar.py` (con `npm run dev` corriendo):
    **al sumar una remera o cambiar sus fotos, regenerarlas** (las pruebas fallan si falta una)
  - `src/components/Entrada.tsx` **la entrada** (`docs/entrada/ENTRADA.md`): la portada de hoy doblada con la faja de
    INGRESAR, una capa encima de la página real con dos copias quietas de `<Home />` (`CLASES_HOJA` en `components/hoja.ts`).
    Cuándo aparece lo decide `src/lib/entrada.ts` una sola vez al cargar (solo por `/`, pestaña nueva, sin recargar;
    en desarrollo `?entrada` la fuerza). Mientras está: `<html data-entrada>` (sin scroll, logo quieto) y el sitio `inert`.
    La faja va al medio de la mitad visible en el celular (74 % en la compu) y nunca tapa la cabecera: baja lo justo para
    no pisar la línea de fecha (`data-linea-fecha` en `Masthead`). El giro, en `GIRO_CELULAR` / `GIRO_ESCRITORIO`
    (0 = derecho); los bordes llevan `outline` transparente para que Safari los suavice.
    La mitad de abajo va con `visibility: hidden` hasta los 90° del giro: **no esconderla con `backface-visibility`** (en el
    iPhone, lo que tiene capa propia, como los pósters y la foto de tapa, lo ignora y se ve al revés)
  - `src/data/paginas.ts` orden, números y nombre corto (`corto`) de cada página del diario;
    `src/components/NavegacionPaginas.tsx` la tira de arriba ("◂ Pág. 1 · Primera plana … Pág. 3 · Magnolia ▸", debajo
    de la barra de secciones) y el pie, con el mismo orden; a 375 px, si los dos nombres suman más de 46 caracteres,
    solo los números
  - `src/lib/edicion.ts` **la edición del día**: `elegirEdicion(fecha, banco)` (función pura, probada en
    `edicion.test.ts`) arma la portada; `numeroEdicion(fecha)` da el N° que muestran la cabecera, la franja y el pie
    (vive en `lib/numero-edicion.ts`, sin el banco, porque lo usa también el servidor).
    `src/lib/useFechaEdicion.ts` da la fecha (en desarrollo, `?fecha=AAAA-MM-DD` muestra otro día)
  - **El Cine Plainview** (`docs/cine-plainview/CINE.md`, `components/portada/CinePlainview.tsx`): en la portada, entre
    la barra de secciones y la tapa, la marquesina de un cine de los años 60, el **Plainview Theatre**
    (`docs/cine-plainview/anios-60/ESTILO-60.md`, todo CSS: letras corpóreas en Limelight, tablero de listones en Oswald,
    pilastras y alero con focos que titilan, solo `opacity`; sin rojo ni dorado brillante; carteles en inglés y título
    accesible en castellano), los pósters de colores apagados con trama de imprenta en vitrinas negras, y una fila
    deslizable (`data-no-swipe`) con los pósters de las **tendencias de la semana de TMDB estrenadas o por estrenarse en
    Argentina** (de 8 a 12; cada uno abre su página en TMDB en otra pestaña). Los datos los arma el servidor:
    `lib/cine-tmdb.ts` (solo lo importa el middleware) consulta `/trending/movie/week?language=es-AR` y
    `/movie/{id}/release_dates` (tipos 2, 3 y 4 en AR), y guarda `{ id, título, póster }` en el **KV `CINE`**: se
    actualiza cada 6 horas por detrás (`waitUntil`, la página nunca espera a TMDB) y se muestra hasta 7 días. Las fechas
    se piden de a 5, con un reintento; lo que igual falla se anota en el log y, si la película ya estaba, se queda.
    **A mano**, en `src/data/cartelera.ts` (ids de TMDB): `DESTACADAS` (van primero, aunque no sean tendencia ni tengan
    fecha en Argentina) y `OCULTAS` (no aparecen nunca); al publicar un cambio se actualiza en la primera visita. El
    middleware la pone en `<meta name="cine">` en todas las páginas y la portada la lee al dibujarse (sin pedido extra ni
    salto). `lib/cine.ts` valida todo lo que viene de afuera (también lo que lee el navegador). Sin datos, sin token,
    sin KV o con **`CINE_ACTIVO`** distinto de `true` (variable de Cloudflare, para apagarla rápido), no hay franja y la
    portada queda igual. Los pósters, directo de `image.tmdb.org` (`w185`/`w342`, los tres primeros enseguida y con
    prioridad baja, el resto `lazy`). En `npm run dev` no aparece (no hay middleware): se prueba con `npm run pages`
  - **La portada** (`docs/portada/PORTADA.md`): arriba **la tapa** (`components/portada/Tapa.tsx`): la remera dando una
    vuelta (MP4 de Blender, no 3D en vivo, con la imagen fija adelante; el video se suma con la página cargada y, si
    está la entrada, recién al entrar; nada con menos movimiento, ahorro de datos ni en las copias de la entrada,
    `<Home quieta />`), su titular de tapa y dos notas al lado; después **el tendedero del kiosco**
    (`components/portada/Tendedero.tsx`, deslizable con `data-no-swipe`; las remeras sin render cuelgan como
    `Paquete.tsx`) y abajo la principal con su grabado y las columnas. La remera de tapa sale de `remeraDeTapa`
    (`lib/tapa.ts`, rota con la edición entre las que tienen `vuelta` y `tituloTapa`; la usa también el middleware, que
    anuncia su imagen con el `<link rel="preload" data-tapa>` de `index.html`); el reparto de notas, de `repartirConTapa`
    (`lib/portada.ts`: si la principal es de la película de la tapa, baja a nota). Los renders van en `public/portada/`
    y en `products.ts` (`modelo3d.colores[color].colgada` y `.vuelta`); `src/data/tapa.json` (tamaño, muestras y el
    fondo de la foto, igual a `--color-foto`) y `src/data/tendedero.json` (dónde caen los broches, lo escribe
    `aplicar_diseno.py`). `tapa.test.ts` falla si falta un render o el `tituloTapa` de una remera con vuelta
  - `src/data/peliculas.ts` las películas del diario (id, título, año, director y **grabado** de su principal): cada
    película nueva del banco se suma acá; las pruebas fallan si falta una, si una principal no tiene grabado o si un
    teléfono no termina en el año
  - `src/data/banco.ts` el banco de la portada: noticias y avisos propios + las tandas `src/data/banco/banco-noticias-N.json`
    (se guardan tal cual llegan; las correcciones de largo van en `CORRECCIONES`)
  - `src/components/FeDeErratas.tsx` la Fe de erratas del aviso (primero los puntos numerados de la estampa,
    `modelo3d.puntos`; después las líneas de `detalles`) y el bloque "Watch closer"; `src/data/fotos.ts` encuentra las
    fotos solas (`import.meta.glob` sobre `src/assets/productos/<slug>/<slug>-N.webp`, la 1 es la principal)
  - **La lámina** (`docs/ficha-3d/FICHA-3D.md`): `src/components/Lamina.tsx` las figuras del aviso (la **Fig. 1 es la
    remera en 3D**, después las fotos con su pie) y `src/components/Visor3D.tsx` el visor (`<model-viewer>`, en un
    archivo JS aparte). La Fig. 1 arranca con la **imagen fija del frente** (`public/3d/<diseño>-frente.webp`, render de
    Blender con la misma cámara: `src/data/camara3d.json`, que leen el visor y el script) y el visor se baja **con el
    primer gesto** (tocar, scrollear, mover el mouse): si arranca solo con la página, Lighthouse en celular cae de ~94 a
    44 (armar el 3D sin GPU tarda segundos). WebGL también se prueba recién ahí (crear un contexto demora el primer
    dibujo). Lo que sí empieza antes es la **descarga**: apenas llega la imagen fija, `lib/precargar3d.ts` pide el JS del
    visor, el modelo, la luz y Draco (`lib/archivos3d.ts`), sin armarlos; antes no, porque le roba ancho de banda a la
    imagen (anunciado desde el HTML, aun con `modulepreload` y prioridad baja, Lighthouse bajaba de 95 a 87). En la compu,
    también al dejar el mouse 150 ms sobre una remera del catálogo o del tendedero (en el celular no: un toque para
    deslizar bajaría 400 KB). Sin WebGL, o sin modelo o sin textura, queda la imagen fija. Tocar un número (sobre la remera o en la lista
    de la Fe de erratas, `verPunto` por `ref`) acerca la cámara a su estampa; VER ENTERA vuelve. Los modelos van en
    `public/3d/` (`<diseño>.glb`, de `aplicar_diseno.py --web`), con la luz `public/3d/estudio.hdr` y el decodificador
    Draco en `public/3d/draco/` (copiado de `three/examples/jsm/libs/draco/gltf/`: **al actualizar three, copiarlo de
    nuevo**). Datos por producto en `products.ts`: `fotos` (alt, color y `lector`: quién, altura y talle) y `modelo3d`
    (`colores`: el .glb y la imagen fija de cada color; `puntos`: posición, normal y `centro` de su estampa). Ojo con model-viewer: el decodificador se configura en el objeto global `self.ModelViewerElement`
    (no en la clase); React 19 le pasa como **propiedad** lo que no lleva guiones (`exposure={1.1}`, número, no texto)
  - `src/pages/AtencionAlLector.tsx` Atención al lector (`/atencion-al-lector`; `/como-comprar` redirige): cómo se compra,
    envíos y pagos, cambios y devoluciones y el Botón de arrepentimiento (`#arrepentimiento`, sale por WhatsApp)
  - `src/components/SiteNav.tsx` la barra de secciones (CATÁLOGO · PASATIEMPOS · ATENCIÓN AL LECTOR · BOLETA (n)),
    centrada entre los filetes de la cabecera y en Anton; a 375 px entra justo en un renglón: si se suma o se alarga
    una sección, medirla en 360 px
  - `src/pages/*` una página por ruta. Ojo con los nombres: `AvisoComercial.tsx` es la página de cada remera
    (`/catalogo/:slug`) e `IndiceAvisos.tsx` el índice (`/catalogo`); `components/Aviso.tsx` son los avisos *chicos*
  - `src/data/noticias.ts` (portada), `anuncios.ts` (avisos chicos y cuáles van en la portada), `medidas.ts` (talles),
    `pasatiempos/` (ediciones JSON + tipos); `src/components/pasatiempos/` los juegos y `Ayudas.tsx` (común)
  - `public/logo/` logos en WebP (los que usa el sitio), `public/ilustraciones/` SVG de los avisos,
    `public/brand/` PNG originales de la marca (en git, no los carga el sitio), `public/_headers` seguridad
- `api/` — quedó del plan viejo (FastAPI) y **no se usa**: la Etapa 5 va toda en Cloudflare (Pages Functions + D1,
  ver ROADMAP). Se borra cuando el dueño lo confirme.
- `docs/` — ROADMAP.md (plan por sesiones), IDEAS.md (backlog de ideas), PASATIEMPOS.md (diseño de los pasatiempos)
  y pasatiempos-maqueta.png (maqueta a 390px).
- `scripts/pasatiempos.py` — genera y valida las ediciones de pasatiempos (`web/src/data/pasatiempos/edicion-NN.json`).
- **Remera 3D** (Blender 5.2 de Windows, sin interfaz): `scripts/blender/remera_base.py` genera `modelos/remera-base.blend`
  (forma, simulación colgada de la percha y UV; solo se vuelve a correr si cambia la forma, tarda ~3 min).
  `scripts/blender/aplicar-diseno.sh` (llama a `aplicar_diseno.py`) abre la base, le pone color de tela y estampas
  (horneadas en una textura, sin nodos Mix) y guarda `modelos/disenos/<nombre>/remera-<nombre>.blend` y `.glb`.
  Las imágenes de cada diseño van en `modelos/disenos/<nombre>/estampas/`. El comando queda en
  `modelos/disenos/<nombre>/aplicar.sh` (para rehacerlo: `bash modelos/disenos/<nombre>/aplicar.sh`). Con `--web`
  exporta además `web/public/3d/<nombre>.glb` (textura de 2048 en WebP y malla con Draco, ~66 KB), la imagen fija
  `<nombre>-frente.webp` (Cycles con la cámara de `camara3d.json`, fondo transparente, ~50 KB) y muestra los
  `PUNTO` de la Fe de erratas (posición 3D al lado de cada estampa y centro) para copiar a `products.ts`, y la remera
  del tendedero (`web/public/portada/<nombre>-colgada.webp`, ~10 KB): la misma tela con la forma de
  `modelos/remera-tendedero.blend` (de `scripts/blender/remera-tendedero.sh`: la malla de la base colgada de dos broches,
  sin tocar la base; ~3 min). Con `--vuelta`, la vuelta de la tapa (`<nombre>-vuelta.mp4` H.264 calidad 28, ~240 KB, y
  `<nombre>-vuelta.webp`): 144 cuadros en Cycles con **4 muestras y el denoiser** (medido: con más no se nota y tarda el
  triple), ~30 min. Al sumar `colgada` o `vuelta` a una remera, anotarlas en `products.ts` (y su `tituloTapa`).
  **La luz** (`scripts/blender/estudio.sh` → `web/public/3d/estudio.hdr`, 128×64 con RLE, 19 KB, la opción "pareja") es la misma en la web y en
  el `.blend`: entorno HDR neutro y vista **Khronos PBR Neutral** (el visor usa `tone-mapping="neutral"` y
  `exposure` 1,1, medido para que coincidan). Brillo de la tela (sheen) 0,10.
  Primer diseño: `what-do-kids-know`, **en borrador**: estampa de 43 cm a 14 del escote, zócalo 17 cm, 8:2 de 5 cm y
  frase de la espalda de 13 cm. La etiqueta del cuello y la de la cintura están por desarrollar.

## Comandos
```bash
cd web && npm install      # una vez
npm run dev                # http://localhost:5173
npm run build              # chequea tipos y compila
npm run lint               # oxlint
npm test                   # Vitest: pruebas (edición del día y banco); tipos en tsconfig.test.json (Node)
npm run pages              # sitio compilado + Functions en http://localhost:8788 (secretos en web/.dev.vars, fuera de git;
                           # KV CINE local y CINE_ACTIVO=true; la primera visita llena la cartelera, se ve desde la segunda)
python3 scripts/pasatiempos.py validar 1   # (desde la raíz) valida la edición 1 de pasatiempos
```

## Mobile-first
La mayoría de las visitas llegan desde el celular (links de Instagram).
- Diseñar primero a **375px** y después agrandar: las clases sin prefijo son para mobile; `md:`/`lg:` solo suman.
- Botones y elementos tocables de **al menos 44px** de alto/ancho (`min-h-11`, `min-w-11`).
- Acciones importantes (agregar al pedido, enviar por WhatsApp) **al alcance del pulgar**: abajo, fijas si hace falta.
- **Nada que dependa solo de hover**: todo lo que se revela al pasar el mouse tiene que poder abrirse con un toque.
- **Imágenes livianas**: tamaño justo, WebP/AVIF, `loading="lazy"` fuera de la primera pantalla.
- **Primera pantalla:** en la portada, a **375×667** se tiene que ver el **titular de tapa** (con el Cine Plainview
  arriba, la foto de la remera queda debajo). Hoy termina a los 660 px: sobran 7 px (por eso la
  marquesina del cine es más baja en el celular que en su maqueta), medir si se alarga algo arriba.
- Acciones pegadas abajo con `sticky` (no `fixed`): se quedan al alcance del pulgar y no tapan el pie de página.
- Revisar cada cambio a 375px antes de darlo por terminado.

## Reglas del proyecto
- Estética: hoja de papel hueso (`--color-paper` `#ebe3d1`, utilidad `paper` con textura) sobre fondo oscuro
  (`--color-ink`), tinta `--color-print`. Tipografías: UnifrakturMaguntia (cabecera), Anton (titulares),
  Old Standard TT (texto). Tokens en `web/src/index.css` (`@theme`). No hardcodear colores.
  El sitio se declara claro (`color-scheme: only light`, en `index.html` e `index.css`): sin eso, el modo oscuro de los
  navegadores de Android le invierte los colores al papel.
- **La mesa** (`docs/MESA.md`): **desde 768 px** el diario está apoyado sobre una mesa de madera
  (`public/texturas/mesa-madera.webp`): capas fijas `body::before` (madera) y `body::after` (luz cálida y viñeta)
  detrás de todo, y la hoja con sombra en capas. **Nunca rotar la hoja** (el texto se ve borroso). En celular, el fondo
  negro de siempre. La madera no se mueve al scrollear ni al pasar de página.
- **Rojo** (`--color-red` `#c84030`, el del logo) solo para acentos: bordes, filetes, el 8:2, rombos, estados activos.
  **Contraste:** sobre la hoja, texto rojo chico no llega al mínimo (3,9:1) → los activos se marcan con subrayado
  rojo y el texto va en tinta; en botones rojos el texto va en negrita de **19 px o más** (cuenta como texto grande).
- **Numeración:** "Vol. 8 · No. 2" es fijo (marca); la edición es la del día (`numeroEdicion`, `lib/edicion.ts`); el número de
  página, de `src/data/paginas.ts` (no escribirlo a mano). Los pasatiempos tienen su propia numeración de ediciones.
- **Productos:** precio en 0 se muestra como "Próximo número"; `precioDePrueba: true` marca un precio inventado
  (se lee "Precio de prueba" en el aviso y el índice, y "⚠ PRECIO DE PRUEBA" en Telegram y WhatsApp): antes de lanzar,
  precios reales y todos en `false` (la misma bandera marca como de prueba los `detalles` de la Fe de erratas); la ruta del aviso sale de `rutaAviso()` y los estados
  de `ESTADOS` (`products.ts`). Las medidas son **de ejemplo** mientras `MEDIDAS_DE_EJEMPLO` sea `true` (lo avisa la tabla).
- **Imágenes:** WebP a 3x del tamaño en pantalla (con pérdida para bloques de color plano); ilustraciones en SVG.
  Recortes del índice: `recorte` en `products.ts` apunta a `public/recortes/<slug>.webp`, un cuadrado de 216 px con
  un recorte de la **estampa** (no la remera entera); sin recorte, el índice muestra la trama de grabado.
  Fotos de producto: para sumar una, alcanza con dejar el archivo en `src/assets/productos/<slug>/` (y su texto en
  `fotos`); al menos 1500 px de ancho (se ven a ~500 px en la compu) y una foto por archivo. Sin `cwebp` ni Pillow:
  se convierten con el canvas de Edge headless. Mientras sean bocetos, `fotoBoceto: true` (sello "Prueba de imprenta").
- **Regla de contenido** (noticias, juegos, pasatiempos, avisos): textos e ilustraciones **propios**, nunca fotogramas
  ni afiches. Evita problemas de copyright y promociona las remeras.
  - **Excepción:** el Cine Plainview muestra los pósters oficiales de TMDB; el resto del sitio sigue sin fotogramas ni
    caras de actores. La atribución de TMDB (logo aprobado `public/logo/tmdb.svg` y la leyenda de sus condiciones, con
    link a themoviedb.org) va en el pie de todas las páginas, junto a "Botón de arrepentimiento": no sacarla.
  - **Alusiones sí:** se puede aludir a escenas y frases célebres (el ojo del tigre, el batido) con palabras propias.
  - **Diálogo textual nunca:** ninguna línea de una película copiada tal cual, ni entre comillas ni sin ellas.
  - **Spoilers solo como guiño velado:** se insinúan ("lluvias inusuales"), nunca se escriben como respuesta,
    palabra del crucigrama ni dato explícito.
- Las **noticias** de la portada (diario "THE PLAINVIEW") viven en `web/src/data/noticias.ts` (propias) y en las tandas
  del banco (`web/src/data/banco/`), y cuentan la premisa de la película como si pasara hoy, con la regla de arriba.
  Tono irónico de diario de época. Cada noticia y cada aviso llevan `pelicula` (id en minúsculas con guiones).
  - **Edición del día:** la portada cambia a la medianoche de Córdoba (N° 1 = 16/10/2026). Cada edición: 1 principal,
    3 o 4 secundarias, 1 aviso ilustrado y 2 de línea, sin repetir película y con al menos una película con remera.
    Una noticia no vuelve antes de 7 ediciones si el banco alcanza (las principales sí; las secundarias, con 24,
    vuelven cada 6 a 9, casi siempre 7: hacen falta unas 30). Si se toca la elección, correr `npm test`.
    **Sumar una tanda reacomoda las ediciones** (también las de días pasados): la edición es la misma para todos el
    mismo día, pero puede cambiar cuando se publica un banco nuevo.
  - **Largo:** la principal lleva titular, bajada de **una línea** (hasta 55 caracteres) y epígrafe (sin cuerpo); las
    secundarias, sección, titular y **2 o 3 oraciones**. Las pruebas lo chequean en todo el banco. Las noticias mandan: tienen que pesar más que los avisos.
- **Ambientaciones** (`docs/AMBIENTACIONES.md`, `src/components/ambientacion/`): cada aviso comercial puede llevar
  `ambientacion` (`'ranas' | 'cafe' | 'pecados'`), un detalle de su película que vive en la página. Reglas:
  - **Lo que se queda nunca tapa texto, precio ni botones:** va en los bordes (cortado por el borde de la hoja) o encima
    del grabado, nunca de una palabra. **Lo que pasa una sola vez y se va** (las ranas de Magnolia) puede cruzar por
    encima de todo. Siempre `aria-hidden` y `pointer-events: none` (componente `Capa`); lo que ya pasó se saca del DOM.
  - **Recorte con `overflow: clip` en la capa**, nunca `overflow: hidden` en la página: rompe el `sticky` del botón.
  - **Poco es más:** de 3 a 7 elementos, menos y más chicos en mobile. A 375 px el margen de la hoja mide 12 px.
  - **Movimiento:** suave y lento, **solo `transform` y `opacity`**, y solo dentro de `prefers-reduced-motion:
    no-preference` (`index.css`). Con movimiento reducido no hay animación: lo que solo existe en movimiento
    (ranas, pocillo) no aparece (`movimiento.ts` + opacidad 0 en el CSS) y lo que se queda (mancha, pecados) se ve quieto.
  - Se prueba con el script de superposición (cajas de cada trazo contra las de cada palabra y botón, y la columna
    entera para lo que cae por el margen), con y sin `--force-prefers-reduced-motion`.
- **Spoilers de la ficha de Pecados capitales (Se7en, Art. N° 003):** la remera es sobre el final, pero los textos solo
  lo insinúan. Nada de "caja", "cabeza" ni "desierto" escritos en la ficha (titular, bajada, aviso, epígrafe, Fe de
  erratas, avisos chicos ni alt). Los siete pecados van en el orden de la película, con VI y VII casi borrados.
- Los **avisos** chicos (`web/src/data/anuncios.ts`, tipos "mini" y "linea") van sueltos entre las noticias y en otras
  páginas, nunca en una página propia. Misma regla de contenido; los teléfonos terminan en el año de la película.
- El número de WhatsApp va en `web/.env` como `VITE_WHATSAPP_NUMBER` (ver `.env.example`). Nunca commitear `.env`.
- **Textos legales** (Atención al lector: envíos, cambios, arrepentimiento) son **borrador** mientras `BORRADOR_LEGAL`
  sea `true` (lo avisa cada sección). Antes de lanzar, que los revise alguien que sepa y pasar la bandera a `false`.
  El link "Botón de arrepentimiento" tiene que estar a la vista en la portada (Res. 424/2020): va en el pie de todas
  las páginas; no sacarlo.
- Antes de dar algo por terminado: `npm run build` y `npm run lint` sin errores (y `validar` si se tocaron pasatiempos).

## Cómo verificamos
- No hay extensión de Chrome conectada: se usa **Edge headless** de Windows
  (`/mnt/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`) contra `npm run dev`.
- Edge no deja la ventana por debajo de ~500 px: para probar a **375 px** se carga la página dentro de un
  **iframe de 375 px** (una página temporal `web/public/__*.html`, que se borra al terminar) y se mide con JS:
  `scrollWidth ≤ 375`, elementos tocables ≥ 44 px, posición de la primera pantalla, etc. Capturas con `--screenshot`.
- Con `--virtual-time-budget` las View Transitions no llegan a dibujarse: esas partes se prueban sin la API.
  Las Web Animations (`element.animate`, la entrada) tampoco avanzan solas: la página de prueba lleva el reloj a mano
  (`pause()` + `currentTime`, y `finish()` al llegar al final, así sigue la secuencia).
- **Contra `npm run pages`** (wrangler, para probar `/api`), el sitio sale con la CSP de `_headers`: la página de prueba
  va en `web/dist/` (no en `public/`) con el JS en un archivo aparte y el iframe con `width`/`height` como atributos
  (la CSP bloquea scripts en línea y el atributo `style`), y a la copia `dist/_headers` se le saca `frame-ancestors`
  y `X-Frame-Options` (el próximo build la regenera). Para que WhatsApp no cargue: `--host-resolver-rules="MAP wa.me 127.0.0.1:9"`.
  Cada pedido válido le llega al dueño por Telegram: simular la respuesta cuando no haga falta el servidor real.
- **Turnstile en headless:** el desafío real no se resuelve (iframe de otro sitio dentro de un shadow DOM): la lógica
  se prueba con un `window.turnstile` falso puesto antes de abrir la boleta (se entra por un aviso y se navega con el
  router, con `document.startViewTransition = undefined`). El widget real lo prueba el dueño en el navegador. La página
  de prueba también recibe la CSP: para usar un iframe propio, sumar `'self'` al `frame-src` de la copia `dist/_headers`.
- **El visor 3D** no se prueba bien con `--dump-dom` (el reloj virtual no espera al decodificador). Se usa
  `puppeteer-core` instalado en una carpeta temporal (fuera del proyecto) con el `node.exe` de Windows, que maneja el
  Edge de verdad **con GPU** (cuadros por segundo, CPU más lenta con `Emulation.setCPUThrottlingRate`), o con el Chrome
  headless de Linux (WebGL por software: sirve para capturas y CSP, no para medir fluidez). Para comparar con Blender:
  `toDataURL()` del visor y la misma cámara (`getCameraOrbit`, `getCameraTarget`, `getFieldOfView`) en el `.blend`.
- **wrangler** no relee `_headers` después de un `npm run build`: reiniciarlo. Para matarlo, `pkill -f` con un patrón que
  no aparezca en el propio comando (`"[p]ages dev dist"`), si no, el shell se mata a sí mismo.
- Lo que el headless no puede probar (teclado del celular, gestos reales, menú de compartir, animaciones)
  lo prueba el dueño en su teléfono; queda anotado como pendiente en la Bitácora.

## Seguridad
- **Secretos:** nunca en el repo ni en variables `VITE_`. Vite copia todo lo que empieza con `VITE_` dentro del JS
  que baja el navegador: cualquiera lo puede leer. `VITE_WHATSAPP_NUMBER` está bien porque es un número de contacto
  público; una clave de API, un token o una contraseña, jamás. Si algún día hace falta un secreto, va en el backend
  (Etapa 5) o en las variables de Cloudflare que no empiezan con `VITE_`.
- **Noindex mientras está en prueba:** `X-Robots-Tag: noindex, nofollow` en `public/_headers`; `public/robots.txt` no
  bloquea nada (si bloqueara, el buscador no vería el noindex). Se saca en la S12 junto con `IS_PREVIEW`.
- **`.env` nunca se commitea** (está en `.gitignore`). Revisado el 2026-10-17: no aparece en ningún commit.
- **Sin HTML ni código armado con texto:** prohibido `dangerouslySetInnerHTML`, `eval`, `new Function`, `innerHTML`
  y `document.write`. Todo texto (incluida la URL en la Fe de erratas) se muestra con JSX, que lo escapa.
- **El middleware conserva las cabeceras:** las páginas pasan por `functions/_middleware.ts` y la respuesta transformada
  mantiene la CSP, el noindex y demás de `_headers` (verificado con wrangler). Si se toca el middleware, revisarlas.
- **Cabeceras de seguridad** en `web/public/_headers` (Cloudflare Pages): CSP, `nosniff`, `Referrer-Policy`,
  `Permissions-Policy` y `frame-ancestors 'none'`. La CSP permite solo lo que usamos (nuestro JS, CSS y tipografías,
  imágenes propias y `data:`, los pósters de `image.tmdb.org` (el Cine Plainview), y Cloudflare Web Analytics: su script `static.cloudflareinsights.com`, que Cloudflare
  le suma a cada página, y `cloudflareinsights.com` en `connect-src`, adonde manda las visitas). **Si se suma algo externo** (analytics, otra fuente, un script), hay que agregarlo
  a la CSP o el navegador lo bloquea. Nada de scripts ni estilos en línea en `index.html`.
  **Las tipografías son nuestras** (`public/fonts/`, subconjunto latino, licencia OFL en `LICENCIAS.txt`; `@font-face`
  al principio de `src/index.css`): Google Fonts da otros archivos según el navegador y lo que anunciaba `index.html` se
  bajaba dos veces en la compu. `index.html` anuncia (`preload`) las 5 de la primera pantalla: sin eso, el texto se
  rearma al llegar las fuentes (CLS 0,23 en la portada). La versión va en el nombre (`anton-v27-400.woff2`): si cambia
  un archivo, cambia el nombre (`fuentes.test.ts` controla que coincidan los tres lugares).
  Las dos del cartel del cine (`…-cartel.woff2`, 3 KB entre las dos) traen **solo las letras de sus textos**: si cambia un
  texto, bajarlas de nuevo con esas letras, con otro nombre, y actualizar su `unicode-range` (la prueba falla si falta una).
  **Caché** (`_headers`): `/assets/*` y `/fonts/*` un año e `immutable` (llevan hash o versión en el nombre); `/3d/*` y
  `/portada/*` un día con `stale-while-revalidate` de una semana (no llevan hash: si se rehace un modelo, alguien puede
  ver el viejo hasta un día); las páginas, sin caché (`max-age=0`, lo pone Cloudflare).
  Para el visor 3D, y probado de a uno (sin cualquiera de ellos se rompe): `'wasm-unsafe-eval'` en `script-src`
  (compilar el WebAssembly de Draco; no habilita `eval`), `worker-src 'self' blob:` (Draco corre en un worker armado
  con un blob), `blob:` en `connect-src` (three lee la textura del .glb con fetch) y el **hash** del único `<style>` en
  línea permitido, el de adentro de `<model-viewer>` (`csp.test.ts` falla si una versión nueva lo cambia).
- **Dependencias:** `npm audit` sin vulnerabilidades antes de lanzar; Dependabot (`.github/dependabot.yml`) abre PRs
  semanales para `web/`, y en GitHub están activadas las alertas y las actualizaciones de seguridad.
  **`@types/node` sigue a `web/.nvmrc`** (hoy Node 22 → `@types/node` `^22`): Dependabot no ofrece sus saltos mayores
  (`ignore` en `dependabot.yml`); se suben a mano y junto con `.nvmrc`. **`three` sigue a `@google/model-viewer`**
  (su peerDependency, hoy 0.183.x): Dependabot solo ofrece arreglos de three; los dos se suben juntos a mano (y se
  copia de nuevo el decodificador Draco a `public/3d/draco/`). Los PR viejos de Dependabot se ponen al día
  con un comentario `@dependabot rebase` antes de mergear. Antes de mergear uno: que el build de Cloudflare pase y probar el sitio.
  Dependabot también actualiza las actions del CI (ecosistema `github-actions`).
- **CI** (`.github/workflows/ci.yml`): `npm ci`, lint, pruebas y build en cada push a `main` y en cada PR (los de
  Dependabot incluidos), con el Node de `web/.nvmrc` y sin secretos. Un PR en rojo no se mergea.
- **Barreras para Claude Code** (`.claude/settings.json`, va en git): reglas `deny` que no dejan leer ni editar `.env` ni
  `.dev.vars` (las claves de prueba las cambia el dueño a mano; `.env.example` sí se edita), y un hook PreToolUse
  (`.claude/hooks/revisar-codigo.py`) que frena las ediciones con las APIs prohibidas de arriba en `web/src/` y
  `web/functions/`, y los scripts en línea (`<script>` sin `src`, atributos `on…`, `javascript:`) en `web/index.html`.
  No cubren lo que se escribe por Bash ni lo que no edita Claude: para eso, el CI y la revisión. Los permisos personales
  (`settings.local.json`, fuera de git) no incluyen `git commit`, `git push`, `npx wrangler` ni código libre (`python3 -c`).
- **Pedidos verificados en el servidor** (Etapa 2, `POST /api/pedido` en Cloudflare Pages Functions):
  - El servidor **nunca confía en precios ni totales del cliente**: recibe solo slug, talle, color y cantidad, valida
    estrictamente contra `products.ts` (claves conocidas, valores permitidos, largos y cantidades máximas) y calcula el total.
  - Credenciales (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TURNSTILE_SECRET_KEY`, `TMDB_TOKEN`) solo como variables/secretos de
    Cloudflare, **sin `VITE_`**. Nunca en el repo, en `.env` del front ni en respuestas del endpoint.
  - **Datos de entrega** (nombre, zona, envío/retiro): se validan en `validarDatos` (`src/lib/pedido.ts`, la comparten
    boleta y servidor): de 2 a 60 caracteres y sin caracteres de control ni de formato invisibles (`\p{Cc}\p{Cf}`:
    saltos de línea, marcas de dirección del texto), para que nadie disfrace el mensaje de Telegram o de WhatsApp.
  - **Turnstile** protege el envío: el widget (script cargado solo en la boleta, nunca en `index.html`) da un token que
    la función verifica con `siteverify` antes de avisar por Telegram. Cada token sirve una vez: la boleta reinicia el
    widget después de cada envío. Sin `TURNSTILE_SECRET_KEY` la función rechaza todo (503). Token rechazado: 403 con
    `codigo: 'turnstile'`. La CSP de `_headers` permite `https://challenges.cloudflare.com` en `script-src` y `frame-src`.
    La clave pública va en `VITE_TURNSTILE_SITE_KEY` (pública por diseño). En local, claves de prueba de Cloudflare:
    pública `1x00000000000000000000AA` y secreta `1x0000000000000000000000000000000AA` (siempre pasan; las `2x…`
    siempre fallan). WhatsApp se abre recién con la respuesta del servidor (N° de boleta).
  - **TMDB** (el Cine Plainview): el token de lectura es el secreto `TMDB_TOKEN` de Cloudflare (Production y Preview) y
    `web/.dev.vars` en local. Solo viaja en el encabezado del pedido a TMDB desde el middleware: nunca al navegador, al
    KV, a un log ni a un mensaje de error (`cine.test.ts` lo controla). Al sitio le llega solo id, título y póster,
    validados. La **licencia comercial de TMDB** está pedida y pendiente: si TMDB lo pide, `CINE_ACTIVO` en `false` (y
    volver a desplegar) apaga la franja; la atribución del pie se queda mientras se usen sus datos.
  - **Cupón:** el servidor lo compara con el de la edición vigente y lo informa en Telegram (✔ / ✗); no rechaza el pedido.
- **Cupones y soluciones** de los pasatiempos viajan en el JS (ofuscados, no secretos): por eso son de bajo valor
  y se validan a mano por WhatsApp (ver docs/PASATIEMPOS.md).
