import { NOMBRE_ESTADO } from '../formato'
import type { EstadoPlan as Estado } from '../tipos'

const ESTILO: Record<Estado, string> = {
  vigente: 'border-primario bg-primario text-sobre-primario',
  anterior: 'border-borde bg-superficie text-titulo',
  borrador: 'border-dashed border-texto-suave/60 text-texto-suave',
}

export function EstadoPlan({ estado }: { estado: Estado }) {
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${ESTILO[estado]}`}>{NOMBRE_ESTADO[estado]}</span>
}
