import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  actualizarVinculacion,
  cambiarPublicacionVinculacion,
  crearVinculacion,
  eliminarVinculacion,
  getVinculaciones,
} from '../api/vinculacion'

export const CLAVE_VINCULACIONES = ['vinculaciones']

export function useVinculaciones(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: [...CLAVE_VINCULACIONES, params],
    queryFn: () => getVinculaciones(params),
  })
}

export function useCrearVinculacion() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (datos: FormData) => crearVinculacion(datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CLAVE_VINCULACIONES })
    },
  })
}

export function useActualizarVinculacion() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: FormData }) =>
      actualizarVinculacion(id, datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CLAVE_VINCULACIONES })
    },
  })
}

export function useEliminarVinculacion() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => eliminarVinculacion(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CLAVE_VINCULACIONES })
    },
  })
}

/** Publica u oculta desde la lista. Termina cuando la lista ya se actualizó, para que el interruptor no parpadee. */
export function useCambiarPublicacionVinculacion() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, publicado }: { id: number; publicado: boolean }) => cambiarPublicacionVinculacion(id, publicado),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE_VINCULACIONES }),
  })
}
