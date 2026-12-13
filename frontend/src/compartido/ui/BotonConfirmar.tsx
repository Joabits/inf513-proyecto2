import { useState, type ReactNode } from 'react'
import { Boton } from '@/compartido/ui/Boton'

/**
 * Acción irreversible en dos pasos, sin ventanas emergentes del navegador. Mientras trabaja, el botón dice
 * «textoOcupado» (por omisión «Eliminando...»; por ejemplo «Rechazando...» o «Quitando...»). Con «deshabilitado» no se
 * puede usar (por ejemplo, mientras otra acción de la misma fila trabaja). «etiqueta» es el nombre del botón para el
 * lector de pantalla cuando su texto no basta: en una lista, de quién es («Eliminar a Ana Paz»).
 */
export function BotonConfirmar(props: {
  pregunta: string
  confirmar: string
  ocupado: boolean
  alConfirmar: () => void
  textoOcupado?: string
  deshabilitado?: boolean
  etiqueta?: string
  children: ReactNode
}) {
  const { pregunta, confirmar, ocupado, alConfirmar, textoOcupado = 'Eliminando...', deshabilitado = false, etiqueta, children } = props
  const [preguntando, setPreguntando] = useState(false)

  if (!preguntando) {
    return (
      <Boton
        type="button"
        variante="borde"
        disabled={deshabilitado}
        aria-label={etiqueta}
        onClick={() => setPreguntando(true)}
        className="flex items-center gap-2 text-sm"
      >
        {children}
      </Boton>
    )
  }

  return (
    <div role="group" aria-label={pregunta} className="flex flex-wrap items-center gap-2 text-sm">
      <span className="font-semibold text-titulo">{pregunta}</span>
      <Boton type="button" disabled={ocupado || deshabilitado} onClick={alConfirmar} className="text-sm">
        {ocupado ? textoOcupado : confirmar}
      </Boton>
      <Boton type="button" variante="borde" onClick={() => setPreguntando(false)} className="text-sm">
        Cancelar
      </Boton>
    </div>
  )
}
