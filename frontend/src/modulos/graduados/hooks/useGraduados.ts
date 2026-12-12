import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import {
  actualizarGraduado,
  aprobarCuentaGraduado,
  crearGraduado,
  eliminarGraduado,
  exportarGraduados,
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
  subirMiFoto,
} from '../api/graduados'
import type { MisDatosValores } from '../esquema/graduadoSchema'
import type { Graduado, ProgramaAlumni } from '../tipos'
import type { SolicitudCuentaValores } from '../esquema/solicitudCuentaSchema'

export const CLAVE_GRADUADOS = ['graduados']
export const CLAVE_GRADUADOS_PUBLICOS = ['graduados-publicos']
const CLAVE_PROGRAMA = ['alumni-programa']
const CLAVE_SEGUIMIENTO = ['graduados-seguimiento']

/** Un cambio en un graduado se ve en la lista del panel, en el directorio público y en los totales del seguimiento. */
function refrescarGraduados(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS })
  queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS_PUBLICOS })
  queryClient.invalidateQueries({ queryKey: CLAVE_SEGUIMIENTO })
}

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

/** CU-18: registrar un graduado con su foto y su cuenta (opcionales), en un solo envío multipart. */
export function useCrearGraduado() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (datos: FormData) => crearGraduado(datos),
    onSuccess: () => refrescarGraduados(queryClient),
  })
}

/** CU-18: guardar los datos, la foto y la cuenta (crearla o cambiar su contraseña) de un graduado, en un solo envío. */
export function useActualizarGraduado() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: FormData }) => actualizarGraduado(id, datos),
    onSuccess: () => refrescarGraduados(queryClient),
  })
}

export function useEliminarGraduado() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => eliminarGraduado(id),
    onSuccess: () => refrescarGraduados(queryClient),
  })
}

/** CU-18: el CSV de los graduados (con la búsqueda escrita, solo esos). */
export function useExportarGraduados() {
  return useMutation({ mutationFn: (buscar: string) => exportarGraduados(buscar) })
}

/** CU-10: solicitud de cuenta desde el portal (sin sesión). */
export function useSolicitarCuenta() {
  return useMutation({ mutationFn: (datos: SolicitudCuentaValores) => solicitarCuenta(datos) })
}

/**
 * CU-18: aprobar o rechazar las cuentas que solicitaron los graduados. La lista se refresca también si falla: otra
 * persona pudo resolver la solicitud antes, y la fila muestra el motivo junto a su estado real.
 */
export function useAprobarCuentaGraduado() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => aprobarCuentaGraduado(id),
    onSettled: () => refrescarGraduados(queryClient),
  })
}

export function useRechazarSolicitudGraduado() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => rechazarSolicitudGraduado(id),
    onSettled: () => refrescarGraduados(queryClient),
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
      refrescarGraduados(queryClient)
    },
  })
}

/** CU-10: el propio graduado sube su foto para el directorio (con un archivo) o la quita (sin archivo), en Mis datos. */
export function useMiFotoGraduado() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (archivo: File | null): Promise<Graduado> => (archivo ? subirMiFoto(archivo) : quitarMiFoto()),
    onSuccess: (graduado) => {
      queryClient.setQueryData(CLAVE_MI_GRADUADO, graduado)
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS })
      queryClient.invalidateQueries({ queryKey: CLAVE_GRADUADOS_PUBLICOS })
    },
  })
}

/** CU-18: la Carrera quita la foto de un graduado desde la lista. */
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
