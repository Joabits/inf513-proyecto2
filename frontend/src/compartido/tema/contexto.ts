import { createContext, useContext } from 'react'
import type { Modo, PaletaNoche } from './tipos'

export interface ValorTema {
  modoActivo: Modo
  /** Color de fondo del modo noche (se recuerda aunque ahora sea de día). */
  paleta: PaletaNoche
  /** Pasa a modo día o noche y recuerda la elección. */
  elegirModo: (modo: Modo) => void
  /** Elige el color de noche y pasa a modo noche, para que se vea el cambio. */
  elegirPaleta: (paleta: PaletaNoche) => void
}

export const TemaContexto = createContext<ValorTema | null>(null)

export function useTema(): ValorTema {
  const valor = useContext(TemaContexto)
  if (!valor) throw new Error('useTema debe usarse dentro de <TemaProveedor>')
  return valor
}
