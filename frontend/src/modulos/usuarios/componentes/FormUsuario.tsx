import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type ReactNode, type Ref } from 'react'
import { useController, useForm, type UseFormRegister } from 'react-hook-form'
import { Link } from 'react-router'
import { aplicarErrores } from '@/compartido/api/errores'
import { usePermiso } from '@/compartido/sesion/usePermiso'
import { Boton } from '@/compartido/ui/Boton'
import { useCambiosSinGuardar } from '@/compartido/ui/cambiosSinGuardar'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { EntradaClave } from '@/compartido/ui/EntradaClave'
import { Interruptor } from '@/compartido/ui/Interruptor'
import { Selector } from '@/compartido/ui/Selector'
import type { Rol, Usuario } from '../tipos'
import { useActualizarUsuario, useCrearUsuario, useRoles } from '../useUsuarios'
import {
  esquemaNuevoUsuario,
  esquemaUsuario,
  MINIMO_CLAVE,
  type DatosNuevoUsuario,
  type DatosUsuario,
} from '../usuarios.esquema'

/**
 * Aquí solo se eligen roles del personal. El rol Graduado (slug 'usuario') lo tienen las cuentas que se crean en
 * Graduados junto con los datos del graduado; el servidor tampoco lo acepta aquí (GuardarUsuarioRequest).
 */
const SLUG_GRADUADO = 'usuario'
const delPersonal = (roles: Rol[]) => roles.filter((rol) => rol.slug !== SLUG_GRADUADO)

const ENLACE = 'font-semibold text-titulo underline underline-offset-4 hover:text-acento'

/** El campo `rol_id` de cada formulario, ya conectado con useController. */
interface CampoRol {
  ref: Ref<HTMLButtonElement>
  value: string
  onChange: (valor: string) => void
  onBlur: () => void
}

/** Nombre, correo y rol: comunes al crear y al editar. */
function DatosCuenta(props: {
  prefijo: string
  register: UseFormRegister<DatosUsuario>
  errores: Partial<Record<keyof DatosUsuario, { message?: string }>>
  roles: Rol[]
  campoRol: CampoRol
  /** El rol no se puede cambiar aquí: se muestra como texto, con el motivo. */
  rolFijo?: { nombre: string; motivo: ReactNode }
}) {
  const { prefijo, register, errores, roles, rolFijo } = props
  const { ref: refRol, value: rolElegido, onChange: cambiarRol, onBlur: salirRol } = props.campoRol
  const descripcion = roles.find((rol) => String(rol.id) === rolElegido)?.descripcion ?? undefined

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id={`${prefijo}-nombre`} etiqueta="Nombre completo" error={errores.nombre?.message}>
          <input
            id={`${prefijo}-nombre`}
            autoComplete="off"
            placeholder="Ej. Adriana Quiroga Mendoza"
            aria-describedby={`${prefijo}-nombre-info`}
            aria-invalid={!!errores.nombre}
            className={CLASE_ENTRADA}
            {...register('nombre')}
          />
        </Campo>
        <Campo id={`${prefijo}-email`} etiqueta="Correo electrónico" ayuda="Es el que usará para ingresar al panel." error={errores.email?.message}>
          <input
            id={`${prefijo}-email`}
            type="email"
            autoComplete="off"
            placeholder="nombre@uagrm.edu.bo"
            aria-describedby={`${prefijo}-email-info`}
            aria-invalid={!!errores.email}
            className={CLASE_ENTRADA}
            {...register('email')}
          />
        </Campo>
      </div>

      {rolFijo ? (
        <div>
          <p className="text-sm font-semibold text-titulo">Rol</p>
          <p className="mt-1 rounded-tema border border-borde bg-superficie px-3 py-2">{rolFijo.nombre}</p>
          <p className="mt-1 text-sm text-texto-suave">{rolFijo.motivo}</p>
        </div>
      ) : (
        <Campo id={`${prefijo}-rol`} etiqueta="Rol" ayuda={descripcion} error={errores.rol_id?.message}>
          <Selector
            id={`${prefijo}-rol`}
            aria-describedby={`${prefijo}-rol-info`}
            aria-invalid={!!errores.rol_id}
            ref={refRol}
            valor={rolElegido}
            alCambiar={cambiarRol}
            alSalir={salirRol}
            textoVacio="Selecciona un rol"
            opciones={roles.map((rol) => ({ valor: String(rol.id), etiqueta: rol.nombre }))}
          />
        </Campo>
      )}
    </>
  )
}

/**
 * Las cuentas de graduados se crean en Graduados. La pista va antes de los campos, para leerla antes de escribir; si
 * ya escribió algo, el enlace pregunta antes de salir (la ventana solo protege Escape, la X y el fondo, no un enlace).
 */
function PistaGraduado({ hayCambios }: { hayCambios: boolean }) {
  const [preguntando, setPreguntando] = useState(false)

  return (
    <div className="text-sm text-texto-suave">
      <p>
        ¿Es un graduado? Regístralo en{' '}
        <Link
          to="/gestion/graduados"
          className={ENLACE}
          onClick={(evento) => {
            if (!hayCambios) return
            evento.preventDefault()
            setPreguntando(true)
          }}
        >
          Graduados
        </Link>
        , con sus datos, su foto y su contraseña.
      </p>
      {preguntando && (
        <div role="alert" className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-tema border border-borde bg-superficie px-3 py-2">
          <p className="font-semibold text-titulo">Lo que escribiste aquí no se guarda. ¿Ir a Graduados de todos modos?</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/gestion/graduados" className={ENLACE}>
              Ir a Graduados
            </Link>
            <button type="button" onClick={() => setPreguntando(false)} className={ENLACE}>
              Seguir aquí
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Acciones({ ocupado, texto, alCancelar, error }: { ocupado: boolean; texto: string; alCancelar: () => void; error?: string }) {
  return (
    <>
      {error && (
        <p role="alert" className="text-sm font-semibold text-acento">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-3 pt-5">
        <Boton type="button" variante="borde" onClick={alCancelar}>
          Cancelar
        </Boton>
        <Boton type="submit" disabled={ocupado}>
          {ocupado ? 'Guardando...' : texto}
        </Boton>
      </div>
    </>
  )
}

export function FormNuevoUsuario({ alTerminar }: { alTerminar: () => void }) {
  const crear = useCrearUsuario()
  const { data: roles = [] } = useRoles()
  const gestionaGraduados = usePermiso('graduados.crear')
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosNuevoUsuario>({
    resolver: zodResolver(esquemaNuevoUsuario),
    defaultValues: { nombre: '', email: '', rol_id: '', password: '', password_confirmation: '', activo: true },
  })
  const { field: campoRol } = useController({ control, name: 'rol_id' })
  useCambiosSinGuardar(isDirty)

  const enviar = (datos: DatosNuevoUsuario) =>
    crear.mutate(datos, { onSuccess: alTerminar, onError: (e) => aplicarErrores(e, setError) })

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-6">
      {gestionaGraduados && <PistaGraduado hayCambios={isDirty} />}
      <DatosCuenta
        prefijo="usuario-nuevo"
        register={register}
        errores={errors}
        roles={delPersonal(roles)}
        campoRol={campoRol}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id="usuario-nuevo-clave" etiqueta="Contraseña" ayuda={`Al menos ${MINIMO_CLAVE} caracteres, con letras y números.`} error={errors.password?.message}>
          <EntradaClave id="usuario-nuevo-clave" aria-describedby="usuario-nuevo-clave-info" aria-invalid={!!errors.password} {...register('password')} />
        </Campo>
        <Campo id="usuario-nuevo-repetir" etiqueta="Repite la contraseña" error={errors.password_confirmation?.message}>
          <EntradaClave
            id="usuario-nuevo-repetir"
            aria-describedby="usuario-nuevo-repetir-info"
            aria-invalid={!!errors.password_confirmation}
            {...register('password_confirmation')}
          />
        </Campo>
      </div>

      <div className="pt-5">
        <Interruptor
          id="usuario-nuevo-activo"
          etiqueta="Cuenta activa"
          ayuda="Si la desactivas, la cuenta se crea pero no podrá ingresar al panel hasta que la actives."
          {...register('activo')}
        />
      </div>

      <Acciones ocupado={crear.isPending} texto="Crear cuenta" alCancelar={alTerminar} error={errors.root?.message} />
    </form>
  )
}

export function FormEditarUsuario({ usuario, alTerminar }: { usuario: Usuario; alTerminar: () => void }) {
  const actualizar = useActualizarUsuario(usuario.id)
  const { data: roles = [] } = useRoles()
  const prefijo = `usuario-${usuario.id}`
  const nombreRol = usuario.rol?.nombre ?? 'Sin rol'
  const rolFijo =
    usuario.rol?.slug === SLUG_GRADUADO
      ? {
          nombre: nombreRol,
          motivo: (
            <>
              Es la cuenta de un graduado: su rol no cambia. Sus datos y su foto se editan en{' '}
              <Link to="/gestion/graduados" className={ENLACE}>
                Graduados
              </Link>
              .
            </>
          ),
        }
      : usuario.es_usted
        ? { nombre: nombreRol, motivo: 'No puedes cambiar tu propio rol: pídeselo a otro Director de Carrera.' }
        : undefined
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosUsuario>({
    resolver: zodResolver(esquemaUsuario),
    defaultValues: { nombre: usuario.nombre, email: usuario.email, rol_id: usuario.rol ? String(usuario.rol.id) : '' },
  })
  const { field: campoRol } = useController({ control, name: 'rol_id' })
  useCambiosSinGuardar(isDirty)

  const enviar = (datos: DatosUsuario) =>
    actualizar.mutate(datos, { onSuccess: alTerminar, onError: (e) => aplicarErrores(e, setError) })

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-6">
      <DatosCuenta
        prefijo={prefijo}
        register={register}
        errores={errors}
        roles={delPersonal(roles)}
        campoRol={campoRol}
        rolFijo={rolFijo}
      />
      <Acciones ocupado={actualizar.isPending} texto="Guardar cambios" alCancelar={alTerminar} error={errors.root?.message} />
    </form>
  )
}
