import type { ReactNode } from 'react'
import { enlaceWhatsapp, formatoWhatsapp } from '@/compartido/configuracion/useConfiguracion'
import { type ComponenteIcono, IconoCalendario, IconoCerrar, IconoCorrecto, IconoExterno, IconoHorario, IconoMensaje } from '@/compartido/ui/Iconos'
import { detalleEstado, estadoConvocatoria, ESTADOS, type EstadoConvocatoria, MODALIDADES, numeroWhatsapp, periodo, soloFecha } from '../formato'
import type { Convocatoria } from '../tipos'

const ANTETITULO = 'text-sm font-bold uppercase tracking-widest text-acento'

/** La etiqueta dice el estado con palabras y con un ícono distinto: el color solo acompaña. */
const ETIQUETA: Record<EstadoConvocatoria, { clase: string; icono: ComponenteIcono }> = {
  abierta: { clase: 'bg-primario text-sobre-primario', icono: IconoCorrecto },
  proxima: { clase: 'bg-chip text-sobre-chip', icono: IconoHorario },
  cerrada: { clase: 'border border-borde text-texto-suave', icono: IconoCerrar },
}

function Dato({ termino, className = '', children }: { termino: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <dt className="text-sm font-semibold text-texto-suave">{termino}</dt>
      <dd className="mt-1 break-words text-texto">{children}</dd>
    </div>
  )
}

/**
 * Tarjeta destacada de /admision: una convocatoria (CUP o PSA) con su estado (abierta, por abrirse o cerrada, según
 * las fechas y el día de hoy), costo, lugar de pago, materias del examen, el enlace oficial y WhatsApp para informes.
 * Los ids llevan la modalidad: la página puede mostrar las dos.
 */
export function TarjetaConvocatoria({ convocatoria }: { convocatoria: Convocatoria }) {
  const { modalidad, materias } = convocatoria
  const desde = soloFecha(convocatoria.inscripcion_desde) || null
  const hasta = soloFecha(convocatoria.inscripcion_hasta) || null
  const estado = estadoConvocatoria(desde, hasta)
  const fechas = periodo(desde, hasta)
  const whatsapp = numeroWhatsapp(convocatoria.informes)
  const nombre = convocatoria.nombre || `Convocatoria del ${MODALIDADES[modalidad]}`
  const mensaje = `Hola, quiero informes sobre la admisión a la Carrera de Administración de Empresas (${convocatoria.nombre || MODALIDADES[modalidad]}).`
  const Etiqueta = estado ? ETIQUETA[estado] : null

  return (
    <section
      id={`convocatoria-${modalidad}`}
      aria-labelledby={`titulo-convocatoria-${modalidad}`}
      className="scroll-mt-24 rounded-tema border border-t-4 border-borde-tarjeta border-t-primario bg-tarjeta p-5 sombra-elevada sm:p-8"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-12">
        <div className="min-w-0">
          <p className={ANTETITULO}>Convocatoria del {MODALIDADES[modalidad]}</p>
          <h2 id={`titulo-convocatoria-${modalidad}`} className="mt-2 break-words text-3xl text-titulo">
            {nombre}
          </h2>

          {estado && Etiqueta && (
            <p className={`mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold ${Etiqueta.clase}`}>
              <Etiqueta.icono width={16} height={16} aria-hidden="true" />
              {ESTADOS[estado]}
            </p>
          )}

          {fechas && (
            <p className="mt-4 flex items-start gap-2 text-lg font-semibold text-titulo">
              <IconoCalendario width={20} height={20} aria-hidden="true" className="mt-1 shrink-0 text-acento" />
              <span>
                <span className="sr-only">Fechas de inscripción: </span>
                {fechas}
              </span>
            </p>
          )}
          {estado && detalleEstado(estado, desde, hasta) && <p className="mt-2 text-texto-suave">{detalleEstado(estado, desde, hasta)}</p>}

          {(convocatoria.enlace_convocatoria || whatsapp) && (
            <div className="mt-6 flex flex-wrap gap-3">
              {convocatoria.enlace_convocatoria && (
                <a
                  href={convocatoria.enlace_convocatoria}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-tema bg-primario px-5 py-2.5 font-semibold text-sobre-primario transition-colors hover:bg-marino"
                >
                  Ver la convocatoria oficial
                  <IconoExterno width={18} height={18} aria-hidden="true" />
                  {/* Con las dos tarjetas en la página, el lector de pantalla distingue cada enlace */}
                  <span className="sr-only">del {MODALIDADES[modalidad]} (se abre en otra pestaña)</span>
                </a>
              )}
              {whatsapp && (
                <a
                  href={`${enlaceWhatsapp(whatsapp)}?text=${encodeURIComponent(mensaje)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-tema border border-borde bg-tarjeta px-5 py-2.5 font-semibold text-titulo transition-colors hover:border-titulo"
                >
                  <IconoMensaje width={18} height={18} aria-hidden="true" />
                  Pedir informes por WhatsApp
                  <span className="sr-only">sobre el {MODALIDADES[modalidad]} (se abre en otra pestaña)</span>
                </a>
              )}
            </div>
          )}
        </div>

        {(convocatoria.costo || convocatoria.lugar_pago || convocatoria.informes || materias.length > 0) && (
          <dl className="grid content-start gap-5 rounded-tema bg-superficie p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-1">
            {convocatoria.costo && (
              <Dato termino="Costo">
                <span className="text-xl font-bold text-titulo">{convocatoria.costo}</span>
              </Dato>
            )}
            {convocatoria.informes && <Dato termino="Informes">{whatsapp ? `WhatsApp ${formatoWhatsapp(whatsapp)}` : convocatoria.informes}</Dato>}
            {convocatoria.lugar_pago && (
              <Dato termino="Lugar de pago" className="sm:col-span-2 lg:col-span-1">
                {convocatoria.lugar_pago}
              </Dato>
            )}
            {materias.length > 0 && (
              <Dato termino="Materias del examen" className="sm:col-span-2 lg:col-span-1">
                <ul className="mt-1 flex flex-wrap gap-2">
                  {materias.map((materia) => (
                    <li key={materia.id} className="rounded-full border border-borde-tarjeta bg-tarjeta px-3 py-1 text-sm font-semibold text-titulo">
                      {materia.nombre}
                    </li>
                  ))}
                </ul>
              </Dato>
            )}
          </dl>
        )}
      </div>
    </section>
  )
}
