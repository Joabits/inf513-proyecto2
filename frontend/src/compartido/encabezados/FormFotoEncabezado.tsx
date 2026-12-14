import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import type { UseMutationResult } from '@tanstack/react-query'
import { mensajeDeError } from '@/compartido/api/errores'
import { FOTOS_ENCABEZADO } from '@/compartido/encabezados/fotosEncabezado'
import { AYUDA_FOTO_ENCABEZADO, problemaDeFotoEncabezado } from '@/compartido/encabezados/revisarFoto'
import { Boton } from '@/compartido/ui/Boton'
import { BotonConfirmar } from '@/compartido/ui/BotonConfirmar'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { IconoEliminar, IconoImagen } from '@/compartido/ui/Iconos'

const LIMITE_DESCRIPCION = 150

export interface FotoElegida {
  archivo: File
  descripcion: string
}

interface Props {
  /** Prefijo de los id del formulario: «sgoe» da «sgoe-foto» y «sgoe-foto_descripcion» */
  id: string
  /** Página donde va la foto: de ahí sale la predeterminada (FOTOS_ENCABEZADO) */
  ruta: string
  /** La foto que subió la Carrera y lo que se ve en ella, o null si la página usa la predeterminada */
  foto: string | null
  descripcion: string | null
  /** Ejemplo para la ayuda de la descripción */
  ejemplo: string
  editable: boolean
  subir: UseMutationResult<unknown, Error, FotoElegida>
  quitar: UseMutationResult<unknown, Error, void>
}

/**
 * La foto que va al costado del título de una página del portal (SGOE, prácticas), como en las demás secciones.
 * Mientras la Carrera no suba una, se muestra la predeterminada.
 */
export function FormFotoEncabezado({ id, ruta, foto: propia, descripcion: descripcionPropia, ejemplo, editable, subir, quitar }: Props) {
  const predeterminada = FOTOS_ENCABEZADO[ruta]
  const [elegida, setElegida] = useState<{ archivo: File; url: string } | null>(null)
  const [descripcion, setDescripcion] = useState('')
  const [problema, setProblema] = useState<string | null>(null)

  // La vista previa usa una dirección temporal del navegador: se libera al cambiar de foto o salir
  useEffect(() => () => (elegida ? URL.revokeObjectURL(elegida.url) : undefined), [elegida])

  const elegir = async (evento: ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) return
    const url = URL.createObjectURL(archivo)
    const error = await problemaDeFotoEncabezado(archivo, url)
    subir.reset()
    setProblema(error)
    if (error) {
      URL.revokeObjectURL(url)
      return
    }
    setElegida({ archivo, url })
  }

  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    if (!elegida) return
    if (descripcion.trim().length < 10) {
      setProblema('Describe en pocas palabras qué se ve en la foto (al menos 10 caracteres).')
      return
    }
    setProblema(null)
    subir.mutate(
      { archivo: elegida.archivo, descripcion: descripcion.trim() },
      {
        onSuccess: () => {
          setElegida(null)
          setDescripcion('')
        },
      },
    )
  }

  const vista = elegida
    ? { src: elegida.url, alt: 'Vista previa de la foto elegida' }
    : propia
      ? { src: propia, alt: descripcionPropia ?? '' }
      : predeterminada
  const error = problema ?? (subir.isError ? mensajeDeError(subir.error) : quitar.isError ? mensajeDeError(quitar.error) : null)

  return (
    <form onSubmit={enviar} noValidate className="rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <h2 className="text-lg font-bold text-titulo">Foto del encabezado</h2>
      <p className="text-sm text-texto-suave">
        Va al costado del título de la página, como en las demás secciones del portal. Mientras no subas una, se muestra la predeterminada.
      </p>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
        <figure>
          <img src={vista.src} alt={vista.alt} className="aspect-[16/10] w-full rounded-tema object-cover sombra-suave" />
          <figcaption className="mt-2 text-sm text-texto-suave">
            {elegida ? 'Vista previa: todavía no está guardada.' : propia ? `En la página: ${descripcionPropia}` : 'En la página: la foto predeterminada.'}
          </figcaption>
        </figure>

        {editable && (
          <div className="space-y-5">
            <div>
              <label
                htmlFor={`${id}-foto`}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-tema border border-borde px-4 py-2 text-sm font-semibold text-titulo transition-colors hover:border-primario has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primario ${subir.isPending ? 'pointer-events-none opacity-60' : ''}`}
              >
                <IconoImagen width={16} height={16} aria-hidden="true" />
                {elegida ? 'Elegir otra foto' : propia ? 'Cambiar la foto' : 'Elegir una foto'}
                <input id={`${id}-foto`} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={elegir} aria-describedby={`${id}-foto-ayuda`} />
              </label>
              <p id={`${id}-foto-ayuda`} className="mt-2 text-sm text-texto-suave">
                {AYUDA_FOTO_ENCABEZADO}
              </p>
            </div>

            {elegida && (
              <Campo
                id={`${id}-foto_descripcion`}
                etiqueta="¿Qué se ve en la foto?"
                ayuda={`La leen los lectores de pantalla en lugar de la foto. Por ejemplo: ${ejemplo}.`}
                usados={descripcion.length}
                limite={LIMITE_DESCRIPCION}
              >
                <input
                  id={`${id}-foto_descripcion`}
                  aria-describedby={`${id}-foto_descripcion-info`}
                  maxLength={LIMITE_DESCRIPCION}
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  className={CLASE_ENTRADA}
                />
              </Campo>
            )}

            {error && (
              <p role="alert" className="text-sm font-semibold text-acento">
                {error}
              </p>
            )}
            {(subir.isSuccess || quitar.isSuccess) && !elegida && !error && (
              <p role="status" className="text-sm font-semibold text-titulo">
                {subir.isSuccess ? 'Foto guardada: ya se ve en la página.' : 'La página volvió a la foto predeterminada.'}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              {elegida && (
                <>
                  <Boton type="submit" disabled={subir.isPending}>
                    {subir.isPending ? 'Guardando...' : 'Guardar foto'}
                  </Boton>
                  <Boton type="button" variante="borde" onClick={() => setElegida(null)} disabled={subir.isPending}>
                    Cancelar
                  </Boton>
                </>
              )}
              {!elegida && propia && (
                <BotonConfirmar
                  pregunta="¿Volver a la foto predeterminada?"
                  confirmar="Sí, volver"
                  ocupado={quitar.isPending}
                  alConfirmar={() => {
                    subir.reset()
                    quitar.mutate(undefined)
                  }}
                >
                  <IconoEliminar width={16} height={16} /> Volver a la predeterminada
                </BotonConfirmar>
              )}
            </div>
          </div>
        )}
      </div>
    </form>
  )
}
