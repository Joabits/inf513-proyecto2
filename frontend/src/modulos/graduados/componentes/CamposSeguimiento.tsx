import { useWatch, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import type { MisDatosValores } from '../esquema/graduadoSchema'
import { AREAS, opcionesDe, SECTORES, SITUACIONES, TEMAS, TRABAJA, type SituacionLaboral } from '../seguimiento'

const CASILLA = 'mt-0.5 h-4 w-4 shrink-0 rounded border-borde accent-titulo'

interface Props {
  register: UseFormRegister<MisDatosValores>
  control: Control<MisDatosValores>
  errors: FieldErrors<MisDatosValores>
}

/**
 * Seguimiento a titulados (Programa ALUMNI CAE), dentro de «Mis datos de graduado». Primero pregunta si quiere
 * participar; solo entonces muestra las preguntas, y según su situación laboral pide la empresa, el sector y el área.
 */
export function CamposSeguimiento({ register, control, errors }: Props) {
  const participa = useWatch({ control, name: 'participa' })
  const situacion = useWatch({ control, name: 'situacion_laboral' }) as SituacionLaboral | ''
  const trabaja = situacion !== '' && TRABAJA.includes(situacion)
  const usados = useWatch({ control, name: 'formacion_continua' })?.length ?? 0

  const entrada = (campo: keyof MisDatosValores) => ({
    id: campo,
    'aria-describedby': `${campo}-info`,
    'aria-invalid': !!errors[campo],
    className: CLASE_ENTRADA,
  })

  return (
    <section aria-labelledby="titulo-seguimiento" className="space-y-5 border-t border-borde-tarjeta pt-6">
      <div>
        <h2 id="titulo-seguimiento" className="text-lg font-bold text-titulo">
          Seguimiento a titulados
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-texto-suave">
          La Carrera reúne información sobre la inserción laboral, la trayectoria y las necesidades de actualización de sus
          graduados para mejorar la formación. Sus respuestas no se publican: el portal solo muestra totales. Puede dejar de
          participar cuando quiera y sus respuestas se borran.
        </p>
      </div>

      <fieldset>
        <legend className="text-sm font-semibold text-titulo">¿Quiere participar?</legend>
        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
          <label className="flex cursor-pointer items-center gap-2 text-texto">
            <input type="radio" value="si" className={CASILLA} {...register('participa')} />
            Sí, quiero participar
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-texto">
            <input type="radio" value="no" className={CASILLA} {...register('participa')} />
            No, por ahora no
          </label>
        </div>
      </fieldset>

      {participa === 'si' && (
        <div className="space-y-5">
          <Campo id="situacion_laboral" etiqueta="¿A qué se dedica actualmente?" error={errors.situacion_laboral?.message}>
            <select {...entrada('situacion_laboral')} {...register('situacion_laboral')}>
              <option value="">Elija una opción...</option>
              {opcionesDe(SITUACIONES).map(([clave, nombre]) => (
                <option key={clave} value={clave}>
                  {nombre}
                </option>
              ))}
            </select>
          </Campo>

          {trabaja && (
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo
                id="empresa"
                etiqueta={situacion === 'dependiente' ? 'Empresa o institución' : 'Nombre de su emprendimiento'}
                opcional={situacion !== 'dependiente'}
                error={errors.empresa?.message}
              >
                <input autoComplete="organization" placeholder="Ej. Banco Ganadero" {...entrada('empresa')} {...register('empresa')} />
              </Campo>
              <Campo id="cargo" etiqueta="Cargo" opcional error={errors.cargo?.message}>
                <input autoComplete="organization-title" placeholder="Ej. Analista de créditos" {...entrada('cargo')} {...register('cargo')} />
              </Campo>
              {situacion === 'dependiente' && (
                <Campo id="sector" etiqueta="Sector" error={errors.sector?.message}>
                  <select {...entrada('sector')} {...register('sector')}>
                    <option value="">Elija el sector...</option>
                    {opcionesDe(SECTORES).map(([clave, nombre]) => (
                      <option key={clave} value={clave}>
                        {nombre}
                      </option>
                    ))}
                  </select>
                </Campo>
              )}
              <Campo id="area_desempeno" etiqueta="Área en la que trabaja" error={errors.area_desempeno?.message}>
                <select {...entrada('area_desempeno')} {...register('area_desempeno')}>
                  <option value="">Elija el área...</option>
                  {opcionesDe(AREAS).map(([clave, nombre]) => (
                    <option key={clave} value={clave}>
                      {nombre}
                    </option>
                  ))}
                </select>
              </Campo>
            </div>
          )}

          <Campo id="ciudad" etiqueta="Ciudad y país donde vive" opcional error={errors.ciudad?.message}>
            <input autoComplete="address-level2" placeholder="Ej. Santa Cruz de la Sierra, Bolivia" {...entrada('ciudad')} {...register('ciudad')} />
          </Campo>

          <Campo
            id="formacion_continua"
            etiqueta="Posgrados o cursos que hizo después de titularse"
            opcional
            error={errors.formacion_continua?.message}
            usados={usados}
            limite={1000}
          >
            <textarea rows={3} placeholder="Ej. Diplomado en Finanzas, UAGRM (2023)" {...entrada('formacion_continua')} {...register('formacion_continua')} />
          </Campo>

          <fieldset>
            <legend className="text-sm font-semibold text-titulo">
              ¿En qué temas le gustaría actualizarse?
              <span className="ml-2 font-normal text-texto-suave">Opcional; puede marcar varios</span>
            </legend>
            <div className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {opcionesDe(TEMAS).map(([clave, nombre]) => (
                <label key={clave} className="flex cursor-pointer items-start gap-2 text-sm text-texto">
                  <input type="checkbox" value={clave} className={CASILLA} {...register('temas_actualizacion')} />
                  {nombre}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="flex cursor-pointer items-start gap-2 text-texto">
            <input type="checkbox" className={CASILLA} {...register('interes_asociacion')} />
            <span>
              <span className="block text-sm font-semibold text-titulo">Me interesa participar en la Asociación de Graduados</span>
              <span className="text-sm text-texto-suave">La Carrera podrá escribirle para invitarle a sus actividades.</span>
            </span>
          </label>
        </div>
      )}

      {participa === 'no' && (
        <p className="rounded-tema bg-superficie p-4 text-sm text-texto-suave">
          No se guardará su situación laboral. Si antes había respondido, al guardar se borran esas respuestas. Le volveremos a
          preguntar dentro de un año.
        </p>
      )}
    </section>
  )
}
