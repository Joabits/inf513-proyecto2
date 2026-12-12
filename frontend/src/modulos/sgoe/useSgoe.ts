import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { obtenerCategoriasDocumentos, obtenerSgoe } from './api'
import type { InformacionSgoe } from './tipos'

const CLAVE_SGOE = ['sgoe']

export function useSgoe() {
  return useQuery({ queryKey: CLAVE_SGOE, queryFn: obtenerSgoe })
}

export function useGuardarSgoe<T>(guardar: (datos: T) => Promise<InformacionSgoe>) {
  const consultas = useQueryClient()

  return useMutation({
    mutationFn: guardar,
    onSuccess: (informacion) => consultas.setQueryData(CLAVE_SGOE, informacion),
  })
}

/** Solo quien puede editar elige la categoría: la lista se pide únicamente para esa persona. */
export function useCategoriasDocumentos(activa: boolean) {
  return useQuery({ queryKey: ['sgoe', 'categorias'], queryFn: obtenerCategoriasDocumentos, enabled: activa })
}
