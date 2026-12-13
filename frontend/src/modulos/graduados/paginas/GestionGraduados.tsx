import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { usePermiso } from '@/compartido/sesion/usePermiso'
import { Boton } from '@/compartido/ui/Boton'
import { CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoAgregar, IconoBuscar, IconoCerrar, IconoDocumento, IconoExterno } from '@/compartido/ui/Iconos'
import { Modal } from '@/compartido/ui/Modal'
import { opcionesDe } from '@/compartido/ui/opciones'
import { Pestanas } from '@/compartido/ui/Pestanas'
import { Selector } from '@/compartido/ui/Selector'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { CABECERA_TABLA } from '@/compartido/ui/tabla'
import { FilaGraduado } from '../componentes/FilaGraduado'
import { FormProgramaAlumni } from '../componentes/FormProgramaAlumni'
import { FormServiciosAlumni } from '../componentes/FormServiciosAlumni'
import { FormularioGraduadoPanel } from '../componentes/FormularioGraduadoPanel'
import { SeguimientoGraduados } from '../componentes/SeguimientoGraduados'
import { cumpleFiltro, FILTROS_CUENTA, type FiltroCuenta } from '../cuenta'
import { useExportarGraduados, useGraduados, useProgramaAlumni } from '../hooks/useGraduados'

const SECCIONES = [
  { id: 'graduados', titulo: 'Graduados' },
  { id: 'seguimiento', titulo: 'Seguimiento' },
  { id: 'programa', titulo: 'Programa ALUMNI' },
]

/** Programa ALUMNI CAE: presentación y servicios que muestra /alumni. */
function PanelPrograma({ editable }: { editable: boolean }) {
  const { data, isPending, isError, refetch } = useProgramaAlumni()

  if (isPending) return <EstadoCarga />
  if (isError) {
    return (
      <div className="space-y-3">
        <MensajeError texto="No se pudo cargar el Programa ALUMNI." />
        <Boton type="button" variante="borde" onClick={() => refetch()} className="text-sm">
          Reintentar
        </Boton>
      </div>
    )
  }

  return (
    <fieldset disabled={!editable} className="min-w-0 space-y-6">
      {!editable && (
        <p className="rounded-tema border border-borde-tarjeta bg-tarjeta p-4 text-sm text-texto-suave sombra-suave">
          Tu rol puede ver esta información, pero no modificarla.
        </p>
      )}
      <FormProgramaAlumni contenido={data.contenido} />
      <FormServiciosAlumni servicios={data.servicios} />
    </fieldset>
  )
}

const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

const FILTROS = opcionesDe(FILTROS_CUENTA)

export function GestionGraduados() {
  const { data: graduados, isPending, isError, refetch } = useGraduados()
  const exportar = useExportarGraduados()
  const puedeCrear = usePermiso('graduados.crear')
  const puedeEditar = usePermiso('graduados.editar')
  const puedeExportar = usePermiso('graduados.exportar')

  const [parametros, setParametros] = useSearchParams()
  const pedida = parametros.get('seccion')
  const activa = SECCIONES.some((sec) => sec.id === pedida) ? pedida! : SECCIONES[0].id

  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<FiltroCuenta>('')
  const [creando, setCreando] = useState(false)
  // Qué se acaba de hacer (y, si se creó una cuenta, con qué correo ingresa). Con «enfocar», el foco va al aviso
  const [aviso, setAviso] = useState<{ texto: string; enfocar: boolean } | null>(null)
  const refAviso = useRef<HTMLDivElement>(null)

  const avisar = (texto: string, opciones?: { enfocar?: boolean }) => setAviso({ texto, enfocar: Boolean(opciones?.enfocar) })

  // Aprobar, rechazar, eliminar o quitar la foto hacen desaparecer el botón que se pulsó (o mueven la fila): el foco
  // va al aviso, que dice qué pasó, en vez de perderse. Después de editar no: la ventana lo devuelve a «Editar»
  useEffect(() => {
    if (aviso?.enfocar) refAviso.current?.focus()
  }, [aviso])

  // Los mismos campos que usa el servidor al exportar (Graduados\Service::CAMPOS_BUSQUEDA): así
  // «Exportar lo buscado» lleva exactamente los graduados que coinciden con la búsqueda
  const coinciden = useMemo(() => {
    const buscado = normalizar(busqueda.trim())
    return (graduados ?? []).filter((g) => {
      if (!buscado) return true
      return (
        normalizar(g.nombre_completo).includes(buscado) ||
        normalizar(g.ci).includes(buscado) ||
        normalizar(g.modalidad).includes(buscado) ||
        (g.titulo_tema && normalizar(g.titulo_tema).includes(buscado))
      )
    })
  }, [graduados, busqueda])

  // Con el filtro de cuenta; las solicitudes por aprobar van primero (el resto sigue por nombre, como llega)
  const visibles = useMemo(
    () => coinciden.filter((g) => cumpleFiltro(g, filtro)).sort((a, b) => Number(!!b.cuenta_pendiente) - Number(!!a.cuenta_pendiente)),
    [coinciden, filtro],
  )

  const pendientes = graduados?.filter((g) => g.cuenta_pendiente).length ?? 0
  const soloSolicitudes = filtro === 'por_aprobar'
  // El CSV no aplica el filtro de cuenta (trae la columna Cuenta para filtrarla en Excel): lo dice el botón
  const etiquetaExportar = busqueda.trim()
    ? `Exportar lo buscado (CSV${filtro ? ', todas las cuentas' : ''})`
    : `Exportar CSV${filtro ? ' (todas las cuentas)' : ''}`

  const abrirCrear = () => {
    setAviso(null)
    setCreando(true)
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <TituloPagina
          titulo="Gestión de Graduados"
          subtitulo="Registro de graduados, seguimiento a titulados y Programa ALUMNI CAE."
        />
        <div className="mb-6 flex flex-wrap items-center gap-3">
          {activa === 'programa' && (
            <Link
              to="/alumni"
              target="_blank"
              className="inline-flex items-center gap-2 rounded-tema border border-borde px-4 py-2 text-sm font-semibold text-titulo transition-colors hover:border-titulo"
            >
              Ver la página <IconoExterno width={16} height={16} />
            </Link>
          )}
          {activa === 'graduados' && puedeExportar && (
            <Boton
              type="button"
              variante="borde"
              disabled={exportar.isPending || coinciden.length === 0}
              onClick={() => exportar.mutate(busqueda)}
              title={
                (busqueda.trim() ? 'Exporta los graduados que coinciden con la búsqueda.' : 'Exporta todos los graduados.') +
                (filtro ? ' El filtro de cuenta no se aplica: el CSV trae la columna Cuenta para filtrarla en Excel.' : '')
              }
              className="inline-flex items-center gap-2 text-sm"
            >
              <IconoDocumento width={18} height={18} aria-hidden="true" />
              {exportar.isPending ? 'Preparando...' : etiquetaExportar}
            </Boton>
          )}
          {activa === 'graduados' && puedeCrear && (
            <Boton type="button" onClick={abrirCrear} aria-haspopup="dialog" className="inline-flex items-center gap-2">
              <IconoAgregar width={18} height={18} /> Registrar graduado
            </Boton>
          )}
        </div>
      </div>

      {activa === 'graduados' && exportar.isError && (
        <div className="mb-4">
          <MensajeError texto="No se pudo exportar la lista de graduados. Intenta nuevamente." />
        </div>
      )}

      {creando && (
        <Modal
          titulo="Registrar graduado"
          descripcion="Completa los datos del graduado. La foto y la cuenta para ingresar al portal son opcionales."
          alCerrar={() => setCreando(false)}
        >
          <FormularioGraduadoPanel
            alCancelar={() => setCreando(false)}
            alGuardar={(texto) => {
              setCreando(false)
              avisar(texto)
            }}
          />
        </Modal>
      )}

      <Pestanas
        etiqueta="Secciones de Graduados"
        opciones={SECCIONES}
        activa={activa}
        alCambiar={(id) => setParametros({ seccion: id }, { replace: true })}
      />

      {/* La lista y los formularios del programa siguen montados al cambiar de pestaña: no se pierde lo escrito */}
      <div role="tabpanel" id="panel-seguimiento" aria-labelledby="pestana-seguimiento" hidden={activa !== 'seguimiento'} className="pt-6">
        {activa === 'seguimiento' && <SeguimientoGraduados />}
      </div>

      <div role="tabpanel" id="panel-programa" aria-labelledby="pestana-programa" hidden={activa !== 'programa'} className="pt-6">
        <PanelPrograma editable={puedeEditar} />
      </div>

      <div role="tabpanel" id="panel-graduados" aria-labelledby="pestana-graduados" hidden={activa !== 'graduados'} className="pt-6">
        {/* Siempre presente, para que el lector de pantalla anuncie el aviso cuando aparece. Fijo al pie de la ventana:
            se ve aunque se haya editado una fila de más abajo en la lista */}
        <div role="status" className="pointer-events-none fixed bottom-4 left-4 right-4 z-40 sm:bottom-6 sm:left-auto sm:right-6 sm:w-full sm:max-w-md">
          {aviso && (
            <div
              ref={refAviso}
              tabIndex={-1}
              className="pointer-events-auto flex items-start justify-between gap-3 rounded-tema bg-chip px-4 py-3 text-sm font-semibold text-sobre-chip sombra-elevada focus:outline-2 focus:outline-offset-2 focus:outline-primario"
            >
              <p>{aviso.texto}</p>
              <button
                type="button"
                onClick={() => setAviso(null)}
                aria-label="Cerrar el aviso"
                className="-my-1 -mr-2 grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-sobre-chip/10"
              >
                <IconoCerrar width={16} height={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Buscar graduados</span>
            <IconoBuscar className="pointer-events-none absolute left-3 top-1/2 mt-0.5 -translate-y-1/2 text-texto-suave" width={18} height={18} />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, CI, modalidad o tema"
              className={`${CLASE_ENTRADA} pl-10`}
            />
          </label>
          <Selector
            aria-label="Filtrar por cuenta para ingresar"
            className="sm:w-52"
            valor={filtro}
            alCambiar={(valor) => setFiltro(valor as FiltroCuenta)}
            opciones={FILTROS}
          />
        </div>

        {isPending && <EstadoCarga />}

        {isError && (
          <div className="space-y-3">
            <MensajeError texto="No se pudo cargar la lista de graduados. Intenta nuevamente." />
            <Boton type="button" variante="borde" onClick={() => refetch()} className="text-sm">
              Reintentar
            </Boton>
          </div>
        )}

        {pendientes > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-tema border border-primario/30 bg-primario/10 p-4 text-sm text-texto">
            <p>
              <strong className="text-acento">
                {pendientes === 1 ? '1 graduado solicitó su cuenta' : `${pendientes} graduados solicitaron su cuenta`}
              </strong>{' '}
              desde el portal. Revisa sus datos y aprueba la cuenta para que puedan ingresar, o rechaza la solicitud si no es
              graduado de la Carrera.
            </p>
            {/* Sigue en su lugar al pulsarlo (el foco no se pierde) y sirve para volver a ver a todos */}
            <Boton type="button" variante="borde" onClick={() => setFiltro(soloSolicitudes ? '' : 'por_aprobar')} className="bg-tarjeta text-sm">
              {soloSolicitudes ? 'Ver todos los graduados' : 'Ver solo las solicitudes'}
            </Boton>
          </div>
        )}

        {graduados && (
          <>
            <p className="mb-3 text-sm text-texto-suave" aria-live="polite">
              {visibles.length === graduados.length
                ? `${graduados.length} ${graduados.length === 1 ? 'graduado' : 'graduados'}`
                : `${visibles.length} de ${graduados.length} graduados`}
            </p>

            <div className="overflow-hidden rounded-tema border border-borde-tarjeta bg-tarjeta sombra-suave">
              {visibles.length === 0 ? (
                <div className="p-8 text-center text-texto-suave">
                  {graduados.length === 0 ? 'No hay graduados registrados todavía.' : 'Ningún graduado coincide con la búsqueda o el filtro.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="tabla-adaptable w-full text-left text-sm">
                    <thead className={CABECERA_TABLA}>
                      <tr>
                        <th scope="col" className="px-5 py-3">Nombre completo</th>
                        <th scope="col" className="px-5 py-3">CI</th>
                        <th scope="col" className="px-5 py-3">Gestión</th>
                        <th scope="col" className="px-5 py-3">Modalidad</th>
                        <th scope="col" className="px-5 py-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-borde-tarjeta">
                      {visibles.map((g) => (
                        <FilaGraduado key={g.id} graduado={g} avisar={avisar} />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
