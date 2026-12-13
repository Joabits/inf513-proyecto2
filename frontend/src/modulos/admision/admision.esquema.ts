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

// ---------- Convocatoria (CUP o PSA) ----------

export const LIMITES_CONVOCATORIA = {
  nombre: 150,
  costo: 100,
  lugar_pago: 300,
  informes: 60,
  enlace_convocatoria: 300,
} as const

export const MAXIMO_MATERIAS = 12

/** Iguales a los 422 del servidor: para publicar, la convocatoria necesita su nombre y la fecha de cierre. */
export const FALTA_PARA_PUBLICAR = {
  nombre: 'Para publicar la convocatoria, escribe su nombre.',
  inscripcion_hasta: 'Para publicar la convocatoria, elige la fecha de cierre.',
} as const

export const esquemaConvocatoria = z
  .object({
    nombre: opcional(LIMITES_CONVOCATORIA.nombre),
    inscripcion_desde: fecha,
    inscripcion_hasta: fecha,
    costo: opcional(LIMITES_CONVOCATORIA.costo),
    lugar_pago: opcional(LIMITES_CONVOCATORIA.lugar_pago),
    informes: opcional(LIMITES_CONVOCATORIA.informes),
    enlace_convocatoria: enlace,
    publicada: z.boolean(),
    en_portada: z.boolean(),
    materias: z
      .array(z.object({ nombre: texto('el nombre de la materia', 80) }))
      .max(MAXIMO_MATERIAS, `Agrega como máximo ${MAXIMO_MATERIAS} materias.`)
      .superRefine(sinRepetidos('Esa materia ya está en la lista.')),
  })
  .superRefine((d, contexto) => {
    if (d.inscripcion_desde && d.inscripcion_hasta && d.inscripcion_hasta < d.inscripcion_desde) {
      contexto.addIssue({ code: 'custom', path: ['inscripcion_hasta'], message: 'La fecha de cierre no puede ser anterior a la de inicio.' })
    }
    if (!d.publicada) return
    if (!d.nombre.trim()) contexto.addIssue({ code: 'custom', path: ['nombre'], message: FALTA_PARA_PUBLICAR.nombre })
    if (!d.inscripcion_hasta) contexto.addIssue({ code: 'custom', path: ['inscripcion_hasta'], message: FALTA_PARA_PUBLICAR.inscripcion_hasta })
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

// ---------- Presentación y modalidades ----------

export const LIMITE_PRESENTACION = 1500
export const MAXIMO_MODALIDADES = 6

export const esquemaPresentacion = z.object({
  presentacion: opcional(LIMITE_PRESENTACION),
  modalidades: z
    .array(z.object({ nombre: texto('el nombre de la modalidad', 120), descripcion: texto('la descripción', 600) }))
    .max(MAXIMO_MODALIDADES, `Agrega como máximo ${MAXIMO_MODALIDADES} modalidades.`),
})

export type DatosPresentacion = z.infer<typeof esquemaPresentacion>

// ---------- Afiches ----------

export const MAXIMO_AFICHES = 8
export const LIMITE_DESCRIPCION_AFICHE = 200

export const esquemaAfiche = z.object({
  descripcion: texto('qué dice el afiche', LIMITE_DESCRIPCION_AFICHE),
})

export type DatosAfiche = z.infer<typeof esquemaAfiche>
