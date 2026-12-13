import type { Convocatoria, ModalidadConvocatoria } from './tipos'

/** Nombre corto de cada convocatoria, como lo dice la gente: «Afiches del CUP», «Convocatoria del PSA» */
export const MODALIDADES: Record<ModalidadConvocatoria, string> = { cup: 'CUP', psa: 'PSA' }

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

/**
 * Qué pasa con el aviso de la página de inicio con estos datos, para el panel. Sigue la misma regla que
 * AdmisionPortada.php: solo con la convocatoria publicada, mientras las inscripciones están abiertas o por abrirse,
 * y nunca sin fechas.
 */
export function avisoEnInicio(publicada: boolean, enPortada: boolean, desde: string | null, hasta: string | null) {
  if (!publicada) return 'No está publicada: no se ve en la página de Admisión ni en la de inicio.'
  if (!enPortada) return 'Apagado: la página de inicio no muestra el aviso, aunque las inscripciones estén abiertas.'
  const estado = estadoConvocatoria(desde, hasta)
  if (!estado) return 'Sin fechas, el aviso no se muestra: carga al menos el cierre de inscripciones.'
  if (estado === 'cerrada') return 'Con estas fechas las inscripciones ya cerraron, así que el aviso ya no se muestra.'
  const cierre = hasta ? ` hasta el ${fechaLarga(hasta)}; al día siguiente se quita solo` : ''
  if (estado === 'proxima' && desde) {
    return `Con estas fechas, el aviso dice «Próximamente» hasta el ${fechaLarga(desde)} y luego «Inscripciones abiertas»${cierre}.`
  }
  return `Con estas fechas, el aviso dice «Inscripciones abiertas»${cierre}.`
}

export interface ConvocatoriaConEstado {
  convocatoria: Convocatoria
  estado: EstadoConvocatoria | null
}

/** Abiertas, luego próximas, luego sin fechas, y al final las cerradas */
const PRIORIDAD = { abierta: 0, proxima: 1, sinFechas: 2, cerrada: 3 } as const

/**
 * Las convocatorias publicadas en el orden de /admision: abiertas, próximas (la que empieza antes, primero) y sin
 * fechas. Las cerradas solo se muestran si no hay ninguna abierta ni próxima: así no tapan a la que sí está vigente.
 */
export function convocatoriasVisibles(convocatorias: Convocatoria[], hoy = hoyIso()): ConvocatoriaConEstado[] {
  const conEstado = convocatorias.map((convocatoria) => ({
    convocatoria,
    estado: estadoConvocatoria(soloFecha(convocatoria.inscripcion_desde) || null, soloFecha(convocatoria.inscripcion_hasta) || null, hoy),
  }))
  const vigente = conEstado.some(({ estado }) => estado === 'abierta' || estado === 'proxima')

  // sort es estable: con la misma prioridad queda el orden de la API (cup, psa)
  return conEstado
    .filter(({ estado }) => !vigente || estado !== 'cerrada')
    .sort((a, b) => {
      const diferencia = PRIORIDAD[a.estado ?? 'sinFechas'] - PRIORIDAD[b.estado ?? 'sinFechas']
      if (diferencia !== 0 || a.estado !== 'proxima') return diferencia
      return soloFecha(a.convocatoria.inscripcion_desde).localeCompare(soloFecha(b.convocatoria.inscripcion_desde))
    })
}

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
