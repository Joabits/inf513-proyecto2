import { iniciales } from './iniciales'

/**
 * Foto de una cuenta del panel (cada persona la sube en «Mi perfil»); sin foto, sus iniciales.
 * tamano: alto, ancho y tamaño de letra; colores: fondo y letra de las iniciales (cada lugar usa los suyos).
 * Va siempre junto al nombre, así que la imagen es decorativa para el lector de pantalla.
 */
export function FotoCuenta({
  nombre,
  foto,
  tamano,
  colores = 'border border-borde bg-superficie text-titulo',
  className = '',
}: {
  nombre: string
  foto: string | null | undefined
  tamano: string
  colores?: string
  className?: string
}) {
  if (foto) {
    return <img src={foto} alt="" className={`${tamano} shrink-0 rounded-full object-cover ${className}`} />
  }

  return (
    <span aria-hidden="true" className={`${tamano} ${colores} grid shrink-0 place-items-center rounded-full font-bold ${className}`}>
      {iniciales(nombre)}
    </span>
  )
}
