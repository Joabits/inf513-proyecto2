import { zodResolver } from '@hookform/resolvers/zod'
import { type Control, type FieldErrors, type UseFormRegister, useFieldArray, useForm } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { FilaLista } from '@/compartido/ui/FilaLista'
import { IconoAgregar } from '@/compartido/ui/Iconos'
import { guardarProcesos } from '../api'
import { NIVELES } from '../niveles'
import { esquemaProcesos, MAXIMO_PROCESOS_POR_NIVEL, type DatosProcesos } from '../sgoe.esquema'
import { useGuardarSgoe } from '../useSgoe'
import type { InformacionSgoe, NivelProceso } from '../tipos'

const ORDEN: NivelProceso[] = ['estrategico', 'misional', 'soporte']

const aFormulario = (procesos: InformacionSgoe['procesos']): DatosProcesos => ({
  estrategico: procesos.estrategico.map(({ nombre }) => ({ nombre, paralelo: false })),
  misional: procesos.misional.map(({ nombre, paralelo }) => ({ nombre, paralelo })),
  soporte: procesos.soporte.map(({ nombre }) => ({ nombre, paralelo: false })),
})

const AYUDA: Record<NivelProceso, string> = {
  estrategico: 'Se muestran en una fila, arriba del mapa.',
  misional:
    'Los que no son paralelos forman la trayectoria del estudiante, en este orden y unidos con flechas. Los paralelos (investigación, extensión...) van debajo, con borde punteado.',
  soporte: 'Se muestran en una fila, abajo del mapa.',
}

function ListaNivel({
  nivel,
  control,
  register,
  errors,
}: {
  nivel: NivelProceso
  control: Control<DatosProcesos>
  register: UseFormRegister<DatosProcesos>
  errors: FieldErrors<DatosProcesos>
}) {
  const { fields, append, remove, move } = useFieldArray({ control, name: nivel })
  const { titulo } = NIVELES[nivel]

  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="text-base font-bold text-titulo">{titulo}</legend>
      <p className="text-sm text-texto-suave">{AYUDA[nivel]}</p>

      {fields.length === 0 && <p className="p-4 text-center text-sm text-texto-suave">Sin procesos en este nivel.</p>}

      <ol className="space-y-3">
        {fields.map((campo, i) => {
          const id = `${nivel}.${i}.nombre`
          const error = errors[nivel]?.[i]?.nombre?.message
          return (
            <FilaLista
              key={campo.id}
              numero={i + 1}
              total={fields.length}
              nombre={`el proceso ${i + 1} de ${titulo.toLowerCase()}`}
              alSubir={() => move(i, i - 1)}
              alBajar={() => move(i, i + 1)}
              alQuitar={() => remove(i)}
            >
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <Campo id={id} etiqueta="Nombre del proceso" error={error}>
                  <input id={id} aria-describedby={`${id}-info`} aria-invalid={!!error} className={CLASE_ENTRADA} {...register(`${nivel}.${i}.nombre`)} />
                </Campo>
                {nivel === 'misional' && (
                  <label className="flex items-center gap-2 pb-2.5 text-sm font-semibold text-titulo">
                    <input type="checkbox" className="h-4 w-4 accent-titulo" {...register(`misional.${i}.paralelo`)} />
                    Paralelo
                  </label>
                )}
              </div>
            </FilaLista>
          )
        })}
      </ol>

      <Boton
        type="button"
        variante="borde"
        disabled={fields.length >= MAXIMO_PROCESOS_POR_NIVEL}
        onClick={() => append({ nombre: '', paralelo: false })}
        className="flex items-center gap-2 text-sm"
      >
        <IconoAgregar width={16} height={16} />
        Agregar proceso
        <span className="font-normal text-texto-suave">
          ({fields.length} de {MAXIMO_PROCESOS_POR_NIVEL})
        </span>
      </Boton>
    </fieldset>
  )
}

/** SGOE: el mapa de procesos completo, por nivel. Se guarda todo junto, como se ve en la página. */
export function FormProcesos({ procesos }: { procesos: InformacionSgoe['procesos'] }) {
  const guardar = useGuardarSgoe(guardarProcesos)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosProcesos>({ resolver: zodResolver(esquemaProcesos), defaultValues: aFormulario(procesos) })

  const enviar = (datos: DatosProcesos) =>
    guardar.mutate(datos, { onSuccess: (sgoe) => reset(aFormulario(sgoe.procesos)), onError: (e) => aplicarErrores(e, setError) })

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-8 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-titulo">Mapa de procesos</h2>
        <p className="text-sm text-texto-suave">Los procesos estratégicos alimentan a los misionales y los de soporte los sostienen.</p>
      </div>

      {ORDEN.map((nivel) => (
        <ListaNivel key={nivel} nivel={nivel} control={control} register={register} errors={errors} />
      ))}

      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
