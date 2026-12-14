import { useIrAlAncla } from '@/compartido/navegacion/useIrAlAncla'
import { Boton } from '@/compartido/ui/Boton'
import { ChipIcono } from '@/compartido/ui/ChipIcono'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoBajar, IconoCalendario, IconoDocumento, IconoEmpresa, IconoExterno, IconoGraduacion } from '@/compartido/ui/Iconos'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { enlaceDescarga } from '../api/practicas'
import { ImagenOferta } from '../componentes/ImagenOferta'
import { usePracticas } from '../hooks/usePracticas'
import { desdeSemestre, enlaceContacto, plazo } from '../ofertas'
import type { DocumentoPracticas, OfertaPractica } from '../tipos'

const ANTETITULO = 'text-sm font-bold uppercase tracking-widest text-acento'
const FORMATOS: Record<string, string> = { pdf: 'PDF', docx: 'Word', xlsx: 'Excel' }

/** Los textos se guardan sin HTML: cada línea en blanco separa un párrafo. */
const parrafos = (texto: string) =>
  texto
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)

function tamano(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
}

function FilaDocumento({ documento }: { documento: DocumentoPracticas }) {
  return (
    <li className="flex items-center gap-4 py-3">
      <IconoDocumento width={22} height={22} aria-hidden="true" className="shrink-0 text-titulo" />
      <div className="min-w-0 flex-1">
        <p className="break-words font-semibold text-titulo">{documento.titulo}</p>
        <p className="text-sm text-texto-suave">
          {FORMATOS[documento.tipo] ?? documento.tipo.toUpperCase()}, {tamano(documento.tamano)}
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

/** Una oferta abierta: su logo o foto si tiene, qué es, hasta cuándo y cómo postular directamente con la empresa. */
function TarjetaOferta({ oferta }: { oferta: OfertaPractica }) {
  const semestre = desdeSemestre(oferta.semestre_minimo)
  const enlaceDelContacto = oferta.contacto ? enlaceContacto(oferta.contacto) : null

  return (
    <li className="flex flex-col overflow-hidden rounded-tema border border-borde-tarjeta bg-tarjeta sombra-suave">
      {oferta.imagen && <ImagenOferta src={oferta.imagen} className="border-b border-borde-tarjeta" />}
      <div className="flex flex-1 flex-col p-6">
        <p className="flex items-center gap-2 text-sm font-semibold text-texto-suave">
          <IconoEmpresa width={18} height={18} aria-hidden="true" className="shrink-0" />
          <span className="break-words">{oferta.empresa}</span>
        </p>
        <h3 className="mt-2 break-words text-xl text-titulo">{oferta.cargo}</h3>
        <div className="mt-2 space-y-2 text-texto">
          {parrafos(oferta.descripcion).map((parrafo, i) => (
            // Texto fijo que no se reordena: la posición sirve como clave
            <p key={i}>{parrafo}</p>
          ))}
        </div>
        {(oferta.modalidad || semestre) && (
          <ul aria-label="Para quién es" className="mt-4 flex flex-wrap gap-2 text-sm">
            {oferta.modalidad && <li className="rounded-full bg-superficie px-3 py-1 font-semibold text-titulo">{oferta.modalidad}</li>}
            {semestre && <li className="rounded-full bg-superficie px-3 py-1 font-semibold text-titulo">{semestre}</li>}
          </ul>
        )}
        <div className="mt-auto pt-5">
          <p className="flex items-center gap-2 font-semibold text-titulo">
            <IconoCalendario width={18} height={18} aria-hidden="true" className="shrink-0 text-acento" />
            {plazo(oferta.cierre)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
            {oferta.enlace && (
              <a
                href={oferta.enlace}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-tema bg-primario px-5 py-2.5 font-semibold text-sobre-primario transition-colors hover:bg-marino"
              >
                Postular
                <IconoExterno width={18} height={18} aria-hidden="true" />
                {/* Con varias ofertas en la página, el lector de pantalla distingue cada enlace */}
                <span className="sr-only">
                  a {oferta.cargo} en {oferta.empresa} (se abre en otra pestaña)
                </span>
              </a>
            )}
            {oferta.contacto && (
              <p className="min-w-0 break-words text-texto">
                <span className="text-texto-suave">Contacto: </span>
                {enlaceDelContacto ? (
                  <a href={enlaceDelContacto} className="font-semibold text-acento underline-offset-4 hover:underline">
                    {oferta.contacto}
                  </a>
                ) : (
                  <span className="font-semibold">{oferta.contacto}</span>
                )}
              </p>
            )}
          </div>
        </div>
      </div>
    </li>
  )
}

/** Página pública «Pasantías y prácticas empresariales». */
export function Practicas() {
  const { data, isPending, isError, refetch } = usePracticas()
  // Desde el buscador se llega a «/practicas#requisitos»
  useIrAlAncla(!!data)

  if (isPending) return <EstadoCarga />

  if (isError) {
    return (
      <div className="mx-auto max-w-xl space-y-4 py-16 text-center">
        <MensajeError texto="No se pudo cargar la información de prácticas." />
        <Boton variante="borde" onClick={() => refetch()}>
          Reintentar
        </Boton>
      </div>
    )
  }

  const { contenido, modalidades, requisitos, documentos, ofertas } = data
  // La foto que subió la Carrera; sin ella, la predeterminada de FOTOS_ENCABEZADO
  const foto = contenido?.foto ? { src: contenido.foto, alt: contenido.foto_descripcion ?? '' } : undefined

  return (
    <div className="mx-auto max-w-6xl">
      <TituloPagina titulo="Pasantías y prácticas empresariales" foto={foto} />

      {contenido && (
        <div className="max-w-3xl space-y-4 text-lg leading-relaxed text-texto">
          {parrafos(contenido.presentacion).map((parrafo, i) => (
            // Texto fijo que no se reordena: la posición sirve como clave
            <p key={i}>{parrafo}</p>
          ))}
        </div>
      )}

      {/* Sin ofertas abiertas, la sección no aparece: una lista vacía no le sirve al estudiante */}
      {ofertas.length > 0 && (
        <section id="ofertas" aria-labelledby="titulo-ofertas" className="mt-12 scroll-mt-24">
          <p className={ANTETITULO}>Oportunidades</p>
          <h2 id="titulo-ofertas" className="mt-2 text-3xl text-titulo">
            Ofertas de práctica abiertas
          </h2>
          <p className="mt-2 max-w-3xl text-texto">Postulas directamente con cada empresa, por el enlace o el contacto de la oferta.</p>
          <ul className="mt-6 grid gap-5 md:grid-cols-2">
            {ofertas.map((oferta) => (
              <TarjetaOferta key={oferta.id} oferta={oferta} />
            ))}
          </ul>
        </section>
      )}

      {modalidades.length > 0 && (
        <section aria-labelledby="titulo-modalidades" className="mt-12">
          <p className={ANTETITULO}>Modalidades</p>
          <h2 id="titulo-modalidades" className="mt-2 text-3xl text-titulo">
            Tipos de práctica
          </h2>
          <ul className="mt-6 grid gap-5 md:grid-cols-2">
            {modalidades.map((modalidad, i) => (
              <li key={modalidad.id} className="flex gap-4 rounded-tema border border-borde-tarjeta bg-tarjeta p-6 sombra-suave">
                <ChipIcono icono={i % 2 === 0 ? IconoCalendario : IconoGraduacion} />
                <div>
                  <h3 className="text-xl text-titulo">{modalidad.nombre}</h3>
                  <p className="mt-1 text-texto">{modalidad.descripcion}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(requisitos.length > 0 || contenido?.proceso) && (
        <div className="mt-12 grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
          {requisitos.length > 0 && (
            <section id="requisitos" aria-labelledby="titulo-requisitos" className="scroll-mt-24">
              <p className={ANTETITULO}>Documentación</p>
              <h2 id="titulo-requisitos" className="mt-2 text-3xl text-titulo">
                Requisitos para el estudiante
              </h2>
              <ol className="mt-6 space-y-3">
                {requisitos.map((requisito, i) => (
                  <li key={requisito.id} className="flex items-start gap-4 rounded-tema border border-borde-tarjeta bg-tarjeta p-4 sombra-suave">
                    <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-marino text-sm font-bold text-white">
                      {i + 1}
                    </span>
                    <span className="pt-1 text-texto">{requisito.nombre}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {contenido?.proceso && (
            <section aria-labelledby="titulo-proceso" className="self-start rounded-tema bg-superficie p-6 sm:p-8">
              <p className={ANTETITULO}>Después de entregar</p>
              <h2 id="titulo-proceso" className="mt-2 text-2xl text-titulo">
                Proceso
              </h2>
              <div className="mt-3 space-y-3 text-texto">
                {parrafos(contenido.proceso).map((parrafo, i) => (
                  // Texto fijo que no se reordena: la posición sirve como clave
                  <p key={i}>{parrafo}</p>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {documentos.length > 0 && (
        <section aria-labelledby="titulo-documentos" className="mt-12">
          <h2 id="titulo-documentos" className="text-2xl text-titulo">
            Documentos para descargar
          </h2>
          <ul aria-label="Documentos de prácticas empresariales" className="mt-4 divide-y divide-borde border-y border-borde">
            {documentos.map((d) => (
              <FilaDocumento key={d.id} documento={d} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
