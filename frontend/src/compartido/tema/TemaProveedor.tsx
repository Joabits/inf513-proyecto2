import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { TemaContexto } from './contexto'
import { esPaletaNoche, modoSegunHora, type Modo, type PaletaNoche } from './tipos'

const CLAVE = 'cae-modo'
const CLAVE_PALETA = 'cae-paleta-noche'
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

/** El color de noche que eligió el visitante; si no eligió, el Azul FCEE. */
function leerPaleta(): PaletaNoche {
  try {
    const guardada = localStorage.getItem(CLAVE_PALETA)
    return esPaletaNoche(guardada) ? guardada : 'azul'
  } catch {
    return 'azul'
  }
}

export function TemaProveedor({ children }: { children: ReactNode }) {
  const [elegido, setElegido] = useState(leerModo)
  const [modoPorHora, setModoPorHora] = useState(() => modoSegunHora())
  const [paleta, setPaleta] = useState(leerPaleta)

  // Mientras no elija, revisa la hora cada minuto para pasar solo de día a noche
  useEffect(() => {
    if (elegido) return
    const id = setInterval(() => setModoPorHora(modoSegunHora()), 60_000)
    return () => clearInterval(id)
  }, [elegido])

  const modoActivo: Modo = elegido ?? modoPorHora

  // index.css cambia los colores según data-modo y, de noche, data-paleta en <html>
  useEffect(() => {
    document.documentElement.dataset.modo = modoActivo
  }, [modoActivo])

  useEffect(() => {
    document.documentElement.dataset.paleta = paleta
    try {
      localStorage.setItem(CLAVE_PALETA, paleta)
    } catch {
      /* navegación privada: se usa sin guardar */
    }
  }, [paleta])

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
    () => ({
      modoActivo,
      paleta,
      elegirModo: (modo: Modo) => setElegido(modo),
      elegirPaleta: (nueva: PaletaNoche) => {
        setPaleta(nueva)
        setElegido('oscuro')
      },
    }),
    [modoActivo, paleta],
  )

  return <TemaContexto value={valor}>{children}</TemaContexto>
}
