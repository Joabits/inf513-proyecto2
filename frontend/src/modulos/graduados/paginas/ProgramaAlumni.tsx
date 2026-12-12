import { Link } from 'react-router'
import { Boton } from '@/compartido/ui/Boton'
import { ChipIcono } from '@/compartido/ui/ChipIcono'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { iconoPorTema } from '@/compartido/ui/iconoPorTema'
import {
  type ComponenteIcono,
  IconoCalendario,
  IconoComunidad,
  IconoConvenio,
  IconoEmpresa,
  IconoEstadisticas,
  IconoExterno,
  IconoFlecha,
  IconoGraduacion,
} from '@/compartido/ui/Iconos'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { DirectorioGraduados } from '../componentes/DirectorioGraduados'
import { useProgramaAlumni } from '../hooks/useGraduados'
import type { ServicioAlumni } from '../tipos'

const ANTETITULO = 'text-sm font-bold uppercase tracking-widest text-acento'

/** Los textos se guardan sin HTML: cada línea en blanco separa un párrafo. */
const parrafos = (texto: string) =>
  texto
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)

/** Íconos de los servicios que suele ofrecer el programa; uno nuevo toma el ícono por tema del portal. */
const ICONOS_SERVICIO: [RegExp, ComponenteIcono][] = [
  [/curso|seminario|taller|actualiza/, IconoCalendario],
  [/posgrado|postgrado|maestr|doctor/, IconoGraduacion],
  [/vincula|convenio/, IconoConvenio],
  [/laboral|empleo|trabajo/, IconoEmpresa],
]

function iconoServicio(titulo: string) {
  const limpio = titulo.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  return ICONOS_SERVICIO.find(([patron]) => patron.test(limpio))?.[1] ?? iconoPorTema(titulo)
}

function EnlaceServicio({ servicio }: { servicio: ServicioAlumni }) {
  const clase = 'group mt-5 inline-flex items-center gap-2 self-start font-semibold text-acento underline-offset-4 hover:underline'
  if (!servicio.enlace) return null

  return servicio.enlace.startsWith('/') ? (
    <Link to={servicio.enlace} className={clase}>
      Ver más
      <IconoFlecha width={18} height={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
    </Link>
  ) : (
    <a href={servicio.enlace} target="_blank" rel="noopener noreferrer" className={clase}>
      Ver más
      <IconoExterno width={16} height={16} aria-hidden="true" />
      <span className="sr-only">(se abre en otra pestaña)</span>
    </a>
  )
}

/**
 * Programa ALUMNI CAE (/alumni): presentación, sus dos líneas de trabajo, los servicios para graduados, el registro
 * de graduados (solicitar cuenta o actualizar sus datos) y el directorio público.
 */
export function ProgramaAlumni() {
  const { data, isPending, isError, refetch } = useProgramaAlumni()

  const lineas = data?.contenido
    ? [
        { titulo: 'Sistema Integral de Seguimiento a Titulados', texto: data.contenido.linea_seguimiento, icono: IconoEstadisticas },
        { titulo: 'Asociación de Graduados', texto: data.contenido.linea_asociacion, icono: IconoComunidad },
      ]
    : []

  return (
    <div className="mx-auto max-w-6xl">
      <TituloPagina titulo="Programa ALUMNI CAE" subtitulo="El vínculo permanente de la Carrera con sus graduados y titulados." />

      {isPending && <EstadoCarga />}

      {isError && (
        <div className="mx-auto max-w-xl space-y-4 py-10 text-center">
          <MensajeError texto="No se pudo cargar la información del programa." />
          <Boton variante="borde" onClick={() => refetch()}>
            Reintentar
          </Boton>
        </div>
      )}

      <section aria-labelledby="titulo-programa" className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
        {data?.contenido && (
          <div>
            <h2 id="titulo-programa" className={ANTETITULO}>
              El programa
            </h2>
            <div className="mt-4 space-y-4 text-lg leading-relaxed text-texto">
              {parrafos(data.contenido.presentacion).map((parrafo, i) => (
                // Texto fijo que no se reordena: la posición sirve como clave
                <p key={i}>{parrafo}</p>
              ))}
            </div>
          </div>
        )}

        <aside
          aria-labelledby="titulo-registro"
          className={`self-start rounded-tema border border-borde-tarjeta bg-tarjeta p-6 sombra-suave sm:p-7 ${data?.contenido ? '' : 'lg:col-span-2'}`}
        >
          <IconoGraduacion className="h-9 w-9 text-acento" aria-hidden="true" />
          <h2 id="titulo-registro" className="mt-3 text-xl font-bold text-titulo">
            Registro de graduados
          </h2>
          <p className="mt-2 text-texto">
            Con su cuenta de graduado aparece en el directorio y mantiene al día su situación laboral y profesional. La Carrera usa
            esa información solo en totales, para mejorar la formación.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              to="/alumni/solicitar-cuenta"
              className="rounded-tema bg-primario px-4 py-2 font-semibold text-sobre-primario transition-colors hover:bg-marino"
            >
              Solicitar mi cuenta
            </Link>
            <Link to="/mi-cuenta/graduado" className="font-semibold text-titulo underline underline-offset-4 hover:text-acento">
              Ya tengo cuenta: actualizar mis datos
            </Link>
          </div>
        </aside>
      </section>

      {lineas.length > 0 && (
        <section aria-labelledby="titulo-lineas" className="mt-12 md:mt-20">
          <p className={ANTETITULO}>Cómo trabaja</p>
          <h2 id="titulo-lineas" className="mt-2 text-3xl text-titulo">
            Dos líneas de trabajo
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {lineas.map(({ titulo, texto, icono }) => (
              <article key={titulo} className="flex gap-4 rounded-tema border border-borde-tarjeta bg-tarjeta p-6 sombra-suave">
                <ChipIcono icono={icono} />
                <div>
                  <h3 className="text-xl text-titulo">{titulo}</h3>
                  <div className="mt-2 space-y-3 text-texto">
                    {parrafos(texto).map((parrafo, i) => (
                      <p key={i}>{parrafo}</p>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {data && data.servicios.length > 0 && (
        <section aria-labelledby="titulo-servicios" className="mt-12 md:mt-20">
          <p className={ANTETITULO}>Para los graduados</p>
          <h2 id="titulo-servicios" className="mt-2 text-3xl text-titulo">
            Servicios y oportunidades
          </h2>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {data.servicios.map((servicio) => (
              <li key={servicio.id} className="flex flex-col rounded-tema border border-borde-tarjeta bg-tarjeta p-6 sombra-suave">
                <ChipIcono icono={iconoServicio(servicio.titulo)} />
                <h3 className="mt-5 text-lg text-titulo">{servicio.titulo}</h3>
                <p className="mt-2 flex-1 text-texto-suave">{servicio.descripcion}</p>
                <EnlaceServicio servicio={servicio} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="directorio" aria-labelledby="titulo-directorio" className="mt-12 scroll-mt-24 md:mt-20">
        <p className={ANTETITULO}>Nuestros titulados</p>
        <h2 id="titulo-directorio" className="mt-2 text-3xl text-titulo">
          Directorio de graduados
        </h2>
        <p className="mb-6 mt-3 text-texto-suave">Solo se muestran datos académicos: nombre, gestiones, modalidad y tema de graduación.</p>
        <DirectorioGraduados />
      </section>
    </div>
  )
}
