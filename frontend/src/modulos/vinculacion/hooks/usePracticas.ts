import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { obtenerCategoriasDocumentos, obtenerOfertasPractica, obtenerPracticas } from '../api/practicas'
import type { InformacionPracticas, OfertaPracticaPanel } from '../tipos'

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

const CLAVE_OFERTAS = [...CLAVE_PRACTICAS, 'ofertas']

/** Todas las ofertas, como las ve el panel: borradores y vencidas incluidas. */
export function useOfertasPractica() {
  return useQuery({ queryKey: CLAVE_OFERTAS, queryFn: obtenerOfertasPractica })
}

/**
 * Crear, editar o eliminar una oferta devuelve la lista del panel: se deja en caché. La página pública se vuelve a
 * pedir, porque solo muestra las publicadas y vigentes.
 */
export function useCambiarOfertas<T>(cambiar: (datos: T) => Promise<OfertaPracticaPanel[]>) {
  const consultas = useQueryClient()

  return useMutation({
    mutationFn: cambiar,
    onSuccess: (lista) => {
      consultas.setQueryData(CLAVE_OFERTAS, lista)
      void consultas.invalidateQueries({ queryKey: CLAVE_PRACTICAS, exact: true })
    },
  })
}

/** Solo quien puede editar pide la lista de categorías. */
export function useCategoriasDocumentos(activa: boolean) {
  return useQuery({ queryKey: [...CLAVE_PRACTICAS, 'categorias'], queryFn: obtenerCategoriasDocumentos, enabled: activa })
}
