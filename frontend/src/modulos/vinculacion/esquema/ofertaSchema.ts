import { z } from 'zod'
import { hoyIso } from '../ofertas'

/* Igual que OfertaPracticaRequest: si cambian allá, cambian aquí. */

export const LIMITES_OFERTA = {
  empresa: 120,
  cargo: 120,
  descripcion: 600,
  enlace: 300,
  contacto: 150,
} as const

export const SEMESTRE_MAXIMO = 10

/** Iguales a los 422 del servidor. */
export const FALTA_COMO_POSTULAR = 'Di cómo postular: escribe un enlace, un contacto o los dos.'
export const CIERRE_PASADO = 'Esa fecha ya pasó. Para publicar la oferta, elige hoy o una fecha posterior.'

const limite = (maximo: number) => `Usa como máximo ${maximo} caracteres.`

const requerido = (mensaje: string, maximo: number) => z.string().trim().min(1, mensaje).max(maximo, limite(maximo))

const opcional = (maximo: number) => z.string().trim().max(maximo, limite(maximo))

export const ofertaSchema = z
  .object({
    empresa: requerido('Escribe el nombre de la empresa.', LIMITES_OFERTA.empresa),
    cargo: requerido('Escribe el puesto o el área de la práctica.', LIMITES_OFERTA.cargo),
    descripcion: requerido('Cuenta en pocas líneas qué hará el estudiante.', LIMITES_OFERTA.descripcion),
    /** Nombre de la modalidad, o vacío: cualquiera */
    modalidad: z.string(),
    /** Semestre como texto ('5'), o vacío: sin mínimo */
    semestre_minimo: z.string(),
    /** AAAA-MM-DD, lo da el selector de fecha */
    cierre: z.string().min(1, 'Elige hasta qué fecha se puede postular.'),
    enlace: opcional(LIMITES_OFERTA.enlace).refine((v) => v === '' || /^https:\/\/\S+$/i.test(v), 'El enlace debe ser una dirección web que empiece con https://.'),
    contacto: opcional(LIMITES_OFERTA.contacto),
    publicada: z.boolean(),
  })
  .superRefine((datos, contexto) => {
    if (datos.enlace.trim() === '' && datos.contacto.trim() === '') {
      contexto.addIssue({ code: 'custom', path: ['enlace'], message: FALTA_COMO_POSTULAR })
    }
    // Con la hora del navegador; el servidor lo vuelve a revisar con la hora de Bolivia
    if (datos.publicada && datos.cierre !== '' && datos.cierre < hoyIso()) {
      contexto.addIssue({ code: 'custom', path: ['cierre'], message: CIERRE_PASADO })
    }
  })

export type DatosOferta = z.infer<typeof ofertaSchema>
