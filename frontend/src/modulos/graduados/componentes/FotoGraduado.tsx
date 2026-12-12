import { useState } from 'react'

/** Palabras que no dan inicial: «María de los Ángeles Rojas» → «MR». */
const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y'])

/** Iniciales del primer nombre y del primer apellido (sin lo que va entre paréntesis): «Ana María Suárez» → «AM». */
function iniciales(nombre: string) {
  return nombre
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .filter((palabra) => palabra && !PARTICULAS.has(palabra.toLowerCase()))
    .slice(0, 2)
    .map((palabra) => palabra.charAt(0).toUpperCase())
    .join('')
}

const TAMANOS = { sm: 'h-10 w-10 text-sm', md: 'h-14 w-14 text-base', lg: 'h-28 w-28 text-2xl' }

/**
 * Foto redonda del graduado; sin foto, o si no carga, sus iniciales sobre un fondo neutro.
 * «decorativa» cuando el nombre ya está escrito al lado (la lista del panel, las tarjetas del directorio): así el
 * lector de pantalla no lo lee dos veces.
 */
export function FotoGraduado({
  nombre,
  foto,
  tamano = 'md',
  decorativa = false,
}: {
  nombre: string
  foto: string | null | undefined
  tamano?: keyof typeof TAMANOS
  decorativa?: boolean
}) {
  // La dirección que no cargó: si cambia la foto, se vuelve a intentar
  const [fallida, setFallida] = useState<string | null>(null)

  if (foto && foto !== fallida) {
    return (
      <img
        src={foto}
        alt={decorativa ? '' : `Foto de ${nombre}`}
        loading="lazy"
        onError={() => setFallida(foto)}
        className={`${TAMANOS[tamano]} shrink-0 rounded-full border border-borde object-cover`}
      />
    )
  }

  return (
    <span aria-hidden="true" className={`${TAMANOS[tamano]} grid shrink-0 place-items-center rounded-full border border-borde bg-superficie font-bold text-titulo`}>
      {iniciales(nombre)}
    </span>
  )
}
