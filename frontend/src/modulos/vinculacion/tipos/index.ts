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

/** Una oferta de práctica abierta, como la ve el visitante (OfertaPracticaController::publica). */
export interface OfertaPractica {
  id: number
  empresa: string
  /** Puesto o área de la práctica */
  cargo: string
  descripcion: string
  /** Nombre de una de las modalidades de la página, o null: cualquiera */
  modalidad: string | null
  semestre_minimo: number | null
  /** Último día para postular, AAAA-MM-DD */
  cierre: string
  enlace: string | null
  /** Correo o teléfono para postular */
  contacto: string | null
  /** Dirección del logo de la empresa o de una foto del lugar, o null */
  imagen: string | null
}

/** En el panel, la oferta trae además su estado y quién la editó por última vez. */
export interface OfertaPracticaPanel extends OfertaPractica {
  publicada: boolean
  /** Ya pasó su cierre: no se ve en la página aunque esté publicada */
  vencida: boolean
  autor: string | null
  actualizado_en: string | null
}

export interface InformacionPracticas {
  contenido: ContenidoPracticas | null
  modalidades: ModalidadPractica[]
  requisitos: RequisitoPractica[]
  documentos: DocumentoPracticas[]
  /** Solo las publicadas que todavía no cerraron, la que cierra primero arriba */
  ofertas: OfertaPractica[]
}

export interface CategoriaDocumentos {
  id: number
  nombre: string
}
