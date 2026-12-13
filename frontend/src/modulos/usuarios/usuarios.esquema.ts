import { z } from 'zod'
import { clave } from '@/compartido/validacion/clave'

/** Las reglas de la contraseña son las mismas en todo el portal (compartido/validacion/clave.ts). */
export { MINIMO_CLAVE } from '@/compartido/validacion/clave'

const confirmar = <T extends { password: string; password_confirmation: string }>(datos: T) =>
  datos.password === datos.password_confirmation

const MENSAJE_CONFIRMAR = { message: 'Las contraseñas no coinciden.', path: ['password_confirmation'] }

const datosCuenta = {
  nombre: z
    .string()
    .trim()
    .min(3, 'Escriba el nombre completo (al menos 3 caracteres).')
    // Igual que GuardarUsuarioRequest y ActualizarPerfilRequest: users.name admite 255 (los nombres de los graduados también)
    .max(255, 'Use como máximo 255 caracteres.'),
  email: z
    .string()
    .trim()
    .min(1, 'Escriba el correo electrónico.')
    .max(255, 'Use como máximo 255 caracteres.')
    .email('Escriba un correo electrónico válido, por ejemplo nombre@uagrm.edu.bo.'),
  rol_id: z.string().min(1, 'Elija un rol.'),
}

export const esquemaUsuario = z.object(datosCuenta)

export const esquemaNuevoUsuario = z
  .object({
    ...datosCuenta,
    password: clave,
    password_confirmation: z.string().min(1, 'Repita la contraseña.'),
    activo: z.boolean(),
  })
  .refine(confirmar, MENSAJE_CONFIRMAR)

export const esquemaClave = z
  .object({ password: clave, password_confirmation: z.string().min(1, 'Repita la contraseña.') })
  .refine(confirmar, MENSAJE_CONFIRMAR)

/** «Mi perfil»: nombre y correo. Si cambia el correo, también la contraseña actual (se pide al enviar). */
export const esquemaPerfil = z.object({ nombre: datosCuenta.nombre, email: datosCuenta.email, clave_actual: z.string() })

/** «Mi perfil»: la contraseña actual y la nueva, distinta de la actual. */
export const esquemaMiClave = z
  .object({
    clave_actual: z.string().min(1, 'Escriba su contraseña actual.'),
    password: clave,
    password_confirmation: z.string().min(1, 'Repita la contraseña.'),
  })
  .refine(confirmar, MENSAJE_CONFIRMAR)
  .refine((datos) => datos.password !== datos.clave_actual, {
    message: 'La contraseña nueva debe ser distinta de la actual.',
    path: ['password'],
  })

export type DatosUsuario = z.infer<typeof esquemaUsuario>
export type DatosNuevoUsuario = z.infer<typeof esquemaNuevoUsuario>
export type DatosClave = z.infer<typeof esquemaClave>
export type DatosPerfil = z.infer<typeof esquemaPerfil>
export type DatosMiClave = z.infer<typeof esquemaMiClave>
