# Plainview Theatre — rediseño años 60

Reemplaza **solo el aspecto** del Cine Plainview de `CINE.md`. Los datos (Function, KV, filtro por
Argentina, `CINE_ACTIVO`), la ubicación en la portada, el deslizamiento y la atribución no cambian.
Referencia: `maqueta-anios-60.html` (botones abajo a la derecha: B/N, color apagado, original) y
las capturas. Motivo: la versión actual (rojo, dorado brillante, pósters a todo color) choca con
el diario serio y viejo de alrededor.

## Textos (en inglés, como las marquesinas de época)
- Letras sobre la marquesina: **PLAINVIEW THEATRE**
- Renglón chico del tablero: **CONTINUOUS SHOWS DAILY**
- Renglón grande del tablero: **THE TALK OF THE TOWN**
- `aria-label` de la sección, en español: "Plainview Theatre: las películas de las que todos hablan".

## La marquesina
- **Letras corpóreas** arriba, centradas: tipografía art déco **Limelight** (OFL; servirla desde
  `public/fonts/` como las demás), color marfil con contorno oscuro fino y volumen con sombras
  escalonadas grises, más una sombra suave. Debajo, un alero fino gris oscuro donde "se apoyan".
  Tamaño: ~25 px en 375 px (en una sola línea, sin cortar), ~52 px en escritorio.
- **Tablero de listones**: fondo marfil con líneas horizontales finas (los rieles de las letras),
  borde oscuro interior. Letras negras, finas y condensadas: **Oswald 500** (o Anton si se prefiere
  no sumar otra; la referencia es Oswald), en mayúsculas, con algunas letras apenas corridas o
  torcidas como colgadas a mano. Una sola línea por renglón, también en 375 px.
- **Pilastras acanaladas** a los dos costados (franjas verticales marfil, gris y oscuro).
- **Alero con focos tibios** debajo del tablero, a todo el ancho: fila de focos pequeños,
  cálidos y algo apagados, sobre una franja gris oscura. Titilan muy suave (solo `filter`/`opacity`);
  con `prefers-reduced-motion`, quietos.
- Paleta: marfil `#f1ead8`, negro, acero `#3a3733`, bronce apagado `#a98a4e`. **Sin rojo ni dorado
  brillante.**

## Los afiches
- **Pósters en blanco y negro con trama de imprenta**, como fotos impresas en un diario:
  `filter: grayscale(1) sepia(.22) contrast(1.12) brightness(1.03)` y una capa de puntitos
  (trama de 3 px, `mix-blend-mode: multiply`, opacidad ~0,2). Un reflejo de vidrio muy suave.
- **Vitrina** en lugar del marco dorado con focos: marco negro laqueado de ~7 px con un filete
  de bronce fino por dentro y sombra corta.
- Sin textos debajo, igual que hoy. Mismo tamaño y misma cantidad visible (2,6 en celular,
  6,5 en escritorio).

## Lo que no cambia
Datos, caché, filtro, interruptor, ubicación, scroll-snap, `data-no-swipe`, link a TMDB al tocar,
texto accesible por afiche y la atribución en el pie.
