import type { Graduado } from './tipos'

/* Seguimiento a titulados (Programa ALUMNI CAE). Las mismas opciones que app/Modulos/Graduados/Seguimiento.php:
   si cambian allá, cambian aquí. */

export const SITUACIONES = {
  dependiente: 'Trabaja en una empresa o institución',
  independiente: 'Trabaja por cuenta propia o tiene su emprendimiento',
  busca_empleo: 'Busca empleo',
  estudia: 'Se dedica a estudiar',
  otra: 'Otra situación',
} as const

export type SituacionLaboral = keyof typeof SITUACIONES

/** Las mismas opciones dichas por el graduado, para su formulario («¿A qué te dedicas actualmente?»). */
export const SITUACIONES_PROPIAS: Record<SituacionLaboral, string> = {
  dependiente: 'Trabajo en una empresa o institución',
  independiente: 'Trabajo por cuenta propia o tengo mi emprendimiento',
  busca_empleo: 'Busco empleo',
  estudia: 'Me dedico a estudiar',
  otra: 'Otra situación',
}

/** Situaciones en las que está trabajando: se pide el área y, en relación de dependencia, la empresa y el sector. */
export const TRABAJA: SituacionLaboral[] = ['dependiente', 'independiente']

export const SECTORES = {
  publico: 'Público',
  privado: 'Privado',
  ong: 'ONG u organismo internacional',
} as const

export const AREAS = {
  gerencia: 'Gerencia y administración general',
  finanzas: 'Finanzas y contabilidad',
  marketing: 'Marketing y ventas',
  talento_humano: 'Talento humano',
  operaciones: 'Producción, operaciones y logística',
  comercio_exterior: 'Comercio exterior',
  consultoria: 'Consultoría y proyectos',
  docencia: 'Docencia e investigación',
  otra: 'Otra área',
} as const

export const TEMAS = {
  finanzas: 'Finanzas y tributación',
  marketing_digital: 'Marketing digital',
  talento_humano: 'Gestión del talento humano',
  proyectos: 'Gestión de proyectos',
  emprendimiento: 'Emprendimiento e innovación',
  comercio_exterior: 'Comercio exterior',
  datos: 'Análisis de datos y herramientas digitales',
  liderazgo: 'Liderazgo y habilidades blandas',
  calidad: 'Gestión de la calidad (normas ISO)',
  posgrado: 'Maestría o doctorado',
} as const

/** Las opciones de un catálogo como [clave, nombre], en el orden en que se muestran. */
export const opcionesDe = <T extends Record<string, string>>(catalogo: T) => Object.entries(catalogo) as [keyof T & string, string][]

/** El nombre de una opción guardada; si ya no existe en el catálogo, la clave tal cual. */
export const nombreDe = (catalogo: Record<string, string>, clave: string | null | undefined) => (clave ? (catalogo[clave] ?? clave) : '')

/** Qué le falta al graduado, o null si sus datos y su seguimiento están al día. */
export function pendienteDe(graduado: Graduado | null): string | null {
  if (!graduado) return 'Todavía no registraste tus datos de graduado. Regístralos para aparecer en el directorio.'
  if (!graduado.seguimiento?.pendiente) return null
  return graduado.seguimiento.actualizado
    ? 'Hace más de un año que respondiste el seguimiento a titulados. Revisa tu situación laboral y guarda para confirmarla.'
    : 'Cuéntanos a qué te dedicas ahora: responde el seguimiento a titulados del Programa ALUMNI CAE.'
}
