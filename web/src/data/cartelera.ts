// Las películas del Cine Plainview que se eligen a mano, por su id de TMDB: el número de la dirección de su página
// (themoviedb.org/movie/1003596-avengers-doomsday → 1003596). Se aplican al publicar el cambio: las ocultas salen
// enseguida y las destacadas aparecen después de la primera visita (lib/cine-tmdb.ts)

/** Van siempre primero, en este orden, aunque no sean tendencia ni tengan fecha de estreno en Argentina */
export const DESTACADAS: number[] = [
  1003596, // Vengadores: Doomsday
]

/** No aparecen nunca (si una está en las dos listas, gana esta) */
export const OCULTAS: number[] = []
