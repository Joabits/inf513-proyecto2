import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  actualizarGraduado,
  aprobarCuentaGraduado,
  cambiarClaveGraduado,
  crearGraduado,
  eliminarGraduado,
  getGraduados,
  getGraduadosPublicos,
  getIndicadoresSeguimiento,
  getMiGraduado,
  getProgramaAlumni,
  guardarMiGraduado,
  quitarFotoGraduado,
  quitarMiFoto,
  rechazarSolicitudGraduado,
  solicitarCuenta,
  subirFotoGraduado,
  subirMiFoto,
} from '../api/graduados'
import type { ClaveGraduadoValores } from '../esquema/claveSchema'
import type { GraduadoFormValores, MisDatosValores } from '../esquema/graduadoSchema'
import type { Graduado, ProgramaAlumni } from '../tipos'
import type { SolicitudCuentaValores } from '../esquema/solicitudCuentaSchema'

export const CLAVE_GRADUADOS = ['graduados']
export const CLAVE_GRADUADOS_PUBLICOS = ['graduados-publicos']
const CLAVE_PROGRAMA = ['alumni-programa']
const CLAVE_SEGUIMIENTO = ['graduados-seguimiento']

/** Programa ALUMNI CAE: presentación, líneas de trabajo y servicios. */
export function useProgramaAlumni() {
  return useQuery({ queryKey: CLAVE_PROGRAMA, queryFn: getProgramaAlumni })
}

/** Cada guardado devuelve el programa completo: queda en caché y la página pública al día. */
export function useGuardarProgramaAlumni<T>(guardar: (datos: T) => Promise<ProgramaAlumni>) {
  const queryClient = useQueryClient()

  return useMutation({ mutationFn: guardar, onSuccess: (programa) => queryClient.setQueryData(CLAVE_PROGRAMA, programa) })
}

/** Seguimiento a titulados: totales para el panel. */
export function useIndicadoresSeguimiento() {
  return useQuery({ queryKey: CLAVE_SEGUIMIENTO, queryFn: getIndicadoresSeguimiento })
}

export function useGraduadosPublicos() {
  return useQuery({
    queryKey: CLAVE_GRADUADOS_PUBLICOS,
    queryFn: getGraduadosPublicos,
  })
}

export function useGraduados() {
  return useQuery({
    queryKey: CLAVE_GRADUADOS,
    queryFn: getGraduados,
  })
}

export function useCrearGraduado() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (datos: GraduadoFormValores) => crearGraduado(datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS })
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS_PUBLICOS })
    },
  })
}

export function useActualizarGraduado() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: GraduadoFormValores }) => actualizarGraduado(id, datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS })
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS_PUBLICOS })
    },
  })
}

export function useEliminarGraduado() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => eliminarGraduado(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS })
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS_PUBLICOS })
    },
  })
}

/** CU-10: solicitud de cuenta desde el portal (sin sesión). */
export function useSolicitarCuenta() {
  return useMutation({ mutationFn: (datos: SolicitudCuentaValores) => solicitarCuenta(datos) })
}

/** CU-18: aprobar o rechazar las cuentas que solicitaron los graduados. */
export function useAprobarCuentaGraduado() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => aprobarCuentaGraduado(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS })
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS_PUBLICOS })
    },
  })
}

export function useRechazarSolicitudGraduado() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => rechazarSolicitudGraduado(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS }),
  })
}

export const CLAVE_MI_GRADUADO = ['mi-graduado']

/** CU-10: los datos del propio graduado. */
export function useMiGraduado(activa = true) {
  return useQuery({
    queryKey: CLAVE_MI_GRADUADO,
    queryFn: getMiGraduado,
    enabled: activa,
  })
}

export function useGuardarMiGraduado() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (datos: MisDatosValores) => guardarMiGraduado(datos),
    onSuccess: (graduado) => {
      queryClient.setQueryData(CLAVE_MI_GRADUADO, graduado)
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS })
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS_PUBLICOS })
      queryClient.invalidateQueries({ queryKey: CLAVE_SEGUIMIENTO })
    },
  })
}

/**
 * La foto para el directorio: subirla (con un archivo) o quitarla (sin archivo).
 * Sin id es la del propio graduado (Mis datos); con id, la Carrera la cambia desde el panel.
 */
export function useFotoGraduado(id?: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (archivo: File | null): Promise<Graduado> => {
      if (id === undefined) return archivo ? subirMiFoto(archivo) : quitarMiFoto()
      return archivo ? subirFotoGraduado(id, archivo) : quitarFotoGraduado(id)
    },
    onSuccess: (graduado) => {
      if (id === undefined) queryClient.setQueryData(CLAVE_MI_GRADUADO, graduado)
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS })
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS_PUBLICOS })
    },
  })
}

/** CU-18: la Carrera asigna una contraseña nueva a la cuenta del graduado. */
export function useCambiarClaveGraduado(id: number) {
  return useMutation({ mutationFn: (datos: ClaveGraduadoValores) => cambiarClaveGraduado(id, datos) })
}

/** CU-18: la Carrera quita la foto de un graduado. */
export function useQuitarFotoGraduado() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => quitarFotoGraduado(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS })
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS_PUBLICOS })
    },
  })
}
