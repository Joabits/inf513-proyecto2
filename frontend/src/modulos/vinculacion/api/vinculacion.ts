import { cliente } from '@/compartido/api/cliente'
import type { ContenidoVinculacion, Vinculacion } from '../tipos'

export async function getVinculaciones(params?: Record<string, unknown>): Promise<Vinculacion[]> {
  const { data } = await cliente.get<{ data: Vinculacion[] }>('/vinculaciones', { params })
  return data.data
}

export async function getVinculacion(id: number): Promise<Vinculacion> {
  const { data } = await cliente.get<{ data: Vinculacion }>(`/vinculaciones/${id}`)
  return data.data
}

export async function crearVinculacion(datos: FormData): Promise<Vinculacion> {
  const { data } = await cliente.post<{ data: Vinculacion }>('/vinculaciones', datos, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data.data
}

export async function actualizarVinculacion(id: number, datos: FormData): Promise<Vinculacion> {
  const { data } = await cliente.post<{ data: Vinculacion }>(`/vinculaciones/${id}`, datos, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data.data
}

export async function eliminarVinculacion(id: number): Promise<void> {
  await cliente.delete(`/vinculaciones/${id}`)
}

export async function getContenido(): Promise<ContenidoVinculacion> {
  const { data } = await cliente.get<ContenidoVinculacion>('/vinculacion/contenido')
  return data
}

export async function actualizarContenido(datos: { presentacion: string }): Promise<ContenidoVinculacion> {
  const { data } = await cliente.put<ContenidoVinculacion>('/vinculacion/contenido', datos)
  return data
}

/** Publica u oculta la vinculación sin abrir el formulario. */
export async function cambiarPublicacionVinculacion(id: number, publicado: boolean): Promise<Vinculacion> {
  const { data } = await cliente.patch<{ data: Vinculacion }>(`/vinculaciones/${id}/publicacion`, { publicado })
  return data.data
}
