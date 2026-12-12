import type { ReactNode } from 'react'
import { IconoFlecha } from '@/compartido/ui/Iconos'
import { NIVELES } from '../niveles'
import type { NivelProceso, ProcesoSgoe } from '../tipos'

const CAJA = 'flex min-h-16 w-full items-center justify-center rounded-tema border px-3 py-3 text-center font-semibold leading-snug text-titulo'

function Caja({ proceso }: { proceso: ProcesoSgoe }) {
  return (
    <div className={`${CAJA} ${proceso.paralelo ? 'border-dashed border-texto-suave/50' : 'border-borde bg-tarjeta sombra-suave'}`}>
      {proceso.nombre}
    </div>
  )
}

/** Franja de color con el nombre del nivel, como en el mapa impreso de la Carrera. */
function Franja({ nivel, color }: { nivel: NivelProceso; color: 'marino' | 'primario' }) {
  const { titulo, lema } = NIVELES[nivel]
  return (
    <h3 className={`rounded-tema px-4 py-3 text-center text-base text-sobre-primario sm:text-lg ${color === 'marino' ? 'bg-marino' : 'bg-primario'}`}>
      <span className="font-bold">{titulo}:</span> <span className="font-normal">{lema}</span>
    </h3>
  )
}

/** Fila de procesos sin orden entre sí. */
function Fila({ procesos, etiqueta }: { procesos: ProcesoSgoe[]; etiqueta: string }) {
  return (
    <ul aria-label={etiqueta} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {procesos.map((p) => (
        <li key={p.id} className="flex">
          <Caja proceso={p} />
        </li>
      ))}
    </ul>
  )
}

/** Cómo se relaciona un nivel con el siguiente: «alimenta» hacia abajo, «sostiene» hacia arriba. */
function Relacion({ children, haciaArriba = false }: { children: ReactNode; haciaArriba?: boolean }) {
  return (
    <p className="flex items-center justify-center gap-2 py-1 text-sm text-texto-suave">
      <IconoFlecha width={16} height={16} aria-hidden="true" className={haciaArriba ? '-rotate-90' : 'rotate-90'} />
      {children}
    </p>
  )
}

/** Extremos del mapa: entra el estudiante, sale el graduado. De lado en pantallas anchas, arriba y abajo en el celular. */
function Extremo({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center justify-center rounded-tema bg-primario px-3 py-2 text-sm font-bold uppercase tracking-[0.2em] text-sobre-primario lg:rotate-180 lg:py-6 lg:[writing-mode:vertical-rl]">
      {children}
    </p>
  )
}

/**
 * Mapa de procesos del SGOE: los estratégicos alimentan a los misionales, los de soporte los sostienen.
 * Los misionales que no son paralelos forman la trayectoria del estudiante, en orden y con flechas;
 * los paralelos van con borde punteado, como en el mapa de la Carrera.
 */
export function MapaProcesos({ procesos }: { procesos: Record<NivelProceso, ProcesoSgoe[]> }) {
  const trayectoria = procesos.misional.filter((p) => !p.paralelo)
  const paralelos = procesos.misional.filter((p) => p.paralelo)

  return (
    <figure>
      <div className="grid gap-3 lg:grid-cols-[2.75rem_minmax(0,1fr)_2.75rem]">
        <Extremo>Estudiantes</Extremo>

        <div className="space-y-3">
          {procesos.estrategico.length > 0 && (
            <>
              <Franja nivel="estrategico" color="marino" />
              <Fila procesos={procesos.estrategico} etiqueta={NIVELES.estrategico.titulo} />
              <Relacion>Alimentan a los procesos misionales</Relacion>
            </>
          )}

          <Franja nivel="misional" color="primario" />
          {trayectoria.length > 0 && (
            <ol aria-label="Trayectoria del estudiante" className="flex flex-col gap-2 md:flex-row md:items-center">
              {trayectoria.map((p, i) => (
                <li key={p.id} className="flex flex-col items-center gap-2 md:flex-1 md:flex-row">
                  <Caja proceso={p} />
                  {i < trayectoria.length - 1 && (
                    <IconoFlecha width={20} height={20} aria-hidden="true" className="shrink-0 rotate-90 text-titulo md:rotate-0" />
                  )}
                </li>
              ))}
            </ol>
          )}
          {paralelos.length > 0 && (
            <div className="pt-1">
              <p className="mb-2 text-center text-sm text-texto-suave">En paralelo a la trayectoria del estudiante:</p>
              <Fila procesos={paralelos} etiqueta="Procesos misionales paralelos" />
            </div>
          )}

          {procesos.soporte.length > 0 && (
            <>
              <Relacion haciaArriba>Sostienen la operación</Relacion>
              <Franja nivel="soporte" color="marino" />
              <Fila procesos={procesos.soporte} etiqueta={NIVELES.soporte.titulo} />
            </>
          )}
        </div>

        <Extremo>Graduados</Extremo>
      </div>

      <figcaption className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm text-texto-suave">
        <span className="flex items-center gap-2">
          <IconoFlecha width={18} height={18} aria-hidden="true" className="text-titulo" />
          Trayectoria del estudiante
        </span>
        {paralelos.length > 0 && (
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block h-4 w-8 rounded border border-dashed border-texto-suave/60" />
            Proceso paralelo
          </span>
        )}
      </figcaption>
    </figure>
  )
}
