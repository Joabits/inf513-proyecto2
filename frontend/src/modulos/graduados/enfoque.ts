import { isAxiosError } from 'axios'
import type { FieldValues, Path, UseFormSetFocus } from 'react-hook-form'
import type { ErroresValidacion } from '@/compartido/api/cliente'

/** Los datos académicos en el orden en que se ven (CamposAcademicos): el panel y Mis datos empiezan por ellos. */
export const ORDEN_ACADEMICO = [
  'nombre_completo', 'ci', 'gestion_ingreso', 'gestion_egreso', 'modalidad', 'titulo_tema', 'correo', 'telefono',
] as const

/**
 * Lleva el foco al primer campo con error en el orden en que se ven, que puede estar fuera de la vista. react-hook-form
 * enfoca según el orden en que se registraron los campos, y no es el visual: la modalidad (useController) se registra
 * antes que todos. Por eso estos formularios usan shouldFocusError: false y llaman a esto con los errores de zod
 * (handleSubmit) o con los del servidor (erroresDelServidor). Devuelve el campo enfocado, si hubo.
 */
export function enfocarPrimerError<T extends FieldValues>(orden: readonly Path<T>[], errores: object, setFocus: UseFormSetFocus<T>) {
  const conError = errores as Record<string, unknown>
  const primero = orden.find((campo) => conError[campo])
  if (primero) setFocus(primero)
  return primero
}

/** Los errores de validación (422) que devolvió el servidor, por campo; vacío si el fallo fue otro. */
export function erroresDelServidor(error: unknown): Record<string, string[]> {
  return (isAxiosError<ErroresValidacion>(error) && error.response?.data.errors) || {}
}
