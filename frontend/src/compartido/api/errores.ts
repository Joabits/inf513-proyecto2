import { isAxiosError } from 'axios'
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import type { ErroresValidacion } from './cliente'

const MENSAJE_GENERAL = 'No se pudieron guardar los cambios. Intenta de nuevo.'

/** El servidor limita los envíos repetidos (por ejemplo, las solicitudes de cuenta): responde 429. */
const MENSAJE_DEMASIADOS = 'Hiciste demasiados intentos. Espera unos minutos antes de volver a enviar.'

/** El mensaje para un fallo que no es de validación: demasiados intentos, o uno general. */
const mensajeGeneral = (error: unknown) => (isAxiosError(error) && error.response?.status === 429 ? MENSAJE_DEMASIADOS : MENSAJE_GENERAL)

/** Primer mensaje de error que devolvió la API, o uno general. */
export function mensajeDeError(error: unknown) {
  const errores = isAxiosError<ErroresValidacion>(error) ? error.response?.data.errors : undefined

  return (errores && Object.values(errores)[0]?.[0]) ?? mensajeGeneral(error)
}

/** Muestra cada error 422 de Laravel junto a su campo; cualquier otro fallo va como error general. */
export function aplicarErrores<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>) {
  const errores = isAxiosError<ErroresValidacion>(error) ? error.response?.data.errors : undefined

  if (!errores) {
    setError('root', { message: mensajeGeneral(error) })
    return
  }

  for (const [campo, mensajes] of Object.entries(errores)) {
    setError(campo as Path<T>, { message: mensajes[0] })
  }
}
