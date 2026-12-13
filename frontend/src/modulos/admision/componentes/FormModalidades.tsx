import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { FilaLista } from '@/compartido/ui/FilaLista'
import { IconoAgregar } from '@/compartido/ui/Iconos'
import { esquemaPresentacion, LIMITE_PRESENTACION, MAXIMO_MODALIDADES, type DatosPresentacion } from '../admision.esquema'
import { guardarPresentacion } from '../api'
import type { InformacionAdmision } from '../tipos'
import { useGuardarAdmision } from '../useAdmision'

const LEYENDA = 'text-base font-bold text-titulo'

const aFormulario = ({ contenido, modalidades }: InformacionAdmision): DatosPresentacion => ({
  presentacion: contenido?.presentacion ?? '',
  modalidades: modalidades.map(({ nombre, descripcion }) => ({ nombre, descripcion })),
})

/**
 * Admisión: lo que es de la página, una sola vez para el CUP y el PSA. La presentación que va arriba y las modalidades
 * de ingreso de la UAGRM (PSA, CUP, admisiones especiales...), en el orden en que se muestran.
 */
export function FormModalidades({ info }: { info: InformacionAdmision }) {
  const guardar = useGuardarAdmision(guardarPresentacion)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosPresentacion>({ resolver: zodResolver(esquemaPresentacion), defaultValues: aFormulario(info) })
  const { fields, append, remove, move } = useFieldArray({ control, name: 'modalidades' })
  const presentacion = useWatch({ control, name: 'presentacion' })

  const enviar = (datos: DatosPresentacion) =>
    guardar.mutate(datos, { onSuccess: (nueva) => reset(aFormulario(nueva)), onError: (e) => aplicarErrores(e, setError) })

  const entrada = (i: number, campo: 'nombre' | 'descripcion') => ({
    id: `modalidades.${i}.${campo}`,
    'aria-describedby': `modalidades.${i}.${campo}-info`,
    'aria-invalid': !!errors.modalidades?.[i]?.[campo],
    className: CLASE_ENTRADA,
    ...register(`modalidades.${i}.${campo}`),
  })

  const errorLista = errors.modalidades?.message ?? errors.modalidades?.root?.message

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-8 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-titulo">Presentación y modalidades</h2>
        <p className="text-sm text-texto-suave">Son de la página, no de una convocatoria: se muestran igual con el CUP, con el PSA o sin ninguna publicada.</p>
      </div>

      <Campo
        id="admision-presentacion"
        etiqueta="Presentación"
        opcional
        ayuda="Va al inicio de la página, antes de las convocatorias. Deja una línea en blanco para separar párrafos."
        error={errors.presentacion?.message}
        usados={presentacion?.length}
        limite={LIMITE_PRESENTACION}
      >
        <textarea
          id="admision-presentacion"
          rows={4}
          aria-describedby="admision-presentacion-info"
          aria-invalid={!!errors.presentacion}
          className={CLASE_ENTRADA}
          {...register('presentacion')}
        />
      </Campo>

      <fieldset className="min-w-0 space-y-3">
        <legend className={LEYENDA}>Modalidades de ingreso</legend>
        <p className="text-sm text-texto-suave">Las formas de entrar a la Carrera (PSA, CUP, admisiones especiales...). Se muestran como tarjetas, en este orden.</p>

        {fields.length === 0 && <p className="p-4 text-center text-sm text-texto-suave">No hay modalidades: la página no muestra esta sección.</p>}

        <ol className="space-y-3">
          {fields.map((campo, i) => {
            const error = errors.modalidades?.[i]
            return (
              <FilaLista
                key={campo.id}
                numero={i + 1}
                total={fields.length}
                nombre={`la modalidad ${i + 1}`}
                alSubir={() => move(i, i - 1)}
                alBajar={() => move(i, i + 1)}
                alQuitar={() => remove(i)}
              >
                <div className="grid gap-3">
                  <Campo id={`modalidades.${i}.nombre`} etiqueta="Modalidad" error={error?.nombre?.message}>
                    <input {...entrada(i, 'nombre')} />
                  </Campo>
                  <Campo id={`modalidades.${i}.descripcion`} etiqueta="En qué consiste" error={error?.descripcion?.message}>
                    <textarea rows={3} {...entrada(i, 'descripcion')} />
                  </Campo>
                </div>
              </FilaLista>
            )
          })}
        </ol>

        {errorLista && (
          <p role="alert" className="text-sm font-semibold text-acento">
            {errorLista}
          </p>
        )}

        <Boton
          type="button"
          variante="borde"
          disabled={fields.length >= MAXIMO_MODALIDADES}
          onClick={() => append({ nombre: '', descripcion: '' })}
          className="flex items-center gap-2 text-sm"
        >
          <IconoAgregar width={16} height={16} />
          Agregar modalidad
          <span className="font-normal text-texto-suave">
            ({fields.length} de {MAXIMO_MODALIDADES})
          </span>
        </Boton>
      </fieldset>

      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
