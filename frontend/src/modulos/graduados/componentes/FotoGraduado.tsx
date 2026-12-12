/** Iniciales del nombre (sin lo que va entre paréntesis): «Ana María Suárez» → «AM». */
function iniciales(nombre: string) {
  return nombre
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((palabra) => palabra.charAt(0).toUpperCase())
    .join('')
}

const TAMANOS = { sm: 'h-10 w-10 text-sm', md: 'h-14 w-14 text-base', lg: 'h-28 w-28 text-2xl' }

/** Foto redonda del graduado; sin foto, sus iniciales sobre un fondo neutro. */
export function FotoGraduado({ nombre, foto, tamano = 'md' }: { nombre: string; foto: string | null | undefined; tamano?: keyof typeof TAMANOS }) {
  if (foto) {
    return <img src={foto} alt={`Foto de ${nombre}`} loading="lazy" className={`${TAMANOS[tamano]} shrink-0 rounded-full border border-borde object-cover`} />
  }

  return (
    <span aria-hidden="true" className={`${TAMANOS[tamano]} grid shrink-0 place-items-center rounded-full border border-borde bg-superficie font-bold text-titulo`}>
      {iniciales(nombre)}
    </span>
  )
}
