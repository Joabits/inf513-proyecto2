import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { obtenerCategoriasDocumentos, obtenerPracticas } from '../api/practicas'
import type { InformacionPracticas } from '../tipos'

const CLAVE_PRACTICAS = ['practicas']

export function usePracticas() {
  return useQuery({ queryKey: CLAVE_PRACTICAS, queryFn: obtenerPracticas })
}

/**
 * Cada guardado (los textos y listas, o la foto del encabezado) devuelve la página completa: se deja en caché y la
 * vista pública queda al día.
 */
export function useGuardarPracticas<T>(guardar: (datos: T) => Promise<InformacionPracticas>) {
  const consultas = useQueryClient()

  return useMutation({ mutationFn: guardar, onSuccess: (info) => consultas.setQueryData(CLAVE_PRACTICAS, info) })
}

/** Solo quien puede editar pide la lista de categorías. */
export function useCategoriasDocumentos(activa: boolean) {
  return useQuery({ queryKey: [...CLAVE_PRACTICAS, 'categorias'], queryFn: obtenerCategoriasDocumentos, enabled: activa })
}
