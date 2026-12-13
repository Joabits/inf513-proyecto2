import { useState } from 'react'
import { mensajeDeError } from '@/compartido/api/errores'
import { Boton } from '@/compartido/ui/Boton'
import { BotonConfirmar } from '@/compartido/ui/BotonConfirmar'
import { IconoAgregar, IconoBajar, IconoEditar, IconoEliminar, IconoSubir } from '@/compartido/ui/Iconos'
import { Modal } from '@/compartido/ui/Modal'
import { MAXIMO_AFICHES } from '../admision.esquema'
import { eliminarAfiche, ordenarAfiches } from '../api'
import { MODALIDADES } from '../formato'
import type { AficheAdmision, ModalidadConvocatoria } from '../tipos'
import { useGuardarAdmision } from '../useAdmision'
import { FormAfiche } from './FormAfiche'

const ACCION =
  'grid h-9 w-9 place-items-center rounded-tema text-texto-suave transition-colors hover:bg-superficie hover:text-titulo disabled:pointer-events-none disabled:opacity-30'

/**
 * Admisión: los afiches de una convocatoria (CUP o PSA). Cada cambio se guarda al momento: subir, ordenar, editar la
 * descripción y eliminar. Quien solo puede ver, ve la lista sin botones.
 */
export function GestorAfiches({ modalidad, afiches, editable }: { modalidad: ModalidadConvocatoria; afiches: AficheAdmision[]; editable: boolean }) {
  const ordenar = useGuardarAdmision(ordenarAfiches)
  const eliminar = useGuardarAdmision(eliminarAfiche)
  const [agregando, setAgregando] = useState(false)
  const [editando, setEditando] = useState<AficheAdmision | null>(null)
  const error = ordenar.error ?? eliminar.error
  const lleno = afiches.length >= MAXIMO_AFICHES

  function mover(desde: number, hasta: number) {
    const ids = afiches.map((a) => a.id)
    ids.splice(hasta, 0, ...ids.splice(desde, 1))
    eliminar.reset()
    ordenar.mutate({ modalidad, ids })
  }

  return (
    <div className="space-y-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-titulo">Afiches del {MODALIDADES[modalidad]}</h2>
          <p className="text-sm text-texto-suave">Se muestran debajo de su convocatoria, en este orden, en miniaturas verticales que se abren completas.</p>
        </div>
        <span className="text-sm font-semibold text-texto-suave">
          {afiches.length} de {MAXIMO_AFICHES}
        </span>
      </div>

      <p role="note" className="rounded-tema border-l-4 border-primario bg-superficie p-4 text-sm text-texto">
        <strong className="text-titulo">Los afiches cambian cada semestre.</strong> Cuando publiques una convocatoria nueva, elimina los de la
        anterior y sube los nuevos.
      </p>

      {error && (
        <p role="alert" className="text-sm font-semibold text-acento">
          {mensajeDeError(error)}
        </p>
      )}

      {afiches.length === 0 && <p className="p-6 text-center text-sm text-texto-suave">Todavía no hay afiches del {MODALIDADES[modalidad]}: la página no muestra esta sección.</p>}

      <ol className="space-y-3">
        {afiches.map((afiche, i) => (
          <li key={afiche.id} className="flex gap-4 rounded-tema border border-borde-tarjeta bg-tarjeta p-3 sombra-suave">
            <img src={afiche.url} alt="" className="aspect-[4/5] w-20 shrink-0 rounded-tema bg-superficie object-cover object-top sm:w-24" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-texto-suave">Afiche {i + 1}</p>
              <p className="mt-1 break-words text-sm text-texto">{afiche.descripcion}</p>

              {editable && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className={ACCION}
                    disabled={i === 0 || ordenar.isPending}
                    onClick={() => mover(i, i - 1)}
                    aria-label={`Subir el afiche ${i + 1}`}
                  >
                    <IconoSubir width={18} height={18} />
                  </button>
                  <button
                    type="button"
                    className={ACCION}
                    disabled={i === afiches.length - 1 || ordenar.isPending}
                    onClick={() => mover(i, i + 1)}
                    aria-label={`Bajar el afiche ${i + 1}`}
                  >
                    <IconoBajar width={18} height={18} />
                  </button>
                  <Boton
                    type="button"
                    variante="borde"
                    onClick={() => setEditando(afiche)}
                    aria-label={`Editar la descripción del afiche ${i + 1}`}
                    className="flex items-center gap-2 text-sm"
                  >
                    <IconoEditar width={16} height={16} /> Editar
                  </Boton>
                  <BotonConfirmar
                    pregunta="¿Eliminar este afiche?"
                    confirmar="Sí, eliminar"
                    etiqueta={`Eliminar el afiche ${i + 1}`}
                    ocupado={eliminar.isPending && eliminar.variables === afiche.id}
                    alConfirmar={() => {
                      ordenar.reset()
                      eliminar.mutate(afiche.id)
                    }}
                  >
                    <IconoEliminar width={16} height={16} /> Eliminar
                  </BotonConfirmar>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>

      {editable && (
        <Boton type="button" variante="borde" disabled={lleno} onClick={() => setAgregando(true)} className="flex items-center gap-2 text-sm">
          <IconoAgregar width={16} height={16} />
          Agregar afiche
          <span className="font-normal text-texto-suave">{lleno ? `(ya hay ${MAXIMO_AFICHES}: elimina uno para subir otro)` : `(${afiches.length} de ${MAXIMO_AFICHES})`}</span>
        </Boton>
      )}

      {agregando && (
        <Modal
          titulo={`Agregar afiche del ${MODALIDADES[modalidad]}`}
          descripcion="Se agrega al final de la lista. Si la convocatoria está publicada, se ve en la página apenas lo guardas."
          alCerrar={() => setAgregando(false)}
        >
          <FormAfiche modalidad={modalidad} alTerminar={() => setAgregando(false)} />
        </Modal>
      )}

      {editando && (
        <Modal titulo="Editar el afiche" alCerrar={() => setEditando(null)}>
          <FormAfiche modalidad={modalidad} afiche={editando} alTerminar={() => setEditando(null)} />
        </Modal>
      )}
    </div>
  )
}
