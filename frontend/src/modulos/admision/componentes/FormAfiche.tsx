import { zodResolver } from '@hookform/resolvers/zod'
import { isAxiosError } from 'axios'
import { useEffect, useState, type ChangeEvent } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type { ErroresValidacion } from '@/compartido/api/cliente'
import { mensajeDeError } from '@/compartido/api/errores'
import { Boton } from '@/compartido/ui/Boton'
import { useCambiosSinGuardar } from '@/compartido/ui/cambiosSinGuardar'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { IconoImagen } from '@/compartido/ui/Iconos'
import { esquemaAfiche, LIMITE_DESCRIPCION_AFICHE, type DatosAfiche } from '../admision.esquema'
import { AYUDA_AFICHE, problemaDeAfiche, TIPOS_AFICHE } from '../afiche'
import { editarAfiche, subirAfiche } from '../api'
import type { AficheAdmision, ModalidadConvocatoria } from '../tipos'
import { useGuardarAdmision } from '../useAdmision'

const EJEMPLO: Record<ModalidadConvocatoria, string> = {
  cup: 'Convocatoria al CUP I-2027, inscripciones del 10 de diciembre al 8 de enero, costo 700 Bs.',
  psa: 'Convocatoria al PSA I-2027 con las fechas de inscripción y el pago en la Caja Facultativa.',
}

/**
 * Va dentro de un <Modal>: sin `afiche` sube uno nuevo a la convocatoria de `modalidad` (imagen y descripción); con
 * `afiche` cambia solo su descripción. Para cambiar la imagen se elimina el afiche y se sube otro.
 */
export function FormAfiche({ modalidad, afiche, alTerminar }: { modalidad: ModalidadConvocatoria; afiche?: AficheAdmision; alTerminar: () => void }) {
  const subir = useGuardarAdmision(subirAfiche)
  const editar = useGuardarAdmision(editarAfiche)
  const guardando = subir.isPending || editar.isPending
  const [elegida, setElegida] = useState<{ archivo: File; url: string } | null>(null)
  const [errorImagen, setErrorImagen] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosAfiche>({ resolver: zodResolver(esquemaAfiche), defaultValues: { descripcion: afiche?.descripcion ?? '' } })
  const descripcion = useWatch({ control, name: 'descripcion' })

  // La imagen elegida no pasa por react-hook-form: también cuenta como cambio
  useCambiosSinGuardar(isDirty || !!elegida)

  // La vista previa usa una dirección temporal del navegador: se libera al cambiar de imagen o al cerrar
  useEffect(() => () => (elegida ? URL.revokeObjectURL(elegida.url) : undefined), [elegida])

  const elegir = async (evento: ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) return
    const url = URL.createObjectURL(archivo)
    const problema = await problemaDeAfiche(archivo, url)
    setErrorImagen(problema)
    if (problema) {
      URL.revokeObjectURL(url)
      return
    }
    setElegida({ archivo, url })
  }

  /** Cada error 422 va junto a su campo; el resto (por ejemplo, el máximo de afiches) va arriba de los botones. */
  const mostrarErrores = (error: unknown) => {
    const lista = isAxiosError<ErroresValidacion>(error) ? error.response?.data.errors : undefined
    if (!lista) {
      setError('root', { message: mensajeDeError(error) })
      return
    }
    for (const [campo, mensajes] of Object.entries(lista)) {
      if (campo === 'imagen') setErrorImagen(mensajes[0])
      else if (campo === 'descripcion') setError('descripcion', { message: mensajes[0] })
      else setError('root', { message: mensajes[0] })
    }
  }

  const enviar = ({ descripcion }: DatosAfiche) => {
    if (afiche) {
      editar.mutate({ id: afiche.id, descripcion }, { onSuccess: alTerminar, onError: mostrarErrores })
      return
    }
    if (!elegida) {
      setErrorImagen('Elige la imagen del afiche.')
      return
    }
    subir.mutate({ modalidad, archivo: elegida.archivo, descripcion }, { onSuccess: alTerminar, onError: mostrarErrores })
  }

  const vista = elegida?.url ?? afiche?.url

  return (
    // Si falta la descripción, también se avisa de la imagen que falta: los dos errores a la vez
    <form onSubmit={handleSubmit(enviar, () => !afiche && !elegida && setErrorImagen('Elige la imagen del afiche.'))} noValidate className="space-y-5">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        {vista ? (
          <img
            src={vista}
            alt={elegida ? 'Vista previa del afiche elegido' : (afiche?.descripcion ?? '')}
            className="aspect-[4/5] w-32 shrink-0 rounded-tema border border-borde-tarjeta bg-superficie object-cover object-top sm:w-40"
          />
        ) : (
          <div aria-hidden="true" className="grid aspect-[4/5] w-32 shrink-0 place-items-center rounded-tema border border-dashed border-borde bg-superficie text-texto-suave sm:w-40">
            <IconoImagen width={28} height={28} />
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-2">
          {afiche ? (
            <p className="text-sm text-texto-suave">Para cambiar la imagen, elimina este afiche y sube otro.</p>
          ) : (
            <>
              <label
                htmlFor="afiche-imagen"
                className={`inline-flex cursor-pointer items-center gap-2 rounded-tema border border-borde px-4 py-2 text-sm font-semibold text-titulo transition-colors hover:border-primario has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primario ${
                  guardando ? 'pointer-events-none opacity-60' : ''
                }`}
              >
                <IconoImagen width={16} height={16} aria-hidden="true" />
                {elegida ? 'Elegir otra imagen' : 'Elegir la imagen'}
                <input id="afiche-imagen" type="file" accept={TIPOS_AFICHE} className="sr-only" onChange={elegir} aria-describedby="afiche-imagen-info" />
              </label>
              <div id="afiche-imagen-info" className="text-sm">
                {errorImagen ? (
                  <p role="alert" className="font-semibold text-acento">
                    {errorImagen}
                  </p>
                ) : (
                  <p className="text-texto-suave">{AYUDA_AFICHE}</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <Campo
        id="afiche-descripcion"
        etiqueta="¿Qué dice el afiche?"
        ayuda={`La leen los lectores de pantalla en lugar de la imagen: escribe lo principal. Por ejemplo: ${EJEMPLO[modalidad]}`}
        error={errors.descripcion?.message}
        usados={descripcion?.length}
        limite={LIMITE_DESCRIPCION_AFICHE}
      >
        <textarea
          id="afiche-descripcion"
          rows={3}
          aria-describedby="afiche-descripcion-info"
          aria-invalid={!!errors.descripcion}
          className={CLASE_ENTRADA}
          {...register('descripcion')}
        />
      </Campo>

      {errors.root && (
        <p role="alert" className="text-sm font-semibold text-acento">
          {errors.root.message}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <Boton type="button" variante="borde" onClick={alTerminar} disabled={guardando}>
          Cancelar
        </Boton>
        <Boton type="submit" disabled={guardando}>
          {guardando ? 'Guardando...' : afiche ? 'Guardar descripción' : 'Agregar afiche'}
        </Boton>
      </div>
    </form>
  )
}
