import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { aplicarErrores } from '@/compartido/api/errores'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { EntradaClave } from '@/compartido/ui/EntradaClave'
import { IconoEnviar, IconoListo } from '@/compartido/ui/Iconos'
import { SelectorCampo } from '@/compartido/ui/Selector'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { AYUDA_CLAVE } from '@/compartido/validacion/clave'
import { enfocarPrimerError, erroresDelServidor } from '../enfoque'
import { solicitudCuentaSchema, type SolicitudCuentaValores } from '../esquema/solicitudCuentaSchema'
import { useSolicitarCuenta } from '../hooks/useGraduados'
import { OPCIONES_MODALIDAD } from '../modalidades'

const VACIO: SolicitudCuentaValores = {
  nombre_completo: '', ci: '', correo: '', telefono: '', gestion_ingreso: '', gestion_egreso: '', modalidad: '', titulo_tema: '',
  password: '', password_confirmation: '', sitio_web: '',
}

/** Los campos en el orden en que se ven: ante un error (de zod o del servidor) se enfoca el primero que lo tenga. */
const CAMPOS_EN_ORDEN = [
  'nombre_completo', 'ci', 'correo', 'telefono', 'gestion_ingreso', 'gestion_egreso', 'modalidad', 'titulo_tema', 'password',
  'password_confirmation',
] as const satisfies readonly (keyof SolicitudCuentaValores)[]

/**
 * CU-10: el graduado solicita su cuenta desde el portal. Escribe sus datos de graduado, su correo y una contraseña;
 * la cuenta queda inactiva hasta que la Carrera revise los datos y la apruebe. Después ingresa por /gestion/ingresar y
 * mantiene sus datos al día en «Mis datos de graduado».
 */
export function SolicitarCuenta() {
  const solicitud = useSolicitarCuenta()
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    control,
    formState: { errors },
  } = useForm<SolicitudCuentaValores>({
    resolver: zodResolver(solicitudCuentaSchema),
    // react-hook-form enfocaría por el orden de registro, no el visual: se enfoca aquí (enfoque.ts)
    shouldFocusError: false,
    defaultValues: VACIO,
  })

  /**
   * Cada error del servidor junto a su campo, y el foco en el primero: en el celular el formulario es largo y el
   * mensaje (por ejemplo, que ya hay un graduado con ese CI) quedaría muy arriba del botón, sin que se vea.
   */
  const mostrarErrores = (error: unknown) => {
    aplicarErrores(error, setError)
    enfocarPrimerError(CAMPOS_EN_ORDEN, erroresDelServidor(error), setFocus)
  }

  const enviar = (datos: SolicitudCuentaValores) => solicitud.mutate(datos, { onError: mostrarErrores })

  /** Cada control con su id y con su ayuda o su error asociados (Campo los pinta en `${id}-info`). */
  const entrada = (campo: keyof SolicitudCuentaValores) => ({
    id: `solicitud-${campo}`,
    'aria-describedby': `solicitud-${campo}-info`,
    'aria-invalid': !!errors[campo],
    className: CLASE_ENTRADA,
    ...register(campo),
  })

  return (
    <div className="mx-auto max-w-3xl">
      <TituloPagina
        titulo="Cuenta de graduado"
        subtitulo="Si eres graduado de la Carrera, solicita tu cuenta para registrar y mantener al día tus datos."
      />

      {solicitud.isSuccess ? (
        <div role="status" className="rounded-tema border border-borde-tarjeta bg-tarjeta p-6 text-center sombra-suave sm:p-10">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primario text-sobre-primario" aria-hidden="true">
            <IconoListo width={28} height={28} />
          </span>
          <h2 className="mt-5 text-2xl text-titulo">Solicitud enviada</h2>
          <p className="mx-auto mt-2 max-w-md text-texto-suave">{solicitud.data.mensaje}</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-texto-suave">
            No te enviaremos un correo: intenta ingresar en unos días. Si tu cuenta todavía no fue aprobada, te lo indicaremos al ingresar.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-3">
            <Link to="/gestion/ingresar" className="font-semibold text-titulo underline-offset-4 hover:underline">
              Ir a ingresar
            </Link>
            <Link to="/alumni" className="font-semibold text-titulo underline-offset-4 hover:underline">
              Volver al directorio de graduados
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(enviar, (errores) => enfocarPrimerError(CAMPOS_EN_ORDEN, errores, setFocus))}
          noValidate
          className="space-y-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-8"
        >
          <ol className="grid gap-3 text-sm text-texto-suave sm:grid-cols-3">
            <li><strong className="text-titulo">1. Tú</strong> escribes tus datos y eliges una contraseña.</li>
            <li><strong className="text-titulo">2. La Carrera</strong> revisa que seas graduado y aprueba tu cuenta.</li>
            <li>
              <strong className="text-titulo">3. Tú</strong>{' '}
              <Link to="/gestion/ingresar" className="font-semibold text-titulo underline underline-offset-4 hover:text-acento">
                ingresas al portal
              </Link>{' '}
              y actualizas tus datos cuando cambien.
            </li>
          </ol>

          <div className="grid gap-5 sm:grid-cols-2">
            <Campo id="solicitud-nombre_completo" etiqueta="Nombre completo" error={errors.nombre_completo?.message}>
              <input autoComplete="name" placeholder="Ej. Juan Pérez Ramos" {...entrada('nombre_completo')} />
            </Campo>
            <Campo id="solicitud-ci" etiqueta="Cédula de identidad (CI)" error={errors.ci?.message}>
              <input autoComplete="off" placeholder="Ej. 8452147" {...entrada('ci')} />
            </Campo>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Campo id="solicitud-correo" etiqueta="Correo electrónico (con él ingresarás)" error={errors.correo?.message}>
              <input type="email" autoComplete="email" placeholder="Ej. juan.perez@gmail.com" {...entrada('correo')} />
            </Campo>
            <Campo id="solicitud-telefono" etiqueta="Teléfono o celular" opcional error={errors.telefono?.message}>
              <input type="tel" autoComplete="tel" placeholder="Ej. 70012345" {...entrada('telefono')} />
            </Campo>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <Campo id="solicitud-gestion_ingreso" etiqueta="Gestión de ingreso" error={errors.gestion_ingreso?.message}>
              <input autoComplete="off" placeholder="Ej. I-2019" {...entrada('gestion_ingreso')} />
            </Campo>
            <Campo id="solicitud-gestion_egreso" etiqueta="Gestión de egreso" error={errors.gestion_egreso?.message}>
              <input autoComplete="off" placeholder="Ej. II-2024" {...entrada('gestion_egreso')} />
            </Campo>
            <Campo id="solicitud-modalidad" etiqueta="Modalidad de graduación" error={errors.modalidad?.message}>
              <SelectorCampo
                control={control}
                name="modalidad"
                id="solicitud-modalidad"
                aria-describedby="solicitud-modalidad-info"
                aria-invalid={!!errors.modalidad}
                textoVacio="Selecciona la modalidad"
                opciones={OPCIONES_MODALIDAD}
              />
            </Campo>
          </div>

          <Campo id="solicitud-titulo_tema" etiqueta="Título o tema de graduación" opcional error={errors.titulo_tema?.message}>
            <textarea rows={2} placeholder="Ej. Plan estratégico de negocios para empresas del sector comercial" {...entrada('titulo_tema')} />
          </Campo>

          <div className="grid gap-5 sm:grid-cols-2">
            <Campo id="solicitud-password" etiqueta="Contraseña" ayuda={AYUDA_CLAVE} error={errors.password?.message}>
              <EntradaClave {...entrada('password')} />
            </Campo>
            <Campo id="solicitud-password_confirmation" etiqueta="Repite la contraseña" error={errors.password_confirmation?.message}>
              <EntradaClave {...entrada('password_confirmation')} />
            </Campo>
          </div>

          {/* Campo trampa: oculto para las personas y para los lectores de pantalla */}
          <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
            <label htmlFor="solicitud-sitio_web">No completes este campo</label>
            <input id="solicitud-sitio_web" type="text" tabIndex={-1} autoComplete="off" {...register('sitio_web')} />
          </div>

          {errors.root && (
            <p role="alert" className="text-sm font-semibold text-acento">
              {errors.root.message}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
            <Link to="/alumni" className="text-sm font-semibold text-titulo underline-offset-4 hover:underline">
              Volver al directorio
            </Link>
            <Boton type="submit" disabled={solicitud.isPending} className="inline-flex items-center gap-2">
              <IconoEnviar width={18} height={18} />
              {solicitud.isPending ? 'Enviando...' : 'Solicitar mi cuenta'}
            </Boton>
          </div>
        </form>
      )}
    </div>
  )
}
