import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { FilaLista } from '@/compartido/ui/FilaLista'
import { IconoAgregar } from '@/compartido/ui/Iconos'
import { SelectorCampo } from '@/compartido/ui/Selector'
import { guardarProyectos } from '../api'
import { esquemaProyectos, MAXIMO_PROYECTOS, type DatosProyectos } from '../innova.esquema'
import { ESTADOS_PROYECTO, type InformacionInnova } from '../tipos'
import { useGuardarInnova } from '../useInnova'

type CampoProyecto = 'titulo' | 'organizacion' | 'descripcion' | 'gestion'

/** Ejemplo del campo Gestión: el año en curso al abrir el panel */
const ANIO_EJEMPLO = String(new Date().getFullYear())

const OPCIONES_ESTADO = Object.entries(ESTADOS_PROYECTO).map(([valor, etiqueta]) => ({ valor, etiqueta }))

const valoresDe = (info: InformacionInnova): DatosProyectos => ({
  interaccion_social: info.contenido?.interaccion_social ?? '',
  proyectos: info.proyectos.map((p) => ({
    titulo: p.titulo,
    organizacion: p.organizacion ?? '',
    descripcion: p.descripcion ?? '',
    estado: p.estado,
    gestion: p.gestion === null ? '' : String(p.gestion),
  })),
})

/** Proyectos con empresas e interacción social: el texto de la sección y la lista completa de proyectos. */
export function FormProyectos({ info }: { info: InformacionInnova }) {
  const guardar = useGuardarInnova(guardarProyectos)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosProyectos>({ resolver: zodResolver(esquemaProyectos), defaultValues: valoresDe(info) })
  const { fields, append, remove, move } = useFieldArray({ control, name: 'proyectos' })
  const texto = useWatch({ control, name: 'interaccion_social' })

  const enviar = (datos: DatosProyectos) =>
    guardar.mutate(datos, { onSuccess: (nueva) => reset(valoresDe(nueva)), onError: (e) => aplicarErrores(e, setError) })

  const entrada = (i: number, campo: CampoProyecto) => ({
    id: `proyectos.${i}.${campo}`,
    'aria-describedby': `proyectos.${i}.${campo}-info`,
    'aria-invalid': !!errors.proyectos?.[i]?.[campo],
    className: CLASE_ENTRADA,
    ...register(`proyectos.${i}.${campo}`),
  })

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-titulo">Proyectos con empresas e interacción social</h2>
        <p className="text-sm text-texto-suave">La página los muestra en dos grupos, en curso y culminados, en este orden.</p>
      </div>

      <Campo id="innova-interaccion_social" etiqueta="Texto de la sección" opcional ayuda="Va antes de los proyectos. Deja una línea en blanco para separar párrafos." error={errors.interaccion_social?.message} usados={texto?.length} limite={1000}>
        <textarea
          rows={4}
          id="innova-interaccion_social"
          aria-describedby="innova-interaccion_social-info"
          aria-invalid={!!errors.interaccion_social}
          className={CLASE_ENTRADA}
          {...register('interaccion_social')}
        />
      </Campo>

      {fields.length === 0 && <p className="p-6 text-center text-sm text-texto-suave">Todavía no hay proyectos registrados.</p>}

      <ol className="space-y-3">
        {fields.map((campo, i) => {
          const error = errors.proyectos?.[i]
          return (
            <FilaLista
              key={campo.id}
              numero={i + 1}
              total={fields.length}
              nombre={`el proyecto ${i + 1}`}
              alSubir={() => move(i, i - 1)}
              alBajar={() => move(i, i + 1)}
              alQuitar={() => remove(i)}
            >
              <div className="grid gap-3 md:grid-cols-2">
                <div className="md:col-span-2">
                  <Campo id={`proyectos.${i}.titulo`} etiqueta="Nombre del proyecto" error={error?.titulo?.message}>
                    <input {...entrada(i, 'titulo')} />
                  </Campo>
                </div>
                {/* Empresa a lo ancho y Estado con su propia columna: en una columna angosta «Culminado» quedaba cortado */}
                <div className="md:col-span-2">
                  <Campo id={`proyectos.${i}.organizacion`} etiqueta="Empresa u organización" opcional error={error?.organizacion?.message}>
                    <input {...entrada(i, 'organizacion')} />
                  </Campo>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 md:col-span-2">
                  <Campo id={`proyectos.${i}.estado`} etiqueta="Estado" error={error?.estado?.message}>
                    <SelectorCampo control={control} name={`proyectos.${i}.estado`} id={`proyectos.${i}.estado`} opciones={OPCIONES_ESTADO} />
                  </Campo>
                  <Campo id={`proyectos.${i}.gestion`} etiqueta="Gestión" opcional error={error?.gestion?.message}>
                    <input inputMode="numeric" maxLength={4} placeholder={ANIO_EJEMPLO} {...entrada(i, 'gestion')} />
                  </Campo>
                </div>
                <div className="md:col-span-2">
                  <Campo id={`proyectos.${i}.descripcion`} etiqueta="Descripción" opcional error={error?.descripcion?.message}>
                    <textarea rows={2} {...entrada(i, 'descripcion')} />
                  </Campo>
                </div>
              </div>
            </FilaLista>
          )
        })}
      </ol>

      <Boton
        type="button"
        variante="borde"
        disabled={fields.length >= MAXIMO_PROYECTOS}
        onClick={() => append({ titulo: '', organizacion: '', descripcion: '', estado: 'en_curso', gestion: '' })}
        className="flex items-center gap-2 text-sm"
      >
        <IconoAgregar width={16} height={16} />
        Agregar proyecto
        <span className="font-normal text-texto-suave">
          ({fields.length} de {MAXIMO_PROYECTOS})
        </span>
      </Boton>

      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
