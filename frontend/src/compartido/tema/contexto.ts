import { createContext, useContext } from 'react'
import type { Modo } from './tipos'

export interface ValorTema {
  modoActivo: Modo
  /** Pasa de día a noche o al revés, y recuerda la elección. */
  alternar: () => void
}

export const TemaContexto = createContext<ValorTema | null>(null)

export function useTema(): ValorTema {
  const valor = useContext(TemaContexto)
  if (!valor) throw new Error('useTema debe usarse dentro de <TemaProveedor>')
  return valor
}
