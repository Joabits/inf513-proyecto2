import { cliente, RUTA_BASE } from '@/compartido/api/cliente'
import type { FotoElegida } from '@/compartido/encabezados/FormFotoEncabezado'
import type { DatosPracticas } from '../esquema/practicasSchema'
import type { CategoriaDocumentos, InformacionPracticas } from '../tipos'

export const obtenerPracticas = () => cliente.get<InformacionPracticas>('/practicas').then((r) => r.data)

/** La categoría viaja como número, o vacía si no se eligió ninguna. */
export const guardarPracticas = ({ categoria_documentos_id, ...datos }: DatosPracticas) =>
  cliente
    .put<InformacionPracticas>('/gestion/practicas', { ...datos, categoria_documentos_id: categoria_documentos_id === '' ? null : Number(categoria_documentos_id) })
    .then((r) => r.data)

/** Foto del encabezado de la página: reemplaza la anterior. Quitarla vuelve a la predeterminada. */
export const subirFotoPracticas = ({ archivo, descripcion }: FotoElegida) => {
  const datos = new FormData()
  datos.append('foto', archivo)
  datos.append('foto_descripcion', descripcion)
  return cliente.post<InformacionPracticas>('/gestion/practicas/foto', datos).then((r) => r.data)
}

export const quitarFotoPracticas = () => cliente.delete<InformacionPracticas>('/gestion/practicas/foto').then((r) => r.data)

export const obtenerCategoriasDocumentos = () =>
  cliente.get<{ data: CategoriaDocumentos[] }>('/gestion/practicas/categorias').then((r) => r.data.data)

export const enlaceDescarga = (id: number) => `${RUTA_BASE}/api/documentos/${id}/descargar`
