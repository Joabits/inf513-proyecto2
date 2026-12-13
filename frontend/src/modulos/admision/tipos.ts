/* Iguales a lo que devuelve GET /api/admision (app/Modulos/Admision). Todas las listas llegan en su orden. */

/** Lo que es de la página, una sola vez para todas las convocatorias */
export interface ContenidoAdmision {
  presentacion: string | null
  /** Aviso que va debajo de los requisitos */
  nota: string | null
}

/** Cada convocatoria fija: el Curso Preuniversitario y la Prueba de Suficiencia Académica */
export type ModalidadConvocatoria = 'cup' | 'psa'

export interface MateriaExamen {
  id: number
  nombre: string
}

export interface AficheAdmision {
  id: number
  url: string
  /** Texto alternativo de la imagen */
  descripcion: string
}

export interface Convocatoria {
  id: number
  modalidad: ModalidadConvocatoria
  /** Por ejemplo «Curso Preuniversitario (CUP) I-2027» */
  nombre: string | null
  /** AAAA-MM-DD */
  inscripcion_desde: string | null
  /** AAAA-MM-DD */
  inscripcion_hasta: string | null
  /** Texto libre: «700 Bs» */
  costo: string | null
  lugar_pago: string | null
  /** Teléfono o WhatsApp de informes: «73378271» */
  informes: string | null
  enlace_convocatoria: string | null
  /** Si se ve en /admision. La página pública solo recibe las publicadas. */
  publicada: boolean
  /** Si se anuncia en la página de inicio (publicada, y solo mientras está abierta o por abrirse) */
  en_portada: boolean
  materias: MateriaExamen[]
  afiches: AficheAdmision[]
}

export interface PasoInscripcion {
  id: number
  titulo: string
  descripcion: string | null
  enlace: string | null
}

export interface RequisitoAdmision {
  id: number
  nombre: string
}

export interface ModalidadIngreso {
  id: number
  nombre: string
  descripcion: string
}

export interface InformacionAdmision {
  contenido: ContenidoAdmision | null
  /** La pública trae solo las publicadas; el panel, siempre las dos. En orden: cup, psa. */
  convocatorias: Convocatoria[]
  pasos: PasoInscripcion[]
  requisitos: RequisitoAdmision[]
  modalidades: ModalidadIngreso[]
}
