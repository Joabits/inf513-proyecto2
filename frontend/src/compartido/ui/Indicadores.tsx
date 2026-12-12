import { Link } from 'react-router'

/* Piezas de los tableros del panel (Estadísticas, Seguimiento a titulados): cifras sueltas y listas con barras. */

const NUMERO = new Intl.NumberFormat('es-BO')
const TARJETA = 'rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6'

/** Una cifra con su etiqueta, dentro de un <dl>; con destino, la tarjeta lleva a esa pantalla. */
export function Cifra({ valor, etiqueta, destino }: { valor: number; etiqueta: string; destino?: string }) {
  const contenido = (
    <>
      <dd className="font-titulos text-3xl font-extrabold tabular-nums text-titulo">{NUMERO.format(valor)}</dd>
      <dt className="mt-1 text-sm text-texto-suave">{etiqueta}</dt>
    </>
  )
  return destino ? (
    <Link to={destino} className={`${TARJETA} flex flex-col-reverse transition hover:sombra-elevada`}>
      {contenido}
    </Link>
  ) : (
    <div className={`${TARJETA} flex flex-col-reverse`}>{contenido}</div>
  )
}

/** Lista ordenada con barras horizontales de un solo color (la magnitud se lee por el largo y por el número al lado). */
export function Ranking({ titulo, filas, vacio }: { titulo: string; filas: { nombre: string; total: number }[]; vacio: string }) {
  const maximo = Math.max(1, ...filas.map((f) => f.total))
  return (
    <section aria-label={titulo} className={TARJETA}>
      <h2 className="text-lg text-titulo">{titulo}</h2>
      {filas.length === 0 ? (
        <p className="mt-4 text-sm text-texto-suave">{vacio}</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {filas.map((fila) => (
            <li key={fila.nombre} title={`${fila.nombre}: ${NUMERO.format(fila.total)}`}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate text-texto">{fila.nombre}</span>
                <span className="shrink-0 font-semibold tabular-nums text-titulo">{NUMERO.format(fila.total)}</span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-superficie" aria-hidden="true">
                <div className="h-2 rounded-full bg-titulo" style={{ width: `${(fila.total / maximo) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
