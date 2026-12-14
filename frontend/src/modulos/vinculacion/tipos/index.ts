export interface Vinculacion {
  id: number
  titulo: string
  descripcion: string
  enlace: string | null
  imagen: string | null
  /** Solo en el panel: la API pública no lo envía */
  publicado?: boolean
  /** Solo en el panel: es la cuenta que la cargó, no se muestra al público */
  autor?: string | null
  creado_en: string | null
}

/** Texto de introducción de la página (ContenidoController::mostrar) */
export interface ContenidoVinculacion {
  presentacion: string | null
}

// ---------- Pasantías y prácticas empresariales (PracticasController::mostrar) ----------

export interface ContenidoPracticas {
  presentacion: string
  proceso: string | null
  /** Foto del encabezado que subió la Carrera, o null: se muestra la predeterminada */
  foto: string | null
  /** Qué se ve en esa foto (texto alternativo) */
  foto_descripcion: string | null
  /** Categoría de Documentos donde están las cartas modelo */
  categoria_documentos: { id: number; nombre: string } | null
}

export interface ModalidadPractica {
  id: number
  nombre: string
  descripcion: string
}

export interface RequisitoPractica {
  id: number
  nombre: string
}

export interface DocumentoPracticas {
  id: number
  titulo: string
  descripcion: string | null
  /** pdf, docx, xlsx */
  tipo: string
  /** En bytes */
  tamano: number
}

export interface InformacionPracticas {
  contenido: ContenidoPracticas | null
  modalidades: ModalidadPractica[]
  requisitos: RequisitoPractica[]
  documentos: DocumentoPracticas[]
}

export interface CategoriaDocumentos {
  id: number
  nombre: string
}
