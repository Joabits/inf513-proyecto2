import { iniciales } from '../formato'

// En el celular las fotos de la página pública son más chicas: con dos tarjetas por fila, 112 px no entraban
const TAMANOS = {
  sm: 'h-12 w-12 text-sm',
  lg: 'h-20 w-20 text-2xl sm:h-28 sm:w-28 sm:text-3xl',
  xl: 'h-24 w-24 text-3xl sm:h-40 sm:w-40 sm:text-5xl md:h-48 md:w-48',
}

/**
 * La foto de la persona o, mientras no la haya, sus iniciales en un círculo claro (no azul: con muchas personas sin foto,
 * los círculos oscuros recargaban la página). Es decorativa: el nombre va al lado.
 */
export function FotoPersona({ nombre, foto, tamano = 'sm' }: { nombre: string; foto: string | null; tamano?: keyof typeof TAMANOS }) {
  if (foto) {
    return <img src={foto} alt="" loading="lazy" className={`${TAMANOS[tamano]} shrink-0 rounded-full object-cover`} />
  }

  return (
    <span aria-hidden="true" className={`${TAMANOS[tamano]} grid shrink-0 place-items-center rounded-full border border-borde bg-superficie font-bold text-titulo`}>
      {iniciales(nombre)}
    </span>
  )
}
