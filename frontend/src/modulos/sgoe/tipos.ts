/* Iguales a lo que devuelve SgoeController::mostrar (app/Modulos/Sgoe). */

export interface ContenidoSgoe {
  presentacion: string
  politica: string
  acreditacion: string | null
  estructura_documental: string | null
  /** Foto del encabezado que subió la Carrera, o null: se muestra la predeterminada */
  foto: string | null
  /** Qué se ve en esa foto (texto alternativo) */
  foto_descripcion: string | null
  categoria_documentos: { id: number; nombre: string } | null
}

export interface CompromisoSgoe {
  id: number
  titulo: string
  descripcion: string
}

export type NivelProceso = 'estrategico' | 'misional' | 'soporte'

export interface ProcesoSgoe {
  id: number
  nombre: string
  /** Solo misionales: acompaña la trayectoria del estudiante sin ser un paso de ella. */
  paralelo: boolean
}

export interface DocumentoSgoe {
  id: number
  titulo: string
  descripcion: string | null
  tipo: string
  tamano: number
}

export interface InformacionSgoe {
  contenido: ContenidoSgoe | null
  compromisos: CompromisoSgoe[]
  procesos: Record<NivelProceso, ProcesoSgoe[]>
  documentos: DocumentoSgoe[]
}

export interface CategoriaDocumentos {
  id: number
  nombre: string
}
