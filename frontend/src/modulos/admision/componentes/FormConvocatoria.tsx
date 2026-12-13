import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { FilaLista } from '@/compartido/ui/FilaLista'
import { IconoAgregar, IconoOcultar, IconoVer } from '@/compartido/ui/Iconos'
import { Interruptor } from '@/compartido/ui/Interruptor'
import { SelectorFechaCampo } from '@/compartido/ui/SelectorFecha'
import { esquemaConvocatoria, LIMITES_CONVOCATORIA, MAXIMO_MATERIAS, type DatosConvocatoria } from '../admision.esquema'
import { guardarConvocatoria } from '../api'
import { avisoEnInicio, MODALIDADES, soloFecha } from '../formato'
import type { Convocatoria } from '../tipos'
import { useGuardarAdmision } from '../useAdmision'

const LEYENDA = 'text-base font-bold text-titulo'

const DESCRIPCION: Record<Convocatoria['modalidad'], string> = {
  cup: 'Curso Preuniversitario: la primera convocatoria del año. Lo que dejes vacío no se muestra en la página.',
  psa: 'Prueba de Suficiencia Académica: los cupos que quedan después del CUP. Lo que dejes vacío no se muestra en la página.',
}

const valoresDe = (convocatoria: Convocatoria): DatosConvocatoria => ({
  nombre: convocatoria.nombre ?? '',
  inscripcion_desde: soloFecha(convocatoria.inscripcion_desde),
  inscripcion_hasta: soloFecha(convocatoria.inscripcion_hasta),
  costo: convocatoria.costo ?? '',
  lugar_pago: convocatoria.lugar_pago ?? '',
  informes: convocatoria.informes ?? '',
  enlace_convocatoria: convocatoria.enlace_convocatoria ?? '',
  publicada: convocatoria.publicada,
  en_portada: convocatoria.en_portada,
  materias: convocatoria.materias.map(({ nombre }) => ({ nombre })),
})

type CampoTexto = keyof typeof LIMITES_CONVOCATORIA

/** Lo que está guardado, con palabras y un ícono distinto: el color solo acompaña. */
function EstadoPublicacion({ publicada }: { publicada: boolean }) {
  if (publicada) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-primario px-3 py-1 text-sm font-bold text-sobre-primario">
        <IconoVer width={16} height={16} aria-hidden="true" />
        Publicada
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-texto-suave/60 px-3 py-1 text-sm font-bold text-texto-suave">
      <IconoOcultar width={16} height={16} aria-hidden="true" />
      Borrador (no publicada)
    </span>
  )
}

/**
 * Admisión: una convocatoria (CUP o PSA) con sus interruptores de publicación, sus datos y las materias del examen.
 * Las dos pestañas quedan montadas a la vez, así que cada id lleva la modalidad.
 */
export function FormConvocatoria({ convocatoria }: { convocatoria: Convocatoria }) {
  const { modalidad } = convocatoria
  const nombreCorto = MODALIDADES[modalidad]
  const guardar = useGuardarAdmision(guardarConvocatoria)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosConvocatoria>({ resolver: zodResolver(esquemaConvocatoria), defaultValues: valoresDe(convocatoria) })
  const materias = useFieldArray({ control, name: 'materias' })
  const valores = useWatch({ control })
  const publicada = valores.publicada ?? convocatoria.publicada

  // Tras guardar, el formulario toma los datos tal como quedaron en la BD (sin espacios sobrantes).
  // Los 422 del servidor (por ejemplo, publicar sin nombre) van junto a su campo.
  const enviar = (datos: DatosConvocatoria) =>
    guardar.mutate(
      { modalidad, datos },
      {
        onSuccess: (nueva) => {
          const guardada = nueva.convocatorias.find((c) => c.modalidad === modalidad)
          if (guardada) reset(valoresDe(guardada))
        },
        onError: (e) => aplicarErrores(e, setError),
      },
    )

  const id = (campo: string) => `${modalidad}-${campo}`

  const entrada = (campo: CampoTexto) => ({
    id: id(campo),
    'aria-describedby': `${id(campo)}-info`,
    'aria-invalid': !!errors[campo],
    className: CLASE_ENTRADA,
    ...register(campo),
  })

  const texto = (campo: CampoTexto) => ({
    id: id(campo),
    error: errors[campo]?.message,
    usados: valores[campo]?.length,
    limite: LIMITES_CONVOCATORIA[campo],
    // Para publicar, el nombre deja de ser opcional
    opcional: campo !== 'nombre' || !publicada,
  })

  const errorMaterias = errors.materias?.message ?? errors.materias?.root?.message
  const errorInterruptores = errors.publicada?.message ?? errors.en_portada?.message

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-8 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-titulo">Convocatoria del {nombreCorto}</h2>
          <p className="text-sm text-texto-suave">{DESCRIPCION[modalidad]}</p>
        </div>
        <EstadoPublicacion publicada={convocatoria.publicada} />
      </div>

      {modalidad === 'psa' && !convocatoria.publicada && (
        <p role="note" className="rounded-tema border-l-4 border-primario bg-superficie p-4 text-sm text-texto">
          El PSA se abre después del CUP, para los cupos que quedan (en 2026 fue en febrero y marzo, y de nuevo entre abril y julio). Llénalo
          cuando salga la convocatoria oficial y publícalo.
        </p>
      )}

      <div className="space-y-4 rounded-tema border border-borde bg-superficie p-4">
        <Interruptor
          id={id('publicada')}
          etiqueta="Publicada en la página de Admisión"
          ayuda="Apágalo mientras preparas la convocatoria. Para publicarla necesita su nombre y la fecha de cierre."
          {...register('publicada')}
        />
        {/* Sin publicar, el aviso no se ve de ninguna forma: el interruptor queda apagado a la vista y sin uso */}
        <div className={publicada ? '' : 'opacity-60'}>
          <Interruptor
            id={id('en_portada')}
            etiqueta="Mostrar el aviso en la página de inicio"
            ayuda="Solo con la convocatoria publicada, y mientras las inscripciones están abiertas o por abrirse. Apágalo si la publicas con mucha anticipación."
            aria-describedby={id('en_portada-estado')}
            {...register('en_portada')}
            disabled={!publicada}
          />
        </div>
        <p id={id('en_portada-estado')} aria-live="polite" className="text-sm font-semibold text-titulo">
          {avisoEnInicio(publicada, valores.en_portada ?? true, valores.inscripcion_desde || null, valores.inscripcion_hasta || null)}
        </p>
        {errorInterruptores && (
          <p role="alert" className="text-sm font-semibold text-acento">
            {errorInterruptores}
          </p>
        )}
      </div>

      <fieldset className="min-w-0 space-y-5">
        <legend className={LEYENDA}>Datos de la convocatoria</legend>
        <p className="text-sm text-texto-suave">Con las fechas, la página muestra sola si las inscripciones están abiertas, por abrirse o cerradas.</p>

        <Campo
          etiqueta="Nombre de la convocatoria"
          ayuda={modalidad === 'cup' ? 'Por ejemplo: Curso Preuniversitario (CUP) I-2027.' : 'Por ejemplo: Prueba de Suficiencia Académica (PSA) I-2027.'}
          {...texto('nombre')}
        >
          <input {...entrada('nombre')} />
        </Campo>

        <div className="grid gap-5 sm:grid-cols-2">
          <Campo id={id('inscripcion_desde')} etiqueta="Inicio de inscripciones" opcional error={errors.inscripcion_desde?.message}>
            <SelectorFechaCampo
              control={control}
              name="inscripcion_desde"
              id={id('inscripcion_desde')}
              aria-describedby={`${id('inscripcion_desde')}-info`}
              aria-invalid={!!errors.inscripcion_desde}
              max={valores.inscripcion_hasta || undefined}
              opcional
            />
          </Campo>
          <Campo id={id('inscripcion_hasta')} etiqueta="Cierre de inscripciones" opcional={!publicada} error={errors.inscripcion_hasta?.message}>
            <SelectorFechaCampo
              control={control}
              name="inscripcion_hasta"
              id={id('inscripcion_hasta')}
              aria-describedby={`${id('inscripcion_hasta')}-info`}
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
            const idMateria = id(`materias.${i}.nombre`)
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
                <Campo id={idMateria} etiqueta="Materia" error={error}>
                  <input id={idMateria} aria-describedby={`${idMateria}-info`} aria-invalid={!!error} className={CLASE_ENTRADA} {...register(`materias.${i}.nombre`)} />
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
