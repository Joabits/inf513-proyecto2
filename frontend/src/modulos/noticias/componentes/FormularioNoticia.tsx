import { useState, type ChangeEvent } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Boton } from '@/compartido/ui/Boton'
import { useCambiosSinGuardar } from '@/compartido/ui/cambiosSinGuardar'
import { noticiaSchema, type NoticiaFormData } from '../esquema/noticiaSchema'
import { useCrearNoticia, useActualizarNoticia } from '../hooks/useNoticias'
import type { Noticia } from '../tipos'

interface FormularioNoticiaProps {
  noticia?: Noticia
  alGuardar: () => void
  alCancelar: () => void
}

export function FormularioNoticia({ noticia, alGuardar, alCancelar }: FormularioNoticiaProps) {
  const [archivoImagen, setArchivoImagen] = useState<File | null>(null)
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null)

  const crearMutation = useCrearNoticia()
  const actualizarMutation = useActualizarNoticia()

  const estaCargando = crearMutation.isPending || actualizarMutation.isPending

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<NoticiaFormData>({
    resolver: zodResolver(noticiaSchema),
    defaultValues: {
      titulo: noticia?.titulo ?? '',
      resumen: noticia?.resumen ?? '',
      contenido: noticia?.contenido ?? '',
      publicada: noticia?.publicada ?? true,
    },
  })
  // La imagen elegida no pasa por react-hook-form: también cuenta como cambio sin guardar
  useCambiosSinGuardar(isDirty || !!archivoImagen)

  const manejarCambioArchivo = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setArchivoImagen(e.target.files[0])
    }
  }

  const onSubmit = (datos: NoticiaFormData) => {
    setErrorEnvio(null)
    const formData = new FormData()
    formData.append('titulo', datos.titulo)
    formData.append('resumen', datos.resumen)
    formData.append('contenido', datos.contenido)
    formData.append('publicada', datos.publicada ? '1' : '0')

    if (archivoImagen) {
      formData.append('imagen', archivoImagen)
    }

    if (noticia) {
      actualizarMutation.mutate(
        { id: noticia.id, formData },
        {
          onSuccess: () => {
            alGuardar()
          },
          onError: (err: any) => {
            const mensaje =
              err?.response?.data?.message ||
              'Ocurrió un error al actualizar la noticia.'
            setErrorEnvio(mensaje)
          },
        }
      )
    } else {
      crearMutation.mutate(formData, {
        onSuccess: () => {
          alGuardar()
        },
        onError: (err: any) => {
          const mensaje =
            err?.response?.data?.message ||
            'Ocurrió un error al crear la noticia.'
          setErrorEnvio(mensaje)
        },
      })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 font-montserrat">
      {errorEnvio && (
        <div role="alert" className="rounded-tema border border-primario/30 bg-primario/10 p-3 text-sm font-semibold text-acento">
          {errorEnvio}
        </div>
      )}

      <div>
        <label htmlFor="noticia-titulo" className="mb-1 block text-sm font-semibold text-titulo">
          Título *
        </label>
        <input
          id="noticia-titulo"
          type="text"
          className="w-full rounded-tema border border-borde bg-fondo px-3.5 py-2 text-texto focus:border-acento focus:outline-none"
          placeholder="Ingresa el título de la noticia"
          {...register('titulo')}
        />
        {errors.titulo && (
          <p className="mt-1 text-xs font-semibold text-acento">{errors.titulo.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="noticia-resumen" className="mb-1 block text-sm font-semibold text-titulo">
          Resumen *
        </label>
        <textarea
          id="noticia-resumen"
          rows={3}
          className="w-full rounded-tema border border-borde bg-fondo px-3.5 py-2 text-texto focus:border-acento focus:outline-none"
          placeholder="Breve resumen de la noticia (máximo 500 caracteres)"
          {...register('resumen')}
        />
        {errors.resumen && (
          <p className="mt-1 text-xs font-semibold text-acento">{errors.resumen.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="noticia-contenido" className="mb-1 block text-sm font-semibold text-titulo">
          Contenido *
        </label>
        <textarea
          id="noticia-contenido"
          rows={6}
          className="w-full rounded-tema border border-borde bg-fondo px-3.5 py-2 text-texto focus:border-acento focus:outline-none"
          placeholder="Contenido completo de la noticia"
          {...register('contenido')}
        />
        {errors.contenido && (
          <p className="mt-1 text-xs font-semibold text-acento">{errors.contenido.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="noticia-imagen" className="mb-1 block text-sm font-semibold text-titulo">
          Imagen de portada {noticia?.imagen ? '(Opcional: cambiar imagen)' : '(Opcional)'}
        </label>
        <input
          id="noticia-imagen"
          type="file"
          accept="image/*"
          onChange={manejarCambioArchivo}
          className="w-full rounded-tema border border-borde bg-fondo px-3.5 py-2 text-sm text-texto file:mr-4 file:rounded-tema file:border-0 file:bg-primario file:px-4 file:py-1.5 file:text-xs file:font-semibold file:text-sobre-primario hover:file:bg-marino"
        />
        {noticia?.imagen && !archivoImagen && (
          <p className="mt-1 text-xs text-texto opacity-75">
            Imagen actual cargada. Selecciona un nuevo archivo para reemplazarla.
          </p>
        )}
      </div>

      <div className="flex items-start gap-2.5 pt-1">
        <input
          id="noticia-publicada"
          type="checkbox"
          aria-describedby="noticia-publicada-ayuda"
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-borde text-primario focus:ring-acento"
          {...register('publicada')}
        />
        <div>
          <label htmlFor="noticia-publicada" className="cursor-pointer text-sm font-semibold text-titulo">
            Publicar en el portal
          </label>
          <p id="noticia-publicada-ayuda" className="text-xs text-texto-suave">
            Si lo desmarcas, la noticia se guarda oculta. Puedes publicarla u ocultarla cuando quieras con el interruptor de la lista.
          </p>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Boton type="button" variante="borde" onClick={alCancelar} disabled={estaCargando} className="text-sm">
          Cancelar
        </Boton>
        <Boton type="submit" disabled={estaCargando} className="text-sm">
          {estaCargando ? 'Guardando...' : 'Guardar noticia'}
        </Boton>
      </div>
    </form>
  )
}
