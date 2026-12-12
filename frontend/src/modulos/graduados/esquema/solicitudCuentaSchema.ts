import { z } from 'zod'
import { clave } from '@/compartido/validacion/clave'
import { gestion, graduadoSchema, revisarGestiones } from './graduadoSchema'

/**
 * CU-10: el graduado solicita su cuenta desde el portal. Sus datos de graduado (los mismos del panel) más el correo,
 * que aquí es obligatorio porque con él ingresa, y la contraseña. Igual que SolicitudCuentaRequest.php, también en
 * los mensajes de las gestiones (le hablan a la persona).
 */
export const solicitudCuentaSchema = graduadoSchema
  .extend({
    gestion_ingreso: gestion('ingreso', {
      obligatoria: 'Escriba su gestión de ingreso, por ejemplo I-2018.',
      formato: 'Escriba su gestión de ingreso como I-2018 o II-2018: el semestre (I o II), un guion y el año.',
    }),
    gestion_egreso: gestion('egreso', {
      obligatoria: 'Escriba su gestión de egreso, por ejemplo II-2023.',
      formato: 'Escriba su gestión de egreso como I-2023 o II-2023: el semestre (I o II), un guion y el año.',
    }),
    correo: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'Escriba su correo electrónico: con él ingresará al portal.')
      .max(255, 'Use como máximo 255 caracteres.')
      .email('Escriba un correo electrónico válido, por ejemplo nombre@gmail.com.'),
    password: clave,
    password_confirmation: z.string().min(1, 'Repita la contraseña.'),
    /** Campo trampa: oculto para las personas */
    sitio_web: z.string(),
  })
  .superRefine((datos, contexto) => {
    revisarGestiones(datos, contexto)
    if (datos.password_confirmation && datos.password !== datos.password_confirmation) {
      contexto.addIssue({ code: 'custom', path: ['password_confirmation'], message: 'Las contraseñas no coinciden.' })
    }
  })

export type SolicitudCuentaValores = z.infer<typeof solicitudCuentaSchema>
