import { useCallback, useMemo, useState } from 'react'
import { IconoAgregar, IconoBajar, IconoDeslizar, IconoSubir } from '@/compartido/ui/Iconos'
import { Modal } from '@/compartido/ui/Modal'
import { moverMateria } from '../api'
import { nombreSemestre } from '../formato'
import type { MateriaPlan, PlanDetalle } from '../tipos'
import { useGuardarPlan } from '../useMalla'
import { FormMateria } from './FormMateria'

type Edicion = { materia: MateriaPlan | null; semestre: number } | null

const BOTON_MOVER = 'grid h-7 w-7 place-items-center rounded-full text-texto-suave hover:bg-superficie hover:text-titulo disabled:invisible'

/**
 * La malla del plan tal como se ve en la página, pero editable: cada materia se abre en una ventana para
 * cambiarla, cada semestre tiene su botón para agregar y las flechas cambian el orden dentro del semestre.
 */
export function EditorMalla({ plan, editable }: { plan: PlanDetalle; editable: boolean }) {
  const [edicion, setEdicion] = useState<Edicion>(null)
  const cerrar = useCallback(() => setEdicion(null), [])
  const mover = useGuardarPlan(plan.id, ({ id, direccion }: { id: number; direccion: 'arriba' | 'abajo' }) => moverMateria(plan.id, id, direccion))

  const porId = useMemo(() => new Map(plan.materias.map((m) => [m.id, m])), [plan.materias])
  const semestres = Array.from({ length: plan.semestres }, (_, i) => {
    const materias = plan.materias.filter((m) => m.semestre === i + 1)
    return { numero: i + 1, materias, creditos: materias.filter((m) => !m.optativa).reduce((suma, m) => suma + (m.creditos ?? 0), 0) }
  })

  return (
    <div>
      {/* En pantallas angostas los semestres van uno debajo del otro: no hay nada que deslizar */}
      <p className="mb-2 flex items-center gap-2 text-sm text-texto-suave">
        <IconoDeslizar width={18} height={18} aria-hidden="true" className="hidden shrink-0 lg:block" />
        <span>
          {editable && 'Toque una materia para cambiarla. '}
          <span className="hidden lg:inline">Deslice hacia los lados para ver todos los semestres.</span>
        </span>
      </p>

      <div className="flex flex-col gap-8 lg:flex-row lg:gap-3 lg:overflow-x-auto lg:pb-4">
        {semestres.map(({ numero, materias, creditos }) => (
          <section key={numero} aria-labelledby={`editor-semestre-${numero}`} className="lg:w-48 lg:shrink-0">
            <div className="mb-3 border-b-2 border-primario pb-2">
              <h3 id={`editor-semestre-${numero}`} className="text-base text-titulo">
                {nombreSemestre(numero)}
              </h3>
              <p className="text-xs text-texto-suave">
                {materias.length === 1 ? '1 materia' : `${materias.length} materias`} · {creditos} créditos
              </p>
            </div>

            <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {materias.map((materia, i) => (
                <li key={materia.id} className="flex flex-col rounded-tema border border-borde bg-tarjeta">
                  <button
                    type="button"
                    disabled={!editable}
                    aria-haspopup={editable ? 'dialog' : undefined}
                    onClick={() => setEdicion({ materia, semestre: numero })}
                    className="flex flex-1 flex-col p-3 text-left disabled:cursor-default enabled:hover:bg-superficie"
                    aria-label={`${editable ? 'Editar ' : ''}${materia.sigla} ${materia.nombre}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold tracking-wide text-acento">{materia.sigla}</span>
                      {materia.optativa && <span className="text-[0.65rem] font-bold uppercase tracking-wider text-texto-suave">Optativa</span>}
                    </span>
                    <span className="mt-1 text-sm font-semibold leading-snug text-titulo">{materia.nombre}</span>
                    <span className="mt-2 text-xs text-texto-suave">
                      {materia.horas_teoricas ?? 0} HT · {materia.horas_practicas ?? 0} HP · {materia.creditos ?? '—'} cr.
                    </span>
                    {materia.prerrequisitos.length > 0 && (
                      <span className="mt-1 text-xs text-texto-suave">
                        Requisitos: {materia.prerrequisitos.map((id) => porId.get(id)?.sigla).filter(Boolean).join(', ')}
                      </span>
                    )}
                  </button>
                  {editable && materias.length > 1 && (
                    <span className="flex justify-end gap-1 border-t border-borde px-2 py-1">
                      <button
                        type="button"
                        disabled={i === 0 || mover.isPending}
                        onClick={() => mover.mutate({ id: materia.id, direccion: 'arriba' })}
                        aria-label={`Subir ${materia.sigla}`}
                        className={BOTON_MOVER}
                      >
                        <IconoSubir width={16} height={16} />
                      </button>
                      <button
                        type="button"
                        disabled={i === materias.length - 1 || mover.isPending}
                        onClick={() => mover.mutate({ id: materia.id, direccion: 'abajo' })}
                        aria-label={`Bajar ${materia.sigla}`}
                        className={BOTON_MOVER}
                      >
                        <IconoBajar width={16} height={16} />
                      </button>
                    </span>
                  )}
                </li>
              ))}
            </ol>

            {editable && (
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setEdicion({ materia: null, semestre: numero })}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-tema border border-dashed border-texto-suave/50 px-3 py-2.5 text-sm font-semibold text-titulo hover:border-titulo"
              >
                <IconoAgregar width={16} height={16} aria-hidden="true" /> Agregar materia
                <span className="sr-only">al {nombreSemestre(numero).toLowerCase()}</span>
              </button>
            )}
          </section>
        ))}
      </div>

      {edicion && (
        <Modal
          titulo={edicion.materia ? 'Editar materia' : 'Nueva materia'}
          descripcion={
            edicion.materia
              ? `${edicion.materia.sigla} ${edicion.materia.nombre}. Plan ${plan.codigo}, ${nombreSemestre(edicion.materia.semestre).toLowerCase()}.`
              : `Plan ${plan.codigo}, ${nombreSemestre(edicion.semestre).toLowerCase()}.`
          }
          alCerrar={cerrar}
        >
          <FormMateria plan={plan} materia={edicion.materia} semestre={edicion.semestre} alTerminar={cerrar} />
        </Modal>
      )}
    </div>
  )
}
