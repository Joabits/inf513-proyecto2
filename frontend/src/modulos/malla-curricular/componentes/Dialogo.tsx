import { useEffect, useRef, type ReactNode } from 'react'
import { IconoCerrar } from '@/compartido/ui/Iconos'

/** Ventana sobre la página: se cierra con Escape, con la X o tocando el fondo. Al abrirse, el foco va a su primer campo. */
export function Dialogo({ titulo, descripcion, alCerrar, children }: { titulo: string; descripcion?: string; alCerrar: () => void; children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null
    caja.current?.querySelector<HTMLElement>('input, select, textarea, button[aria-haspopup]')?.focus()
    const teclas = (e: KeyboardEvent) => e.key === 'Escape' && alCerrar()
    document.addEventListener('keydown', teclas)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', teclas)
      document.body.style.overflow = ''
      anterior?.focus()
    }
  }, [alCerrar])

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="dialogo-titulo" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-marino-oscuro/70" onClick={alCerrar} aria-hidden="true" />
      <div ref={caja} className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-tema bg-fondo p-5 text-texto sombra-elevada sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="dialogo-titulo" className="text-xl text-titulo">
              {titulo}
            </h2>
            {descripcion && <p className="mt-1 text-sm text-texto-suave">{descripcion}</p>}
          </div>
          <button type="button" onClick={alCerrar} aria-label="Cerrar" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-titulo hover:bg-superficie">
            <IconoCerrar width={20} height={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
