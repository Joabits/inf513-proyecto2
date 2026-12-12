import { cliente, RUTA_BASE } from '@/compartido/api/cliente'
import type { Graduado, GraduadoPublico, IndicadoresSeguimiento, ProgramaAlumni } from '../tipos'
import type { GraduadoFormValores, MisDatosValores } from '../esquema/graduadoSchema'
import type { DatosPrograma, DatosServiciosAlumni } from '../esquema/programaSchema'
import type { SolicitudCuentaValores } from '../esquema/solicitudCuentaSchema'

export async function getGraduadosPublicos(): Promise<GraduadoPublico[]> {
  const { data } = await cliente.get<{ data: GraduadoPublico[] }>('/graduados')
  return data.data
}

/** Exporta lo mismo que se ve en el panel: con la búsqueda escrita, solo esos graduados. */
export function exportarGraduados(buscar = ''): string {
  const consulta = buscar.trim() ? `?buscar=${encodeURIComponent(buscar.trim())}` : ''
  return `${RUTA_BASE}/api/gestion/graduados/exportar${consulta}`
}

/** CU-10: los datos del propio graduado (rol Usuario); null si todavía no los registró. */
export async function getMiGraduado(): Promise<Graduado | null> {
  const { data } = await cliente.get<{ data: Graduado | null }>('/mi-cuenta/graduado')
  return data.data
}

/**
 * Sin respuesta sobre el seguimiento no se envía nada de él: el servidor no lo toca y le seguirá recordando.
 * Si responde, participe o no, el servidor guarda la fecha y borra lo que no corresponde.
 */
export async function guardarMiGraduado({ participa, ...datos }: MisDatosValores): Promise<Graduado> {
  const {
    situacion_laboral, empresa, cargo, sector, area_desempeno, ciudad, formacion_continua, temas_actualizacion, interes_asociacion,
    ...academicos
  } = datos
  const seguimiento = participa
    ? {
        consentimiento_seguimiento: participa === 'si',
        situacion_laboral, empresa, cargo, sector, area_desempeno, ciudad, formacion_continua, temas_actualizacion, interes_asociacion,
      }
    : {}

  const { data } = await cliente.put<{ data: Graduado }>('/mi-cuenta/graduado', { ...academicos, ...seguimiento })
  return data.data
}

/** Foto para el Directorio de Graduados: la sube el propio graduado (reemplaza la anterior). */
export async function subirMiFoto(archivo: File): Promise<Graduado> {
  const datos = new FormData()
  datos.append('foto', archivo)
  const { data } = await cliente.post<{ data: Graduado }>('/mi-cuenta/graduado/foto', datos)
  return data.data
}

export async function quitarMiFoto(): Promise<Graduado> {
  const { data } = await cliente.delete<{ data: Graduado }>('/mi-cuenta/graduado/foto')
  return data.data
}

/** CU-18: la Carrera sube o cambia la foto de un graduado. */
export async function subirFotoGraduado(id: number, archivo: File): Promise<Graduado> {
  const datos = new FormData()
  datos.append('foto', archivo)
  const { data } = await cliente.post<{ data: Graduado }>(`/gestion/graduados/${id}/foto`, datos)
  return data.data
}

/** CU-18: si el graduado olvidó su contraseña, la Carrera le asigna una nueva (sus sesiones abiertas se cierran). */
export async function cambiarClaveGraduado(id: number, datos: { password: string; password_confirmation: string }): Promise<void> {
  await cliente.put(`/gestion/graduados/${id}/clave`, datos)
}

/** CU-18: la Carrera quita del directorio una foto que no corresponde. */
export async function quitarFotoGraduado(id: number): Promise<Graduado> {
  const { data } = await cliente.delete<{ data: Graduado }>(`/gestion/graduados/${id}/foto`)
  return data.data
}

export async function getGraduados(): Promise<Graduado[]> {
  const { data } = await cliente.get<{ data: Graduado[] }>('/gestion/graduados')
  return data.data
}

export async function crearGraduado(datos: GraduadoFormValores): Promise<Graduado> {
  const { data } = await cliente.post<{ data: Graduado }>('/gestion/graduados', datos)
  return data.data
}

export async function actualizarGraduado(id: number, datos: GraduadoFormValores): Promise<Graduado> {
  const { data } = await cliente.put<{ data: Graduado }>(`/gestion/graduados/${id}`, datos)
  return data.data
}

export async function eliminarGraduado(id: number): Promise<void> {
  await cliente.delete(`/gestion/graduados/${id}`)
}

/** CU-10: el graduado solicita su cuenta desde el portal (queda inactiva hasta que la Carrera la apruebe). */
export async function solicitarCuenta(datos: SolicitudCuentaValores): Promise<{ mensaje: string }> {
  const { data } = await cliente.post<{ mensaje: string }>('/graduados/solicitudes', datos)
  return data
}

/** CU-18: la Carrera aprueba la cuenta que solicitó un graduado. */
export async function aprobarCuentaGraduado(id: number): Promise<Graduado> {
  const { data } = await cliente.patch<{ data: Graduado }>(`/gestion/graduados/${id}/cuenta`)
  return data.data
}

/** CU-18: la Carrera rechaza la solicitud: se borran el registro y la cuenta. */
export async function rechazarSolicitudGraduado(id: number): Promise<void> {
  await cliente.delete(`/gestion/graduados/${id}/solicitud`)
}

/** Programa ALUMNI CAE: presentación, líneas de trabajo y servicios (página pública /alumni). */
export const getProgramaAlumni = () => cliente.get<ProgramaAlumni>('/alumni/programa').then((r) => r.data)

export const actualizarProgramaAlumni = (datos: DatosPrograma) =>
  cliente.put<ProgramaAlumni>('/gestion/alumni/programa', datos).then((r) => r.data)

export const guardarServiciosAlumni = (datos: DatosServiciosAlumni) =>
  cliente.put<ProgramaAlumni>('/gestion/alumni/servicios', datos).then((r) => r.data)

/** Seguimiento a titulados: indicadores del panel (solo totales). */
export const getIndicadoresSeguimiento = () =>
  cliente.get<{ data: IndicadoresSeguimiento }>('/gestion/graduados/seguimiento').then((r) => r.data.data)
