import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Boton } from '@/compartido/ui/Boton'
import { CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { ChipIcono } from '@/compartido/ui/ChipIcono'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoAbajo, IconoBuscar, IconoFlecha, IconoInstitucion, IconoLibro } from '@/compartido/ui/Iconos'
import { opcionesDe } from '@/compartido/ui/opciones'
import { Selector } from '@/compartido/ui/Selector'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { useIrAlAncla } from '@/compartido/navegacion/useIrAlAncla'
import { SeccionSemilleros } from '../componentes/SeccionSemilleros'
import { TarjetaProyecto } from '../componentes/TarjetaProyecto'
import { publicacionDe } from '../publicacion'
import { parrafos } from '../formato'
import { ESTADOS, TIPOS } from '../tipos'
import { useInvestigacionPublica } from '../useInvestigacion'

const ANTETITULO = 'text-sm font-bold uppercase tracking-widest text-acento'
const FILTROS = ['q', 'linea', 'tipo', 'estado'] as const

const sinTildes = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/**
 * Página pública de investigación (CU-03). Los filtros de proyectos viven en la URL
 * (?linea=3&estado=en_curso): se pueden compartir y el botón Atrás los respeta.
 */
export function Investigacion() {
  const { data, isPending, isError, refetch } = useInvestigacionPublica()
  // Desde el buscador se llega a una sección (#proyectos, #semilleros)
  useIrAlAncla(!!data)
  const [parametros, setParametros] = useSearchParams()
  const filtro = Object.fromEntries(FILTROS.map((clave) => [clave, parametros.get(clave) ?? ''])) as Record<(typeof FILTROS)[number], string>

  function filtrar(clave: (typeof FILTROS)[number], valor: string) {
    setParametros(
      (actuales) => {
        if (valor) actuales.set(clave, valor)
        else actuales.delete(clave)
        return actuales
      },
      { replace: true, preventScrollReset: true },
    )
  }

  const proyectos = useMemo(() => data?.proyectos ?? [], [data])
  const visibles = useMemo(() => {
    const buscado = sinTildes(filtro.q.trim())
    return proyectos.filter(
      (p) =>
        (!filtro.linea || String(p.linea?.id) === filtro.linea) &&
        (!filtro.tipo || p.tipo === filtro.tipo) &&
        (!filtro.estado || p.estado === filtro.estado) &&
        (!buscado || sinTildes(`${p.titulo} ${p.responsable} ${p.integrantes ?? ''}`).includes(buscado)),
    )
  }, [proyectos, filtro.q, filtro.linea, filtro.tipo, filtro.estado])

  if (isPending) return <EstadoCarga />

  if (isError) {
    return (
      <div className="mx-auto max-w-xl space-y-4 py-16 text-center">
        <MensajeError texto="No se pudo cargar la información de investigación." />
        <Boton variante="borde" onClick={() => refetch()}>
          Reintentar
        </Boton>
      </div>
    )
  }

  const { lineas, contenido, semilleros } = data
  const hayFiltros = FILTROS.some((clave) => filtro[clave])
  const haySemilleros = semilleros.length > 0 || !!contenido?.semilleros_presentacion

  function verProyectosDe(idLinea: number) {
    setParametros({ linea: String(idLinea) }, { replace: true, preventScrollReset: true })
    document.getElementById('proyectos')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const secciones = [
    lineas.length > 0 && { id: 'lineas', titulo: 'Líneas' },
    { id: 'proyectos', titulo: 'Proyectos' },
    haySemilleros && { id: 'semilleros', titulo: 'Semilleros' },
    contenido?.pia_presentacion && { id: 'aula', titulo: 'Investigación en aula' },
  ].filter((seccion) => !!seccion)

  return (
    <div className="mx-auto max-w-6xl">
      <TituloPagina titulo="Investigación" subtitulo="Líneas, proyectos y semilleros de investigación de la Carrera de Administración de Empresas." />

      <nav aria-label="En esta página" className="-mt-4 mb-12 flex flex-wrap gap-2 md:mb-16">
        {secciones.map(({ id, titulo }) => (
          <a
            key={id}
            href={`#${id}`}
            className="rounded-full border border-borde px-4 py-1.5 text-sm font-semibold text-titulo transition-colors hover:border-primario hover:text-acento"
          >
            {titulo}
          </a>
        ))}
      </nav>

      {/* En cifras: se calcula de lo publicado, no se escribe a mano */}
      <dl className="-mt-4 mb-14 grid grid-cols-2 gap-3 sm:gap-4 md:mb-20 lg:grid-cols-4">
        {[
          { valor: lineas.length, etiqueta: lineas.length === 1 ? 'Línea de investigación' : 'Líneas de investigación' },
          { valor: proyectos.length, etiqueta: proyectos.length === 1 ? 'Proyecto publicado' : 'Proyectos publicados' },
          { valor: proyectos.filter((p) => publicacionDe(p.resumen)).length, etiqueta: 'Artículos para leer en PDF' },
          { valor: semilleros.length, etiqueta: semilleros.length === 1 ? 'Semillero' : 'Semilleros' },
        ].map(({ valor, etiqueta }) => (
          <div key={etiqueta} className="flex flex-col-reverse rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave">
            <dt className="mt-1 text-sm text-texto-suave">{etiqueta}</dt>
            <dd className="font-titulos text-3xl font-extrabold tabular-nums text-titulo">{valor}</dd>
          </div>
        ))}
      </dl>

      {lineas.length > 0 && (
        <section id="lineas" aria-labelledby="titulo-lineas" className="scroll-mt-28">
          <p className={ANTETITULO}>Hacia dónde investigamos</p>
          <h2 id="titulo-lineas" className="mt-2 text-3xl text-titulo">
            {lineas.length} líneas de investigación
          </h2>
          {/* Lista compacta: el nombre y cuántos proyectos tiene; la descripción se despliega. En tarjetas con ícono,
              las líneas ocupaban más de 3 pantallas en el celular. <details> funciona con teclado y lectores de pantalla */}
          <ol className="mt-6 grid gap-x-10 lg:grid-cols-2">
            {lineas.map((linea) => (
              <li key={linea.id} className="border-b border-borde">
                <details className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden">
                    <h3 className="flex-1 font-semibold leading-snug text-titulo group-hover:text-acento">{linea.nombre}</h3>
                    {/* Sin proyectos no se escribe nada: repetir «sin proyectos» en cada línea solo es ruido */}
                    {linea.proyectos > 0 && (
                      <span className="shrink-0 text-sm text-texto-suave">
                        {linea.proyectos} {linea.proyectos === 1 ? 'proyecto' : 'proyectos'}
                      </span>
                    )}
                    <IconoAbajo width={18} height={18} aria-hidden="true" className="shrink-0 text-texto-suave transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="pb-5">
                    <p className="max-w-prose text-sm leading-relaxed text-texto">{linea.descripcion}</p>
                    {linea.proyectos > 0 && (
                      <button
                        type="button"
                        onClick={() => verProyectosDe(linea.id)}
                        className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-titulo hover:text-acento"
                      >
                        Ver {linea.proyectos === 1 ? 'el proyecto' : `los ${linea.proyectos} proyectos`}
                        <IconoFlecha width={16} height={16} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </details>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section id="proyectos" aria-labelledby="titulo-proyectos" className="mt-12 scroll-mt-28 md:mt-24">
        <p className={ANTETITULO}>Lo que estamos investigando</p>
        <h2 id="titulo-proyectos" className="mt-2 text-3xl text-titulo">
          Proyectos de investigación
        </h2>

        {proyectos.length === 0 ? (
          <div className="mt-8 rounded-tema border border-borde-tarjeta bg-tarjeta px-6 py-12 text-center sombra-suave">
            <p className="font-semibold text-titulo">Los proyectos se publicarán pronto.</p>
            <p className="mt-1 text-texto-suave">Aquí aparecerán los proyectos de investigación, de aula y de semilleros de la Carrera.</p>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-3 md:grid-cols-2 lg:grid-cols-[2fr_1.4fr_1fr_1fr]">
              <label className="relative md:col-span-2 lg:col-span-1">
                <span className="sr-only">Buscar proyectos</span>
                <IconoBuscar className="pointer-events-none absolute left-3 top-1/2 mt-0.5 -translate-y-1/2 text-texto-suave" width={18} height={18} />
                <input
                  type="search"
                  value={filtro.q}
                  onChange={(e) => filtrar('q', e.target.value)}
                  placeholder="Buscar por título, responsable o integrantes"
                  className={`${CLASE_ENTRADA} pl-10`}
                />
              </label>
              <Selector
                aria-label="Filtrar por línea"
                valor={filtro.linea}
                alCambiar={(valor) => filtrar('linea', valor)}
                opciones={[{ valor: '', etiqueta: 'Todas las líneas' }, ...lineas.map((l) => ({ valor: String(l.id), etiqueta: l.nombre }))]}
              />
              <Selector
                aria-label="Filtrar por tipo"
                valor={filtro.tipo}
                alCambiar={(valor) => filtrar('tipo', valor)}
                opciones={[{ valor: '', etiqueta: 'Todos los tipos' }, ...opcionesDe(TIPOS)]}
              />
              <Selector
                aria-label="Filtrar por estado"
                valor={filtro.estado}
                alCambiar={(valor) => filtrar('estado', valor)}
                opciones={[{ valor: '', etiqueta: 'Todos los estados' }, ...opcionesDe(ESTADOS)]}
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <p className="text-texto-suave" aria-live="polite">
                {visibles.length === proyectos.length
                  ? `${proyectos.length} ${proyectos.length === 1 ? 'proyecto' : 'proyectos'}`
                  : `${visibles.length} de ${proyectos.length} proyectos`}
              </p>
              {hayFiltros && (
                <button
                  type="button"
                  onClick={() => setParametros({}, { replace: true, preventScrollReset: true })}
                  className="font-semibold text-acento underline-offset-4 hover:underline"
                >
                  Quitar filtros
                </button>
              )}
            </div>

            {visibles.length > 0 ? (
              <ul className="mt-4 grid gap-5 lg:grid-cols-2">
                {visibles.map((proyecto) => (
                  <li key={proyecto.id}>
                    <TarjetaProyecto proyecto={proyecto} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-10 text-center text-texto-suave">Ningún proyecto coincide con los filtros.</p>
            )}
          </>
        )}
      </section>

      {haySemilleros && (
        <div className="mt-12 md:mt-24">
          <SeccionSemilleros contenido={contenido} semilleros={semilleros} />
        </div>
      )}

      {contenido?.pia_presentacion && (
        <section id="aula" aria-labelledby="titulo-aula" className="mt-12 scroll-mt-28 md:mt-24">
          <div className="grid gap-6 rounded-tema border border-borde-tarjeta bg-tarjeta p-6 sombra-suave md:grid-cols-[auto_1fr] md:gap-8 md:p-10">
            <ChipIcono icono={IconoLibro} tamano="lg" />
            <div>
              <p className={ANTETITULO}>Proyectos de Investigación en Aula</p>
              <h2 id="titulo-aula" className="mt-2 text-2xl text-titulo md:text-3xl">
                Investigación en aula (PIA)
              </h2>
              <div className="mt-4 space-y-4 leading-relaxed text-texto">
                {parrafos(contenido.pia_presentacion).map((parrafo, i) => (
                  <p key={i}>{parrafo}</p>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Cierre: el instituto de la Facultad y una invitación a participar */}
      <section className="mt-12 flex flex-col items-start justify-between gap-6 border-t border-borde pt-10 md:mt-20 md:flex-row md:items-center">
        <div className="flex max-w-2xl items-start gap-4">
          {contenido?.instituto && <ChipIcono icono={IconoInstitucion} className="hidden sm:grid" />}
          <div>
            <h2 className="text-2xl text-titulo">¿Tienes consultas sobre investigación?</h2>
            <p className="mt-2 text-texto-suave">
              {contenido?.instituto ? `${contenido.instituto} ` : ''}Para más información, escríbenos.
            </p>
          </div>
        </div>
        <Link
          to="/contacto"
          className="inline-flex shrink-0 items-center gap-2 rounded-tema bg-primario px-5 py-3 font-semibold text-sobre-primario transition-colors hover:bg-marino"
        >
          Contactar a la Carrera <IconoFlecha width={18} height={18} aria-hidden="true" />
        </Link>
      </section>
    </div>
  )
}
