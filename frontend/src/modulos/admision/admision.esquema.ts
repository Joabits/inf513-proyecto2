import { z } from 'zod'

/* Las mismas reglas que los Request de app/Modulos/Admision: si cambian allá, cambian aquí. */

const texto = (nombre: string, maximo: number) =>
  z.string().trim().min(1, `Escribe ${nombre}.`).max(maximo, `Usa como máximo ${maximo} caracteres.`)

const opcional = (maximo: number) => z.string().trim().max(maximo, `Usa como máximo ${maximo} caracteres.`)

const enlace = opcional(300).refine((v) => v === '' || /^https:\/\/\S+$/i.test(v), 'El enlace debe ser una dirección web que empiece con https://.')

/** '' = sin fecha; si no, AAAA-MM-DD (lo da el selector de fecha) */
const fecha = z.string()

/** Marca los nombres repetidos (sin distinguir mayúsculas) en la fila que repite. */
const sinRepetidos =
  <T extends { nombre: string }>(mensaje: string) =>
  (filas: T[], contexto: z.RefinementCtx) => {
    const vistos = new Set<string>()
    filas.forEach(({ nombre }, i) => {
      const valor = nombre.trim().toLocaleLowerCase('es')
      if (!valor) return
      if (vistos.has(valor)) contexto.addIssue({ code: 'custom', path: [i, 'nombre'], message: mensaje })
      vistos.add(valor)
    })
  }

// ---------- Convocatoria ----------

export const LIMITES_CONVOCATORIA = {
  presentacion: 1500,
  convocatoria: 150,
  costo: 100,
  lugar_pago: 300,
  informes: 60,
  enlace_convocatoria: 300,
} as const

export const MAXIMO_MATERIAS = 12

export const esquemaConvocatoria = z
  .object({
    presentacion: opcional(LIMITES_CONVOCATORIA.presentacion),
    convocatoria: opcional(LIMITES_CONVOCATORIA.convocatoria),
    inscripcion_desde: fecha,
    inscripcion_hasta: fecha,
    costo: opcional(LIMITES_CONVOCATORIA.costo),
    lugar_pago: opcional(LIMITES_CONVOCATORIA.lugar_pago),
    informes: opcional(LIMITES_CONVOCATORIA.informes),
    enlace_convocatoria: enlace,
    materias: z
      .array(z.object({ nombre: texto('el nombre de la materia', 80) }))
      .max(MAXIMO_MATERIAS, `Agrega como máximo ${MAXIMO_MATERIAS} materias.`)
      .superRefine(sinRepetidos('Esa materia ya está en la lista.')),
  })
  .refine((d) => !d.inscripcion_desde || !d.inscripcion_hasta || d.inscripcion_hasta >= d.inscripcion_desde, {
    message: 'La fecha de cierre no puede ser anterior a la de inicio.',
    path: ['inscripcion_hasta'],
  })

export type DatosConvocatoria = z.infer<typeof esquemaConvocatoria>

// ---------- Pasos y requisitos ----------

export const LIMITE_NOTA = 600
export const MAXIMO_PASOS = 10
export const MAXIMO_REQUISITOS = 15

export const esquemaInscripcion = z.object({
  nota: opcional(LIMITE_NOTA),
  pasos: z
    .array(z.object({ titulo: texto('el título del paso', 120), descripcion: opcional(400), enlace }))
    .max(MAXIMO_PASOS, `Agrega como máximo ${MAXIMO_PASOS} pasos.`),
  requisitos: z
    .array(z.object({ nombre: texto('el requisito', 200) }))
    .max(MAXIMO_REQUISITOS, `Agrega como máximo ${MAXIMO_REQUISITOS} requisitos.`)
    .superRefine(sinRepetidos('Ese requisito ya está en la lista.')),
})

export type DatosInscripcion = z.infer<typeof esquemaInscripcion>

// ---------- Modalidades ----------

export const MAXIMO_MODALIDADES = 6

export const esquemaModalidades = z.object({
  modalidades: z
    .array(z.object({ nombre: texto('el nombre de la modalidad', 120), descripcion: texto('la descripción', 600) }))
    .max(MAXIMO_MODALIDADES, `Agrega como máximo ${MAXIMO_MODALIDADES} modalidades.`),
})

export type DatosModalidades = z.infer<typeof esquemaModalidades>

// ---------- Afiches ----------

export const MAXIMO_AFICHES = 8
export const LIMITE_DESCRIPCION_AFICHE = 200

export const esquemaAfiche = z.object({
  descripcion: texto('qué dice el afiche', LIMITE_DESCRIPCION_AFICHE),
})

export type DatosAfiche = z.infer<typeof esquemaAfiche>
