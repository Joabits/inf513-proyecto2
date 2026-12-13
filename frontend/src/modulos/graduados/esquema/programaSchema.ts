import { z } from 'zod'

/* Programa ALUMNI CAE. Las mismas reglas que ProgramaAlumniRequest y ServiciosAlumniRequest (app/Modulos/Graduados). */

const texto = (nombre: string, minimo: number, maximo: number) =>
  z
    .string()
    .trim()
    .min(1, `Escribe ${nombre}.`)
    .min(minimo, `Escribe al menos ${minimo} caracteres.`)
    .max(maximo, `Usa como máximo ${maximo} caracteres.`)

export const esquemaPrograma = z.object({
  presentacion: texto('la presentación', 20, 2000),
  linea_seguimiento: texto('qué hace el seguimiento a titulados', 20, 1000),
  linea_asociacion: texto('qué hace la Asociación de Graduados', 20, 1000),
})

export type DatosPrograma = z.infer<typeof esquemaPrograma>

export const MAXIMO_SERVICIOS_ALUMNI = 12

/** Una página del portal («/eventos») o una dirección completa («https://...»). */
const ENLACE = /^(\/[^/\s]|https?:\/\/)\S*$/

export const esquemaServiciosAlumni = z.object({
  servicios: z
    .array(
      z.object({
        titulo: texto('el título', 1, 80),
        descripcion: texto('la descripción', 1, 300),
        enlace: z
          .string()
          .trim()
          .max(255, 'Usa como máximo 255 caracteres.')
          .refine((v) => v === '' || ENLACE.test(v), 'Escribe una página del portal (por ejemplo /eventos) o una dirección que empiece con https://.'),
      }),
    )
    .max(MAXIMO_SERVICIOS_ALUMNI)
    .superRefine((servicios, contexto) => {
      servicios.forEach(({ titulo }, i) => {
        const clave = titulo.trim().toLowerCase()
        if (clave && servicios.findIndex((otro) => otro.titulo.trim().toLowerCase() === clave) !== i) {
          contexto.addIssue({ code: 'custom', path: [i, 'titulo'], message: 'Ya hay otro servicio con ese título.' })
        }
      })
    }),
})

export type DatosServiciosAlumni = z.infer<typeof esquemaServiciosAlumni>
