export interface Graduado {
  id: number
  nombre_completo: string
  ci: string
  correo: string | null
  telefono: string | null
  gestion_ingreso: string
  gestion_egreso: string
  modalidad: string
  titulo_tema: string | null
  /** Dirección de la foto que subió el propio graduado para el directorio, o null */
  foto: string | null
  user_id: number
  /** CU-10: la cuenta propia del graduado, si tiene */
  cuenta?: { correo: string; activa: boolean } | null
  /** Solicitó su cuenta desde el portal y falta aprobarla */
  cuenta_pendiente?: boolean
  /** Programa ALUMNI: lo ve el propio graduado y el personal; el directorio público no */
  seguimiento?: SeguimientoGraduado
  autor?: {
    id: number
    name: string
    email: string
  } | null
  creado?: string
  actualizado?: string
  created_at?: string
  updated_at?: string
}

/** Lo que publica el Directorio de Graduados (/alumni): sin carnet, correo ni teléfono. */
export type GraduadoPublico = Pick<
  Graduado,
  'id' | 'nombre_completo' | 'gestion_ingreso' | 'gestion_egreso' | 'modalidad' | 'titulo_tema' | 'foto'
>

export type GraduadoFormEntrada = {
  nombre_completo: string
  ci: string
  correo?: string | null
  telefono?: string | null
  gestion_ingreso: string
  gestion_egreso: string
  modalidad: string
  titulo_tema?: string | null
}

/** Respuestas del graduado al seguimiento a titulados (Programa ALUMNI CAE). */
export interface SeguimientoGraduado {
  participa: boolean
  situacion_laboral: string | null
  empresa: string | null
  cargo: string | null
  sector: string | null
  area_desempeno: string | null
  ciudad: string | null
  formacion_continua: string | null
  temas_actualizacion: string[]
  interes_asociacion: boolean
  /** Cuándo respondió por última vez (participe o no) */
  actualizado: string | null
  /** Nunca respondió, o respondió hace más de un año */
  pendiente: boolean
}

export interface ContenidoProgramaAlumni {
  presentacion: string
  linea_seguimiento: string
  linea_asociacion: string
}

export interface ServicioAlumni {
  id: number
  titulo: string
  descripcion: string
  /** Una página del portal («/eventos») o una dirección completa («https://...») */
  enlace: string | null
}

export interface ProgramaAlumni {
  contenido: ContenidoProgramaAlumni | null
  servicios: ServicioAlumni[]
}

export interface FilaIndicador {
  nombre: string
  total: number
}

/** Totales del seguimiento a titulados: nunca datos de una persona. */
export interface IndicadoresSeguimiento {
  graduados: number
  con_cuenta: number
  participan: number
  al_dia: number
  trabajan: number
  interes_asociacion: number
  situacion: FilaIndicador[]
  sector: FilaIndicador[]
  area: FilaIndicador[]
  temas: FilaIndicador[]
}
