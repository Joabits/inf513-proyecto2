import { Link } from 'react-router'
import { IconoCorrecto, IconoFlecha, IconoHorario } from '@/compartido/ui/Iconos'
import type { AdmisionPortada } from '../tipos'

const FECHA = new Intl.DateTimeFormat('es-BO', { day: 'numeric', month: 'long', year: 'numeric' })

/** '2027-01-08' → «8 de enero de 2027», armada como fecha local para que no cambie de día por la zona horaria. */
function fechaLarga(iso: string) {
  const [anio, mes, dia] = iso.slice(0, 10).split('-').map(Number)
  return FECHA.format(new Date(anio, mes - 1, dia))
}

function detalle({ estado, desde, hasta }: AdmisionPortada) {
  if (estado === 'proxima' && desde) return `Las inscripciones empiezan el ${fechaLarga(desde)}.`
  if (hasta) return `Tienes plazo hasta el ${fechaLarga(hasta)}.`
  return 'Revisa los requisitos y los pasos para inscribirte.'
}

/**
 * Aviso de una convocatoria de admisión (CUP o PSA). El servidor solo lo manda si está publicada y mientras las
 * inscripciones están abiertas o por abrirse, así que aparece y se va solo con las fechas que el personal carga en el
 * panel de Admisión. Puede haber dos a la vez: el id del título lleva la modalidad.
 */
export function AvisoAdmision({ admision, className = '' }: { admision: AdmisionPortada; className?: string }) {
  const abierta = admision.estado === 'abierta'
  const Icono = abierta ? IconoCorrecto : IconoHorario

  return (
    <section
      aria-labelledby={`titulo-aviso-admision-${admision.modalidad}`}
      className={`rounded-tema border-l-4 border-primario bg-tarjeta p-5 sombra-suave md:p-7 ${className}`}
    >
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between md:gap-8">
        <div className="min-w-0">
          <p
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ${
              abierta ? 'bg-primario text-sobre-primario' : 'bg-chip text-sobre-chip'
            }`}
          >
            <Icono width={16} height={16} aria-hidden="true" />
            {abierta ? 'Inscripciones abiertas' : 'Próximamente'}
          </p>
          <h2 id={`titulo-aviso-admision-${admision.modalidad}`} className="mt-3 break-words text-xl text-titulo md:text-2xl">
            Admisión: {admision.convocatoria || 'nuevos estudiantes'}
          </h2>
          <p className="mt-1 text-texto-suave">{detalle(admision)}</p>
        </div>
        <Link
          to={admision.ruta}
          className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-tema bg-primario px-6 py-3 font-semibold text-sobre-primario transition-colors hover:bg-marino md:self-center"
        >
          Cómo inscribirte <IconoFlecha width={18} height={18} aria-hidden="true" />
          {/* Con dos avisos, el lector de pantalla distingue cada enlace */}
          <span className="sr-only"> al {admision.modalidad.toUpperCase()}</span>
        </Link>
      </div>
    </section>
  )
}
