import { useState } from 'react'

const ETIQUETA = 'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold'

/**
 * Estado de un registro en el portal, para las listas del panel (noticias, eventos, galería, vinculación, personal).
 * Con permiso de edición es un interruptor que publica u oculta al instante, sin abrir el formulario; se deshace con
 * otro clic. Sin permiso, solo muestra el estado.
 */
export function InterruptorPublicacion({
  publicado,
  etiqueta,
  editable,
  alCambiar,
  textos = { si: 'Publicado', no: 'Oculto' },
}: {
  publicado: boolean
  /** Lo que lee el lector de pantalla, por ejemplo «Publicar «Feria de empleo» en el portal». */
  etiqueta: string
  editable: boolean
  /** Guarda el nuevo estado; la promesa termina cuando la lista ya se actualizó. */
  alCambiar: (publicado: boolean) => Promise<unknown>
  /** Las noticias usan «Publicada» y «Oculta». */
  textos?: { si: string; no: string }
}) {
  const [guardando, setGuardando] = useState(false)
  const [fallo, setFallo] = useState(false)
  const texto = publicado ? textos.si : textos.no

  if (!editable) {
    return <span className={`${ETIQUETA} ${publicado ? 'bg-superficie text-titulo' : 'border border-borde text-texto-suave'}`}>{texto}</span>
  }

  async function cambiar() {
    setGuardando(true)
    setFallo(false)
    try {
      await alCambiar(!publicado)
    } catch {
      setFallo(true)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      <button
        type="button"
        role="switch"
        aria-checked={publicado}
        aria-label={etiqueta}
        title={publicado ? 'Clic para ocultar del portal' : 'Clic para publicar en el portal'}
        disabled={guardando}
        onClick={cambiar}
        className="zona-tactil-alto group inline-flex items-center gap-2 whitespace-nowrap rounded-full py-1 pl-1 pr-2.5 text-xs font-semibold transition-colors hover:bg-superficie disabled:opacity-60"
      >
        <span
          aria-hidden="true"
          className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${publicado ? 'border-titulo bg-titulo' : 'border-borde bg-superficie'}`}
        >
          <span
            className={`absolute left-0.5 top-0.5 h-3.5 w-3.5 rounded-full transition-transform motion-reduce:transition-none ${publicado ? 'translate-x-4 bg-fondo' : 'bg-texto-suave'}`}
          />
        </span>
        <span className={publicado ? 'text-titulo' : 'text-texto-suave'}>{guardando ? 'Guardando...' : texto}</span>
      </button>
      {fallo && (
        <span role="alert" className="text-xs font-semibold text-acento">
          No se pudo cambiar.
        </span>
      )}
    </span>
  )
}
