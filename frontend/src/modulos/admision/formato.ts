import type { ContenidoAdmision, MateriaExamen } from './tipos'

const FECHA_LARGA = new Intl.DateTimeFormat('es-BO', { day: 'numeric', month: 'long', year: 'numeric' })

const dos = (numero: number) => String(numero).padStart(2, '0')

/** Hoy en la hora del visitante, como AAAA-MM-DD: así se compara con las fechas de la convocatoria. */
export function hoyIso() {
  const hoy = new Date()
  return `${hoy.getFullYear()}-${dos(hoy.getMonth() + 1)}-${dos(hoy.getDate())}`
}

/** La API manda AAAA-MM-DD; se corta por si algún día llega con la hora. */
export const soloFecha = (valor: string | null | undefined) => (valor ? valor.slice(0, 10) : '')

/** '2026-12-10' → «10 de diciembre de 2026». Se arma como fecha local para que no cambie de día por la zona horaria. */
export function fechaLarga(iso: string) {
  const [anio, mes, dia] = iso.slice(0, 10).split('-').map(Number)
  return FECHA_LARGA.format(new Date(anio, mes - 1, dia))
}

/** «Del 10 de diciembre de 2026 al 8 de enero de 2027»; con una sola fecha, «Desde el…» o «Hasta el…». */
export function periodo(desde: string | null, hasta: string | null) {
  if (desde && hasta) return `Del ${fechaLarga(desde)} al ${fechaLarga(hasta)}`
  if (desde) return `Desde el ${fechaLarga(desde)}`
  if (hasta) return `Hasta el ${fechaLarga(hasta)}`
  return null
}

export type EstadoConvocatoria = 'abierta' | 'proxima' | 'cerrada'

export const ESTADOS: Record<EstadoConvocatoria, string> = {
  abierta: 'Inscripciones abiertas',
  proxima: 'Próximamente',
  cerrada: 'Inscripciones cerradas',
}

/** Sale de las fechas y del día de hoy; sin fechas no hay estado. */
export function estadoConvocatoria(desde: string | null, hasta: string | null, hoy = hoyIso()): EstadoConvocatoria | null {
  if (!desde && !hasta) return null
  if (desde && hoy < desde) return 'proxima'
  if (hasta && hoy > hasta) return 'cerrada'
  return 'abierta'
}

/** Una línea que explica el estado con fechas, para no depender del color de la etiqueta. */
export function detalleEstado(estado: EstadoConvocatoria, desde: string | null, hasta: string | null) {
  if (estado === 'proxima' && desde) return `Las inscripciones empiezan el ${fechaLarga(desde)}.`
  if (estado === 'abierta' && hasta) return `Tienes plazo hasta el ${fechaLarga(hasta)}.`
  if (estado === 'cerrada') return 'Las inscripciones de esta convocatoria ya cerraron. La próxima se publicará en esta página.'
  return null
}

/** ¿Hay algo que mostrar en la tarjeta de la convocatoria? Sin nada, la página no la dibuja. */
export const hayConvocatoria = (contenido: ContenidoAdmision | null, materias: MateriaExamen[]) =>
  materias.length > 0 ||
  !!(
    contenido &&
    (contenido.convocatoria ||
      contenido.inscripcion_desde ||
      contenido.inscripcion_hasta ||
      contenido.costo ||
      contenido.lugar_pago ||
      contenido.informes ||
      contenido.enlace_convocatoria)
  )

/**
 * Número para WhatsApp a partir del teléfono de informes, que es texto libre: «73378271», «+591 733 78271»...
 * Solo los celulares de Bolivia (8 cifras que empiezan con 6 o 7, con o sin el 591): un fijo no tiene WhatsApp.
 */
export function numeroWhatsapp(informes: string | null) {
  if (!informes) return null
  const numero = informes.replace(/[\s+().-]/g, '')
  if (/^[67][0-9]{7}$/.test(numero)) return `591${numero}`
  if (/^591[67][0-9]{7}$/.test(numero)) return numero
  return null
}

/** «https://www.admision.uagrm.edu.bo/convocatoria/982» → «admision.uagrm.edu.bo» */
export function sitio(enlace: string) {
  try {
    return new URL(enlace).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

/** Los textos se guardan sin HTML: cada línea en blanco separa un párrafo. */
export const parrafos = (texto: string) =>
  texto
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
