import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { FilaLista } from '@/compartido/ui/FilaLista'
import { IconoAgregar } from '@/compartido/ui/Iconos'
import { guardarCompromisos } from '../api'
import { esquemaCompromisos, MAXIMO_COMPROMISOS, type DatosCompromisos } from '../sgoe.esquema'
import { useGuardarSgoe } from '../useSgoe'
import type { CompromisoSgoe } from '../tipos'

const aFormulario = (compromisos: CompromisoSgoe[]): DatosCompromisos => ({
  compromisos: compromisos.map(({ titulo, descripcion }) => ({ titulo, descripcion })),
})

/** SGOE: los compromisos de la Política de Gestión Organizacional, en el orden en que se muestran. */
export function FormCompromisos({ compromisos }: { compromisos: CompromisoSgoe[] }) {
  const guardar = useGuardarSgoe(guardarCompromisos)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosCompromisos>({ resolver: zodResolver(esquemaCompromisos), defaultValues: aFormulario(compromisos) })
  const { fields, append, remove, move } = useFieldArray({ control, name: 'compromisos' })

  const enviar = (datos: DatosCompromisos) =>
    guardar.mutate(datos, { onSuccess: (sgoe) => reset(aFormulario(sgoe.compromisos)), onError: (e) => aplicarErrores(e, setError) })

  const entrada = (i: number, campo: 'titulo' | 'descripcion') => ({
    id: `compromisos.${i}.${campo}`,
    'aria-describedby': `compromisos.${i}.${campo}-info`,
    'aria-invalid': !!errors.compromisos?.[i]?.[campo],
    className: CLASE_ENTRADA,
    ...register(`compromisos.${i}.${campo}`),
  })

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-titulo">Compromisos de la política</h2>
        <p className="text-sm text-texto-suave">Cada compromiso tiene un área (el título) y lo que la Carrera se compromete a hacer en ella.</p>
      </div>

      {fields.length === 0 && <p className="p-6 text-center text-sm text-texto-suave">No hay compromisos: la página mostrará solo el texto de la política.</p>}

      <ol className="space-y-3">
        {fields.map((campo, i) => {
          const error = errors.compromisos?.[i]
          return (
            <FilaLista
              key={campo.id}
              numero={i + 1}
              total={fields.length}
              nombre={`el compromiso ${i + 1}`}
              alSubir={() => move(i, i - 1)}
              alBajar={() => move(i, i + 1)}
              alQuitar={() => remove(i)}
            >
              <div className="grid gap-3">
                <Campo id={`compromisos.${i}.titulo`} etiqueta="Área" error={error?.titulo?.message}>
                  <input {...entrada(i, 'titulo')} />
                </Campo>
                <Campo id={`compromisos.${i}.descripcion`} etiqueta="Compromiso" error={error?.descripcion?.message}>
                  <textarea rows={2} {...entrada(i, 'descripcion')} />
                </Campo>
              </div>
            </FilaLista>
          )
        })}
      </ol>

      <Boton
        type="button"
        variante="borde"
        disabled={fields.length >= MAXIMO_COMPROMISOS}
        onClick={() => append({ titulo: '', descripcion: '' })}
        className="flex items-center gap-2 text-sm"
      >
        <IconoAgregar width={16} height={16} />
        Agregar compromiso
        <span className="font-normal text-texto-suave">
          ({fields.length} de {MAXIMO_COMPROMISOS})
        </span>
      </Boton>

      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
