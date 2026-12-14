import { useState } from 'react'
import { NOMBRE_RED } from '@/compartido/configuracion/tipos'
import { enlaceWhatsapp, formatoWhatsapp } from '@/compartido/configuracion/useConfiguracion'
import { useIrAlAncla } from '@/compartido/navegacion/useIrAlAncla'
import { Boton } from '@/compartido/ui/Boton'
import { ChipIcono } from '@/compartido/ui/ChipIcono'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { iconoPorTema } from '@/compartido/ui/iconoPorTema'
import { IconoRed } from '@/compartido/ui/IconoRed'
import { IconoBandeja, IconoCorreo, IconoEnviar, IconoFlecha, IconoMensaje, IconoObjetivo, IconoUbicacion, IconoVision } from '@/compartido/ui/Iconos'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { FormSolicitud } from '../componentes/FormSolicitud'
import { parrafos } from '../formato'
import { ESTADOS_PROYECTO, type ProyectoInnova } from '../tipos'
import { useInnova } from '../useInnova'

const ANTETITULO = 'text-sm font-bold uppercase tracking-widest text-acento'

const ASUNTO_POSTULACION = 'Postulación a INNOVA'
const MENSAJE_POSTULACION = 'Hola, soy estudiante de Administración de Empresas y quiero postular a INNOVA. Me interesa el área de: '
const ENLACE = 'font-semibold text-titulo underline-offset-4 [overflow-wrap:anywhere] hover:text-acento hover:underline'
const ICONO_DATO = 'mt-0.5 shrink-0 text-titulo'

const PASOS = [
  { icono: IconoEnviar, texto: 'Envía tu solicitud con el formulario.' },
  { icono: IconoBandeja, texto: 'El equipo de INNOVA la revisa.' },
  { icono: IconoCorreo, texto: 'Te respondemos a tu correo electrónico.' },
]

/** Página pública de la Empresa Junior INNOVA (CU-22) con su formulario de solicitud (CU-09). */
export function EmpresaJunior() {
  const { data, isPending, isError, refetch } = useInnova()
  const [elegido, setElegido] = useState<number | null>(null)
  // Desde el buscador se llega a «/empresa-junior#proyectos»
  useIrAlAncla(!!data)

  if (isPending) return <EstadoCarga />

  if (isError) {
    return (
      <div className="mx-auto max-w-xl space-y-4 py-16 text-center">
        <MensajeError texto="No se pudo cargar la información de INNOVA." />
        <Boton variante="borde" onClick={() => refetch()}>
          Reintentar
        </Boton>
      </div>
    )
  }

  const { contenido, servicios, etapas, areas, proyectos } = data
  const recibe = contenido?.recibe_solicitudes ?? true

  function solicitar(id: number) {
    setElegido(id)
    document.getElementById('solicitud')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    document.getElementById('solicitud-nombre')?.focus({ preventScroll: true })
  }

  const redes = (['facebook', 'instagram', 'tiktok'] as const).flatMap((red) => (contenido?.[red] ? [{ red, url: contenido[red] }] : []))
  const tieneContacto = !!(contenido?.ubicacion || contenido?.whatsapp || contenido?.correo || redes.length)

  // Con etapas cargadas en el panel, el bloque del formulario explica cómo contratar; sin ellas, los pasos del formulario
  const pasos = etapas.length > 0 ? etapas.map((e) => ({ icono: null, texto: e.nombre })) : PASOS
  const conProyectos = !!contenido?.interaccion_social || proyectos.length > 0
  const conPostulacion = !!contenido?.postulacion || areas.length > 0
  const gruposProyectos = (Object.keys(ESTADOS_PROYECTO) as ProyectoInnova['estado'][])
    .map((estado) => ({ estado, lista: proyectos.filter((p) => p.estado === estado) }))
    .filter((g) => g.lista.length > 0)

  const proposito = [
    { titulo: 'Misión', texto: contenido?.mision, icono: IconoObjetivo },
    { titulo: 'Visión', texto: contenido?.vision, icono: IconoVision },
  ].filter((item) => !!item.texto)

  return (
    <div className="mx-auto max-w-6xl">
      <TituloPagina titulo="Empresa Junior INNOVA" subtitulo="La Empresa Junior de la Carrera de Administración de Empresas." />

      {contenido && (
        <section aria-labelledby="titulo-presentacion" className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
          <div>
            <h2 id="titulo-presentacion" className={ANTETITULO}>
              Quiénes somos
            </h2>
            <div className="mt-4 space-y-4 text-lg leading-relaxed text-texto">
              {parrafos(contenido.presentacion).map((parrafo, i) => (
                // Texto fijo que no se reordena: la posición sirve como clave
                <p key={i}>{parrafo}</p>
              ))}
            </div>
          </div>
          {proposito.length > 0 && (
            <div className="space-y-4 self-start">
              {proposito.map(({ titulo, texto, icono }) => (
                <article key={titulo} className="flex gap-4 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave">
                  <ChipIcono icono={icono} />
                  <div>
                    <h3 className="text-lg text-titulo">{titulo}</h3>
                    <p className="mt-1 text-texto">{texto}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {servicios.length > 0 && (
        <section aria-labelledby="titulo-servicios" className="mt-12 md:mt-20">
          <p className={ANTETITULO}>Lo que hacemos</p>
          <h2 id="titulo-servicios" className="mt-2 text-3xl text-titulo">
            Servicios
          </h2>
          {/* Tres columnas si la lista las llena; si no (4, 5, 7...), dos, para no dejar una tarjeta sola en la última fila */}
          <ul className={`mt-8 grid gap-5 sm:grid-cols-2 ${servicios.length % 3 === 0 ? 'lg:grid-cols-3' : ''}`}>
            {servicios.map((servicio) => (
              <li
                key={servicio.id}
                className="flex flex-col rounded-tema border border-borde-tarjeta bg-tarjeta p-6 sombra-suave transition hover:-translate-y-1 hover:border-primario hover:sombra-elevada motion-reduce:hover:translate-y-0"
              >
                {/* Ícono del servicio en vez de un número: los servicios no son pasos */}
                <ChipIcono icono={iconoPorTema(servicio.nombre)} />
                <h3 className="mt-5 text-xl text-titulo">{servicio.nombre}</h3>
                <p className="mt-2 flex-1 text-texto-suave">{servicio.descripcion}</p>
                {recibe && (
                  <button
                    type="button"
                    onClick={() => solicitar(servicio.id)}
                    className="group mt-6 inline-flex items-center gap-2 self-start font-semibold text-acento underline-offset-4 hover:underline"
                  >
                    Solicitar este servicio
                    <IconoFlecha width={18} height={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {conProyectos && (
        <section id="proyectos" aria-labelledby="titulo-proyectos" className="mt-12 scroll-mt-24 md:mt-20">
          <p className={ANTETITULO}>Vinculación</p>
          <h2 id="titulo-proyectos" className="mt-2 text-3xl text-titulo">
            Proyectos con empresas e interacción social
          </h2>
          {contenido?.interaccion_social && (
            <div className="mt-4 max-w-3xl space-y-3 text-texto">
              {parrafos(contenido.interaccion_social).map((parrafo, i) => (
                // Texto fijo que no se reordena: la posición sirve como clave
                <p key={i}>{parrafo}</p>
              ))}
            </div>
          )}
          {gruposProyectos.map(({ estado, lista }) => (
            <div key={estado} className="mt-8">
              <h3 className="text-xl text-titulo">
                {ESTADOS_PROYECTO[estado]} <span className="text-base font-normal text-texto-suave">({lista.length})</span>
              </h3>
              <ul className="mt-4 grid gap-4 md:grid-cols-2">
                {lista.map((proyecto) => (
                  <li key={proyecto.id} className="rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave">
                    <h4 className="font-cuerpo text-lg font-bold leading-snug text-titulo">{proyecto.titulo}</h4>
                    {(proyecto.organizacion || proyecto.gestion) && (
                      <p className="mt-1 text-sm font-semibold text-texto-suave">
                        {[proyecto.organizacion, proyecto.gestion && `Gestión ${proyecto.gestion}`].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    {proyecto.descripcion && <p className="mt-2 text-texto">{proyecto.descripcion}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      <section id="solicitud" aria-labelledby="titulo-solicitud" className="mt-12 grid scroll-mt-24 gap-8 md:mt-20 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
        <div>
          <p className={ANTETITULO}>Trabajemos juntos</p>
          <h2 id="titulo-solicitud" className="mt-2 text-3xl text-titulo">
            {etapas.length > 0 ? 'Cómo contratar' : 'Solicita un servicio'}
          </h2>
          {/* El texto del personal se muestra siempre; sin él, uno que corresponde a lo que sigue (etapas o pasos del formulario) */}
          <div className="mt-3 space-y-3 text-texto-suave">
            {parrafos(
              contenido?.contratacion ||
                (etapas.length > 0 ? 'El proceso de contratación contempla las siguientes etapas:' : 'Cuéntanos qué necesitas y tu organización. Así funciona:'),
            ).map((parrafo, i) => (
              <p key={i}>{parrafo}</p>
            ))}
          </div>
          <ol className="mt-6 space-y-4">
            {pasos.map(({ icono, texto }, i) => (
              <li key={texto} className="flex items-center gap-4">
                {icono ? (
                  <ChipIcono icono={icono} tamano="sm" />
                ) : (
                  <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-marino font-bold text-white">
                    {i + 1}
                  </span>
                )}
                <span className="text-texto">
                  {icono && <strong className="text-titulo">{i + 1}.</strong>} {texto}
                </span>
              </li>
            ))}
          </ol>
          {tieneContacto && (
            <div id="contacto" className="mt-8 scroll-mt-24 border-t border-borde pt-6">
              <h3 className="text-lg text-titulo">Contacto de INNOVA</h3>
              <ul className="mt-4 space-y-3 text-texto">
                {contenido?.ubicacion && (
                  <li className="flex gap-3">
                    <IconoUbicacion width={18} height={18} aria-hidden="true" className={ICONO_DATO} />
                    <span>{contenido.ubicacion}</span>
                  </li>
                )}
                {contenido?.whatsapp && (
                  <li className="flex gap-3">
                    <IconoMensaje width={18} height={18} aria-hidden="true" className={ICONO_DATO} />
                    <a href={enlaceWhatsapp(contenido.whatsapp)} target="_blank" rel="noopener noreferrer" className={ENLACE}>
                      WhatsApp {formatoWhatsapp(contenido.whatsapp)}
                    </a>
                  </li>
                )}
                {contenido?.correo && (
                  <li className="flex gap-3">
                    <IconoCorreo width={18} height={18} aria-hidden="true" className={ICONO_DATO} />
                    <a href={`mailto:${contenido.correo}`} className={ENLACE}>
                      {/* Un correo largo pasa a la línea siguiente antes de la @, no en medio del dominio */}
                      {contenido.correo.split('@')[0]}
                      <wbr />@{contenido.correo.split('@').slice(1).join('@')}
                    </a>
                  </li>
                )}
              </ul>
              {redes.length > 0 && (
                <ul aria-label="Redes sociales de INNOVA" className="mt-5 flex flex-wrap gap-2">
                  {redes.map(({ red, url }) => (
                    <li key={red}>
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="zona-tactil-alto inline-flex items-center gap-2 rounded-full border border-borde px-3.5 py-1.5 text-sm font-semibold text-titulo transition-colors hover:border-primario hover:text-acento"
                      >
                        <IconoRed red={red} size={16} />
                        {NOMBRE_RED[red]}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {recibe ? (
          <FormSolicitud servicios={servicios} servicioElegido={elegido} />
        ) : (
          <p role="status" className="self-start rounded-tema border border-dashed border-borde p-6 text-texto-suave">
            Por ahora INNOVA no está recibiendo solicitudes nuevas. Vuelve a visitarnos más adelante.
          </p>
        )}
      </section>

      {conPostulacion && (
        <section aria-labelledby="titulo-postulacion" className="mt-12 rounded-tema bg-superficie p-6 sm:p-10 md:mt-20">
          <p className={ANTETITULO}>Para estudiantes</p>
          <h2 id="titulo-postulacion" className="mt-2 text-3xl text-titulo">
            Postúlate a INNOVA
          </h2>
          {contenido?.postulacion && (
            <div className="mt-3 max-w-3xl space-y-3 text-texto">
              {parrafos(contenido.postulacion).map((parrafo, i) => (
                // Texto fijo que no se reordena: la posición sirve como clave
                <p key={i}>{parrafo}</p>
              ))}
            </div>
          )}
          {areas.length > 0 && (
            <ul aria-label="Áreas de trabajo de INNOVA" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {areas.map((area) => (
                <li key={area.id} className="flex items-center gap-3 rounded-tema border border-borde-tarjeta bg-tarjeta p-4 sombra-suave">
                  <ChipIcono icono={iconoPorTema(area.nombre)} tamano="sm" />
                  <span className="font-semibold text-titulo">{area.nombre}</span>
                </li>
              ))}
            </ul>
          )}
          {(contenido?.whatsapp || contenido?.correo) && (
            // Se postula por los canales de INNOVA, con el mensaje ya escrito para que el estudiante solo lo envíe
            <div className="mt-8 flex flex-wrap gap-3">
              {contenido.whatsapp && (
                <a
                  href={`${enlaceWhatsapp(contenido.whatsapp)}?text=${encodeURIComponent(MENSAJE_POSTULACION)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-tema bg-primario px-5 py-2.5 font-semibold text-sobre-primario transition-opacity hover:opacity-90"
                >
                  <IconoMensaje width={18} height={18} aria-hidden="true" />
                  Postular por WhatsApp
                </a>
              )}
              {contenido.correo && (
                <a
                  href={`mailto:${contenido.correo}?subject=${encodeURIComponent(ASUNTO_POSTULACION)}&body=${encodeURIComponent(MENSAJE_POSTULACION)}`}
                  className="inline-flex items-center gap-2 rounded-tema border border-borde bg-tarjeta px-5 py-2.5 font-semibold text-titulo transition-colors hover:border-titulo"
                >
                  <IconoCorreo width={18} height={18} aria-hidden="true" />
                  Escribir al correo
                </a>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
