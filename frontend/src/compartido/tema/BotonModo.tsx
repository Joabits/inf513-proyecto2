import { useCallback, useId, useRef, useState } from 'react'
import { IconoListo, IconoLuna, IconoSol } from '@/compartido/ui/Iconos'
import { useClicFuera } from '@/compartido/ui/useClicFuera'
import { useTema } from './contexto'
import { PALETAS_NOCHE, type Modo } from './tipos'

const OPCION_ENFOQUE = 'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-titulo'

const MODOS: { id: Modo; nombre: string; Icono: typeof IconoSol }[] = [
  { id: 'claro', nombre: 'Día', Icono: IconoSol },
  { id: 'oscuro', nombre: 'Noche', Icono: IconoLuna },
]

/**
 * Botón «Apariencia» de la cabecera (portal, panel y pantalla de ingreso): abre un menú chico para elegir modo día
 * o noche y el color de noche. Muestra la luna de día y el sol de noche, como antes.
 * Elegir un color de noche pasa a modo noche, para que se vea el cambio en el momento.
 */
export function BotonModo() {
  const { modoActivo, paleta, elegirModo, elegirPaleta } = useTema()
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const cerrar = useCallback(() => setAbierto(false), [])
  useClicFuera(caja, abierto, cerrar)
  const id = useId()
  const noche = modoActivo === 'oscuro'

  return (
    <div className="relative" ref={caja}>
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls={id}
        aria-label={`Apariencia: modo ${noche ? 'noche' : 'día'}`}
        title="Apariencia"
        onClick={() => setAbierto((a) => !a)}
        className="grid h-10 w-10 place-items-center rounded-full text-titulo transition-colors hover:bg-superficie"
      >
        {noche ? <IconoSol aria-hidden="true" /> : <IconoLuna aria-hidden="true" />}
      </button>

      {abierto && (
        <div
          id={id}
          role="dialog"
          aria-label="Apariencia"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-tema border border-borde bg-fondo p-3 text-texto shadow-xl"
        >
          <fieldset>
            <legend className="px-1 text-xs font-semibold text-texto-suave">Modo</legend>
            <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-tema bg-superficie p-1">
              {MODOS.map(({ id: modo, nombre, Icono }) => (
                <label
                  key={modo}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-tema px-3 py-2 text-sm font-semibold text-texto-suave transition-colors has-[:checked]:bg-fondo has-[:checked]:text-titulo has-[:checked]:sombra-suave ${OPCION_ENFOQUE}`}
                >
                  <input type="radio" name={`${id}-modo`} className="sr-only" checked={modoActivo === modo} onChange={() => elegirModo(modo)} />
                  <Icono width={16} height={16} aria-hidden="true" />
                  {nombre}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-3">
            <legend className="px-1 text-xs font-semibold text-texto-suave">Color de noche</legend>
            <div className="mt-1 space-y-0.5">
              {PALETAS_NOCHE.map((p) => (
                <label
                  key={p.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-tema px-2 py-1.5 text-sm text-texto transition-colors hover:bg-superficie ${OPCION_ENFOQUE}`}
                >
                  {/* onClick además de onChange: de día, tocar el color ya elegido también pasa a modo noche */}
                  <input
                    type="radio"
                    name={`${id}-paleta`}
                    className="sr-only"
                    checked={paleta === p.id}
                    onChange={() => elegirPaleta(p.id)}
                    onClick={() => elegirPaleta(p.id)}
                  />
                  {/* Muestra: el fondo, con una esquina del color de las tarjetas */}
                  <span aria-hidden="true" className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full ring-1 ring-texto/35" style={{ background: p.fondo }}>
                    <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-tl-full" style={{ background: p.tarjeta }} />
                  </span>
                  <span className="flex-1">{p.nombre}</span>
                  {paleta === p.id && <IconoListo width={16} height={16} className="text-titulo" aria-hidden="true" />}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      )}
    </div>
  )
}
