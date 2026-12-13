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
  /** Dirección de la foto del directorio (la sube el propio graduado o la Carrera), o null */
  foto: string | null
  /** Quién lo registró. Mis datos no lo recibe; null si esa cuenta ya no existe */
  user_id?: number | null
  /**
   * CU-10: la cuenta con la que ingresa al portal, si tiene. Su correo puede ser distinto del de contacto.
   * «de_graduado» es false en un registro antiguo enlazado a una cuenta del personal: esa no se borra con el registro
   * ni recibe una contraseña nueva desde aquí (se gestiona en Usuarios)
   */
  cuenta?: { correo: string; activa: boolean; de_graduado: boolean } | null
  /** Solicitó su cuenta desde el portal y falta aprobarla. Una cuenta desactivada no es una solicitud */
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
}

/** Lo que publica el Directorio de Graduados (/alumni): sin carnet, correo ni teléfono. */
export type GraduadoPublico = Pick<
  Graduado,
  'id' | 'nombre_completo' | 'gestion_ingreso' | 'gestion_egreso' | 'modalidad' | 'titulo_tema' | 'foto'
>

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
