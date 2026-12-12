/** Igual que MallaService::malla() y MallaService::publica() */
export interface MateriaMalla {
  sigla: string
  nombre: string
  horas_teoricas: number | null
  horas_practicas: number | null
  creditos: number | null
  /** Opción de graduación del último semestre: el estudiante elige una sola */
  optativa: boolean
  /** Siglas de las materias que hay que aprobar antes */
  prerrequisitos: string[]
  /** Siglas de las materias que esta habilita */
  habilita: string[]
}

export interface SemestreMalla {
  numero: number
  materias: MateriaMalla[]
  totales: { horas_teoricas: number; horas_practicas: number; creditos: number }
}

/** borrador: solo en el panel · vigente: el que se muestra primero (uno solo) · anterior: sigue publicado */
export type EstadoPlan = 'borrador' | 'vigente' | 'anterior'

export interface PlanEstudios {
  codigo: string
  estado: EstadoPlan
  /** A quién se aplica el plan */
  descripcion: string | null
  nivel: string
  sistema: string
  semestres: number
  /** Una titulación intermedia por línea */
  titulaciones: string | null
  nota_graduacion: string | null
  total_materias: number
  total_creditos: number
}

export interface PlanPublicado {
  codigo: string
  estado: EstadoPlan
  descripcion: string | null
}

export interface Malla {
  plan: PlanEstudios | null
  semestres: SemestreMalla[]
  /** Planes publicados: el vigente primero */
  planes: PlanPublicado[]
}

/* ---------- Panel (GestionMallaController) ---------- */

export interface PlanResumen {
  id: number
  codigo: string
  estado: EstadoPlan
  descripcion: string | null
  semestres: number
  total_materias: number
  actualizado: string | null
}

export interface MateriaPlan {
  id: number
  sigla: string
  nombre: string
  semestre: number
  horas_teoricas: number | null
  horas_practicas: number | null
  creditos: number | null
  optativa: boolean
  orden: number
  /** Ids de las materias que hay que aprobar antes */
  prerrequisitos: number[]
}

export interface PlanDetalle extends PlanEstudios {
  id: number
  materias: MateriaPlan[]
}
