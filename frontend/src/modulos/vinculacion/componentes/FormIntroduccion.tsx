import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { introduccionSchema, LIMITE_INTRODUCCION, type DatosIntroduccion } from '../esquema/vinculacionSchema'
import { useActualizarContenido } from '../hooks/useVinculacion'

/** Texto que la página «Convenios y vinculación» muestra antes de la lista. */
export function FormIntroduccion({ presentacion }: { presentacion: string | null }) {
  const guardar = useActualizarContenido()
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosIntroduccion>({ resolver: zodResolver(introduccionSchema), defaultValues: { presentacion: presentacion ?? '' } })
  const texto = useWatch({ control, name: 'presentacion' })

  const enviar = (datos: DatosIntroduccion) =>
    guardar.mutate(datos, {
      onSuccess: (contenido) => reset({ presentacion: contenido.presentacion ?? '' }),
      onError: (e) => aplicarErrores(e, setError),
    })

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-4 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <Campo
        id="vinculacion-presentacion"
        etiqueta="Texto de introducción"
        ayuda="Se muestra arriba de la lista, en la página pública. Deja una línea en blanco para separar párrafos. Si lo dejas vacío, la página no muestra introducción."
        opcional
        error={errors.presentacion?.message}
        usados={texto?.length}
        limite={LIMITE_INTRODUCCION}
      >
        <textarea
          rows={3}
          id="vinculacion-presentacion"
          aria-describedby="vinculacion-presentacion-info"
          aria-invalid={!!errors.presentacion}
          className={CLASE_ENTRADA}
          {...register('presentacion')}
        />
      </Campo>
      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
