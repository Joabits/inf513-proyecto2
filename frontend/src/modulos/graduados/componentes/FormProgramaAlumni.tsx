import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { actualizarProgramaAlumni } from '../api/graduados'
import { esquemaPrograma, type DatosPrograma } from '../esquema/programaSchema'
import { useGuardarProgramaAlumni } from '../hooks/useGraduados'
import type { ContenidoProgramaAlumni } from '../tipos'

const valoresDe = (contenido: ContenidoProgramaAlumni | null): DatosPrograma => ({
  presentacion: contenido?.presentacion ?? '',
  linea_seguimiento: contenido?.linea_seguimiento ?? '',
  linea_asociacion: contenido?.linea_asociacion ?? '',
})

/** Programa ALUMNI CAE: la presentación y las dos líneas de trabajo que muestra /alumni. */
export function FormProgramaAlumni({ contenido }: { contenido: ContenidoProgramaAlumni | null }) {
  const guardar = useGuardarProgramaAlumni(actualizarProgramaAlumni)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosPrograma>({ resolver: zodResolver(esquemaPrograma), defaultValues: valoresDe(contenido) })
  const valores = useWatch({ control })

  const enviar = (datos: DatosPrograma) =>
    guardar.mutate(datos, { onSuccess: (programa) => reset(valoresDe(programa.contenido)), onError: (e) => aplicarErrores(e, setError) })

  const entrada = (campo: keyof DatosPrograma) => ({
    id: `alumni-${campo}`,
    'aria-describedby': `alumni-${campo}-info`,
    'aria-invalid': !!errors[campo],
    className: CLASE_ENTRADA,
    ...register(campo),
  })

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-titulo">Presentación</h2>
        <p className="text-sm text-texto-suave">Deje una línea en blanco para separar párrafos.</p>
      </div>

      <Campo id="alumni-presentacion" etiqueta="¿Qué es el Programa ALUMNI CAE?" error={errors.presentacion?.message} usados={valores.presentacion?.length} limite={2000}>
        <textarea rows={4} {...entrada('presentacion')} />
      </Campo>
      <div className="grid gap-5 lg:grid-cols-2">
        <Campo
          id="alumni-linea_seguimiento"
          etiqueta="Sistema Integral de Seguimiento a Titulados"
          error={errors.linea_seguimiento?.message}
          usados={valores.linea_seguimiento?.length}
          limite={1000}
        >
          <textarea rows={5} {...entrada('linea_seguimiento')} />
        </Campo>
        <Campo
          id="alumni-linea_asociacion"
          etiqueta="Asociación de Graduados"
          error={errors.linea_asociacion?.message}
          usados={valores.linea_asociacion?.length}
          limite={1000}
        >
          <textarea rows={5} {...entrada('linea_asociacion')} />
        </Campo>
      </div>

      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
