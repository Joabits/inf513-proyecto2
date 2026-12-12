/** Igual que InnovaController::mostrar() */
export interface ContenidoInnova {
  presentacion: string
  mision: string | null
  vision: string | null
  correo: string | null
  ubicacion: string | null
  /** Solo números, con el código de país: 59175518122 */
  whatsapp: string | null
  facebook: string | null
  instagram: string | null
  tiktok: string | null
  recibe_solicitudes: boolean
  /** Texto para las empresas, antes de las etapas para contratar */
  contratacion: string | null
  /** Texto para los estudiantes, antes de las áreas a las que pueden postularse */
  postulacion: string | null
  /** Presentación de la sección de proyectos con empresas e interacción social */
  interaccion_social: string | null
}

export interface ServicioInnova {
  id: number
  nombre: string
  descripcion: string
}

/** Una etapa para contratar a INNOVA o un área para postularse: solo tienen nombre. */
export interface ElementoInnova {
  id: number
  nombre: string
}

/** Igual que ProyectoInnova::ESTADOS */
export const ESTADOS_PROYECTO = {
  en_curso: 'En curso',
  culminado: 'Culminado',
} as const

export type EstadoProyecto = keyof typeof ESTADOS_PROYECTO

export interface ProyectoInnova {
  id: number
  titulo: string
  organizacion: string | null
  descripcion: string | null
  estado: EstadoProyecto
  /** Año en que se hizo o empezó */
  gestion: number | null
}

export interface InformacionInnova {
  contenido: ContenidoInnova | null
  servicios: ServicioInnova[]
  etapas: ElementoInnova[]
  areas: ElementoInnova[]
  proyectos: ProyectoInnova[]
}

/** Igual que SolicitudInnova::ESTADOS */
export const ESTADOS = {
  pendiente: 'Pendiente',
  en_revision: 'En revisión',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada',
  finalizada: 'Finalizada',
} as const

export type EstadoSolicitud = keyof typeof ESTADOS

/** Igual que SolicitudInnovaResource.php */
export interface SolicitudInnova {
  id: number
  nombre: string
  organizacion: string | null
  correo: string
  telefono: string | null
  /** null: «otro / no estoy seguro» */
  servicio: string | null
  descripcion: string
  estado: EstadoSolicitud
  respuesta: string | null
  atendida_por: string | null
  atendida_en: string | null
  recibida: string
}
