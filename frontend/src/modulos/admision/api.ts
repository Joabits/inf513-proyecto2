import { cliente } from '@/compartido/api/cliente'
import type { DatosConvocatoria, DatosInscripcion, DatosModalidades } from './admision.esquema'
import type { InformacionAdmision } from './tipos'

const GESTION = '/gestion/admision'

export const obtenerAdmision = () => cliente.get<InformacionAdmision>('/admision').then((r) => r.data)

/** Cada guardado devuelve la página completa: la vista pública queda al día sin otra petición. */
export const guardarConvocatoria = (datos: DatosConvocatoria) => cliente.put<InformacionAdmision>(`${GESTION}/convocatoria`, datos).then((r) => r.data)

export const guardarInscripcion = (datos: DatosInscripcion) => cliente.put<InformacionAdmision>(`${GESTION}/inscripcion`, datos).then((r) => r.data)

export const guardarModalidades = (datos: DatosModalidades) => cliente.put<InformacionAdmision>(`${GESTION}/modalidades`, datos).then((r) => r.data)

/** El afiche nuevo va al final de la lista. */
export const subirAfiche = ({ archivo, descripcion }: { archivo: File; descripcion: string }) => {
  const datos = new FormData()
  datos.append('imagen', archivo)
  datos.append('descripcion', descripcion)
  return cliente.post<InformacionAdmision>(`${GESTION}/afiches`, datos).then((r) => r.data)
}

/** Van todos los ids actuales en el nuevo orden: si la lista cambió en otra pestaña, el servidor lo rechaza. */
export const ordenarAfiches = (ids: number[]) => cliente.put<InformacionAdmision>(`${GESTION}/afiches/orden`, { ids }).then((r) => r.data)

export const editarAfiche = ({ id, descripcion }: { id: number; descripcion: string }) =>
  cliente.patch<InformacionAdmision>(`${GESTION}/afiches/${id}`, { descripcion }).then((r) => r.data)

export const eliminarAfiche = (id: number) => cliente.delete<InformacionAdmision>(`${GESTION}/afiches/${id}`).then((r) => r.data)
