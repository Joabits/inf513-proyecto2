import { cliente } from '@/compartido/api/cliente'
import type { DatosMateria, DatosNuevoPlan, DatosPlan } from './malla.esquema'
import type { EstadoPlan, Malla, PlanDetalle, PlanResumen } from './tipos'

/** El plan vigente, u otro plan publicado por su código. */
export const obtenerMalla = (codigo: string | null) =>
  cliente.get<Malla>('/malla-curricular', { params: codigo ? { plan: codigo } : {} }).then((r) => r.data)

const BASE = '/gestion/malla/planes'

export const obtenerPlanes = () => cliente.get<{ data: PlanResumen[] }>(BASE).then((r) => r.data.data)

export const obtenerPlan = (id: number) => cliente.get<{ data: PlanDetalle }>(`${BASE}/${id}`).then((r) => r.data.data)

export const crearPlan = (datos: DatosNuevoPlan) =>
  cliente.post<{ data: PlanDetalle }>(BASE, { codigo: datos.codigo, copiar_de: datos.copiar_de || null }).then((r) => r.data.data)

export const actualizarPlan = (id: number, datos: DatosPlan) =>
  cliente.put<{ data: PlanDetalle }>(`${BASE}/${id}`, { ...datos, semestres: Number(datos.semestres) }).then((r) => r.data.data)

/** Devuelve la lista de planes: al hacer vigente uno, el que lo era pasa a anterior. */
export const cambiarEstadoPlan = (id: number, estado: EstadoPlan) =>
  cliente.patch<{ data: PlanResumen[] }>(`${BASE}/${id}/estado`, { estado }).then((r) => r.data.data)

export const eliminarPlan = (id: number) => cliente.delete(`${BASE}/${id}`)

const horas = (valor: string) => (valor.trim() === '' ? null : Number(valor))

const cuerpoMateria = (datos: DatosMateria, prerrequisitos: number[]) => ({
  sigla: datos.sigla,
  nombre: datos.nombre,
  semestre: Number(datos.semestre),
  horas_teoricas: horas(datos.horas_teoricas),
  horas_practicas: horas(datos.horas_practicas),
  creditos: horas(datos.creditos),
  optativa: datos.optativa,
  prerrequisitos,
})

/** Cada cambio en una materia devuelve el plan completo: la malla del editor queda al día. */
export const guardarMateria = (plan: number, materia: number | null, datos: DatosMateria, prerrequisitos: number[]) =>
  (materia === null
    ? cliente.post<{ data: PlanDetalle }>(`${BASE}/${plan}/materias`, cuerpoMateria(datos, prerrequisitos))
    : cliente.put<{ data: PlanDetalle }>(`${BASE}/${plan}/materias/${materia}`, cuerpoMateria(datos, prerrequisitos))
  ).then((r) => r.data.data)

export const moverMateria = (plan: number, materia: number, direccion: 'arriba' | 'abajo') =>
  cliente.patch<{ data: PlanDetalle }>(`${BASE}/${plan}/materias/${materia}/mover`, { direccion }).then((r) => r.data.data)

export const eliminarMateria = (plan: number, materia: number) =>
  cliente.delete<{ data: PlanDetalle }>(`${BASE}/${plan}/materias/${materia}`).then((r) => r.data.data)
