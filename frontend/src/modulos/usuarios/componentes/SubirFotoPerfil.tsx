import { useId, useState, type ChangeEvent } from 'react'
import { mensajeDeError } from '@/compartido/api/errores'
import { FotoCuenta } from '@/compartido/sesion/FotoCuenta'
import type { UsuarioSesion } from '@/compartido/sesion/tipos'
import { BotonConfirmar } from '@/compartido/ui/BotonConfirmar'
import { IconoEliminar, IconoImagen } from '@/compartido/ui/Iconos'
import { Tarjeta } from '@/compartido/ui/Tarjeta'
import { AYUDA_FOTO, problemaDeFoto } from '../foto'
import { useFotoPerfil } from '../useUsuarios'

/**
 * «Mi perfil»: la foto de la cuenta, para cualquier rol. Se guarda apenas se elige, aparte del formulario de datos.
 * Se ve en el menú de la cuenta (arriba a la derecha) y en la lista de usuarios del panel.
 */
export function SubirFotoPerfil({ usuario }: { usuario: UsuarioSesion }) {
  const foto = useFotoPerfil()
  const [problema, setProblema] = useState<string | null>(null)
  const id = useId()
  // La sesión se vuelve a pedir al guardar; mientras tanto vale la que devolvió el servidor
  const fotoActual = foto.data !== undefined ? foto.data : usuario.foto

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
    <Tarjeta className="p-6 sm:p-8">
      <section aria-labelledby={`${id}-titulo`} className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <FotoCuenta nombre={usuario.nombre} foto={fotoActual} tamano="h-24 w-24 text-2xl sm:h-28 sm:w-28" />

        <div className="min-w-0">
          <h2 id={`${id}-titulo`} className="text-xl text-titulo">
            Tu foto
          </h2>
          <p className="mt-1 text-sm text-texto-suave">
            {fotoActual ? 'Se muestra en el menú de tu cuenta y en la lista de usuarios del panel.' : 'Opcional: sin foto se muestran tus iniciales.'}{' '}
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
              <BotonConfirmar pregunta="¿Quitar tu foto?" confirmar="Sí, quitar" ocupado={foto.isPending} alConfirmar={() => foto.mutate(null)}>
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
        </div>
      </section>
    </Tarjeta>
  )
}
