import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { obtenerAdmision, obtenerGestionAdmision } from './api'
import type { InformacionAdmision } from './tipos'

const CLAVE_ADMISION = ['admision']
const CLAVE_GESTION = ['admision', 'gestion']

/** La página pública: solo las convocatorias publicadas. */
export function useAdmision() {
  return useQuery({ queryKey: CLAVE_ADMISION, queryFn: obtenerAdmision })
}

/** El panel: las dos convocatorias, publicadas o no. */
export function useGestionAdmision() {
  return useQuery({ queryKey: CLAVE_GESTION, queryFn: obtenerGestionAdmision })
}

/** Toda acción del panel devuelve el panel completo: se guarda tal cual y la página pública se vuelve a pedir. */
export function useGuardarAdmision<T>(guardar: (datos: T) => Promise<InformacionAdmision>) {
  const consultas = useQueryClient()

  return useMutation({
    mutationFn: guardar,
    onSuccess: (informacion) => {
      consultas.setQueryData(CLAVE_GESTION, informacion)
      // exact: la clave del panel empieza igual y ya quedó al día
      void consultas.invalidateQueries({ queryKey: CLAVE_ADMISION, exact: true })
    },
  })
}
