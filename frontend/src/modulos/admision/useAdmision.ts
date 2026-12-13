import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { obtenerAdmision } from './api'
import type { InformacionAdmision } from './tipos'

const CLAVE_ADMISION = ['admision']

export function useAdmision() {
  return useQuery({ queryKey: CLAVE_ADMISION, queryFn: obtenerAdmision })
}

/** Toda acción del panel devuelve la página completa: se guarda tal cual en la consulta. */
export function useGuardarAdmision<T>(guardar: (datos: T) => Promise<InformacionAdmision>) {
  const consultas = useQueryClient()

  return useMutation({
    mutationFn: guardar,
    onSuccess: (informacion) => consultas.setQueryData(CLAVE_ADMISION, informacion),
  })
}
