import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { obtenerMalla, obtenerPlan, obtenerPlanes } from './api'
import type { PlanDetalle } from './tipos'

/** El plan de estudios cambia muy pocas veces: se pide una vez por visita. Sin código, el vigente. */
export function useMalla(codigo: string | null = null) {
  return useQuery({
    queryKey: ['malla-curricular', codigo ?? 'vigente'],
    queryFn: () => obtenerMalla(codigo),
    staleTime: 30 * 60_000,
    retry: false,
  })
}

export function usePlanes() {
  return useQuery({ queryKey: ['malla-planes'], queryFn: obtenerPlanes })
}

export function usePlan(id: number) {
  return useQuery({ queryKey: ['malla-plan', id], queryFn: () => obtenerPlan(id) })
}

/** Lo que se cambia en el panel tiene que verse al volver a la página pública y a la información académica. */
function useRefrescarPortal() {
  const consultas = useQueryClient()
  return () => {
    consultas.invalidateQueries({ queryKey: ['malla-curricular'] })
    consultas.invalidateQueries({ queryKey: ['plan-estudios'] })
    consultas.invalidateQueries({ queryKey: ['malla-planes'] })
  }
}

/** Cambios dentro de un plan (datos o materias): la respuesta es el plan completo. */
export function useGuardarPlan<T>(id: number, guardar: (datos: T) => Promise<PlanDetalle>) {
  const consultas = useQueryClient()
  const refrescar = useRefrescarPortal()

  return useMutation({
    mutationFn: guardar,
    onSuccess: (plan) => {
      consultas.setQueryData(['malla-plan', id], plan)
      refrescar()
    },
  })
}

/** Crear, publicar o eliminar planes. */
export function useCambiarPlanes<T, R>(accion: (datos: T) => Promise<R>) {
  const refrescar = useRefrescarPortal()
  return useMutation({ mutationFn: accion, onSuccess: refrescar })
}
