import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { guardarPracticas, obtenerCategoriasDocumentos, obtenerPracticas } from '../api/practicas'

const CLAVE_PRACTICAS = ['practicas']

export function usePracticas() {
  return useQuery({ queryKey: CLAVE_PRACTICAS, queryFn: obtenerPracticas })
}

/** Guardar devuelve la página completa: se deja en caché y la vista pública queda al día. */
export function useGuardarPracticas() {
  const consultas = useQueryClient()

  return useMutation({ mutationFn: guardarPracticas, onSuccess: (info) => consultas.setQueryData(CLAVE_PRACTICAS, info) })
}

/** Solo quien puede editar pide la lista de categorías. */
export function useCategoriasDocumentos(activa: boolean) {
  return useQuery({ queryKey: [...CLAVE_PRACTICAS, 'categorias'], queryFn: obtenerCategoriasDocumentos, enabled: activa })
}
