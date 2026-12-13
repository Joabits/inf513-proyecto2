import { z } from 'zod'

/* Las mismas reglas que CrearPlanRequest, DatosPlanRequest y MateriaRequest (app/Modulos/MallaCurricular). */

export const MAXIMO_SEMESTRES = 14

const requerido = (nombre: string, maximo: number) =>
  z.string().trim().min(1, `Escribe ${nombre}.`).max(maximo, `Usa como máximo ${maximo} caracteres.`)

export const esquemaNuevoPlan = z.object({
  codigo: requerido('el código del plan', 20),
  /** '' = empezar con la malla vacía */
  copiar_de: z.string(),
})

export type DatosNuevoPlan = z.infer<typeof esquemaNuevoPlan>

export const esquemaPlan = z.object({
  codigo: requerido('el código del plan', 20),
  descripcion: z.string().trim().max(300, 'Usa como máximo 300 caracteres.'),
  nivel: requerido('el nivel', 60),
  sistema: requerido('el régimen', 60),
  semestres: z.string().min(1, 'Elige la duración.'),
  titulaciones: z.string().trim().max(1000, 'Usa como máximo 1000 caracteres.'),
  nota_graduacion: z.string().trim().max(1000, 'Usa como máximo 1000 caracteres.'),
})

export type DatosPlan = z.infer<typeof esquemaPlan>

/** Horas y créditos: vacío o un número de 0 a 40. */
const cantidad = z
  .string()
  .trim()
  .refine((v) => v === '' || (/^\d{1,2}$/.test(v) && Number(v) <= 40), 'Escribe un número de 0 a 40, o déjalo vacío.')

export const esquemaMateria = z.object({
  sigla: z
    .string()
    .transform((v) => v.replace(/\s+/g, '').toUpperCase())
    .pipe(
      z
        .string()
        .min(1, 'Escribe la sigla.')
        .max(10, 'Usa como máximo 10 caracteres.')
        .regex(/^[A-ZÑ0-9][A-ZÑ0-9-]*$/u, 'Usa letras, números y guion, por ejemplo ADM-100.'),
    ),
  nombre: requerido('el nombre de la materia', 120),
  semestre: z.string().min(1, 'Elige el semestre.'),
  horas_teoricas: cantidad,
  horas_practicas: cantidad,
  creditos: cantidad,
  optativa: z.boolean(),
  prerrequisitos: z.array(z.number()),
})

export type DatosMateria = z.input<typeof esquemaMateria>
export type MateriaValidada = z.output<typeof esquemaMateria>
