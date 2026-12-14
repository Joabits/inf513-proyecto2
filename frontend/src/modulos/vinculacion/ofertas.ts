import type { OfertaPractica } from './tipos'

const FECHA_LARGA = new Intl.DateTimeFormat('es-BO', { day: 'numeric', month: 'long', year: 'numeric' })

const dos = (numero: number) => String(numero).padStart(2, '0')

const comoFecha = (iso: string) => {
  const [anio, mes, dia] = iso.slice(0, 10).split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}

/** Hoy en la hora del visitante, como AAAA-MM-DD: así se compara con la fecha de cierre. */
export function hoyIso(hoy = new Date()) {
  return `${hoy.getFullYear()}-${dos(hoy.getMonth() + 1)}-${dos(hoy.getDate())}`
}

/** '2027-03-20' → «20 de marzo de 2027». Se arma como fecha local para que no cambie de día por la zona horaria. */
export const fechaLarga = (iso: string) => FECHA_LARGA.format(comoFecha(iso))

/** Días que faltan para el cierre: 0 si cierra hoy, negativo si ya cerró. */
export function diasParaCerrar(cierre: string, hoy = hoyIso()) {
  return Math.round((comoFecha(cierre).getTime() - comoFecha(hoy).getTime()) / 86_400_000)
}

/** Para el visitante: «Postula hasta hoy», «hasta mañana» o «hasta el 20 de marzo de 2027». */
export function plazo(cierre: string, hoy = hoyIso()) {
  const dias = diasParaCerrar(cierre, hoy)
  if (dias === 0) return 'Postula hasta hoy'
  if (dias === 1) return 'Postula hasta mañana'
  return `Postula hasta el ${fechaLarga(cierre)}`
}

/** «Desde 5.º semestre», o null si la empresa no pide un mínimo. */
export const desdeSemestre = (semestre: number | null) => (semestre ? `Desde ${semestre}.º semestre` : null)

/** El contacto como enlace, si se puede: un correo abre el programa de correo y un teléfono, la llamada. */
export function enlaceContacto(contacto: string) {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contacto)) return `mailto:${contacto}`
  const digitos = contacto.replace(/[\s()-]/g, '')
  if (/^\+?\d{7,15}$/.test(digitos)) return `tel:${digitos}`
  return null
}

/** Para leer la oferta de un vistazo en el panel: «Practicante de marketing en Distribuidora Andina». */
export const tituloOferta = (oferta: Pick<OfertaPractica, 'cargo' | 'empresa'>) => `${oferta.cargo} en ${oferta.empresa}`
