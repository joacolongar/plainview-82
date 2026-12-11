# Cine Plainview — la cartelera de la portada

Referencia visual: `cine-plainview-maqueta.html` y `capturas/`. El recuadro azul marca lo nuevo.
Los pósters de la maqueta son espacios reservados: en el sitio van los pósters oficiales de TMDB.
**El resto de la portada no cambia.**

## Dónde va
En la portada, **entre la barra de navegación (y el "Pág. 2 · Catálogo") y la remera de tapa**.
Ocupa el ancho del diario, de borde a borde del contenido (entre las reglas), sin salirse de la hoja.
Fondo: el papel del diario, sin franja de color.

## La marquesina
- Tablero oscuro con **foquitos alrededor** que se prenden en cadena, a todo el ancho del diario.
- Adentro, el cartel blanco iluminado con letras de cartel de cine (Bebas Neue o similar), cada letra
  apenas torcida, como colgadas a mano.
- Dos renglones: **CINE PLAINVIEW** (rojo) y **TENDENCIAS DE LA SEMANA** (negro, más chico).
- Compacta: en 375 px, la marquesina más los afiches tienen que dejar ver el titular de tapa en la
  primera pantalla.

## Los afiches
- Una fila que **solo se desliza hacia los costados** (scroll-snap), como el tendedero. Sin flechas,
  sin "ver más", sin link a otra página.
- **Solo el póster**, sin textos debajo: ni título, ni fecha, ni etiquetas. El póster ya dice todo.
- Cada póster en un **marco dorado con foquitos alrededor** que se prenden en cadena.
- Tamaño: en celular entran unos 2,5 afiches (que se note que hay más); en escritorio, unos 6,5.
- Al tocar un afiche, abre **la página de esa película en TMDB en una pestaña nueva**
  (`rel="noopener noreferrer"`).
- Cada afiche lleva el título como texto accesible (alt del póster / aria-label), invisible.
- La fila lleva `data-no-swipe`, así deslizar no pasa de página.
- Con `prefers-reduced-motion`, los focos quedan prendidos y quietos.

## Los datos
- **Tendencias de la semana** de TMDB, **filtradas a películas estrenadas o por estrenarse en
  Argentina** (región AR, idioma es-AR). Entre 8 y 12 afiches.
- Excepción a la regla de contenido (anotarla en CLAUDE.md): "El Cine Plainview muestra los pósters
  oficiales de TMDB; el resto del sitio sigue sin fotogramas ni caras de actores".
- El token de TMDB vive solo en el servidor (secreto `TMDB_TOKEN`): una Pages Function consulta TMDB,
  guarda la respuesta en caché y le entrega al sitio solo lo necesario (id, título, póster).
- Pósters en tamaño chico de TMDB (por ejemplo w185 o w342 según la densidad), con `loading="lazy"`
  salvo los primeros y medidas fijas para que no salte la página.
- Si TMDB falla o tarda: la franja no aparece y la portada se ve igual. Nunca un hueco ni un error.

## Atribución de TMDB
En el **pie de página del diario, junto a "Botón de arrepentimiento"**: el logo chico de TMDB y la
leyenda que exigen sus condiciones ("Este sitio usa la API de TMDB, pero no está avalado ni certificado
por TMDB"), con link a themoviedb.org.
