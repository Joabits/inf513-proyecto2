import type { Ref } from 'react'
import type { UseFormRegister } from 'react-hook-form'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { Selector } from '@/compartido/ui/Selector'
import type { GraduadoFormValores } from '../esquema/graduadoSchema'
import { OPCIONES_MODALIDAD } from '../modalidades'

type CampoAcademico = keyof GraduadoFormValores

/** El campo «modalidad», ya conectado con useController en el formulario que lo usa. */
export interface CampoModalidad {
  ref: Ref<HTMLButtonElement>
  value: string
  onChange: (valor: string) => void
  onBlur: () => void
}

interface Props {
  /** Va delante de cada id: dos formularios abiertos no comparten ids (graduado-12-ci, graduado-nuevo-ci...) */
  prefijo: string
  register: UseFormRegister<GraduadoFormValores>
  errores: Partial<Record<CampoAcademico, { message?: string }>>
  campoModalidad: CampoModalidad
  etiquetaCorreo?: string
  ayudaCorreo?: string
  /** Con él ingresará al portal: deja de ser opcional */
  correoObligatorio?: boolean
}

/**
 * Los datos académicos y de contacto de un graduado: los comparten el formulario del panel y «Mis datos de graduado».
 * Cada control lleva aria-describedby hacia su ayuda o su error (`${id}-info`, lo pinta Campo).
 */
export function CamposAcademicos(props: Props) {
  const { prefijo, register, errores, etiquetaCorreo = 'Correo electrónico', ayudaCorreo, correoObligatorio = false } = props
  const { ref: refModalidad, value: modalidad, onChange: cambiarModalidad, onBlur: salirModalidad } = props.campoModalidad
  const id = (campo: CampoAcademico) => `${prefijo}-${campo}`

  /** Lo común a cada entrada: id, ayuda o error asociados y el estado inválido. */
  const entrada = (campo: CampoAcademico) => ({
    id: id(campo),
    'aria-describedby': `${id(campo)}-info`,
    'aria-invalid': !!errores[campo],
    className: CLASE_ENTRADA,
    ...register(campo),
  })

  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id={id('nombre_completo')} etiqueta="Nombre completo" error={errores.nombre_completo?.message}>
          <input autoComplete="off" placeholder="Ej. Juan Pérez Ramos" {...entrada('nombre_completo')} />
        </Campo>

        <Campo id={id('ci')} etiqueta="Cédula de identidad (CI)" error={errores.ci?.message}>
          <input autoComplete="off" placeholder="Ej. 8452147" {...entrada('ci')} />
        </Campo>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id={id('gestion_ingreso')} etiqueta="Gestión de ingreso" ayuda="Semestre (I o II) y año." error={errores.gestion_ingreso?.message}>
          <input autoComplete="off" placeholder="Ej. I-2019" {...entrada('gestion_ingreso')} />
        </Campo>

        <Campo id={id('gestion_egreso')} etiqueta="Gestión de egreso" ayuda="Semestre (I o II) y año." error={errores.gestion_egreso?.message}>
          <input autoComplete="off" placeholder="Ej. II-2024" {...entrada('gestion_egreso')} />
        </Campo>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id={id('modalidad')} etiqueta="Modalidad de graduación" error={errores.modalidad?.message}>
          <Selector
            id={id('modalidad')}
            aria-describedby={`${id('modalidad')}-info`}
            aria-invalid={!!errores.modalidad}
            ref={refModalidad}
            valor={modalidad}
            alCambiar={cambiarModalidad}
            alSalir={salirModalidad}
            textoVacio="Selecciona la modalidad"
            opciones={OPCIONES_MODALIDAD}
          />
        </Campo>
      </div>

      <Campo id={id('titulo_tema')} etiqueta="Título o tema de graduación" opcional error={errores.titulo_tema?.message}>
        <textarea rows={3} placeholder="Ej. Plan estratégico de negocios para empresas del sector comercial" {...entrada('titulo_tema')} />
      </Campo>

      {/* El contacto va al final: en el panel, justo antes de la cuenta para ingresar, que usa este correo */}
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id={id('correo')} etiqueta={etiquetaCorreo} opcional={!correoObligatorio} ayuda={ayudaCorreo} error={errores.correo?.message}>
          <input type="email" autoComplete="off" placeholder="Ej. juan.perez@ejemplo.com" {...entrada('correo')} />
        </Campo>

        <Campo id={id('telefono')} etiqueta="Teléfono o celular" opcional error={errores.telefono?.message}>
          <input type="tel" autoComplete="off" placeholder="Ej. 70012345" {...entrada('telefono')} />
        </Campo>
      </div>
    </div>
  )
}
