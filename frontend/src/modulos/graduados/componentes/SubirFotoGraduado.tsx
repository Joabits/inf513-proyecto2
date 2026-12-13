import { useId, useState, type ChangeEvent } from 'react'
import { mensajeDeError } from '@/compartido/api/errores'
import { BotonConfirmar } from '@/compartido/ui/BotonConfirmar'
import { IconoEliminar, IconoImagen } from '@/compartido/ui/Iconos'
import { AYUDA_FOTO, problemaDeFoto } from '../foto'
import { useMiFotoGraduado } from '../hooks/useGraduados'
import type { Graduado } from '../tipos'
import { FotoGraduado } from './FotoGraduado'

/**
 * «Mis datos de graduado»: la foto para el Directorio de Graduados, que se guarda apenas se elige, aparte del formulario.
 * Antes de guardar sus datos por primera vez no hay registro al que ponérsela. (En el panel, la Carrera la elige dentro
 * del formulario del graduado y se sube al guardar.)
 */
export function SubirFotoGraduado({ graduado }: { graduado: Graduado | null }) {
  const foto = useMiFotoGraduado()
  const [problema, setProblema] = useState<string | null>(null)
  const id = useId()
  const fotoActual = graduado?.foto

  const elegir = async (evento: ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!archivo) return
    const error = await problemaDeFoto(archivo)
    setProblema(error)
    if (!error) foto.mutate(archivo)
  }

  const error = problema ?? (foto.isError ? mensajeDeError(foto.error) : null)

  return (
    <section aria-labelledby={`${id}-titulo`} className="mb-6 flex flex-col gap-5 border-b border-borde pb-6 sm:flex-row sm:items-center">
      <FotoGraduado nombre={graduado?.nombre_completo ?? ''} foto={fotoActual} tamano="lg" />

      <div className="min-w-0">
        <h2 id={`${id}-titulo`} className="text-lg font-bold text-titulo">
          Tu foto en el directorio
        </h2>
        {graduado ? (
          <>
            <p className="mt-1 text-sm text-texto-suave">
              {fotoActual
                ? 'Se muestra junto a tu nombre en el Directorio de Graduados. Puedes cambiarla o quitarla.'
                : 'Opcional: si la subes, se muestra junto a tu nombre en el Directorio de Graduados.'}{' '}
              {AYUDA_FOTO}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label
                htmlFor={`${id}-archivo`}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-tema border border-borde px-4 py-2 text-sm font-semibold text-titulo transition-colors hover:border-primario has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primario ${foto.isPending ? 'pointer-events-none opacity-60' : ''}`}
              >
                <IconoImagen width={16} height={16} aria-hidden="true" />
                {foto.isPending ? 'Guardando...' : fotoActual ? 'Cambiar foto' : 'Subir foto'}
                <input
                  id={`${id}-archivo`}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={elegir}
                  disabled={foto.isPending}
                  aria-describedby={error ? `${id}-error` : undefined}
                />
              </label>
              {fotoActual && (
                <BotonConfirmar
                  pregunta="¿Quitar tu foto del directorio?"
                  confirmar="Sí, quitar"
                  textoOcupado="Quitando..."
                  ocupado={foto.isPending}
                  alConfirmar={() => foto.mutate(null)}
                >
                  <IconoEliminar width={16} height={16} /> Quitar foto
                </BotonConfirmar>
              )}
            </div>
            {error && (
              <p id={`${id}-error`} role="alert" className="mt-2 text-sm font-semibold text-acento">
                {error}
              </p>
            )}
            {foto.isSuccess && !error && (
              <p role="status" className="mt-2 text-sm font-semibold text-titulo">
                {fotoActual ? 'Foto guardada.' : 'Foto quitada.'}
              </p>
            )}
          </>
        ) : (
          <p className="mt-1 text-sm text-texto-suave">Cuando guardes tus datos podrás subir una foto para el Directorio de Graduados.</p>
        )}
      </div>
    </section>
  )
}
