import { cliente } from '@/compartido/api/cliente'
import type { DatosConvocatoria, DatosInscripcion, DatosPresentacion } from './admision.esquema'
import type { InformacionAdmision, ModalidadConvocatoria } from './tipos'

const GESTION = '/gestion/admision'

/** Solo las convocatorias publicadas */
export const obtenerAdmision = () => cliente.get<InformacionAdmision>('/admision').then((r) => r.data)

/** Las dos convocatorias, publicadas o no */
export const obtenerGestionAdmision = () => cliente.get<InformacionAdmision>(GESTION).then((r) => r.data)

/** Cada guardado devuelve el panel completo (lo mismo que GET /gestion/admision): queda al día sin otra petición. */
export const guardarConvocatoria = ({ modalidad, datos }: { modalidad: ModalidadConvocatoria; datos: DatosConvocatoria }) =>
  cliente.put<InformacionAdmision>(`${GESTION}/convocatorias/${modalidad}`, datos).then((r) => r.data)

export const guardarInscripcion = (datos: DatosInscripcion) => cliente.put<InformacionAdmision>(`${GESTION}/inscripcion`, datos).then((r) => r.data)

export const guardarPresentacion = (datos: DatosPresentacion) =>
  cliente.put<InformacionAdmision>(`${GESTION}/presentacion-modalidades`, datos).then((r) => r.data)

/** El afiche nuevo va al final de la lista de su convocatoria. */
export const subirAfiche = ({ modalidad, archivo, descripcion }: { modalidad: ModalidadConvocatoria; archivo: File; descripcion: string }) => {
  const datos = new FormData()
  datos.append('imagen', archivo)
  datos.append('descripcion', descripcion)
  return cliente.post<InformacionAdmision>(`${GESTION}/convocatorias/${modalidad}/afiches`, datos).then((r) => r.data)
}

/** Van todos los ids actuales de esa convocatoria en el nuevo orden: si la lista cambió en otra pestaña, el servidor lo rechaza. */
export const ordenarAfiches = ({ modalidad, ids }: { modalidad: ModalidadConvocatoria; ids: number[] }) =>
  cliente.put<InformacionAdmision>(`${GESTION}/convocatorias/${modalidad}/afiches/orden`, { ids }).then((r) => r.data)

export const editarAfiche = ({ id, descripcion }: { id: number; descripcion: string }) =>
  cliente.patch<InformacionAdmision>(`${GESTION}/afiches/${id}`, { descripcion }).then((r) => r.data)

export const eliminarAfiche = (id: number) => cliente.delete<InformacionAdmision>(`${GESTION}/afiches/${id}`).then((r) => r.data)
