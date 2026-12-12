import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { Boton } from '@/compartido/ui/Boton'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoBajar, IconoDocumento, IconoFlecha } from '@/compartido/ui/Iconos'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { enlaceDescarga } from '../api'
import { MapaProcesos } from '../componentes/MapaProcesos'
import { useSgoe } from '../useSgoe'
import type { DocumentoSgoe } from '../tipos'

const ANTETITULO = 'text-sm font-bold uppercase tracking-widest text-acento'

/** Los textos se guardan sin HTML: cada línea en blanco separa un párrafo. */
const parrafos = (texto: string) =>
  texto
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)

const FORMATOS: Record<string, string> = { pdf: 'PDF', docx: 'Word', xlsx: 'Excel' }

function tamano(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
}

function Parrafos({ texto, className = '' }: { texto: string; className?: string }) {
  return (
    <div className={`space-y-4 ${className}`}>
      {parrafos(texto).map((parrafo, i) => (
        // Texto fijo que no se reordena: la posición sirve como clave
        <p key={i}>{parrafo}</p>
      ))}
    </div>
  )
}

function FilaDocumento({ documento }: { documento: DocumentoSgoe }) {
  const formato = FORMATOS[documento.tipo] ?? documento.tipo.toUpperCase()
  return (
    <li className="flex items-center gap-4 py-3">
      <IconoDocumento width={22} height={22} aria-hidden="true" className="shrink-0 text-titulo" />
      <div className="min-w-0 flex-1">
        <p className="break-words font-semibold text-titulo">{documento.titulo}</p>
        <p className="text-sm text-texto-suave">
          {formato}, {tamano(documento.tamano)}
        </p>
      </div>
      <a
        href={enlaceDescarga(documento.id)}
        download
        className="inline-flex shrink-0 items-center gap-2 rounded-tema border border-borde px-3 py-2 text-sm font-semibold text-titulo transition-colors hover:border-primario hover:bg-primario hover:text-sobre-primario"
      >
        <IconoBajar width={16} height={16} aria-hidden="true" />
        Descargar
        <span className="sr-only">: {documento.titulo}</span>
      </a>
    </li>
  )
}

/**
 * Sistema de Gestión para Organizaciones Educativas (/sgoe): presentación, Política de Gestión Organizacional con sus
 * compromisos, mapa de procesos, relación con la acreditación y estructura documental, con los documentos publicados
 * del sistema.
 */
export function SistemaGestion() {
  const { data, isPending, isError, refetch } = useSgoe()
  const { hash } = useLocation()
  const contenido = data?.contenido

  // Desde el buscador se llega a «/sgoe#mapa»: se baja a la sección cuando ya está dibujada
  useEffect(() => {
    if (data && hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
  }, [data, hash])

  const totalProcesos = data ? data.procesos.estrategico.length + data.procesos.misional.length + data.procesos.soporte.length : 0
  const indice = [
    data && data.compromisos.length > 0 && { id: 'politica', texto: 'Política de Gestión Organizacional', detalle: `${data.compromisos.length} compromisos` },
    totalProcesos > 0 && { id: 'mapa', texto: 'Mapa de procesos', detalle: `${totalProcesos} procesos en tres niveles` },
    (contenido?.acreditacion || contenido?.estructura_documental) && {
      id: 'documentacion',
      texto: 'Acreditación y documentos',
      detalle: data?.documentos.length ? `${data.documentos.length} documentos para descargar` : 'Estructura documental',
    },
  ].filter((e): e is { id: string; texto: string; detalle: string } => Boolean(e))

  // La foto que subió la Carrera; sin ella (o si la página no cargó), la predeterminada de FOTOS_ENCABEZADO
  const fotoEncabezado = isPending
    ? { alt: '' }
    : data?.contenido?.foto
      ? { src: data.contenido.foto, alt: data.contenido.foto_descripcion ?? '' }
      : undefined

  return (
    <div className="mx-auto max-w-6xl">
      <TituloPagina titulo="Sistema de Gestión para Organizaciones Educativas" subtitulo="SGOE de la Carrera, basado en la norma NB/ISO 21001:2025." foto={fotoEncabezado} />

      {isPending && <EstadoCarga />}

      {isError && (
        <div className="mx-auto max-w-xl space-y-4 py-10 text-center">
          <MensajeError texto="No se pudo cargar la información del sistema de gestión." />
          <Boton variante="borde" onClick={() => refetch()}>
            Reintentar
          </Boton>
        </div>
      )}

      {data && !contenido && <p className="py-10 text-center text-texto-suave">La Carrera todavía no publicó la información de su sistema de gestión.</p>}

      {contenido && (
        <section aria-labelledby="titulo-sgoe" className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
          <div>
            <h2 id="titulo-sgoe" className={ANTETITULO}>
              El sistema
            </h2>
            <Parrafos texto={contenido.presentacion} className="mt-4 text-lg leading-relaxed text-texto" />
          </div>

          {indice.length > 0 && (
            <nav aria-labelledby="titulo-indice" className="self-start rounded-tema border border-borde-tarjeta bg-tarjeta p-6 sombra-suave sm:p-7">
              <h2 id="titulo-indice" className="text-xl font-bold text-titulo">
                En esta página
              </h2>
              <ul className="mt-3 divide-y divide-borde">
                {indice.map(({ id, texto, detalle }) => (
                  <li key={id}>
                    <a href={`#${id}`} className="group flex items-center justify-between gap-4 py-3">
                      <span>
                        <span className="block font-semibold text-titulo group-hover:underline group-hover:underline-offset-4">{texto}</span>
                        <span className="text-sm text-texto-suave">{detalle}</span>
                      </span>
                      <IconoFlecha width={18} height={18} aria-hidden="true" className="shrink-0 rotate-90 text-acento" />
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </section>
      )}

      {contenido && (
        <section id="politica" aria-labelledby="titulo-politica" className="mt-12 scroll-mt-24 md:mt-20">
          <p className={ANTETITULO}>Compromisos</p>
          <h2 id="titulo-politica" className="mt-2 text-3xl text-titulo">
            Política de Gestión Organizacional
          </h2>
          <Parrafos texto={contenido.politica} className="mt-4 max-w-3xl text-lg leading-relaxed text-texto" />
          {data.compromisos.length > 0 && (
            <ul className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-2">
              {data.compromisos.map((c) => (
                <li key={c.id} className="border-l-4 border-primario pl-4">
                  <h3 className="text-lg text-titulo">{c.titulo}</h3>
                  <p className="mt-1 text-texto-suave">{c.descripcion}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {data && totalProcesos > 0 && (
        <section id="mapa" aria-labelledby="titulo-mapa" className="mt-12 scroll-mt-24 md:mt-20">
          <p className={ANTETITULO}>Procesos del SGOE</p>
          <h2 id="titulo-mapa" className="mt-2 text-3xl text-titulo">
            Mapa de procesos
          </h2>
          <p className="mb-8 mt-3 max-w-3xl text-texto-suave">
            El sistema se organiza en tres niveles: los procesos estratégicos dan la dirección, los misionales acompañan al estudiante
            desde que ingresa hasta que se gradúa, y los de soporte aportan los recursos y servicios.
          </p>
          <MapaProcesos procesos={data.procesos} />
        </section>
      )}

      {contenido && (contenido.acreditacion || contenido.estructura_documental) && (
        <section id="documentacion" aria-label="Acreditación y estructura documental" className="mt-12 grid scroll-mt-24 gap-10 md:mt-20 lg:grid-cols-2 lg:gap-14">
          {contenido.acreditacion && (
            <div>
              <p className={ANTETITULO}>CEUB</p>
              <h2 className="mt-2 text-3xl text-titulo">Relación con la acreditación</h2>
              <Parrafos texto={contenido.acreditacion} className="mt-4 leading-relaxed text-texto" />
            </div>
          )}
          {contenido.estructura_documental && (
            <div>
              <p className={ANTETITULO}>Documentos</p>
              <h2 className="mt-2 text-3xl text-titulo">Estructura documental</h2>
              <Parrafos texto={contenido.estructura_documental} className="mt-4 leading-relaxed text-texto" />
              {data.documentos.length > 0 && (
                <ul aria-label="Documentos del sistema de gestión" className="mt-6 divide-y divide-borde border-y border-borde">
                  {data.documentos.map((d) => (
                    <FilaDocumento key={d.id} documento={d} />
                  ))}
                </ul>
              )}
              {contenido.categoria_documentos && (
                <Link to="/documentos" className="mt-5 inline-flex items-center gap-2 font-semibold text-acento underline-offset-4 hover:underline">
                  Ver todos los documentos de la Carrera
                  <IconoFlecha width={18} height={18} aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
