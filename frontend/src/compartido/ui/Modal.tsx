import { useIsMutating } from '@tanstack/react-query'
import { useCallback, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ContextoCambiosSinGuardar } from './cambiosSinGuardar'
import { IconoCerrar } from './Iconos'

/**
 * Ventana sobre la página para crear y editar en el panel (usuarios, noticias, documentos...). Es la misma en todas
 * las secciones: usa el <dialog> del navegador, así el foco queda dentro, la página de atrás no se puede tocar y
 * Escape la cierra. En el celular ocupa toda la pantalla.
 *
 * - Si el formulario de adentro tiene cambios sin guardar (lo avisa con useCambiosSinGuardar, de cambiosSinGuardar.ts),
 *   cerrar con Escape, con la X o tocando el fondo pregunta antes. El botón «Cancelar» del formulario cierra sin
 *   preguntar: es explícito.
 * - Mientras se guarda no se puede cerrar: si el guardado falla, lo escrito sigue ahí para corregirlo.
 * - Se abre al montarse: la página la muestra con {abierto && <Modal ...>}, así el formulario empieza limpio cada vez.
 * - Se dibuja al final del <body>: si la abre una fila de una lista y la lista se reordena, la ventana no se mueve
 *   (mover un <dialog> abierto en la página lo cierra).
 */

const ANCHOS = { md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl' } as const

/** El primer campo para escribir. Se saltan los de archivo: enfocarlos abre el explorador con Enter o Espacio. */
const PRIMER_CAMPO = 'input:not([type=hidden]):not([type=file]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [role=combobox]:not([disabled])'

export function Modal({
  titulo,
  descripcion,
  alCerrar,
  ancho = 'lg',
  children,
}: {
  titulo: string
  /** Una línea bajo el título, por ejemplo qué pasa al guardar. */
  descripcion?: ReactNode
  alCerrar: () => void
  ancho?: keyof typeof ANCHOS
  children: ReactNode
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const cuerpo = useRef<HTMLDivElement>(null)
  const hayCambios = useRef(false)
  const [confirmando, setConfirmando] = useState(false)
  const idTitulo = useId()
  const idDescripcion = useId()
  // Lo que se envía desde la ventana (crear, guardar, subir una foto) es una mutación de TanStack Query. Solo cuentan
  // las que empezaron con la ventana abierta: la página de atrás no se puede tocar, así que son de la ventana (una
  // exportación que ya venía corriendo no impide cerrarla).
  const [abiertaEn] = useState(() => Date.now())
  const guardando = useIsMutating({ predicate: (mutacion) => mutacion.state.submittedAt >= abiertaEn }) > 0

  const avisar = useCallback((hay: boolean) => {
    hayCambios.current = hay
    if (!hay) setConfirmando(false)
  }, [])

  // Escape, la X y el fondo pasan por aquí: mientras guarda no cierra; con cambios sin guardar, primero pregunta
  const pedirCierre = useCallback(() => {
    if (guardando) return
    if (hayCambios.current) setConfirmando(true)
    else alCerrar()
  }, [alCerrar, guardando])

  useLayoutEffect(() => {
    const el = dialogo.current
    if (!el) return
    const anterior = document.activeElement as HTMLElement | null
    if (!el.open) el.showModal()
    // El foco va al campo marcado con data-autofocus o al primero para escribir, no a la X del encabezado
    const campo = cuerpo.current?.querySelector<HTMLElement>('[data-autofocus]') ?? cuerpo.current?.querySelector<HTMLElement>(PRIMER_CAMPO)
    campo?.focus()
    const scroll = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = scroll
      if (el.open) el.close()
      anterior?.focus?.()
    }
  }, [])

  return createPortal(
    <dialog
      ref={dialogo}
      aria-labelledby={idTitulo}
      aria-describedby={descripcion ? idDescripcion : undefined}
      aria-busy={guardando || undefined}
      // Escape se atiende aquí y se cancela: si no, al segundo Escape seguido Chrome cierra el <dialog> sin preguntar
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.defaultPrevented) return
        e.preventDefault()
        if (confirmando) setConfirmando(false)
        else pedirCierre()
      }}
      // Otros pedidos de cierre del sistema (el botón Atrás de Android) llegan como «cancel»
      onCancel={(e) => {
        e.preventDefault()
        pedirCierre()
      }}
      // Si aun así el navegador la cerró, la página se entera y la quita. El aviso «close» llega después: si para
      // entonces la ventana ya se volvió a abrir (React monta dos veces en desarrollo), no es un cierre de verdad.
      onClose={(e) => {
        if (!e.currentTarget.open) alCerrar()
      }}
      // Clic en el fondo: el evento llega al <dialog> mismo, no a su contenido
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) pedirCierre()
      }}
      className={`m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-tarjeta p-0 text-texto backdrop:bg-[rgb(10_10_10/0.6)] backdrop:backdrop-blur-xs sm:m-auto sm:h-fit sm:max-h-[90vh] sm:rounded-tema sm:border sm:border-borde sm:sombra-elevada ${ANCHOS[ancho]}`}
    >
      <div className="flex h-full max-h-[inherit] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-borde px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id={idTitulo} className="text-xl text-titulo">
              {titulo}
            </h2>
            {descripcion && (
              <p id={idDescripcion} className="mt-1 text-sm text-texto-suave">
                {descripcion}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={pedirCierre}
            disabled={guardando}
            aria-label="Cerrar"
            title={guardando ? 'Espera a que termine de guardar' : undefined}
            className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-titulo transition-colors hover:bg-superficie disabled:cursor-wait disabled:opacity-50"
          >
            <IconoCerrar width={20} height={20} aria-hidden="true" />
          </button>
        </header>

        {confirmando && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-b border-borde bg-superficie px-5 py-3 sm:px-6">
            <p className="text-sm font-semibold text-titulo">Tienes cambios sin guardar. ¿Cerrar sin guardarlos?</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmando(false)}
                className="rounded-tema border border-borde bg-tarjeta px-3 py-1.5 text-sm font-semibold text-titulo hover:border-titulo"
              >
                Seguir editando
              </button>
              <button
                type="button"
                onClick={alCerrar}
                disabled={guardando}
                className="rounded-tema bg-primario px-3 py-1.5 text-sm font-semibold text-sobre-primario hover:bg-marino disabled:cursor-wait disabled:opacity-60"
              >
                Cerrar sin guardar
              </button>
            </div>
          </div>
        )}

        {/* El cuerpo es el que se desplaza; p-5 / sm:p-6 coincide con los márgenes negativos de BarraGuardar */}
        <div ref={cuerpo} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
          <ContextoCambiosSinGuardar value={avisar}>{children}</ContextoCambiosSinGuardar>
        </div>
      </div>
    </dialog>,
    document.body,
  )
}
