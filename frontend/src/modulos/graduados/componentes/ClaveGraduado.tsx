import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { Boton } from '@/compartido/ui/Boton'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { IconoListo, IconoLlave } from '@/compartido/ui/Iconos'
import { claveGraduadoSchema, MINIMO_CLAVE, type ClaveGraduadoValores } from '../esquema/claveSchema'
import { useCambiarClaveGraduado } from '../hooks/useGraduados'
import type { Graduado } from '../tipos'

/**
 * CU-18: la cuenta con la que el graduado ingresa al portal. Si olvidó su contraseña, la Carrera le asigna una nueva
 * y se la comunica personalmente; sus sesiones abiertas se cierran.
 */
export function ClaveGraduado({ graduado }: { graduado: Graduado }) {
  const [abierto, setAbierto] = useState(false)
  const cambiar = useCambiarClaveGraduado(graduado.id)
  const prefijo = `clave-graduado-${graduado.id}`
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<ClaveGraduadoValores>({ resolver: zodResolver(claveGraduadoSchema), defaultValues: { password: '', password_confirmation: '' } })

  if (!graduado.cuenta) return null

  const enviar = (datos: ClaveGraduadoValores) =>
    cambiar.mutate(datos, {
      onSuccess: () => {
        reset()
        setAbierto(false)
      },
      onError: (e) => aplicarErrores(e, setError),
    })

  return (
    <section aria-labelledby={`${prefijo}-titulo`} className="mt-6 border-t border-borde pt-6">
      <h3 id={`${prefijo}-titulo`} className="text-lg font-bold text-titulo">
        Cuenta para ingresar al portal
      </h3>
      <p className="mt-1 text-sm text-texto-suave">
        Ingresa con <span className="font-semibold text-texto">{graduado.cuenta.correo}</span>. Si olvidó su contraseña, asígnele una nueva y
        comuníquesela personalmente: no se envía por correo.
      </p>

      {cambiar.isSuccess && !abierto && (
        <p role="status" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-titulo">
          <IconoListo width={18} height={18} /> Contraseña cambiada. Sus sesiones abiertas se cerraron.
        </p>
      )}

      {abierto ? (
        <form onSubmit={handleSubmit(enviar)} noValidate className="mt-4 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo id={`${prefijo}-nueva`} etiqueta="Contraseña nueva" ayuda={`Al menos ${MINIMO_CLAVE} caracteres, con letras y números.`} error={errors.password?.message}>
              <input
                id={`${prefijo}-nueva`}
                type="password"
                autoComplete="new-password"
                aria-describedby={`${prefijo}-nueva-info`}
                aria-invalid={!!errors.password}
                className={CLASE_ENTRADA}
                {...register('password')}
              />
            </Campo>
            <Campo id={`${prefijo}-repetir`} etiqueta="Repita la contraseña" error={errors.password_confirmation?.message}>
              <input
                id={`${prefijo}-repetir`}
                type="password"
                autoComplete="new-password"
                aria-describedby={`${prefijo}-repetir-info`}
                aria-invalid={!!errors.password_confirmation}
                className={CLASE_ENTRADA}
                {...register('password_confirmation')}
              />
            </Campo>
          </div>
          <div className="flex flex-wrap justify-end gap-3">
            <Boton
              type="button"
              variante="borde"
              onClick={() => {
                reset()
                setAbierto(false)
              }}
            >
              Cancelar
            </Boton>
            <Boton type="submit" disabled={cambiar.isPending}>
              {cambiar.isPending ? 'Guardando...' : 'Cambiar contraseña'}
            </Boton>
          </div>
        </form>
      ) : (
        <Boton type="button" variante="borde" onClick={() => setAbierto(true)} className="mt-3 flex items-center gap-2 text-sm">
          <IconoLlave width={16} height={16} /> Asignar una contraseña nueva
        </Boton>
      )}
    </section>
  )
}
