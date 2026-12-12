import { z } from 'zod'

/** Igual que CambiarClaveRequest::reglasClave() en el servidor: al menos 8 caracteres, una letra y un número. */
export const MINIMO_CLAVE = 8

export const clave = z
  .string()
  .min(MINIMO_CLAVE, `La contraseña debe tener al menos ${MINIMO_CLAVE} caracteres.`)
  .max(255, 'Use como máximo 255 caracteres.')
  .regex(/\p{L}/u, 'La contraseña debe contener al menos una letra.')
  .regex(/\p{N}/u, 'La contraseña debe contener al menos un número.')

/** CU-18: la contraseña nueva que la Carrera asigna a la cuenta de un graduado. */
export const claveGraduadoSchema = z
  .object({ password: clave, password_confirmation: z.string().min(1, 'Repita la contraseña.') })
  .refine((d) => d.password === d.password_confirmation, { message: 'Las contraseñas no coinciden.', path: ['password_confirmation'] })

export type ClaveGraduadoValores = z.infer<typeof claveGraduadoSchema>
