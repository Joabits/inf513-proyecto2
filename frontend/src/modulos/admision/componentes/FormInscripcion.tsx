import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { FilaLista } from '@/compartido/ui/FilaLista'
import { IconoAgregar } from '@/compartido/ui/Iconos'
import { esquemaInscripcion, LIMITE_NOTA, MAXIMO_PASOS, MAXIMO_REQUISITOS, type DatosInscripcion } from '../admision.esquema'
import { guardarInscripcion } from '../api'
import type { InformacionAdmision } from '../tipos'
import { useGuardarAdmision } from '../useAdmision'

const LEYENDA = 'text-base font-bold text-titulo'

const valoresDe = ({ contenido, pasos, requisitos }: InformacionAdmision): DatosInscripcion => ({
  nota: contenido?.nota ?? '',
  pasos: pasos.map(({ titulo, descripcion, enlace }) => ({ titulo, descripcion: descripcion ?? '', enlace: enlace ?? '' })),
  requisitos: requisitos.map(({ nombre }) => ({ nombre })),
})

type CampoPaso = 'titulo' | 'descripcion' | 'enlace'

/** Admisión: los pasos para inscribirse (en orden), los requisitos y la nota que va debajo de ellos. */
export function FormInscripcion({ info }: { info: InformacionAdmision }) {
  const guardar = useGuardarAdmision(guardarInscripcion)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosInscripcion>({ resolver: zodResolver(esquemaInscripcion), defaultValues: valoresDe(info) })
  const pasos = useFieldArray({ control, name: 'pasos' })
  const requisitos = useFieldArray({ control, name: 'requisitos' })
  const nota = useWatch({ control, name: 'nota' })

  const enviar = (datos: DatosInscripcion) =>
    guardar.mutate(datos, { onSuccess: (nueva) => reset(valoresDe(nueva)), onError: (e) => aplicarErrores(e, setError) })

  const entradaPaso = (i: number, campo: CampoPaso) => ({
    id: `pasos.${i}.${campo}`,
    'aria-describedby': `pasos.${i}.${campo}-info`,
    'aria-invalid': !!errors.pasos?.[i]?.[campo],
    className: CLASE_ENTRADA,
    ...register(`pasos.${i}.${campo}`),
  })

  const errorPasos = errors.pasos?.message ?? errors.pasos?.root?.message
  const errorRequisitos = errors.requisitos?.message ?? errors.requisitos?.root?.message

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-8 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-titulo">Pasos y requisitos</h2>
        <p className="text-sm text-texto-suave">Son los mismos para el CUP y el PSA. Revísalos con cada convocatoria.</p>
      </div>

      <fieldset className="min-w-0 space-y-3">
        <legend className={LEYENDA}>Cómo inscribirse</legend>
        <p className="text-sm text-texto-suave">
          Se muestran numerados, en este orden. Escribe cada paso como una acción («Paga la matrícula»). Si se hace en otro sitio
          (preinscripción, pago, cita), agrega su enlace, que empiece con https://: la página muestra un botón para abrirlo.
        </p>

        {pasos.fields.length === 0 && <p className="p-4 text-center text-sm text-texto-suave">No hay pasos: la página no muestra esta sección.</p>}

        <ol className="space-y-3">
          {pasos.fields.map((campo, i) => {
            const error = errors.pasos?.[i]
            return (
              <FilaLista
                key={campo.id}
                numero={i + 1}
                total={pasos.fields.length}
                nombre={`el paso ${i + 1}`}
                alSubir={() => pasos.move(i, i - 1)}
                alBajar={() => pasos.move(i, i + 1)}
                alQuitar={() => pasos.remove(i)}
              >
                <div className="grid gap-3">
                  <Campo id={`pasos.${i}.titulo`} etiqueta="Paso" error={error?.titulo?.message}>
                    <input {...entradaPaso(i, 'titulo')} />
                  </Campo>
                  <Campo id={`pasos.${i}.descripcion`} etiqueta="Detalle" opcional error={error?.descripcion?.message}>
                    <textarea rows={2} {...entradaPaso(i, 'descripcion')} />
                  </Campo>
                  <Campo id={`pasos.${i}.enlace`} etiqueta="Enlace" opcional error={error?.enlace?.message}>
                    <input inputMode="url" {...entradaPaso(i, 'enlace')} />
                  </Campo>
                </div>
              </FilaLista>
            )
          })}
        </ol>

        {errorPasos && (
          <p role="alert" className="text-sm font-semibold text-acento">
            {errorPasos}
          </p>
        )}

        <Boton
          type="button"
          variante="borde"
          disabled={pasos.fields.length >= MAXIMO_PASOS}
          onClick={() => pasos.append({ titulo: '', descripcion: '', enlace: '' })}
          className="flex items-center gap-2 text-sm"
        >
          <IconoAgregar width={16} height={16} />
          Agregar paso
          <span className="font-normal text-texto-suave">
            ({pasos.fields.length} de {MAXIMO_PASOS})
          </span>
        </Boton>
      </fieldset>

      <fieldset className="min-w-0 space-y-3">
        <legend className={LEYENDA}>Requisitos</legend>
        <p className="text-sm text-texto-suave">Los documentos que se presentan al inscribirse, en este orden.</p>

        {requisitos.fields.length === 0 && <p className="p-4 text-center text-sm text-texto-suave">No hay requisitos: la página muestra solo la nota, si la escribes.</p>}

        <ol className="space-y-3">
          {requisitos.fields.map((campo, i) => {
            const id = `requisitos.${i}.nombre`
            const error = errors.requisitos?.[i]?.nombre?.message
            return (
              <FilaLista
                key={campo.id}
                numero={i + 1}
                total={requisitos.fields.length}
                nombre={`el requisito ${i + 1}`}
                alSubir={() => requisitos.move(i, i - 1)}
                alBajar={() => requisitos.move(i, i + 1)}
                alQuitar={() => requisitos.remove(i)}
              >
                <Campo id={id} etiqueta="Requisito" error={error}>
                  <input id={id} aria-describedby={`${id}-info`} aria-invalid={!!error} className={CLASE_ENTRADA} {...register(`requisitos.${i}.nombre`)} />
                </Campo>
              </FilaLista>
            )
          })}
        </ol>

        {errorRequisitos && (
          <p role="alert" className="text-sm font-semibold text-acento">
            {errorRequisitos}
          </p>
        )}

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

        <div className="pt-3">
          <Campo
            id="admision-nota"
            etiqueta="Nota"
            opcional
            ayuda="Un aviso que va debajo de los requisitos. Por ejemplo: cuántas copias llevar y en qué folder."
            error={errors.nota?.message}
            usados={nota?.length}
            limite={LIMITE_NOTA}
          >
            <textarea id="admision-nota" rows={3} aria-describedby="admision-nota-info" aria-invalid={!!errors.nota} className={CLASE_ENTRADA} {...register('nota')} />
          </Campo>
        </div>
      </fieldset>

      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
