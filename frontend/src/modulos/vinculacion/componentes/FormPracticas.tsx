import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { FilaLista } from '@/compartido/ui/FilaLista'
import { IconoAgregar } from '@/compartido/ui/Iconos'
import { SelectorCampo } from '@/compartido/ui/Selector'
import { guardarPracticas } from '../api/practicas'
import { LIMITE_TEXTO, MAXIMO_MODALIDADES, MAXIMO_REQUISITOS, practicasSchema, type DatosPracticas } from '../esquema/practicasSchema'
import { useCategoriasDocumentos, useGuardarPracticas } from '../hooks/usePracticas'
import type { InformacionPracticas } from '../tipos'

const SECCION = 'space-y-4 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6'

const valoresDe = (info: InformacionPracticas): DatosPracticas => ({
  presentacion: info.contenido?.presentacion ?? '',
  proceso: info.contenido?.proceso ?? '',
  categoria_documentos_id: info.contenido?.categoria_documentos ? String(info.contenido.categoria_documentos.id) : '',
  modalidades: info.modalidades.map(({ nombre, descripcion }) => ({ nombre, descripcion })),
  requisitos: info.requisitos.map(({ nombre }) => ({ nombre })),
})

/** Pasantías y prácticas empresariales: la página se edita y se guarda completa. */
export function FormPracticas({ info, editable }: { info: InformacionPracticas; editable: boolean }) {
  const guardar = useGuardarPracticas(guardarPracticas)
  const { data: categorias = [] } = useCategoriasDocumentos(editable)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosPracticas>({ resolver: zodResolver(practicasSchema), defaultValues: valoresDe(info) })
  const modalidades = useFieldArray({ control, name: 'modalidades' })
  const requisitos = useFieldArray({ control, name: 'requisitos' })
  const [presentacion, proceso] = useWatch({ control, name: ['presentacion', 'proceso'] })

  const enviar = (datos: DatosPracticas) =>
    guardar.mutate(datos, { onSuccess: (nueva) => reset(valoresDe(nueva)), onError: (e) => aplicarErrores(e, setError) })

  const entrada = (campo: Parameters<typeof register>[0], invalido: boolean) => ({
    id: campo,
    'aria-describedby': `${campo}-info`,
    'aria-invalid': invalido,
    className: CLASE_ENTRADA,
    ...register(campo),
  })

  // Mientras llega la lista, o si el rol solo puede ver (no la pide), se muestra la categoría que ya está elegida
  const elegida = info.contenido?.categoria_documentos
  const lista = categorias.length > 0 ? categorias : elegida ? [elegida] : []
  const opciones = [{ valor: '', etiqueta: 'Ninguna: no mostrar documentos' }, ...lista.map(({ id, nombre }) => ({ valor: String(id), etiqueta: nombre }))]

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-6">
      <section aria-labelledby="practicas-textos" className={SECCION}>
        <div>
          <h2 id="practicas-textos" className="text-lg font-bold text-titulo">
            Textos de la página
          </h2>
          <p className="text-sm text-texto-suave">Deja una línea en blanco para separar párrafos.</p>
        </div>
        <Campo id="presentacion" etiqueta="Presentación" error={errors.presentacion?.message} usados={presentacion?.length} limite={LIMITE_TEXTO}>
          <textarea rows={3} {...entrada('presentacion', !!errors.presentacion)} />
        </Campo>
        <Campo
          id="proceso"
          etiqueta="Proceso"
          opcional
          ayuda="Lo que hace la Carrera cuando el estudiante entrega la documentación."
          error={errors.proceso?.message}
          usados={proceso?.length}
          limite={LIMITE_TEXTO}
        >
          <textarea rows={3} {...entrada('proceso', !!errors.proceso)} />
        </Campo>
        <Campo
          id="categoria_documentos_id"
          etiqueta="Documentos para descargar"
          ayuda="La página muestra los documentos publicados de esta categoría (cartas modelo...). Se suben en Contenido institucional › Documentos."
          error={errors.categoria_documentos_id?.message}
        >
          <SelectorCampo control={control} name="categoria_documentos_id" id="categoria_documentos_id" opciones={opciones} deshabilitado={!editable} />
        </Campo>
      </section>

      <section aria-labelledby="practicas-modalidades" className={SECCION}>
        <div>
          <h2 id="practicas-modalidades" className="text-lg font-bold text-titulo">
            Modalidades
          </h2>
          <p className="text-sm text-texto-suave">Se muestran como tarjetas, en este orden.</p>
        </div>
        {modalidades.fields.length === 0 && <p className="p-4 text-center text-sm text-texto-suave">No hay modalidades: la página no muestra esta sección.</p>}
        <ol className="space-y-3">
          {modalidades.fields.map((campo, i) => (
            <FilaLista
              key={campo.id}
              numero={i + 1}
              total={modalidades.fields.length}
              nombre={`la modalidad ${i + 1}`}
              alSubir={() => modalidades.move(i, i - 1)}
              alBajar={() => modalidades.move(i, i + 1)}
              alQuitar={() => modalidades.remove(i)}
            >
              <div className="grid gap-3 md:grid-cols-[1fr_2fr]">
                <Campo id={`modalidades.${i}.nombre`} etiqueta="Nombre" error={errors.modalidades?.[i]?.nombre?.message}>
                  <input {...entrada(`modalidades.${i}.nombre`, !!errors.modalidades?.[i]?.nombre)} />
                </Campo>
                <Campo id={`modalidades.${i}.descripcion`} etiqueta="Descripción" error={errors.modalidades?.[i]?.descripcion?.message}>
                  <input {...entrada(`modalidades.${i}.descripcion`, !!errors.modalidades?.[i]?.descripcion)} />
                </Campo>
              </div>
            </FilaLista>
          ))}
        </ol>
        <Boton
          type="button"
          variante="borde"
          disabled={modalidades.fields.length >= MAXIMO_MODALIDADES}
          onClick={() => modalidades.append({ nombre: '', descripcion: '' })}
          className="flex items-center gap-2 text-sm"
        >
          <IconoAgregar width={16} height={16} />
          Agregar modalidad
          <span className="font-normal text-texto-suave">
            ({modalidades.fields.length} de {MAXIMO_MODALIDADES})
          </span>
        </Boton>
      </section>

      <section aria-labelledby="practicas-requisitos" className={SECCION}>
        <div>
          <h2 id="practicas-requisitos" className="text-lg font-bold text-titulo">
            Requisitos para el estudiante
          </h2>
          <p className="text-sm text-texto-suave">Se muestran numerados, en este orden.</p>
        </div>
        {requisitos.fields.length === 0 && <p className="p-4 text-center text-sm text-texto-suave">No hay requisitos: la página no muestra esta sección.</p>}
        <ol className="space-y-3">
          {requisitos.fields.map((campo, i) => (
            <FilaLista
              key={campo.id}
              numero={i + 1}
              total={requisitos.fields.length}
              nombre={`el requisito ${i + 1}`}
              alSubir={() => requisitos.move(i, i - 1)}
              alBajar={() => requisitos.move(i, i + 1)}
              alQuitar={() => requisitos.remove(i)}
            >
              <Campo id={`requisitos.${i}.nombre`} etiqueta="Requisito" error={errors.requisitos?.[i]?.nombre?.message}>
                <input {...entrada(`requisitos.${i}.nombre`, !!errors.requisitos?.[i]?.nombre)} />
              </Campo>
            </FilaLista>
          ))}
        </ol>
        <Boton
          type="button"
          variante="borde"
          disabled={requisitos.fields.length >= MAXIMO_REQUISITOS}
          onClick={() => requisitos.append({ nombre: '' })}
          className="flex items-center gap-2 text-sm"
        >
          <IconoAgregar width={16} height={16} />
          Agregar requisito
          <span className="font-normal text-texto-suave">
            ({requisitos.fields.length} de {MAXIMO_REQUISITOS})
          </span>
        </Boton>
      </section>

      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
