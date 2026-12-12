export type Modo = 'claro' | 'oscuro'

/** Color de fondo del modo noche que elige el visitante en «Apariencia». */
export type PaletaNoche = 'azul' | 'negro' | 'grafito' | 'azulnoche' | 'tenue'

/**
 * Las paletas de noche, en el orden del menú. fondo y tarjeta solo dibujan la muestra: los colores que usa el portal
 * están en index.css (:root[data-paleta="…"]). Si cambian allá, cambian aquí.
 */
export const PALETAS_NOCHE: { id: PaletaNoche; nombre: string; fondo: string; tarjeta: string }[] = [
  { id: 'azul', nombre: 'Azul FCEE', fondo: '#0f1e45', tarjeta: '#21366e' },
  { id: 'negro', nombre: 'Negro FCEE', fondo: '#0a0a0a', tarjeta: '#0f1e45' },
  { id: 'grafito', nombre: 'Grafito', fondo: '#111317', tarjeta: '#2c313a' },
  { id: 'azulnoche', nombre: 'Azul noche', fondo: '#0b111e', tarjeta: '#26324b' },
  { id: 'tenue', nombre: 'Gris tenue', fondo: '#1c1f25', tarjeta: '#3a404a' },
]

export const esPaletaNoche = (valor: unknown): valor is PaletaNoche => PALETAS_NOCHE.some((p) => p.id === valor)

/** Horario en que el portal pasa solo a modo noche (hora local del visitante), mientras no elija uno con el botón. */
export const HORA_INICIO_NOCHE = 19
export const HORA_FIN_NOCHE = 7

/** Día o noche según la hora del equipo. */
export function modoSegunHora(fecha = new Date()): Modo {
  const hora = fecha.getHours()
  return hora >= HORA_INICIO_NOCHE || hora < HORA_FIN_NOCHE ? 'oscuro' : 'claro'
}
