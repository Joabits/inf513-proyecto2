import { cliente, RUTA_BASE } from '@/compartido/api/cliente'
import type { DatosPracticas } from '../esquema/practicasSchema'
import type { CategoriaDocumentos, InformacionPracticas } from '../tipos'

export const obtenerPracticas = () => cliente.get<InformacionPracticas>('/practicas').then((r) => r.data)

/** La categoría viaja como número, o vacía si no se eligió ninguna. */
export const guardarPracticas = ({ categoria_documentos_id, ...datos }: DatosPracticas) =>
  cliente
    .put<InformacionPracticas>('/gestion/practicas', { ...datos, categoria_documentos_id: categoria_documentos_id === '' ? null : Number(categoria_documentos_id) })
    .then((r) => r.data)

export const obtenerCategoriasDocumentos = () =>
  cliente.get<{ data: CategoriaDocumentos[] }>('/gestion/practicas/categorias').then((r) => r.data.data)

export const enlaceDescarga = (id: number) => `${RUTA_BASE}/api/documentos/${id}/descargar`
