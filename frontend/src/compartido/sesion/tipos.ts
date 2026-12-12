export type SlugRol = 'director' | 'editor_institucional' | 'editor_comunicacion' | 'usuario'

export interface UsuarioSesion {
  id: number
  nombre: string
  email: string
  /** Dirección de su foto (la sube en «Mi perfil»), o null: se muestran sus iniciales */
  foto: string | null
  rol: { slug: SlugRol; nombre: string } | null
  /** Permisos del rol según la matriz de acceso, por ejemplo 'noticias.crear' */
  permisos: string[]
}
