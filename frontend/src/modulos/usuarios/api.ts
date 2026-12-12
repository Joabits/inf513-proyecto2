import { cliente } from '@/compartido/api/cliente'
import type { Rol, Usuario } from './tipos'
import type { DatosClave, DatosMiClave, DatosNuevoUsuario, DatosPerfil, DatosUsuario } from './usuarios.esquema'

const GESTION = '/gestion/usuarios'

export const listarUsuarios = () => cliente.get<{ data: Usuario[] }>(GESTION).then((r) => r.data.data)

export const listarRoles = () => cliente.get<{ data: Rol[] }>(`${GESTION}/roles`).then((r) => r.data.data)

export const crearUsuario = (datos: DatosNuevoUsuario) => cliente.post<{ data: Usuario }>(GESTION, datos).then((r) => r.data.data)

export const actualizarUsuario = (id: number, datos: DatosUsuario) =>
  cliente.put<{ data: Usuario }>(`${GESTION}/${id}`, datos).then((r) => r.data.data)

export const cambiarEstado = (id: number, activo: boolean) =>
  cliente.patch<{ data: Usuario }>(`${GESTION}/${id}/estado`, { activo }).then((r) => r.data.data)

export const cambiarClave = (id: number, datos: DatosClave) => cliente.put(`${GESTION}/${id}/clave`, datos)

export const eliminarUsuario = (id: number) => cliente.delete(`${GESTION}/${id}`)

// «Mi perfil»: la propia cuenta, para cualquier rol
export const actualizarPerfil = (datos: DatosPerfil) =>
  cliente.put<{ data: { nombre: string; email: string } }>('/perfil', datos).then((r) => r.data.data)

export const cambiarMiClave = (datos: DatosMiClave) => cliente.put('/perfil/clave', datos)

/** Sube o cambia la foto de la propia cuenta (con null, la quita). Devuelve la dirección de la foto, o null. */
export function cambiarMiFoto(archivo: File | null) {
  if (!archivo) return cliente.delete<{ data: { foto: null } }>('/perfil/foto').then((r) => r.data.data.foto)
  const datos = new FormData()
  datos.append('foto', archivo)
  return cliente.post<{ data: { foto: string } }>('/perfil/foto', datos).then((r) => r.data.data.foto)
}
