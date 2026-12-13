import { z } from 'zod'

/**
 * Reglas de una contraseña, iguales a CambiarClaveRequest::reglasClave() en el servidor: al menos 8 caracteres, una
 * letra y un número. Las usan las cuentas del personal (Usuarios), las de los graduados (Graduados) y Mi perfil.
 */
export const MINIMO_CLAVE = 8

export const AYUDA_CLAVE = `Al menos ${MINIMO_CLAVE} caracteres, con letras y números.`

export const clave = z
  .string()
  .min(MINIMO_CLAVE, `La contraseña debe tener al menos ${MINIMO_CLAVE} caracteres.`)
  .max(255, 'Usa como máximo 255 caracteres.')
  .regex(/\p{L}/u, 'La contraseña debe contener al menos una letra.')
  .regex(/\p{N}/u, 'La contraseña debe contener al menos un número.')
