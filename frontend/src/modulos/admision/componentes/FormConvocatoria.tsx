import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { FilaLista } from '@/compartido/ui/FilaLista'
import { IconoAgregar } from '@/compartido/ui/Iconos'
import { SelectorFechaCampo } from '@/compartido/ui/SelectorFecha'
import { esquemaConvocatoria, LIMITES_CONVOCATORIA, MAXIMO_MATERIAS, type DatosConvocatoria } from '../admision.esquema'
import { guardarConvocatoria } from '../api'
import { soloFecha } from '../formato'
import type { InformacionAdmision } from '../tipos'
import { useGuardarAdmision } from '../useAdmision'

const LEYENDA = 'text-base font-bold text-titulo'

const valoresDe = ({ contenido, materias }: InformacionAdmision): DatosConvocatoria => ({
  presentacion: contenido?.presentacion ?? '',
  convocatoria: contenido?.convocatoria ?? '',
  inscripcion_desde: soloFecha(contenido?.inscripcion_desde),
  inscripcion_hasta: soloFecha(contenido?.inscripcion_hasta),
  costo: contenido?.costo ?? '',
  lugar_pago: contenido?.lugar_pago ?? '',
  informes: contenido?.informes ?? '',
  enlace_convocatoria: contenido?.enlace_convocatoria ?? '',
  materias: materias.map(({ nombre }) => ({ nombre })),
})

type CampoTexto = keyof typeof LIMITES_CONVOCATORIA

/** Admisión: la presentación de la página y la convocatoria vigente con las materias del examen. */
export function FormConvocatoria({ info }: { info: InformacionAdmision }) {
  const guardar = useGuardarAdmision(guardarConvocatoria)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosConvocatoria>({ resolver: zodResolver(esquemaConvocatoria), defaultValues: valoresDe(info) })
  const materias = useFieldArray({ control, name: 'materias' })
  const valores = useWatch({ control })

  // Tras guardar, el formulario toma los datos tal como quedaron en la BD (sin espacios sobrantes)
  const enviar = (datos: DatosConvocatoria) =>
    guardar.mutate(datos, { onSuccess: (nueva) => reset(valoresDe(nueva)), onError: (e) => aplicarErrores(e, setError) })

  const entrada = (campo: CampoTexto) => ({
    id: `admision-${campo}`,
    'aria-describedby': `admision-${campo}-info`,
    'aria-invalid': !!errors[campo],
    className: CLASE_ENTRADA,
    ...register(campo),
  })

  const texto = (campo: CampoTexto) => ({
    id: `admision-${campo}`,
    error: errors[campo]?.message,
    usados: valores[campo]?.length,
    limite: LIMITES_CONVOCATORIA[campo],
    opcional: true,
  })

  const errorMaterias = errors.materias?.message ?? errors.materias?.root?.message

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-8 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-titulo">Convocatoria</h2>
        <p className="text-sm text-texto-suave">Lo primero que ven los bachilleres en la página. Lo que dejes vacío no se muestra.</p>
      </div>

      <Campo etiqueta="Presentación" ayuda="Va al inicio de la página. Deja una línea en blanco para separar párrafos." {...texto('presentacion')}>
        <textarea rows={4} {...entrada('presentacion')} />
      </Campo>

      <fieldset className="min-w-0 space-y-5">
        <legend className={LEYENDA}>Convocatoria vigente</legend>
        <p className="text-sm text-texto-suave">
          Con las fechas, la página muestra sola si las inscripciones están abiertas, por abrirse o cerradas.
        </p>

        <Campo etiqueta="Nombre de la convocatoria" ayuda="Por ejemplo: Curso Preuniversitario (CUP) I-2027." {...texto('convocatoria')}>
          <input {...entrada('convocatoria')} />
        </Campo>

        <div className="grid gap-5 sm:grid-cols-2">
          <Campo id="admision-inscripcion_desde" etiqueta="Inicio de inscripciones" opcional error={errors.inscripcion_desde?.message}>
            <SelectorFechaCampo
              control={control}
              name="inscripcion_desde"
              id="admision-inscripcion_desde"
              aria-describedby="admision-inscripcion_desde-info"
              aria-invalid={!!errors.inscripcion_desde}
              max={valores.inscripcion_hasta || undefined}
              opcional
            />
          </Campo>
          <Campo id="admision-inscripcion_hasta" etiqueta="Cierre de inscripciones" opcional error={errors.inscripcion_hasta?.message}>
            <SelectorFechaCampo
              control={control}
              name="inscripcion_hasta"
              id="admision-inscripcion_hasta"
              aria-describedby="admision-inscripcion_hasta-info"
              aria-invalid={!!errors.inscripcion_hasta}
              min={valores.inscripcion_desde || undefined}
              opcional
            />
          </Campo>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Campo etiqueta="Costo" ayuda="Por ejemplo: 700 Bs." {...texto('costo')}>
            <input {...entrada('costo')} />
          </Campo>
          <Campo etiqueta="Teléfono de informes" ayuda="Si es un celular, la página muestra un botón para escribir por WhatsApp. Por ejemplo: 73378271." {...texto('informes')}>
            <input inputMode="tel" {...entrada('informes')} />
          </Campo>
        </div>

        <Campo etiqueta="Lugar de pago" ayuda="Dónde y cómo se paga la matrícula." {...texto('lugar_pago')}>
          <textarea rows={2} {...entrada('lugar_pago')} />
        </Campo>

        <Campo
          etiqueta="Enlace de la convocatoria oficial"
          ayuda="La página de la convocatoria en admision.uagrm.edu.bo. Debe empezar con https://."
          {...texto('enlace_convocatoria')}
        >
          <input inputMode="url" placeholder="https://admision.uagrm.edu.bo/convocatoria/..." {...entrada('enlace_convocatoria')} />
        </Campo>
      </fieldset>

      <fieldset className="min-w-0 space-y-3">
        <legend className={LEYENDA}>Materias del examen</legend>
        <p className="text-sm text-texto-suave">Se muestran en este orden dentro de la tarjeta de la convocatoria.</p>

        {materias.fields.length === 0 && <p className="p-4 text-center text-sm text-texto-suave">No hay materias: la tarjeta no las muestra.</p>}

        <ol className="space-y-3">
          {materias.fields.map((campo, i) => {
            const id = `materias.${i}.nombre`
            const error = errors.materias?.[i]?.nombre?.message
            return (
              <FilaLista
                key={campo.id}
                numero={i + 1}
                total={materias.fields.length}
                nombre={`la materia ${i + 1}`}
                alSubir={() => materias.move(i, i - 1)}
                alBajar={() => materias.move(i, i + 1)}
                alQuitar={() => materias.remove(i)}
              >
                <Campo id={id} etiqueta="Materia" error={error}>
                  <input id={id} aria-describedby={`${id}-info`} aria-invalid={!!error} className={CLASE_ENTRADA} {...register(`materias.${i}.nombre`)} />
                </Campo>
              </FilaLista>
            )
          })}
        </ol>

        {errorMaterias && (
          <p role="alert" className="text-sm font-semibold text-acento">
            {errorMaterias}
          </p>
        )}

        <Boton
          type="button"
          variante="borde"
          disabled={materias.fields.length >= MAXIMO_MATERIAS}
          onClick={() => materias.append({ nombre: '' })}
          className="flex items-center gap-2 text-sm"
        >
          <IconoAgregar width={16} height={16} />
          Agregar materia
          <span className="font-normal text-texto-suave">
            ({materias.fields.length} de {MAXIMO_MATERIAS})
          </span>
        </Boton>
      </fieldset>

      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
