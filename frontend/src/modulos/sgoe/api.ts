import { cliente, RUTA_BASE } from '@/compartido/api/cliente'
import type { DatosCompromisos, DatosProcesos, DatosTextosSgoe } from './sgoe.esquema'
import type { CategoriaDocumentos, InformacionSgoe } from './tipos'

export const obtenerSgoe = () => cliente.get<InformacionSgoe>('/sgoe').then((r) => r.data)

/** Cada guardado devuelve la página completa: la vista pública queda al día sin otra petición. */
export const actualizarTextosSgoe = (datos: DatosTextosSgoe) => cliente.put<InformacionSgoe>('/gestion/sgoe/contenido', datos).then((r) => r.data)

export const guardarCompromisos = (datos: DatosCompromisos) => cliente.put<InformacionSgoe>('/gestion/sgoe/compromisos', datos).then((r) => r.data)

export const guardarProcesos = (datos: DatosProcesos) => cliente.put<InformacionSgoe>('/gestion/sgoe/procesos', datos).then((r) => r.data)

/** Foto del encabezado de la página: reemplaza la anterior. Quitarla vuelve a la predeterminada. */
export const subirFotoSgoe = ({ archivo, descripcion }: { archivo: File; descripcion: string }) => {
  const datos = new FormData()
  datos.append('foto', archivo)
  datos.append('foto_descripcion', descripcion)
  return cliente.post<InformacionSgoe>('/gestion/sgoe/foto', datos).then((r) => r.data)
}

export const quitarFotoSgoe = () => cliente.delete<InformacionSgoe>('/gestion/sgoe/foto').then((r) => r.data)

export const obtenerCategoriasDocumentos = () =>
  cliente.get<{ data: CategoriaDocumentos[] }>('/gestion/sgoe/categorias').then((r) => r.data.data)

/** El mismo enlace de descarga pública que usa la página Documentos. */
export const enlaceDescarga = (id: number) => `${RUTA_BASE}/api/documentos/${id}/descargar`
