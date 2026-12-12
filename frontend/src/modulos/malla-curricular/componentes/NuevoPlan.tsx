import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { aplicarErrores } from '@/compartido/api/errores'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { SelectorCampo } from '@/compartido/ui/Selector'
import { crearPlan } from '../api'
import { esquemaNuevoPlan, type DatosNuevoPlan } from '../malla.esquema'
import type { PlanResumen } from '../tipos'
import { useCambiarPlanes } from '../useMalla'

/** Plan nuevo en borrador: copia de un plan existente (lo común: el nuevo parte del vigente) o con la malla vacía. */
export function NuevoPlan({ planes, alCancelar }: { planes: PlanResumen[]; alCancelar: () => void }) {
  const navegar = useNavigate()
  const crear = useCambiarPlanes(crearPlan)
  const vigente = planes.find((p) => p.estado === 'vigente')
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<DatosNuevoPlan>({ resolver: zodResolver(esquemaNuevoPlan), defaultValues: { codigo: '', copiar_de: vigente ? String(vigente.id) : '' } })

  const enviar = (datos: DatosNuevoPlan) =>
    crear.mutate(datos, { onSuccess: (plan) => navegar(`/gestion/malla-curricular/${plan.id}`), onError: (e) => aplicarErrores(e, setError) })

  const opciones = [
    ...planes.map((p) => ({ valor: String(p.id), etiqueta: `Copiar el plan ${p.codigo} (${p.total_materias} materias)` })),
    { valor: '', etiqueta: 'Empezar con la malla vacía' },
  ]

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="mb-8 space-y-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-titulo">Nuevo plan de estudios</h2>
        <p className="text-sm text-texto-suave">Se crea como borrador: no se ve en la página hasta que lo publique.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <Campo id="nuevo-codigo" etiqueta="Código del plan" error={errors.codigo?.message}>
          <input id="nuevo-codigo" placeholder="101-5" aria-invalid={!!errors.codigo} aria-describedby="nuevo-codigo-info" className={CLASE_ENTRADA} {...register('codigo')} />
        </Campo>
        <Campo id="nuevo-copiar_de" etiqueta="Malla inicial" error={errors.copiar_de?.message}>
          <SelectorCampo control={control} name="copiar_de" id="nuevo-copiar_de" opciones={opciones} />
        </Campo>
      </div>
      {errors.root?.message && <p className="text-sm font-semibold text-acento">{errors.root.message}</p>}
      <div className="flex flex-wrap gap-2">
        <Boton type="submit" disabled={crear.isPending}>
          {crear.isPending ? 'Creando...' : 'Crear plan'}
        </Boton>
        <Boton type="button" variante="borde" onClick={alCancelar}>
          Cancelar
        </Boton>
      </div>
    </form>
  )
}
