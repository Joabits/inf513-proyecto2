import { Link, useParams, useSearchParams } from 'react-router'
import { usePermiso } from '@/compartido/sesion/usePermiso'
import { Boton } from '@/compartido/ui/Boton'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoAnterior, IconoExterno } from '@/compartido/ui/Iconos'
import { Pestanas } from '@/compartido/ui/Pestanas'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { EditorMalla } from '../componentes/EditorMalla'
import { EstadoPlan } from '../componentes/EstadoPlan'
import { FormDatosPlan } from '../componentes/FormDatosPlan'
import { usePlan } from '../useMalla'

const SECCIONES = [
  { id: 'malla', titulo: 'Malla' },
  { id: 'datos', titulo: 'Datos del plan' },
]

/** Panel › Malla curricular › un plan: su malla editable y sus datos generales. */
export function EditarPlan() {
  const id = Number(useParams().id)
  const { data: plan, isPending, isError, refetch } = usePlan(id)
  const editable = usePermiso('informacion_academica.editar')
  const [parametros, setParametros] = useSearchParams()
  const pedida = parametros.get('seccion')
  const activa = SECCIONES.some((s) => s.id === pedida) ? pedida! : SECCIONES[0].id

  return (
    <div>
      <Link to="/gestion/malla-curricular" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-titulo hover:underline">
        <IconoAnterior width={16} height={16} aria-hidden="true" /> Planes de estudio
      </Link>

      {isPending && <EstadoCarga />}

      {isError && (
        <div className="space-y-4 text-center">
          <MensajeError texto="No se pudo cargar el plan de estudios." />
          <Boton variante="borde" onClick={() => refetch()}>
            Reintentar
          </Boton>
        </div>
      )}

      {plan && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-x-6">
            <TituloPagina
              titulo={`Plan ${plan.codigo}`}
              subtitulo={`${plan.total_materias} materias · ${plan.total_creditos} créditos · ${plan.semestres} semestres`}
            />
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <EstadoPlan estado={plan.estado} />
              {plan.estado !== 'borrador' && (
                <Link
                  to={plan.estado === 'vigente' ? '/malla-curricular' : `/malla-curricular?plan=${encodeURIComponent(plan.codigo)}`}
                  target="_blank"
                  className="inline-flex items-center gap-2 rounded-tema border border-borde px-4 py-2 text-sm font-semibold text-titulo transition-colors hover:border-titulo"
                >
                  Ver en la página <IconoExterno width={16} height={16} />
                </Link>
              )}
            </div>
          </div>

          {plan.estado === 'borrador' && (
            <p className="mb-6 rounded-tema border border-dashed border-texto-suave/50 p-4 text-sm text-texto-suave">
              Este plan es un borrador: los cambios no se ven en la página. Cuando esté listo, publíquelo desde la lista de planes.
            </p>
          )}
          {plan.estado !== 'borrador' && editable && (
            <p className="mb-6 rounded-tema border border-borde bg-superficie p-4 text-sm text-texto">
              Este plan está publicado: cada cambio se ve en la página apenas se guarda.
            </p>
          )}

          <Pestanas
            etiqueta="Secciones del plan de estudios"
            opciones={SECCIONES}
            activa={activa}
            alCambiar={(seccion) => setParametros({ seccion }, { replace: true })}
          />

          <div role="tabpanel" id="panel-malla" aria-labelledby="pestana-malla" hidden={activa !== 'malla'} className="pt-6">
            <EditorMalla plan={plan} editable={editable} />
          </div>
          <div role="tabpanel" id="panel-datos" aria-labelledby="pestana-datos" hidden={activa !== 'datos'} className="pt-6">
            <fieldset disabled={!editable} className="min-w-0">
              <FormDatosPlan key={plan.id} plan={plan} />
            </fieldset>
          </div>
        </>
      )}
    </div>
  )
}
