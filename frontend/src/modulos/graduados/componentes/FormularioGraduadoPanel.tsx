import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState, type ChangeEvent } from 'react'
import { useController, useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { Boton } from '@/compartido/ui/Boton'
import { useCambiosSinGuardar } from '@/compartido/ui/cambiosSinGuardar'
import { Campo } from '@/compartido/ui/Campo'
import { EntradaClave } from '@/compartido/ui/EntradaClave'
import { IconoImagen } from '@/compartido/ui/Iconos'
import { Interruptor } from '@/compartido/ui/Interruptor'
import { AYUDA_CLAVE } from '@/compartido/validacion/clave'
import { aFormData } from '../api/graduados'
import { enfocarPrimerError, erroresDelServidor, ORDEN_ACADEMICO } from '../enfoque'
import { esCorreo, graduadoPanelSchema, type GraduadoPanelValores } from '../esquema/graduadoSchema'
import { AYUDA_FOTO, problemaDeFoto } from '../foto'
import { useActualizarGraduado, useCrearGraduado } from '../hooks/useGraduados'
import type { Graduado } from '../tipos'
import { CamposAcademicos } from './CamposAcademicos'
import { FotoGraduado } from './FotoGraduado'

/**
 * Los campos del formulario, en el orden en que se ven. Ante un error (de zod o del servidor) se enfoca el primero que
 * lo tenga; un error en un campo que no está aquí va junto a los botones, para que no se pierda.
 */
const CAMPOS_EN_ORDEN = [
  ...ORDEN_ACADEMICO, 'crear_cuenta', 'cambiar_clave', 'password', 'password_confirmation',
] as const satisfies readonly (keyof GraduadoPanelValores)[]

const esCampoVisible = (campo: string): campo is (typeof CAMPOS_EN_ORDEN)[number] => (CAMPOS_EN_ORDEN as readonly string[]).includes(campo)

const AYUDA_CUENTA = `${AYUDA_CLAVE} Comuníquesela personalmente: no se envía por correo. Pídale que la cambie en Mi perfil al ingresar.`

const TITULO_SECCION = 'text-base font-bold text-titulo'

/**
 * Qué se hizo, para el aviso de la página. Con cuenta nueva, con qué correo ingresa. Nombra al graduado: el aviso se
 * lee de «usted» (quien usa el panel) y no debe parecer que habla de su propia contraseña o sus sesiones.
 */
function avisoDe(graduado: Graduado, valores: GraduadoPanelValores, esEdicion: boolean) {
  const nombre = graduado.nombre_completo
  const ingresa = graduado.cuenta ? ` El graduado ingresa con ${graduado.cuenta.correo}; comuníquele la contraseña personalmente.` : ''
  if (!esEdicion) return `Graduado registrado: ${nombre}.${valores.crear_cuenta ? ingresa : ''}`
  if (valores.crear_cuenta) return `Se guardaron los cambios de ${nombre} y se creó su cuenta para ingresar.${ingresa}`
  if (valores.cambiar_clave) {
    return `Se guardaron los cambios. La contraseña de ${nombre} cambió y se cerraron las sesiones que tenía abiertas: comuníquele la nueva personalmente.`
  }
  return `Se guardaron los cambios de ${nombre}.`
}

interface Props {
  /** Sin graduado, registra uno nuevo */
  graduado?: Graduado | null
  alCancelar: () => void
  /** Se guardó: la página cierra la ventana y muestra el aviso */
  alGuardar: (aviso: string) => void
}

/**
 * CU-18: el personal registra o edita a un graduado en un solo formulario y con un solo botón: su foto para el
 * directorio, sus datos y su cuenta para ingresar al portal (crearla o, si ya la tiene, asignarle una contraseña nueva).
 * La foto elegida no se sube hasta guardar: «Cancelar» no deja nada a medias.
 */
export function FormularioGraduadoPanel({ graduado, alCancelar, alGuardar }: Props) {
  const esEdicion = Boolean(graduado)
  const prefijo = `graduado-${graduado?.id ?? 'nuevo'}`
  const cuenta = graduado?.cuenta ?? null
  // Un registro antiguo enlazado a una cuenta del personal: esa cuenta se gestiona en Usuarios, no aquí
  const cuentaDelPersonal = cuenta !== null && !cuenta.de_graduado
  const crear = useCrearGraduado()
  const actualizar = useActualizarGraduado()
  const guardando = crear.isPending || actualizar.isPending

  const [foto, setFoto] = useState<File | null>(null)
  const [vista, setVista] = useState<string | null>(null)
  const [quitarFoto, setQuitarFoto] = useState(false)
  const [errorFoto, setErrorFoto] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    setFocus,
    trigger,
    control,
    formState: { errors, isDirty, isSubmitted },
  } = useForm<GraduadoPanelValores>({
    resolver: zodResolver(graduadoPanelSchema),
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
      crear_cuenta: false,
      cambiar_clave: false,
      password: '',
      password_confirmation: '',
    },
  })
  const { field: campoModalidad } = useController({ control, name: 'modalidad' })
  const [nombre, correo, crearCuenta, cambiarClave] = useWatch({ control, name: ['nombre_completo', 'correo', 'crear_cuenta', 'cambiar_clave'] })
  // La foto elegida o quitada vive fuera de react-hook-form: también cuenta como cambio
  useCambiosSinGuardar(isDirty || !!foto || quitarFoto)

  // La vista previa es un recurso del navegador: se libera al cambiarla o al cerrar
  useEffect(() => () => {
    if (vista) URL.revokeObjectURL(vista)
  }, [vista])

  async function elegir(evento: ChangeEvent<HTMLInputElement>) {
    const nueva = evento.target.files?.[0]
    evento.target.value = ''
    if (!nueva) return
    const problema = await problemaDeFoto(nueva)
    setErrorFoto(problema)
    if (problema) return
    setFoto(nueva)
    setVista(URL.createObjectURL(nueva))
    setQuitarFoto(false)
  }

  function quitar() {
    setFoto(null)
    setVista(null)
    setErrorFoto(null)
    setQuitarFoto(Boolean(graduado?.foto))
    // El botón «Quitar fotografía» desaparece: el foco pasa al selector de la foto, que sigue ahí
    document.getElementById(`${prefijo}-foto`)?.focus()
  }

  /** Al apagar un interruptor de la cuenta, la contraseña escrita se descarta (no se envía) y sus errores se revisan de nuevo. */
  const alternarCuenta = (evento: ChangeEvent<HTMLInputElement>) => {
    if (!evento.target.checked) {
      setValue('password', '', { shouldDirty: true })
      setValue('password_confirmation', '', { shouldDirty: true })
    }
    if (isSubmitted) void trigger(['correo', 'password', 'password_confirmation'])
  }

  /** Cada error del servidor junto a su control; se enfoca el primero, que puede estar fuera de la vista. */
  function mostrarErrores(error: unknown) {
    const errores = erroresDelServidor(error)
    aplicarErrores(error, setError)

    if (errores.foto) setErrorFoto(errores.foto[0])
    const oculto = Object.entries(errores).find(([campo]) => campo !== 'foto' && !esCampoVisible(campo))
    if (oculto) setError('root', { message: oculto[1][0] })

    // Enfocar el selector de archivo no lo abre: solo lleva la vista a la foto y se lee su error
    if (errores.foto) document.getElementById(`${prefijo}-foto`)?.focus()
    else enfocarPrimerError(CAMPOS_EN_ORDEN, errores, setFocus)
  }

  const enviar = (valores: GraduadoPanelValores) => {
    const datos = aFormData(valores, { foto, quitarFoto, esEdicion })
    const opciones = { onSuccess: (guardado: Graduado) => alGuardar(avisoDe(guardado, valores, esEdicion)), onError: mostrarErrores }
    if (graduado) actualizar.mutate({ id: graduado.id, datos }, opciones)
    else crear.mutate(datos, opciones)
  }

  const fotoActual = quitarFoto ? null : (vista ?? graduado?.foto ?? null)
  const correoEscrito = (correo ?? '').trim().toLowerCase()

  const etiquetaCorreo = cuenta ? 'Correo de contacto' : crearCuenta ? 'Correo electrónico (con él ingresará)' : 'Correo electrónico'
  const ayudaCorreo =
    cuenta && !cuentaDelPersonal ? `El graduado ingresa con ${cuenta.correo} y ese correo lo cambia en Mi perfil.` : undefined

  /** La contraseña y su repetición: al crear la cuenta o al asignar una nueva. */
  const camposClave = (
    <div className="grid gap-5 sm:grid-cols-2">
      <Campo id={`${prefijo}-password`} etiqueta={cuenta ? 'Contraseña nueva' : 'Contraseña'} ayuda={AYUDA_CUENTA} error={errors.password?.message}>
        <EntradaClave id={`${prefijo}-password`} aria-describedby={`${prefijo}-password-info`} aria-invalid={!!errors.password} {...register('password')} />
      </Campo>
      <Campo id={`${prefijo}-password_confirmation`} etiqueta="Repita la contraseña" error={errors.password_confirmation?.message}>
        <EntradaClave
          id={`${prefijo}-password_confirmation`}
          aria-describedby={`${prefijo}-password_confirmation-info`}
          aria-invalid={!!errors.password_confirmation}
          {...register('password_confirmation')}
        />
      </Campo>
    </div>
  )

  /** El error que el servidor pone en un interruptor (por ejemplo, «ya tiene una cuenta»). */
  const errorInterruptor = (campo: 'crear_cuenta' | 'cambiar_clave') =>
    errors[campo] && (
      <p id={`${prefijo}-${campo}-error`} role="alert" className="text-sm font-semibold text-acento">
        {errors[campo]?.message}
      </p>
    )

  return (
    <form onSubmit={handleSubmit(enviar, (errores) => enfocarPrimerError(CAMPOS_EN_ORDEN, errores, setFocus))} noValidate className="space-y-6">
      <section aria-labelledby={`${prefijo}-foto-titulo`} className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <FotoGraduado nombre={nombre || '?'} foto={fotoActual} tamano="lg" />
        <div className="min-w-0 space-y-2">
          <h3 id={`${prefijo}-foto-titulo`} className={TITULO_SECCION}>
            Foto para el directorio <span className="ml-1 text-sm font-normal text-texto-suave">Opcional</span>
          </h3>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-tema border border-borde px-4 py-2 text-sm font-semibold text-titulo transition-colors hover:border-acento hover:text-acento has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primario">
              <IconoImagen width={18} height={18} aria-hidden="true" />
              {fotoActual ? 'Cambiar fotografía' : 'Agregar fotografía'}
              <input
                id={`${prefijo}-foto`}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-describedby={`${prefijo}-foto-info`}
                onChange={(e) => void elegir(e)}
              />
            </label>
            {fotoActual && (
              <button type="button" onClick={quitar} className="text-sm font-semibold text-acento underline-offset-4 hover:underline">
                Quitar fotografía
              </button>
            )}
          </div>
          <div id={`${prefijo}-foto-info`} className="text-sm">
            {errorFoto && (
              <p role="alert" className="mb-1 font-semibold text-acento">
                {errorFoto}
              </p>
            )}
            {/* Siempre presente: el lector de pantalla anuncia la foto elegida o quitada */}
            <div role="status">
              {!errorFoto && (foto || quitarFoto) && (
                <p className="mb-1 font-semibold text-titulo">
                  {foto
                    ? `Foto elegida: se sube al ${esEdicion ? 'guardar los cambios' : 'registrar al graduado'}.`
                    : 'La foto se quitará al guardar los cambios.'}
                </p>
              )}
            </div>
            <p className="text-texto-suave">
              {AYUDA_FOTO} Se muestra en el Directorio de Graduados. Súbala solo si el graduado la entregó o autorizó para el directorio.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby={`${prefijo}-datos-titulo`} className="space-y-4 border-t border-borde pt-5">
        <h3 id={`${prefijo}-datos-titulo`} className={TITULO_SECCION}>
          Datos del graduado
        </h3>
        <CamposAcademicos
          prefijo={prefijo}
          register={register}
          errores={errors}
          campoModalidad={campoModalidad}
          etiquetaCorreo={etiquetaCorreo}
          ayudaCorreo={ayudaCorreo}
          correoObligatorio={!cuenta && crearCuenta}
        />
      </section>

      <fieldset aria-labelledby={`${prefijo}-cuenta-titulo`} className="min-w-0 space-y-4 border-t border-borde pt-5">
        <h3 id={`${prefijo}-cuenta-titulo`} className={TITULO_SECCION}>
          Cuenta para ingresar al portal <span className="ml-1 text-sm font-normal text-texto-suave">Opcional</span>
        </h3>

        {cuentaDelPersonal ? (
          <p className="text-sm text-texto">
            Está enlazado a una cuenta del personal (<span className="font-semibold [overflow-wrap:anywhere]">{cuenta.correo}</span>), no a
            una cuenta de graduado. Esa cuenta se gestiona en Usuarios: aquí no se le cambia la contraseña y al eliminar al graduado se
            conserva.
          </p>
        ) : cuenta ? (
          <>
            <div className="space-y-1 text-sm">
              <p className="text-texto">
                El graduado ingresa con <span className="font-semibold [overflow-wrap:anywhere]">{cuenta.correo}</span>.
              </p>
              {!cuenta.activa && <p className="font-semibold text-acento">Cuenta desactivada: la reactiva el Director en Usuarios.</p>}
            </div>
            <Interruptor
              id={`${prefijo}-cambiar_clave`}
              etiqueta="Asignar una contraseña nueva"
              ayuda="Por si el graduado olvidó la suya. Al guardar se cierran las sesiones que tenga abiertas."
              aria-describedby={errors.cambiar_clave ? `${prefijo}-cambiar_clave-error` : undefined}
              {...register('cambiar_clave', { onChange: alternarCuenta })}
            />
            {errorInterruptor('cambiar_clave')}
            {cambiarClave && camposClave}
          </>
        ) : (
          <>
            <Interruptor
              id={`${prefijo}-crear_cuenta`}
              etiqueta="Crear su cuenta para ingresar al portal"
              ayuda={
                esEdicion
                  ? 'Este graduado todavía no tiene cuenta. Con ella mantendrá al día sus datos y responderá el seguimiento a titulados.'
                  : 'Con ella, el graduado mantendrá al día sus datos y responderá el seguimiento a titulados. También se puede crear después, desde Editar.'
              }
              aria-describedby={errors.crear_cuenta ? `${prefijo}-crear_cuenta-error` : undefined}
              {...register('crear_cuenta', { onChange: alternarCuenta })}
            />
            {errorInterruptor('crear_cuenta')}
            {crearCuenta && (
              <>
                <p className="text-sm text-texto">
                  {esCorreo(correoEscrito) ? (
                    <>
                      El graduado ingresará con <span className="font-semibold [overflow-wrap:anywhere]">{correoEscrito}</span>, el correo
                      escrito arriba.
                    </>
                  ) : (
                    'El graduado ingresará con su correo electrónico: escríbalo arriba.'
                  )}
                </p>
                {camposClave}
              </>
            )}
          </>
        )}
      </fieldset>

      {errors.root && (
        <p role="alert" className="text-sm font-semibold text-acento">
          {errors.root.message}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3 border-t border-borde pt-5">
        <Boton type="button" variante="borde" onClick={alCancelar} disabled={guardando}>
          Cancelar
        </Boton>
        <Boton type="submit" disabled={guardando}>
          {guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Registrar graduado'}
        </Boton>
      </div>
    </form>
  )
}
