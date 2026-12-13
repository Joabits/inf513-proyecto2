import { zodResolver } from '@hookform/resolvers/zod'
import { useController, useForm } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { Boton } from '@/compartido/ui/Boton'
import { enfocarPrimerError, erroresDelServidor, ORDEN_ACADEMICO } from '../enfoque'
import { misDatosSchema, type MisDatosValores } from '../esquema/graduadoSchema'
import type { Graduado } from '../tipos'
import { CamposAcademicos } from './CamposAcademicos'
import { CamposSeguimiento } from './CamposSeguimiento'

/** Los campos en el orden en que se ven: ante un error (de zod o del servidor) se enfoca el primero que lo tenga. */
const CAMPOS_EN_ORDEN = [
  ...ORDEN_ACADEMICO, 'participa', 'situacion_laboral', 'empresa', 'cargo', 'sector', 'area_desempeno', 'ciudad',
  'formacion_continua', 'temas_actualizacion', 'interes_asociacion',
] as const satisfies readonly (keyof MisDatosValores)[]

/** Seguimiento sin responder: «participa» vacío. */
const respuestaDe = (graduado?: Graduado | null): MisDatosValores['participa'] => {
  const seguimiento = graduado?.seguimiento
  if (!seguimiento?.actualizado) return ''
  return seguimiento.participa ? 'si' : 'no'
}

interface PropsFormularioGraduado {
  graduado?: Graduado | null
  /** Guarda por /mi-cuenta/graduado; si falla, los errores se muestran junto a cada campo */
  alGuardar: (valores: MisDatosValores) => Promise<unknown>
}

/**
 * CU-10 «Mis datos de graduado»: el propio graduado registra o corrige sus datos y responde el seguimiento a titulados.
 * (El personal usa FormularioGraduadoPanel, con la foto y la cuenta.) El correo de aquí es el de contacto: el de
 * ingreso es el de su cuenta y se cambia en Mi perfil.
 */
export function FormularioGraduado({ graduado, alGuardar }: PropsFormularioGraduado) {
  const esEdicion = Boolean(graduado)

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
    control,
  } = useForm<MisDatosValores>({
    resolver: zodResolver(misDatosSchema),
    // react-hook-form enfocaría por el orden de registro (la modalidad primero): se enfoca en el orden visual (enfoque.ts)
    shouldFocusError: false,
    defaultValues: {
      nombre_completo: graduado?.nombre_completo ?? '',
      ci: graduado?.ci ?? '',
      correo: graduado?.correo ?? '',
      telefono: graduado?.telefono ?? '',
      gestion_ingreso: graduado?.gestion_ingreso ?? '',
      gestion_egreso: graduado?.gestion_egreso ?? '',
      modalidad: graduado?.modalidad ?? '',
      titulo_tema: graduado?.titulo_tema ?? '',
      participa: respuestaDe(graduado),
      situacion_laboral: graduado?.seguimiento?.situacion_laboral ?? '',
      empresa: graduado?.seguimiento?.empresa ?? '',
      cargo: graduado?.seguimiento?.cargo ?? '',
      sector: graduado?.seguimiento?.sector ?? '',
      area_desempeno: graduado?.seguimiento?.area_desempeno ?? '',
      ciudad: graduado?.seguimiento?.ciudad ?? '',
      formacion_continua: graduado?.seguimiento?.formacion_continua ?? '',
      temas_actualizacion: graduado?.seguimiento?.temas_actualizacion ?? [],
      interes_asociacion: graduado?.seguimiento?.interes_asociacion ?? false,
    },
  })
  const { field: campoModalidad } = useController({ control, name: 'modalidad' })

  /**
   * Cada error del servidor junto a su campo, y el foco en el primero (en el celular puede estar mil píxeles más
   * arriba del botón). «participa» llega como consentimiento_seguimiento. Un error que no es de ningún campo visible
   * va junto al botón, para que no se pierda.
   */
  const guardar = async (valores: MisDatosValores) => {
    try {
      await alGuardar(valores)
    } catch (error) {
      aplicarErrores(error, setError)
      const errores = { ...erroresDelServidor(error) }
      if (errores.consentimiento_seguimiento) {
        errores.participa = errores.consentimiento_seguimiento
        setError('participa', { message: errores.consentimiento_seguimiento[0] })
      }
      const primero = Object.values(errores)[0]?.[0]
      if (!enfocarPrimerError(CAMPOS_EN_ORDEN, errores, setFocus) && primero) setError('root', { message: primero })
    }
  }

  return (
    <form onSubmit={handleSubmit(guardar, (errores) => enfocarPrimerError(CAMPOS_EN_ORDEN, errores, setFocus))} className="space-y-5" noValidate>
      <CamposAcademicos
        prefijo="mis-datos"
        register={register}
        errores={errors}
        campoModalidad={campoModalidad}
        etiquetaCorreo="Correo de contacto"
        ayudaCorreo="No cambia el correo con el que ingresas; ese se cambia en Mi perfil."
      />

      <CamposSeguimiento register={register} control={control} errors={errors} />

      {errors.root && (
        <p role="alert" className="text-sm font-semibold text-acento">
          {errors.root.message}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 pt-3">
        <Boton type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando...' : esEdicion ? 'Guardar mis datos' : 'Registrar mis datos'}
        </Boton>
      </div>
    </form>
  )
}
