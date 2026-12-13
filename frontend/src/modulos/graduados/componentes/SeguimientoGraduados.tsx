import { Boton } from '@/compartido/ui/Boton'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { Cifra, Ranking } from '@/compartido/ui/Indicadores'
import { useIndicadoresSeguimiento } from '../hooks/useGraduados'

const PORCENTAJE = new Intl.NumberFormat('es-BO', { style: 'percent', maximumFractionDigits: 0 })

/** «75 % de quienes participan»; sin participantes, nada. */
const parte = (valor: number, total: number, de: string) => (total > 0 ? ` (${PORCENTAJE.format(valor / total)} ${de})` : '')

/**
 * Programa ALUMNI CAE: indicadores del seguimiento a titulados, para la autoevaluación, la acreditación y el SGOE.
 * Solo totales de quienes aceptaron participar; nunca datos de una persona (esos van en la exportación).
 */
export function SeguimientoGraduados() {
  const { data, isPending, isError, refetch } = useIndicadoresSeguimiento()

  if (isPending) return <EstadoCarga />

  if (isError) {
    return (
      <div className="space-y-3">
        <MensajeError texto="No se pudieron cargar los indicadores del seguimiento." />
        <Boton type="button" variante="borde" onClick={() => refetch()} className="text-sm">
          Reintentar
        </Boton>
      </div>
    )
  }

  const desactualizados = data.participan - data.al_dia

  return (
    <div className="space-y-6">
      <p className="text-sm leading-relaxed text-texto-suave">
        Los graduados responden el seguimiento desde «Mis datos de graduado», con su cuenta. Aquí se ven solo los totales de
        quienes aceptaron participar. La exportación a CSV, en la pestaña Graduados, lleva las respuestas de cada uno.
      </p>

      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Cifra valor={data.graduados} etiqueta={`Graduados registrados, ${data.con_cuenta} con cuenta`} />
        <Cifra valor={data.participan} etiqueta={`Participan en el seguimiento${parte(data.participan, data.con_cuenta, 'de los que tienen cuenta')}`} />
        <Cifra valor={data.trabajan} etiqueta={`Trabajan${parte(data.trabajan, data.participan, 'de quienes participan')}`} />
        <Cifra valor={data.interes_asociacion} etiqueta="Interesados en la Asociación de Graduados" />
      </dl>

      {data.participan === 0 ? (
        <p className="rounded-tema border border-dashed border-borde p-8 text-center text-texto-suave">
          Todavía ningún graduado respondió el seguimiento. Cuando lo hagan, aquí verás su situación laboral, el sector, el área
          en la que trabajan y los temas en los que quieren actualizarse.
        </p>
      ) : (
        <>
          {desactualizados > 0 && (
            <p role="status" className="rounded-tema bg-superficie p-4 text-sm text-texto">
              {desactualizados === 1 ? '1 graduado respondió' : `${desactualizados} graduados respondieron`} hace más de un año. El portal
              les pide que actualicen sus datos cuando ingresan.
            </p>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            <Ranking titulo="Situación laboral" filas={data.situacion} vacio="Sin respuestas." />
            <Ranking titulo="Área en la que trabajan" filas={data.area} vacio="Nadie que trabaje respondió todavía." />
            <Ranking titulo="Sector (en una empresa o institución)" filas={data.sector} vacio="Nadie trabaja en relación de dependencia." />
            <Ranking titulo="Temas en los que quieren actualizarse" filas={data.temas} vacio="Nadie eligió temas todavía." />
          </div>
        </>
      )}
    </div>
  )
}
