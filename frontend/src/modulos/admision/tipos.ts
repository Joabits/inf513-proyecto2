/* Iguales a lo que devuelve GET /api/admision (app/Modulos/Admision). Todas las listas llegan en su orden. */

export interface ContenidoAdmision {
  presentacion: string | null
  /** Nombre de la convocatoria vigente, por ejemplo «Curso Preuniversitario (CUP) I-2027» */
  convocatoria: string | null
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
  /** Aviso que va debajo de los requisitos */
  nota: string | null
}

export interface MateriaExamen {
  id: number
  nombre: string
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

export interface AficheAdmision {
  id: number
  url: string
  /** Texto alternativo de la imagen */
  descripcion: string
}

export interface InformacionAdmision {
  contenido: ContenidoAdmision | null
  materias: MateriaExamen[]
  pasos: PasoInscripcion[]
  requisitos: RequisitoAdmision[]
  modalidades: ModalidadIngreso[]
  afiches: AficheAdmision[]
}
