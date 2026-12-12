import type { NivelProceso } from './tipos'

/** Lo que dice cada franja del mapa de procesos de la Carrera, en el orden en que se muestran. */
export const NIVELES: Record<NivelProceso, { titulo: string; lema: string }> = {
  estrategico: { titulo: 'Procesos estratégicos', lema: 'Definen y mejoran la dirección' },
  misional: { titulo: 'Procesos misionales', lema: 'Enseñanza y aprendizaje' },
  soporte: { titulo: 'Procesos de soporte', lema: 'Recursos y servicios que sostienen la operación' },
}
