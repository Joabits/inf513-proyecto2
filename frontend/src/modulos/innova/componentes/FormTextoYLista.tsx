import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm, useWatch, type UseFormSetError } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { FilaLista } from '@/compartido/ui/FilaLista'
import { IconoAgregar } from '@/compartido/ui/Iconos'
import type { esquemaContratacion, DatosTextoYLista } from '../innova.esquema'
import type { ElementoInnova, InformacionInnova } from '../tipos'
import { useGuardarInnova } from '../useInnova'

export interface SeccionTextoYLista {
  /** Prefijo de los id del formulario */
  id: string
  titulo: string
  descripcion: string
  etiquetaTexto: string
  ayudaTexto: string
  /** Singular, para los botones y las etiquetas: «etapa», «área» */
  elemento: string
  /** Para los botones de cada fila: «Subir la etapa 2», «Quitar el área 1» */
  articulo: 'el' | 'la'
  /** «Agregar etapa», «Agregar área» */
  agregar: string
  vacia: string
  maximo: number
  esquema: typeof esquemaContratacion
  guardar: (datos: DatosTextoYLista) => Promise<InformacionInnova>
  /** Nombres que usa el Request de Laravel: sus errores se muestran en el campo que corresponde */
  claves: { texto: string; lista: string }
  /** El texto y la lista de esta sección en la respuesta de la API */
  leer: (info: InformacionInnova) => { texto: string | null; elementos: ElementoInnova[] }
}

/** «Cómo contratar» y «Postúlate a INNOVA»: un texto y una lista de nombres que se guarda completa, en orden. */
const valoresDe = ({ texto, elementos }: ReturnType<SeccionTextoYLista['leer']>): DatosTextoYLista => ({
  texto: texto ?? '',
  elementos: elementos.map(({ nombre }) => ({ nombre })),
})

export function FormTextoYLista({ seccion, info }: { seccion: SeccionTextoYLista; info: InformacionInnova }) {
  const { id, titulo, descripcion, etiquetaTexto, ayudaTexto, elemento, agregar, vacia, maximo, esquema, claves, leer } = seccion
  const guardar = useGuardarInnova(seccion.guardar)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosTextoYLista>({ resolver: zodResolver(esquema), defaultValues: valoresDe(leer(info)) })
  const { fields, append, remove, move } = useFieldArray({ control, name: 'elementos' })
  const textoActual = useWatch({ control, name: 'texto' })

  // «contratacion» → texto; «etapas.2.nombre» → elementos.2.nombre
  const renombrar: UseFormSetError<DatosTextoYLista> = (campo, error) =>
    setError((campo === claves.texto ? 'texto' : String(campo).replace(new RegExp(`^${claves.lista}\\.`), 'elementos.')) as typeof campo, error)

  const enviar = (datos: DatosTextoYLista) =>
    guardar.mutate(datos, {
      onSuccess: (nueva) => reset(valoresDe(leer(nueva))),
      onError: (e) => aplicarErrores(e, renombrar),
    })

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-titulo">{titulo}</h2>
        <p className="text-sm text-texto-suave">{descripcion}</p>
      </div>

      <Campo id={`${id}-texto`} etiqueta={etiquetaTexto} ayuda={ayudaTexto} opcional error={errors.texto?.message} usados={textoActual?.length} limite={1000}>
        <textarea
          rows={3}
          id={`${id}-texto`}
          aria-describedby={`${id}-texto-info`}
          aria-invalid={!!errors.texto}
          className={CLASE_ENTRADA}
          {...register('texto')}
        />
      </Campo>

      {fields.length === 0 && <p className="p-6 text-center text-sm text-texto-suave">{vacia}</p>}

      <ol className="space-y-3">
        {fields.map((campo, i) => (
          <FilaLista
            key={campo.id}
            numero={i + 1}
            total={fields.length}
            nombre={`${seccion.articulo} ${elemento} ${i + 1}`}
            alSubir={() => move(i, i - 1)}
            alBajar={() => move(i, i + 1)}
            alQuitar={() => remove(i)}
          >
            <Campo id={`${id}.${i}.nombre`} etiqueta={elemento[0].toUpperCase() + elemento.slice(1)} error={errors.elementos?.[i]?.nombre?.message}>
              <input
                id={`${id}.${i}.nombre`}
                aria-describedby={`${id}.${i}.nombre-info`}
                aria-invalid={!!errors.elementos?.[i]?.nombre}
                className={CLASE_ENTRADA}
                {...register(`elementos.${i}.nombre`)}
              />
            </Campo>
          </FilaLista>
        ))}
      </ol>

      <Boton type="button" variante="borde" disabled={fields.length >= maximo} onClick={() => append({ nombre: '' })} className="flex items-center gap-2 text-sm">
        <IconoAgregar width={16} height={16} />
        {agregar}
        <span className="font-normal text-texto-suave">
          ({fields.length} de {maximo})
        </span>
      </Boton>

      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
