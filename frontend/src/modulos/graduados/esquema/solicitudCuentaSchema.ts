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
      obligatoria: 'Escribe tu gestión de ingreso, por ejemplo I-2018.',
      formato: 'Escribe tu gestión de ingreso como I-2018 o II-2018: el semestre (I o II), un guion y el año.',
    }),
    gestion_egreso: gestion('egreso', {
      obligatoria: 'Escribe tu gestión de egreso, por ejemplo II-2023.',
      formato: 'Escribe tu gestión de egreso como I-2023 o II-2023: el semestre (I o II), un guion y el año.',
    }),
    correo: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'Escribe tu correo electrónico: con él ingresarás al portal.')
      .max(255, 'Usa como máximo 255 caracteres.')
      .email('Escribe un correo electrónico válido, por ejemplo nombre@gmail.com.'),
    password: clave,
    password_confirmation: z.string().min(1, 'Repite la contraseña.'),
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
