import { Link } from 'react-router'
import { Boton } from '@/compartido/ui/Boton'
import { ChipIcono } from '@/compartido/ui/ChipIcono'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { type ComponenteIcono, IconoAlerta, IconoCalendario, IconoDiagnostico, IconoExterno, IconoGraduacion, IconoLibro, IconoListo, IconoMedalla } from '@/compartido/ui/Iconos'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { AfichesConvocatoria } from '../componentes/AfichesConvocatoria'
import { TarjetaConvocatoria } from '../componentes/TarjetaConvocatoria'
import { type ConvocatoriaConEstado, convocatoriasVisibles, ESTADOS, fechaLarga, MODALIDADES, parrafos, sitio, soloFecha } from '../formato'
import type { PasoInscripcion } from '../tipos'
import { useAdmision } from '../useAdmision'

const ANTETITULO = 'text-sm font-bold uppercase tracking-widest text-acento'

/** Ícono de cada modalidad de ingreso según su nombre; una nueva lleva el birrete. */
const ICONOS_MODALIDAD: [RegExp, ComponenteIcono][] = [
  [/suficiencia|psa|prueba|examen/, IconoDiagnostico],
  [/preuniversitario|cup|curso/, IconoLibro],
  [/especial|destacad|deport/, IconoMedalla],
]

function iconoModalidad(nombre: string) {
  const limpio = nombre.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  return ICONOS_MODALIDAD.find(([patron]) => patron.test(limpio))?.[1] ?? IconoGraduacion
}

/** Placa sobre la foto del encabezado: el estado de la primera convocatoria de la página, que sale de sus fechas. */
function placaDe(primera: ConvocatoriaConEstado | undefined) {
  if (!primera?.estado) return undefined
  const { convocatoria, estado } = primera
  const desde = soloFecha(convocatoria.inscripcion_desde) || null
  const hasta = soloFecha(convocatoria.inscripcion_hasta) || null
  const modalidad = MODALIDADES[convocatoria.modalidad]
  const detalle =
    estado === 'proxima' && desde
      ? `${modalidad}: desde el ${fechaLarga(desde)}`
      : estado === 'abierta' && hasta
        ? `${modalidad}: hasta el ${fechaLarga(hasta)}`
        : (convocatoria.nombre ?? modalidad)
  return { rotulo: ESTADOS[estado], detalle }
}

function Paso({ paso, numero }: { paso: PasoInscripcion; numero: number }) {
  const destino = paso.enlace ? sitio(paso.enlace) : null

  return (
    <li className="flex gap-4 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave">
      {/* La lista ya es numerada para el lector de pantalla: el número grande es solo visual */}
      <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-marino font-bold text-white">
        {numero}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="break-words pt-1.5 text-lg text-titulo">{paso.titulo}</h3>
        {paso.descripcion && <p className="mt-1 break-words text-texto">{paso.descripcion}</p>}
        {paso.enlace && (
          <a
            href={paso.enlace}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex max-w-full items-center gap-2 rounded-tema border border-borde px-3 py-1.5 text-sm font-semibold text-titulo transition-colors hover:border-primario hover:text-acento"
          >
            <span className="truncate">{destino ? `Ir a ${destino}` : 'Abrir el enlace'}</span>
            <IconoExterno width={16} height={16} aria-hidden="true" className="shrink-0" />
            <span className="sr-only">: {paso.titulo} (se abre en otra pestaña)</span>
          </a>
        )}
      </div>
    </li>
  )
}

/** Sin convocatorias publicadas, el resto de la página (pasos, requisitos, modalidades) sigue sirviendo. */
function SinConvocatoria({ className = '' }: { className?: string }) {
  return (
    <section
      aria-labelledby="titulo-sin-convocatoria"
      className={`flex flex-col gap-4 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:flex-row sm:items-center sm:p-6 ${className}`}
    >
      <ChipIcono icono={IconoCalendario} />
      <div className="min-w-0">
        <h2 id="titulo-sin-convocatoria" className="text-xl text-titulo">
          Todavía no hay una convocatoria abierta
        </h2>
        <p className="mt-1 text-texto-suave">Revisa los pasos y requisitos; la próxima se publicará en esta página.</p>
      </div>
    </section>
  )
}

/**
 * Admisión (/admision): lo que necesita un bachiller para entrar a la Carrera. Las convocatorias publicadas (CUP y PSA),
 * cada una con su estado y sus afiches, los pasos para inscribirse, los requisitos y las modalidades de ingreso de la
 * UAGRM. Cada sección se oculta si no tiene datos: todo se edita cada semestre en Panel › Admisión.
 */
export function Admision() {
  const { data, isPending, isError, refetch } = useAdmision()
  const contenido = data?.contenido ?? null
  const convocatorias = data ? convocatoriasVisibles(data.convocatorias) : []

  const conPasos = !!data && data.pasos.length > 0
  const conRequisitos = !!data && (data.requisitos.length > 0 || !!contenido?.nota)
  const vacia = !!data && !contenido?.presentacion && data.convocatorias.length === 0 && !conPasos && !conRequisitos && data.modalidades.length === 0

  return (
    <div className="mx-auto max-w-6xl">
      <TituloPagina
        titulo="Admisión"
        subtitulo="Fechas, requisitos y pasos para ingresar a la Carrera de Administración de Empresas."
        placa={placaDe(convocatorias[0])}
      />

      {isPending && <EstadoCarga />}

      {isError && (
        <div className="mx-auto max-w-xl space-y-4 py-10 text-center">
          <MensajeError texto="No se pudo cargar la información de admisión." />
          <Boton variante="borde" onClick={() => refetch()}>
            Reintentar
          </Boton>
        </div>
      )}

      {vacia && (
        <div className="mx-auto max-w-2xl rounded-tema bg-superficie p-8 text-center sm:p-10">
          <ChipIcono icono={IconoCalendario} tamano="lg" className="mx-auto" />
          <h2 className="mt-4 text-2xl text-titulo">Todavía no hay una convocatoria publicada</h2>
          <p className="mt-2 text-texto-suave">
            Cuando la Carrera abra una nueva convocatoria de admisión, aquí encontrarás las fechas, los requisitos y los pasos para
            inscribirte.
          </p>
          <Link to="/contacto" className="mt-5 inline-flex font-semibold text-acento underline-offset-4 hover:underline">
            ¿Tienes dudas? Escríbenos
          </Link>
        </div>
      )}

      {contenido?.presentacion && (
        <div className="max-w-3xl space-y-4 text-lg leading-relaxed text-texto">
          {parrafos(contenido.presentacion).map((parrafo, i) => (
            // Texto fijo que no se reordena: la posición sirve como clave
            <p key={i}>{parrafo}</p>
          ))}
        </div>
      )}

      {/* Cada convocatoria con sus afiches debajo, en el orden de convocatoriasVisibles */}
      {convocatorias.length > 0 && (
        <div className={`space-y-12 md:space-y-16 ${contenido?.presentacion ? 'mt-10' : ''}`}>
          {convocatorias.map(({ convocatoria }) => (
            <div key={convocatoria.id}>
              <TarjetaConvocatoria convocatoria={convocatoria} />
              {convocatoria.afiches.length > 0 && <AfichesConvocatoria modalidad={convocatoria.modalidad} afiches={convocatoria.afiches} />}
            </div>
          ))}
        </div>
      )}

      {data && !vacia && convocatorias.length === 0 && <SinConvocatoria className={contenido?.presentacion ? 'mt-10' : ''} />}

      {data && (conPasos || conRequisitos) && (
        <div className={`mt-12 grid gap-12 md:mt-20 ${conPasos && conRequisitos ? 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-14' : ''}`}>
          {conPasos && (
            <section id="inscripcion" aria-labelledby="titulo-pasos" className="scroll-mt-24">
              <p className={ANTETITULO}>Paso a paso</p>
              <h2 id="titulo-pasos" className="mt-2 text-3xl text-titulo">
                Cómo inscribirte
              </h2>
              <ol className="mt-6 space-y-4">
                {data.pasos.map((paso, i) => (
                  <Paso key={paso.id} paso={paso} numero={i + 1} />
                ))}
              </ol>
            </section>
          )}

          {conRequisitos && (
            <section id="requisitos" aria-labelledby="titulo-requisitos" className="scroll-mt-24 self-start">
              <p className={ANTETITULO}>Documentación</p>
              <h2 id="titulo-requisitos" className="mt-2 text-3xl text-titulo">
                Requisitos
              </h2>
              {data.requisitos.length > 0 && (
                <ul className="mt-6 space-y-3">
                  {data.requisitos.map((requisito) => (
                    <li key={requisito.id} className="flex items-start gap-3 rounded-tema border border-borde-tarjeta bg-tarjeta p-4 sombra-suave">
                      <IconoListo width={20} height={20} aria-hidden="true" className="mt-0.5 shrink-0 text-acento" />
                      <span className="break-words text-texto">{requisito.nombre}</span>
                    </li>
                  ))}
                </ul>
              )}
              {contenido?.nota && (
                <div role="note" className="mt-5 flex gap-3 rounded-tema border-l-4 border-primario bg-superficie p-4">
                  <IconoAlerta width={20} height={20} aria-hidden="true" className="mt-0.5 shrink-0 text-acento" />
                  <p className="break-words text-texto">
                    <strong className="text-titulo">Importante: </strong>
                    {contenido.nota}
                  </p>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {data && data.modalidades.length > 0 && (
        <section id="modalidades" aria-labelledby="titulo-modalidades" className="mt-12 scroll-mt-24 md:mt-20">
          <p className={ANTETITULO}>Formas de ingreso</p>
          <h2 id="titulo-modalidades" className="mt-2 text-3xl text-titulo">
            Modalidades de ingreso
          </h2>
          {/* Tres columnas si la lista las llena; si no, dos, para no dejar una tarjeta sola en la última fila */}
          <ul className={`mt-6 grid gap-5 md:grid-cols-2 ${data.modalidades.length % 3 === 0 ? 'lg:grid-cols-3' : ''}`}>
            {data.modalidades.map((modalidad) => (
              <li key={modalidad.id} className="flex flex-col rounded-tema border border-borde-tarjeta bg-tarjeta p-6 sombra-suave">
                <ChipIcono icono={iconoModalidad(modalidad.nombre)} />
                <h3 className="mt-4 break-words text-xl text-titulo">{modalidad.nombre}</h3>
                <p className="mt-2 break-words text-texto-suave">{modalidad.descripcion}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
