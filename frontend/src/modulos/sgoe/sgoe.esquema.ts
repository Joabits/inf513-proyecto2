import { z } from 'zod'

/* Las mismas reglas que SgoeRequest, CompromisosRequest y ProcesosRequest (app/Modulos/Sgoe). */

const texto = (nombre: string, minimo: number, maximo: number) =>
  z
    .string()
    .trim()
    .min(1, `Escriba ${nombre}.`)
    .min(minimo, `Escriba al menos ${minimo} caracteres.`)
    .max(maximo, `Use como máximo ${maximo} caracteres.`)

const opcional = (maximo: number) => z.string().trim().max(maximo, `Use como máximo ${maximo} caracteres.`)

export const esquemaTextosSgoe = z.object({
  presentacion: texto('la presentación', 20, 2000),
  politica: texto('la política', 20, 2000),
  acreditacion: opcional(2000),
  estructura_documental: opcional(2000),
  /** '' = no mostrar documentos */
  categoria_documentos_id: z.string(),
})

export type DatosTextosSgoe = z.infer<typeof esquemaTextosSgoe>

/** Marca los nombres repetidos (sin distinguir mayúsculas) en la fila que repite. */
const sinRepetidos =
  <T,>(clave: (fila: T) => string, campo: string, mensaje: string) =>
  (filas: T[], contexto: z.RefinementCtx) => {
    const vistos = new Set<string>()
    filas.forEach((fila, i) => {
      const valor = clave(fila).trim().toLocaleLowerCase('es')
      if (!valor) return
      if (vistos.has(valor)) contexto.addIssue({ code: 'custom', path: [i, campo], message: mensaje })
      vistos.add(valor)
    })
  }

export const MAXIMO_COMPROMISOS = 12

export const esquemaCompromisos = z.object({
  compromisos: z
    .array(z.object({ titulo: texto('el título', 1, 100), descripcion: texto('la descripción', 1, 400) }))
    .max(MAXIMO_COMPROMISOS)
    .superRefine(sinRepetidos((c) => c.titulo, 'titulo', 'Ya hay otro compromiso con ese título.')),
})

export type DatosCompromisos = z.infer<typeof esquemaCompromisos>

export const MAXIMO_PROCESOS_POR_NIVEL = 10

const nivel = z
  .array(z.object({ nombre: texto('el nombre del proceso', 1, 80), paralelo: z.boolean() }))
  .max(MAXIMO_PROCESOS_POR_NIVEL)
  .superRefine(sinRepetidos((p) => p.nombre, 'nombre', 'Ya hay otro proceso con ese nombre en este nivel.'))

export const esquemaProcesos = z.object({ estrategico: nivel, misional: nivel, soporte: nivel })

export type DatosProcesos = z.infer<typeof esquemaProcesos>
