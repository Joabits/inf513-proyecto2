import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { TemaContexto } from './contexto'
import { modoSegunHora, type Modo } from './tipos'

const CLAVE = 'cae-modo'
/** Antes se guardaban también tema, tamaño de letra y contraste: de ahí solo se rescata el modo. */
const CLAVE_ANTERIOR = 'cae-preferencias-tema'

const esModo = (valor: unknown): valor is Modo => valor === 'claro' || valor === 'oscuro'

/** El modo que eligió el visitante con el botón, o null si todavía no eligió (sigue la hora). */
function leerModo(): Modo | null {
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (esModo(guardado)) return guardado
    const anterior = JSON.parse(localStorage.getItem(CLAVE_ANTERIOR) ?? 'null')?.modo
    return esModo(anterior) ? anterior : null
  } catch {
    return null
  }
}

export function TemaProveedor({ children }: { children: ReactNode }) {
  const [elegido, setElegido] = useState(leerModo)
  const [modoPorHora, setModoPorHora] = useState(() => modoSegunHora())

  // Mientras no elija, revisa la hora cada minuto para pasar solo de día a noche
  useEffect(() => {
    if (elegido) return
    const id = setInterval(() => setModoPorHora(modoSegunHora()), 60_000)
    return () => clearInterval(id)
  }, [elegido])

  const modoActivo: Modo = elegido ?? modoPorHora

  // index.css cambia los colores según data-modo en <html>
  useEffect(() => {
    document.documentElement.dataset.modo = modoActivo
  }, [modoActivo])

  useEffect(() => {
    if (!elegido) return
    try {
      localStorage.setItem(CLAVE, elegido)
      localStorage.removeItem(CLAVE_ANTERIOR)
    } catch {
      /* navegación privada: se usa sin guardar */
    }
  }, [elegido])

  const valor = useMemo(
    () => ({ modoActivo, alternar: () => setElegido(modoActivo === 'oscuro' ? 'claro' : 'oscuro') }),
    [modoActivo],
  )

  return <TemaContexto value={valor}>{children}</TemaContexto>
}
