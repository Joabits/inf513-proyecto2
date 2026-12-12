export type Modo = 'claro' | 'oscuro'

/** Horario en que el portal pasa solo a modo noche (hora local del visitante), mientras no elija uno con el botón. */
export const HORA_INICIO_NOCHE = 19
export const HORA_FIN_NOCHE = 7

/** Día o noche según la hora del equipo. */
export function modoSegunHora(fecha = new Date()): Modo {
  const hora = fecha.getHours()
  return hora >= HORA_INICIO_NOCHE || hora < HORA_FIN_NOCHE ? 'oscuro' : 'claro'
}
