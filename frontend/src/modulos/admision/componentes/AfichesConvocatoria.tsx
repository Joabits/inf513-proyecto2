import { useState } from 'react'
import { IconoAnterior, IconoExterno, IconoSiguiente } from '@/compartido/ui/Iconos'
import { Modal } from '@/compartido/ui/Modal'
import { MODALIDADES } from '../formato'
import type { AficheAdmision, ModalidadConvocatoria } from '../tipos'

const ANTETITULO = 'text-sm font-bold uppercase tracking-widest text-acento'
const BOTON = 'inline-flex items-center gap-1.5 rounded-tema border border-borde px-3 py-2 text-sm font-semibold text-titulo transition-colors hover:border-titulo'

/**
 * Afiches de una convocatoria en /admision, debajo de su tarjeta: miniaturas verticales (4:5) que se abren completas
 * en una ventana, con botones para pasar al anterior o al siguiente. La descripción de cada afiche es su texto alternativo.
 */
export function AfichesConvocatoria({ modalidad, afiches }: { modalidad: ModalidadConvocatoria; afiches: AficheAdmision[] }) {
  const [abierto, setAbierto] = useState<number | null>(null)
  const afiche = abierto === null ? null : afiches[abierto]

  return (
    <section aria-labelledby={`titulo-afiches-${modalidad}`} className="mt-8 md:mt-10">
      <p className={ANTETITULO}>Difusión</p>
      <h2 id={`titulo-afiches-${modalidad}`} className="mt-2 text-3xl text-titulo">
        Afiches del {MODALIDADES[modalidad]}
      </h2>
      <p className="mt-3 max-w-3xl text-texto-suave">Toca un afiche para verlo completo.</p>

      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {afiches.map((a, i) => (
          <li key={a.id}>
            <button
              type="button"
              onClick={() => setAbierto(i)}
              className="group block w-full overflow-hidden rounded-tema border border-borde-tarjeta bg-tarjeta sombra-suave transition hover:-translate-y-1 hover:border-primario hover:sombra-elevada motion-reduce:hover:translate-y-0"
            >
              {/* Arriba suele ir el título del afiche: si la imagen no es 4:5, se recorta por abajo */}
              <img src={a.url} alt={a.descripcion} loading="lazy" className="aspect-[4/5] w-full bg-superficie object-cover object-top" />
              <span className="sr-only">(ver en grande)</span>
            </button>
          </li>
        ))}
      </ul>

      {afiche && abierto !== null && (
        <Modal
          titulo={afiches.length > 1 ? `Afiche ${abierto + 1} de ${afiches.length} del ${MODALIDADES[modalidad]}` : `Afiche del ${MODALIDADES[modalidad]}`}
          ancho="xl"
          alCerrar={() => setAbierto(null)}
        >
          <img src={afiche.url} alt={afiche.descripcion} className="mx-auto max-h-[70vh] w-auto max-w-full rounded-tema object-contain" />
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <a href={afiche.url} target="_blank" rel="noopener noreferrer" className={BOTON}>
              Abrir la imagen
              <IconoExterno width={16} height={16} aria-hidden="true" />
              <span className="sr-only">(se abre en otra pestaña)</span>
            </a>
            {afiches.length > 1 && (
              <div className="flex gap-2">
                {/* Dan la vuelta (del último al primero): así el botón nunca se desactiva con el foco encima */}
                <button type="button" className={BOTON} onClick={() => setAbierto((abierto - 1 + afiches.length) % afiches.length)}>
                  <IconoAnterior width={16} height={16} aria-hidden="true" />
                  Anterior
                </button>
                <button type="button" className={BOTON} onClick={() => setAbierto((abierto + 1) % afiches.length)}>
                  Siguiente
                  <IconoSiguiente width={16} height={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </section>
  )
}
