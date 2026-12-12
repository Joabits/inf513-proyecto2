import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { SelectorCampo } from '@/compartido/ui/Selector'
import { actualizarPlan } from '../api'
import { esquemaPlan, MAXIMO_SEMESTRES, type DatosPlan } from '../malla.esquema'
import type { PlanDetalle } from '../tipos'
import { useGuardarPlan } from '../useMalla'

const valoresDe = (plan: PlanDetalle): DatosPlan => ({
  codigo: plan.codigo,
  descripcion: plan.descripcion ?? '',
  nivel: plan.nivel,
  sistema: plan.sistema,
  semestres: String(plan.semestres),
  titulaciones: plan.titulaciones ?? '',
  nota_graduacion: plan.nota_graduacion ?? '',
})

const DURACIONES = Array.from({ length: MAXIMO_SEMESTRES }, (_, i) => ({ valor: String(i + 1), etiqueta: `${i + 1} ${i ? 'semestres' : 'semestre'}` }))

/** Datos generales del plan: los que muestra la página arriba de la malla. */
export function FormDatosPlan({ plan }: { plan: PlanDetalle }) {
  const guardar = useGuardarPlan(plan.id, (datos: DatosPlan) => actualizarPlan(plan.id, datos))
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosPlan>({ resolver: zodResolver(esquemaPlan), defaultValues: valoresDe(plan) })
  const valores = useWatch({ control })

  const enviar = (datos: DatosPlan) =>
    guardar.mutate(datos, { onSuccess: (actualizado) => reset(valoresDe(actualizado)), onError: (e) => aplicarErrores(e, setError) })

  const entrada = (campo: Exclude<keyof DatosPlan, 'semestres'>) => ({
    id: `plan-${campo}`,
    'aria-describedby': `plan-${campo}-info`,
    'aria-invalid': !!errors[campo],
    className: CLASE_ENTRADA,
    ...register(campo),
  })

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Campo id="plan-codigo" etiqueta="Código del plan" error={errors.codigo?.message}>
          <input placeholder="101-4" {...entrada('codigo')} />
        </Campo>
        <Campo id="plan-nivel" etiqueta="Nivel" error={errors.nivel?.message}>
          <input placeholder="Licenciatura" {...entrada('nivel')} />
        </Campo>
        <Campo id="plan-sistema" etiqueta="Régimen" error={errors.sistema?.message}>
          <input placeholder="Semestralizado" {...entrada('sistema')} />
        </Campo>
        <Campo id="plan-semestres" etiqueta="Duración" error={errors.semestres?.message}>
          <SelectorCampo control={control} name="semestres" id="plan-semestres" opciones={DURACIONES} />
        </Campo>
      </div>

      <Campo
        id="plan-descripcion"
        etiqueta="A quién se aplica"
        opcional
        ayuda="Se muestra arriba de la malla. Por ejemplo: «Para quienes ingresan desde la gestión I-2027»."
        error={errors.descripcion?.message}
        usados={valores.descripcion?.length}
        limite={300}
      >
        <input {...entrada('descripcion')} />
      </Campo>

      <div className="grid gap-5 lg:grid-cols-2">
        <Campo
          id="plan-titulaciones"
          etiqueta="Titulaciones intermedias"
          opcional
          ayuda="Una por línea."
          error={errors.titulaciones?.message}
          usados={valores.titulaciones?.length}
          limite={1000}
        >
          <textarea rows={4} {...entrada('titulaciones')} />
        </Campo>
        <Campo
          id="plan-nota_graduacion"
          etiqueta="Nota sobre la graduación"
          opcional
          ayuda="Se muestra debajo de la malla."
          error={errors.nota_graduacion?.message}
          usados={valores.nota_graduacion?.length}
          limite={1000}
        >
          <textarea rows={4} {...entrada('nota_graduacion')} />
        </Campo>
      </div>

      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
