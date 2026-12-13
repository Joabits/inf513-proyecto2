import { z } from 'zod'
import { ESTADOS, ESTADOS_PROYECTO, type EstadoProyecto, type EstadoSolicitud } from './tipos'

/* Igual que las reglas de los Request de app/Modulos/Innova: si cambian allá, cambian aquí. */

const texto = (nombre: string, maximo: number) =>
  z.string().trim().min(1, `Escribe ${nombre}.`).max(maximo, `Usa como máximo ${maximo} caracteres.`)

const opcional = (maximo: number) => z.string().trim().max(maximo, `Usa como máximo ${maximo} caracteres.`)

const correo = (obligatorio: boolean) =>
  z
    .string()
    .trim()
    .max(120, 'Usa como máximo 120 caracteres.')
    .refine((v) => (!obligatorio && v === '') || z.email().safeParse(v).success, 'Escribe un correo electrónico válido, por ejemplo nombre@gmail.com.')

// ---------- CU-22 ----------

/** El backend quita espacios, +, guiones y paréntesis, y agrega el 591 a un celular de Bolivia (8 cifras que empiezan con 6 o 7). */
const whatsapp = z
  .string()
  .trim()
  .refine((v) => {
    const numero = v.replace(/[\s+().-]/g, '')
    return v === '' || /^[67][0-9]{7}$/.test(numero) || /^[0-9]{10,15}$/.test(numero)
  }, 'Escribe el número de WhatsApp, por ejemplo 75518122 o, si no es de Bolivia, con el código de país.')

/** Igual que ActualizarInnovaRequest::REDES */
const DOMINIOS = {
  facebook: { nombre: 'Facebook', dominios: ['facebook.com', 'fb.com'] },
  instagram: { nombre: 'Instagram', dominios: ['instagram.com'] },
  tiktok: { nombre: 'TikTok', dominios: ['tiktok.com'] },
}

const enlaceDeRed = (red: keyof typeof DOMINIOS) =>
  z
    .string()
    .trim()
    .max(300, 'Usa como máximo 300 caracteres.')
    .refine((v) => v === '' || /^https:\/\/\S+$/i.test(v), 'El enlace debe ser una dirección web que empiece con https://.')
    .refine((v) => {
      if (!/^https:\/\//i.test(v)) return true
      try {
        const host = new URL(v).hostname.toLowerCase()
        return DOMINIOS[red].dominios.some((d) => host === d || host.endsWith(`.${d}`))
      } catch {
        return false
      }
    }, `El enlace no es de ${DOMINIOS[red].nombre}.`)

export const esquemaPresentacion = z.object({
  presentacion: texto('la presentación', 2000).min(20, 'La presentación debe tener al menos 20 caracteres.'),
  mision: opcional(1000),
  vision: opcional(1000),
  correo: correo(false),
  ubicacion: opcional(160),
  whatsapp,
  facebook: enlaceDeRed('facebook'),
  instagram: enlaceDeRed('instagram'),
  tiktok: enlaceDeRed('tiktok'),
  recibe_solicitudes: z.boolean(),
})

export const MAXIMO_SERVICIOS = 12

export const esquemaServicios = z.object({
  servicios: z
    .array(z.object({ nombre: texto('el nombre', 80), descripcion: texto('la descripción', 300) }))
    .max(MAXIMO_SERVICIOS)
    .superRefine((servicios, contexto) => {
      servicios.forEach(({ nombre }, i) => {
        const clave = nombre.trim().toLowerCase()
        if (clave && servicios.findIndex((otro) => otro.nombre.trim().toLowerCase() === clave) !== i) {
          contexto.addIssue({ code: 'custom', path: [i, 'nombre'], message: 'Ya hay otro servicio con ese nombre.' })
        }
      })
    }),
})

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

/**
 * «Cómo contratar» y «Postúlate a INNOVA» tienen la misma forma: un texto y una lista de nombres en orden.
 * En el formulario se llaman texto y elementos; la API los envía con los nombres de cada Request.
 */
const esquemaTextoYLista = (maximoNombre: number, maximoElementos: number, repetido: string) =>
  z.object({
    texto: opcional(1000),
    elementos: z
      .array(z.object({ nombre: texto('el nombre', maximoNombre) }))
      .max(maximoElementos)
      .superRefine(sinRepetidos(repetido)),
  })

/** Igual que ContratacionRequest */
export const MAXIMO_ETAPAS = 8
export const esquemaContratacion = esquemaTextoYLista(160, MAXIMO_ETAPAS, 'Esa etapa ya está en la lista.')

/** Igual que PostulacionRequest */
export const MAXIMO_AREAS = 10
export const esquemaPostulacion = esquemaTextoYLista(80, MAXIMO_AREAS, 'Esa área ya está en la lista.')

/** Igual que ProyectosRequest */
export const MAXIMO_PROYECTOS = 30

const ANIO_MAXIMO = new Date().getFullYear() + 1

export const esquemaProyectos = z.object({
  interaccion_social: opcional(1000),
  proyectos: z
    .array(
      z.object({
        titulo: texto('el nombre del proyecto', 160),
        organizacion: opcional(160),
        descripcion: opcional(400),
        estado: z.enum(Object.keys(ESTADOS_PROYECTO) as [EstadoProyecto, ...EstadoProyecto[]], 'Elige si el proyecto está en curso o culminado.'),
        /** Texto en el formulario: vacío o un año */
        gestion: z
          .string()
          .trim()
          .refine((v) => v === '' || (/^[0-9]{4}$/.test(v) && Number(v) >= 2000 && Number(v) <= ANIO_MAXIMO), `Escribe el año de la gestión, por ejemplo ${new Date().getFullYear()}.`),
      }),
    )
    .max(MAXIMO_PROYECTOS),
})

// ---------- CU-09 ----------

export const MAXIMO_DESCRIPCION = 2000

export const OTRO_SERVICIO = 'otro'

export const esquemaSolicitud = z.object({
  nombre: z.string().trim().min(1, 'Escribe tu nombre.').min(3, 'Escribe tu nombre completo.').max(120, 'Usa como máximo 120 caracteres.'),
  organizacion: opcional(160),
  correo: z.string().trim().min(1, 'Escribe tu correo electrónico para poder responderte.').pipe(correo(true)),
  telefono: opcional(40).refine(
    (v) => v === '' || /^\+?[0-9][0-9 ()-]{5,38}$/.test(v),
    'Escribe un teléfono válido: números, espacios, guiones, paréntesis y el signo +.',
  ),
  /** id del servicio, u OTRO_SERVICIO para «Otro / no estoy seguro» */
  servicio_id: z.string().min(1, 'Elige el servicio que necesitas.'),
  descripcion: z
    .string()
    .trim()
    .min(1, 'Cuéntanos qué necesitas.')
    .min(20, 'Describe un poco más lo que necesitas (al menos 20 caracteres).')
    .max(MAXIMO_DESCRIPCION, `Usa como máximo ${MAXIMO_DESCRIPCION} caracteres.`),
  sitio_web: z.string(),
})

// ---------- CU-23 ----------

export const esquemaAtencion = z
  .object({
    estado: z.enum(Object.keys(ESTADOS) as [EstadoSolicitud, ...EstadoSolicitud[]], 'Elige un estado de la lista.'),
    respuesta: opcional(2000),
  })
  .refine((d) => d.estado !== 'rechazada' || d.respuesta !== '', {
    message: 'Escribe el motivo del rechazo para poder comunicarlo.',
    path: ['respuesta'],
  })

export type DatosPresentacion = z.infer<typeof esquemaPresentacion>
export type DatosServicios = z.infer<typeof esquemaServicios>
export type DatosTextoYLista = z.infer<typeof esquemaContratacion>
export type DatosProyectos = z.infer<typeof esquemaProyectos>
export type DatosSolicitud = z.infer<typeof esquemaSolicitud>
export type DatosAtencion = z.infer<typeof esquemaAtencion>
