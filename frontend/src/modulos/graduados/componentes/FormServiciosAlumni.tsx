import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { FilaLista } from '@/compartido/ui/FilaLista'
import { IconoAgregar } from '@/compartido/ui/Iconos'
import { guardarServiciosAlumni } from '../api/graduados'
import { esquemaServiciosAlumni, MAXIMO_SERVICIOS_ALUMNI, type DatosServiciosAlumni } from '../esquema/programaSchema'
import { useGuardarProgramaAlumni } from '../hooks/useGraduados'
import type { ServicioAlumni } from '../tipos'

type CampoServicio = 'titulo' | 'descripcion' | 'enlace'

const aFormulario = (servicios: ServicioAlumni[]): DatosServiciosAlumni => ({
  servicios: servicios.map(({ titulo, descripcion, enlace }) => ({ titulo, descripcion, enlace: enlace ?? '' })),
})

/** Programa ALUMNI CAE: los servicios y oportunidades que muestra /alumni, en orden. */
export function FormServiciosAlumni({ servicios }: { servicios: ServicioAlumni[] }) {
  const guardar = useGuardarProgramaAlumni(guardarServiciosAlumni)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosServiciosAlumni>({ resolver: zodResolver(esquemaServiciosAlumni), defaultValues: aFormulario(servicios) })
  const { fields, append, remove, move } = useFieldArray({ control, name: 'servicios' })

  const enviar = (datos: DatosServiciosAlumni) =>
    guardar.mutate(datos, { onSuccess: (programa) => reset(aFormulario(programa.servicios)), onError: (e) => aplicarErrores(e, setError) })

  const entrada = (i: number, campo: CampoServicio) => ({
    id: `servicios.${i}.${campo}`,
    'aria-describedby': `servicios.${i}.${campo}-info`,
    'aria-invalid': !!errors.servicios?.[i]?.[campo],
    className: CLASE_ENTRADA,
    ...register(`servicios.${i}.${campo}`),
  })

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-titulo">Servicios y oportunidades</h2>
        <p className="text-sm text-texto-suave">
          Se muestran como tarjetas en la página del programa. El enlace es opcional: una página del portal (por ejemplo /eventos
          para los cursos) o una dirección externa.
        </p>
      </div>

      {fields.length === 0 && <p className="p-6 text-center text-sm text-texto-suave">No hay servicios: la página no mostrará esa sección.</p>}

      <ol className="space-y-3">
        {fields.map((campo, i) => {
          const error = errors.servicios?.[i]
          return (
            <FilaLista
              key={campo.id}
              numero={i + 1}
              total={fields.length}
              nombre={`el servicio ${i + 1}`}
              alSubir={() => move(i, i - 1)}
              alBajar={() => move(i, i + 1)}
              alQuitar={() => remove(i)}
            >
              <div className="grid gap-3">
                <Campo id={`servicios.${i}.titulo`} etiqueta="Título" error={error?.titulo?.message}>
                  <input {...entrada(i, 'titulo')} />
                </Campo>
                <Campo id={`servicios.${i}.descripcion`} etiqueta="Descripción" error={error?.descripcion?.message}>
                  <textarea rows={2} {...entrada(i, 'descripcion')} />
                </Campo>
                <Campo id={`servicios.${i}.enlace`} etiqueta="Enlace" opcional error={error?.enlace?.message}>
                  <input placeholder="/eventos o https://..." {...entrada(i, 'enlace')} />
                </Campo>
              </div>
            </FilaLista>
          )
        })}
      </ol>

      <Boton
        type="button"
        variante="borde"
        disabled={fields.length >= MAXIMO_SERVICIOS_ALUMNI}
        onClick={() => append({ titulo: '', descripcion: '', enlace: '' })}
        className="flex items-center gap-2 text-sm"
      >
        <IconoAgregar width={16} height={16} />
        Agregar servicio
        <span className="font-normal text-texto-suave">
          ({fields.length} de {MAXIMO_SERVICIOS_ALUMNI})
        </span>
      </Boton>

      <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
    </form>
  )
}
