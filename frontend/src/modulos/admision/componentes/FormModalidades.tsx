import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { FilaLista } from '@/compartido/ui/FilaLista'
import { IconoAgregar } from '@/compartido/ui/Iconos'
import { esquemaModalidades, MAXIMO_MODALIDADES, type DatosModalidades } from '../admision.esquema'
import { guardarModalidades } from '../api'
import type { ModalidadIngreso } from '../tipos'
import { useGuardarAdmision } from '../useAdmision'

const aFormulario = (modalidades: ModalidadIngreso[]): DatosModalidades => ({
  modalidades: modalidades.map(({ nombre, descripcion }) => ({ nombre, descripcion })),
})

/** Admisión: las modalidades de ingreso de la UAGRM (PSA, CUP, admisiones especiales...), en el orden en que se muestran. */
export function FormModalidades({ modalidades }: { modalidades: ModalidadIngreso[] }) {
  const guardar = useGuardarAdmision(guardarModalidades)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosModalidades>({ resolver: zodResolver(esquemaModalidades), defaultValues: aFormulario(modalidades) })
  const { fields, append, remove, move } = useFieldArray({ control, name: 'modalidades' })

  const enviar = (datos: DatosModalidades) =>
    guardar.mutate(datos, { onSuccess: (nueva) => reset(aFormulario(nueva.modalidades)), onError: (e) => aplicarErrores(e, setError) })

  const entrada = (i: number, campo: 'nombre' | 'descripcion') => ({
    id: `modalidades.${i}.${campo}`,
    'aria-describedby': `modalidades.${i}.${campo}-info`,
    'aria-invalid': !!errors.modalidades?.[i]?.[campo],
    className: CLASE_ENTRADA,
    ...register(`modalidades.${i}.${campo}`),
  })

  const errorLista = errors.modalidades?.message ?? errors.modalidades?.root?.message

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-titulo">Modalidades de ingreso</h2>
        <p className="text-sm text-texto-suave">Las formas de entrar a la Carrera (PSA, CUP, admisiones especiales...). Se muestran como tarjetas, en este orden.</p>
      </div>

      {fields.length === 0 && <p className="p-6 text-center text-sm text-texto-suave">No hay modalidades: la página no muestra esta sección.</p>}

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

      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
