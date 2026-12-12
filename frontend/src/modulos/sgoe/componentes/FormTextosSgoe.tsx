import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { SelectorCampo } from '@/compartido/ui/Selector'
import { actualizarTextosSgoe } from '../api'
import { esquemaTextosSgoe, type DatosTextosSgoe } from '../sgoe.esquema'
import { useCategoriasDocumentos, useGuardarSgoe } from '../useSgoe'
import type { ContenidoSgoe } from '../tipos'

const valoresDe = (contenido: ContenidoSgoe | null): DatosTextosSgoe => ({
  presentacion: contenido?.presentacion ?? '',
  politica: contenido?.politica ?? '',
  acreditacion: contenido?.acreditacion ?? '',
  estructura_documental: contenido?.estructura_documental ?? '',
  categoria_documentos_id: contenido?.categoria_documentos ? String(contenido.categoria_documentos.id) : '',
})

/** SGOE: los textos de la página y la categoría de Documentos donde están el manual, las fichas de proceso, etc. */
export function FormTextosSgoe({ contenido, editable }: { contenido: ContenidoSgoe | null; editable: boolean }) {
  const guardar = useGuardarSgoe(actualizarTextosSgoe)
  const { data: categorias = [] } = useCategoriasDocumentos(editable)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosTextosSgoe>({ resolver: zodResolver(esquemaTextosSgoe), defaultValues: valoresDe(contenido) })
  const valores = useWatch({ control })

  const enviar = (datos: DatosTextosSgoe) =>
    guardar.mutate(datos, { onSuccess: (sgoe) => reset(valoresDe(sgoe.contenido)), onError: (e) => aplicarErrores(e, setError) })

  const entrada = (campo: Exclude<keyof DatosTextosSgoe, 'categoria_documentos_id'>) => ({
    id: `sgoe-${campo}`,
    'aria-describedby': `sgoe-${campo}-info`,
    'aria-invalid': !!errors[campo],
    className: CLASE_ENTRADA,
    ...register(campo),
  })

  // Quien solo puede ver no pide la lista: se muestra la categoría que ya está elegida
  const lista = editable ? categorias : contenido?.categoria_documentos ? [contenido.categoria_documentos] : []
  const opciones = [{ valor: '', etiqueta: 'Ninguna: no mostrar documentos' }, ...lista.map(({ id, nombre }) => ({ valor: String(id), etiqueta: nombre }))]

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-titulo">Textos de la página</h2>
        <p className="text-sm text-texto-suave">Deje una línea en blanco para separar párrafos.</p>
      </div>

      <Campo id="sgoe-presentacion" etiqueta="¿Qué es el SGOE de la Carrera?" error={errors.presentacion?.message} usados={valores.presentacion?.length} limite={2000}>
        <textarea rows={4} {...entrada('presentacion')} />
      </Campo>
      <Campo
        id="sgoe-politica"
        etiqueta="Política de Gestión Organizacional"
        ayuda="El texto que va antes de los compromisos. Los compromisos se editan en su pestaña."
        error={errors.politica?.message}
        usados={valores.politica?.length}
        limite={2000}
      >
        <textarea rows={4} {...entrada('politica')} />
      </Campo>
      <div className="grid gap-5 lg:grid-cols-2">
        <Campo id="sgoe-acreditacion" etiqueta="Relación con la acreditación" opcional error={errors.acreditacion?.message} usados={valores.acreditacion?.length} limite={2000}>
          <textarea rows={6} {...entrada('acreditacion')} />
        </Campo>
        <Campo
          id="sgoe-estructura_documental"
          etiqueta="Estructura documental"
          opcional
          error={errors.estructura_documental?.message}
          usados={valores.estructura_documental?.length}
          limite={2000}
        >
          <textarea rows={6} {...entrada('estructura_documental')} />
        </Campo>
      </div>

      <Campo
        id="sgoe-categoria_documentos_id"
        etiqueta="Documentos del sistema"
        ayuda="La página muestra los documentos publicados de esta categoría. Se suben en Contenido institucional › Documentos."
        error={errors.categoria_documentos_id?.message}
      >
        <SelectorCampo control={control} name="categoria_documentos_id" id="sgoe-categoria_documentos_id" opciones={opciones} deshabilitado={!editable} />
      </Campo>

      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
