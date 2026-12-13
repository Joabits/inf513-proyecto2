import { cliente } from '@/compartido/api/cliente'
import type { Graduado, GraduadoPublico, IndicadoresSeguimiento, ProgramaAlumni } from '../tipos'
import type { GraduadoPanelValores, MisDatosValores } from '../esquema/graduadoSchema'
import type { DatosPrograma, DatosServiciosAlumni } from '../esquema/programaSchema'
import type { SolicitudCuentaValores } from '../esquema/solicitudCuentaSchema'

export async function getGraduadosPublicos(): Promise<GraduadoPublico[]> {
  const { data } = await cliente.get<{ data: GraduadoPublico[] }>('/graduados')
  return data.data
}

/**
 * Exporta lo mismo que se ve en el panel con la búsqueda escrita: solo esos graduados, o todos sin búsqueda.
 * Se descarga con la sesión del usuario y se guarda con el nombre que propone el servidor.
 */
export async function exportarGraduados(buscar = '') {
  const params = buscar.trim() ? { buscar: buscar.trim() } : undefined
  const respuesta = await cliente.get<Blob>('/gestion/graduados/exportar', { params, responseType: 'blob' })
  const nombre = /filename="?([^";]+)"?/.exec(respuesta.headers['content-disposition'] ?? '')?.[1] ?? 'graduados.csv'

  const url = URL.createObjectURL(respuesta.data)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.click()
  URL.revokeObjectURL(url)
}

/** CU-10: los datos del propio graduado (rol Graduado); null si todavía no los registró. */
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

/** Foto para el Directorio de Graduados: la sube el propio graduado desde Mis datos (reemplaza la anterior). */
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

/** CU-18: la Carrera quita del directorio una foto que no corresponde, desde la lista. */
export async function quitarFotoGraduado(id: number): Promise<Graduado> {
  const { data } = await cliente.delete<{ data: Graduado }>(`/gestion/graduados/${id}/foto`)
  return data.data
}

export async function getGraduados(): Promise<Graduado[]> {
  const { data } = await cliente.get<{ data: Graduado[] }>('/gestion/graduados')
  return data.data
}

const CAMPOS_ACADEMICOS = ['nombre_completo', 'ci', 'correo', 'telefono', 'gestion_ingreso', 'gestion_egreso', 'modalidad', 'titulo_tema'] as const

const siNo = (valor: boolean) => (valor ? '1' : '0')

/**
 * CU-18: lo que envía el formulario del panel, como multipart (va con la foto). Los datos como texto ('' es vacío),
 * los interruptores como '1'/'0', la contraseña solo si se crea la cuenta o se cambia la contraseña, y la foto solo
 * si se eligió una. «quitar_foto» y «cambiar_clave» existen solo al editar. Nunca se envía null.
 */
export function aFormData(valores: GraduadoPanelValores, opciones: { foto: File | null; quitarFoto: boolean; esEdicion: boolean }) {
  const { foto, quitarFoto, esEdicion } = opciones
  const datos = new FormData()
  for (const campo of CAMPOS_ACADEMICOS) datos.append(campo, valores[campo] ?? '')

  const crearCuenta = valores.crear_cuenta
  const cambiarClave = esEdicion && valores.cambiar_clave
  datos.append('crear_cuenta', siNo(crearCuenta))
  if (esEdicion) {
    datos.append('cambiar_clave', siNo(cambiarClave))
    datos.append('quitar_foto', siNo(quitarFoto && !foto))
  }
  if (crearCuenta || cambiarClave) {
    datos.append('password', valores.password)
    datos.append('password_confirmation', valores.password_confirmation)
  }
  if (foto) datos.append('foto', foto)
  return datos
}

/** CU-18: registra un graduado; la foto y la cuenta para ingresar son opcionales (todo en un solo envío). */
export async function crearGraduado(datos: FormData): Promise<Graduado> {
  const { data } = await cliente.post<{ data: Graduado }>('/gestion/graduados', datos)
  return data.data
}

/** Va por POST con _method=PUT porque PHP no lee archivos enviados en un PUT. */
export async function actualizarGraduado(id: number, datos: FormData): Promise<Graduado> {
  datos.append('_method', 'PUT')
  const { data } = await cliente.post<{ data: Graduado }>(`/gestion/graduados/${id}`, datos)
  return data.data
}

/** Elimina al graduado y, si tiene, su cuenta de graduado para ingresar al portal. */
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
