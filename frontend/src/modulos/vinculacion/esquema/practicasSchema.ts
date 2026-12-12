import { z } from 'zod'

/* Igual que PracticasRequest: si cambian allá, cambian aquí. */

export const LIMITE_TEXTO = 2000
export const MAXIMO_MODALIDADES = 6
export const MAXIMO_REQUISITOS = 15

const texto = (nombre: string, maximo: number) =>
  z.string().trim().min(1, `Escriba ${nombre}.`).max(maximo, `Use como máximo ${maximo} caracteres.`)

/** Marca los nombres repetidos de una lista (sin importar mayúsculas), como distinct:ignore_case en Laravel. */
const sinRepetidos =
  <T extends { nombre: string }>(mensaje: string) =>
  (lista: T[], contexto: z.RefinementCtx) => {
    lista.forEach(({ nombre }, i) => {
      const clave = nombre.trim().toLowerCase()
      if (clave && lista.findIndex((otro) => otro.nombre.trim().toLowerCase() === clave) !== i) {
        contexto.addIssue({ code: 'custom', path: [i, 'nombre'], message: mensaje })
      }
    })
  }

export const practicasSchema = z.object({
  presentacion: texto('la presentación', LIMITE_TEXTO),
  proceso: z.string().trim().max(LIMITE_TEXTO, `Use como máximo ${LIMITE_TEXTO} caracteres.`),
  /** id de la categoría como texto, o vacío: no mostrar documentos */
  categoria_documentos_id: z.string(),
  modalidades: z
    .array(z.object({ nombre: texto('el nombre', 80), descripcion: texto('la descripción', 300) }))
    .max(MAXIMO_MODALIDADES)
    .superRefine(sinRepetidos('Ya hay otra modalidad con ese nombre.')),
  requisitos: z
    .array(z.object({ nombre: texto('el requisito', 200) }))
    .max(MAXIMO_REQUISITOS)
    .superRefine(sinRepetidos('Ese requisito ya está en la lista.')),
})

export type DatosPracticas = z.infer<typeof practicasSchema>
