import { z } from 'zod'

export const graduadoSchema = z.object({
  nombre_completo: z
    .string()
    .trim()
    .min(1, 'El nombre completo es obligatorio.')
    .max(255, 'El nombre completo no debe superar 255 caracteres.'),
  ci: z
    .string()
    .trim()
    .min(1, 'El CI es obligatorio.')
    .max(20, 'El CI no debe superar 20 caracteres.'),
  correo: z
    .string()
    .trim()
    .max(255, 'El correo no debe superar 255 caracteres.')
    .refine((val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: 'El correo electrónico debe tener un formato válido.',
    })
    .optional(),
  telefono: z
    .string()
    .trim()
    .max(20, 'El teléfono no debe superar 20 caracteres.')
    .optional(),
  gestion_ingreso: z
    .string()
    .trim()
    .min(1, 'La gestión de ingreso es obligatoria.')
    .max(50, 'La gestión no debe superar 50 caracteres.'),
  gestion_egreso: z
    .string()
    .trim()
    .min(1, 'La gestión de egreso es obligatoria.')
    .max(50, 'La gestión no debe superar 50 caracteres.'),
  modalidad: z
    .string()
    .trim()
    .min(1, 'La modalidad de graduación es obligatoria.')
    .max(100, 'La modalidad no debe superar 100 caracteres.'),
  titulo_tema: z
    .string()
    .trim()
    .optional(),
})

export type GraduadoFormValores = z.infer<typeof graduadoSchema>

const opcional = (maximo: number) => z.string().trim().max(maximo, `Use como máximo ${maximo} caracteres.`)

/**
 * CU-10 «Mis datos de graduado»: los datos académicos y el seguimiento a titulados (Programa ALUMNI CAE).
 * Las mismas reglas que app/Modulos/Graduados/MiGraduadoRequest.php. «participa» queda vacío mientras el graduado no
 * responda; si no participa, lo demás no se valida y el servidor borra esas respuestas.
 */
export const misDatosSchema = graduadoSchema
  .extend({
    participa: z.enum(['', 'si', 'no']),
    situacion_laboral: z.string(),
    empresa: opcional(150),
    cargo: opcional(150),
    sector: z.string(),
    area_desempeno: z.string(),
    ciudad: opcional(120),
    formacion_continua: opcional(1000),
    temas_actualizacion: z.array(z.string()),
    interes_asociacion: z.boolean(),
  })
  .superRefine((datos, contexto) => {
    if (datos.participa !== 'si') return

    const falta = (campo: keyof typeof datos, mensaje: string) => contexto.addIssue({ code: 'custom', path: [campo], message: mensaje })
    if (!datos.situacion_laboral) falta('situacion_laboral', 'Elija a qué se dedica actualmente.')
    if (datos.situacion_laboral === 'dependiente') {
      if (!datos.empresa) falta('empresa', 'Escriba la empresa o institución donde trabaja.')
      if (!datos.sector) falta('sector', 'Elija el sector de la empresa o institución.')
    }
    if ((datos.situacion_laboral === 'dependiente' || datos.situacion_laboral === 'independiente') && !datos.area_desempeno) {
      falta('area_desempeno', 'Elija el área en la que trabaja.')
    }
  })

export type MisDatosValores = z.infer<typeof misDatosSchema>
