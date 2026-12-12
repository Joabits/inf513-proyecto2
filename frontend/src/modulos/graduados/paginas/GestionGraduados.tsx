import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { usePermiso } from '@/compartido/sesion/usePermiso'
import { Boton } from '@/compartido/ui/Boton'
import { BotonConfirmar } from '@/compartido/ui/BotonConfirmar'
import { CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoActivar, IconoAgregar, IconoBuscar, IconoDesactivar, IconoDocumento, IconoEditar, IconoEliminar, IconoExterno, IconoImagen } from '@/compartido/ui/Iconos'
import { Pestanas } from '@/compartido/ui/Pestanas'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { CABECERA_TABLA } from '@/compartido/ui/tabla'
import { exportarGraduados } from '../api/graduados'
import { ClaveGraduado } from '../componentes/ClaveGraduado'
import { FormProgramaAlumni } from '../componentes/FormProgramaAlumni'
import { FormServiciosAlumni } from '../componentes/FormServiciosAlumni'
import { FotoGraduado } from '../componentes/FotoGraduado'
import { FormularioGraduado } from '../componentes/FormularioGraduado'
import { SeguimientoGraduados } from '../componentes/SeguimientoGraduados'
import { SubirFotoGraduado } from '../componentes/SubirFotoGraduado'
import {
  useAprobarCuentaGraduado,
  useEliminarGraduado,
  useGraduados,
  useProgramaAlumni,
  useQuitarFotoGraduado,
  useRechazarSolicitudGraduado,
} from '../hooks/useGraduados'
import { nombreDe, SITUACIONES } from '../seguimiento'
import type { Graduado } from '../tipos'

const SECCIONES = [
  { id: 'graduados', titulo: 'Graduados' },
  { id: 'seguimiento', titulo: 'Seguimiento' },
  { id: 'programa', titulo: 'Programa ALUMNI' },
]

/** Cómo va el seguimiento de un graduado, para saber a quién recordarle. Sin cuenta no puede responderlo. */
function estadoSeguimiento(g: Graduado): { texto: string; detalle?: string } {
  const s = g.seguimiento
  if (!g.cuenta) return { texto: 'Sin cuenta' }
  if (!s?.actualizado) return { texto: 'Sin responder' }
  if (!s.participa) return { texto: s.pendiente ? 'No participa · hace más de un año' : 'No participa' }
  return { texto: s.pendiente ? 'Desactualizado' : 'Al día', detalle: nombreDe(SITUACIONES, s.situacion_laboral) }
}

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
          Su rol puede ver esta información, pero no modificarla.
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

export function GestionGraduados() {
  const { data: graduados, isPending, isError, refetch } = useGraduados()
  const eliminar = useEliminarGraduado()
  const aprobar = useAprobarCuentaGraduado()
  const rechazar = useRechazarSolicitudGraduado()
  const quitarFoto = useQuitarFotoGraduado()
  const puedeCrear = usePermiso('graduados.crear')
  const puedeEditar = usePermiso('graduados.editar')
  const puedeEliminar = usePermiso('graduados.eliminar')
  const puedeExportar = usePermiso('graduados.exportar')

  const [parametros, setParametros] = useSearchParams()
  const pedida = parametros.get('seccion')
  const activa = SECCIONES.some((sec) => sec.id === pedida) ? pedida! : SECCIONES[0].id

  const [busqueda, setBusqueda] = useState('')
  const [modalAbierto, setModalAbierto] = useState(false)
  const [graduadoSeleccionado, setGraduadoSeleccionado] = useState<Graduado | null>(null)

  // Los mismos campos que usa el servidor al exportar (Graduados\Service::CAMPOS_BUSQUEDA): así
  // «Exportar lo buscado» lleva exactamente las filas que se ven
  const graduadosFiltrados = useMemo(() => {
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

  const abrirCrear = () => {
    setGraduadoSeleccionado(null)
    setModalAbierto(true)
  }

  const abrirEditar = (graduado: Graduado) => {
    setGraduadoSeleccionado(graduado)
    setModalAbierto(true)
  }

  const cerrarModal = () => {
    setGraduadoSeleccionado(null)
    setModalAbierto(false)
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
            <a
              href={exportarGraduados(busqueda)}
              download
              title={busqueda.trim() ? 'Exporta solo los graduados que coinciden con la búsqueda' : 'Exporta todos los graduados'}
              className="inline-flex items-center gap-2 rounded-tema border border-borde-tarjeta bg-superficie px-4 py-2 text-sm font-semibold text-titulo hover:bg-superficie/80 transition-colors"
            >
              <IconoDocumento width={18} height={18} aria-hidden="true" />
              {busqueda.trim() ? 'Exportar lo buscado (CSV)' : 'Exportar a Excel/CSV'}
            </a>
          )}
          {activa === 'graduados' && puedeCrear && (
            <Boton type="button" onClick={abrirCrear} className="inline-flex items-center gap-2">
              <IconoAgregar width={18} height={18} /> Registrar graduado
            </Boton>
          )}
        </div>
      </div>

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
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <div className="relative min-w-[280px] flex-1">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-texto-suave">
              <IconoBuscar width={18} height={18} />
            </span>
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, CI, modalidad o tema..."
              className={`${CLASE_ENTRADA} !mt-0 pl-10`}
            />
          </div>
        </div>

        {isPending && <EstadoCarga />}

        {isError && (
          <div className="space-y-3">
            <MensajeError texto="No se pudo cargar la lista de graduados. Intente nuevamente." />
            <Boton type="button" variante="borde" onClick={() => refetch()} className="text-sm">
              Reintentar
            </Boton>
          </div>
        )}

        {graduados && graduados.some((g) => g.cuenta_pendiente) && (
          <div role="status" className="mb-4 rounded-tema border border-primario/30 bg-primario/10 p-4 text-sm text-texto">
            <strong className="text-acento">
              {graduados.filter((g) => g.cuenta_pendiente).length === 1
                ? '1 graduado solicitó su cuenta'
                : `${graduados.filter((g) => g.cuenta_pendiente).length} graduados solicitaron su cuenta`}
            </strong>{' '}
            desde el portal. Revise sus datos y apruebe la cuenta para que puedan ingresar, o rechace la solicitud si no es
            graduado de la Carrera.
          </div>
        )}

        {graduados && (
          <div className="overflow-hidden rounded-tema border border-borde-tarjeta bg-tarjeta sombra-suave">
            {graduadosFiltrados.length === 0 ? (
              <div className="p-8 text-center text-texto-suave">
                {busqueda ? 'No se encontraron graduados que coincidan con la búsqueda.' : 'No hay graduados registrados todavía.'}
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
                    {graduadosFiltrados.map((g) => (
                      <tr key={g.id} className="transition-colors hover:bg-superficie/60">
                        <td className="px-5 py-4 font-semibold text-titulo">
                          <div className="flex items-center gap-2.5">
                            <FotoGraduado nombre={g.nombre_completo} foto={g.foto} tamano="sm" />
                            <span>{g.nombre_completo}</span>
                          </div>
                          {g.cuenta_pendiente && (
                            <>
                              <div className="mt-1 inline-flex whitespace-nowrap rounded-full bg-primario/10 px-2.5 py-0.5 text-xs font-semibold text-acento">
                                Cuenta por aprobar
                              </div>
                              <div className="mt-0.5 text-xs font-normal text-texto-suave [overflow-wrap:anywhere]">{g.cuenta?.correo}</div>
                            </>
                          )}
                          {g.titulo_tema && (
                            <div className="mt-0.5 text-xs font-normal text-texto-suave line-clamp-1">
                              {g.titulo_tema}
                            </div>
                          )}
                          {!g.cuenta_pendiente && (
                            <div className="mt-1 text-xs font-normal text-texto">
                              <span className="font-semibold text-titulo">Seguimiento:</span> {estadoSeguimiento(g).texto}
                              {estadoSeguimiento(g).detalle && <span className="text-texto-suave"> · {estadoSeguimiento(g).detalle}</span>}
                            </div>
                          )}
                        </td>
                        <td data-titulo="CI" className="whitespace-nowrap px-5 py-4 text-texto">{g.ci}</td>
                        <td data-titulo="Gestión" className="whitespace-nowrap px-5 py-4 text-texto">
                          {g.gestion_ingreso} — {g.gestion_egreso}
                        </td>
                        <td data-titulo="Modalidad" className="px-5 py-4 text-texto">
                          <span className="inline-flex rounded-full border border-borde px-2.5 py-0.5 text-xs font-semibold text-titulo">
                            {g.modalidad}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {g.cuenta_pendiente && puedeEditar && (
                              <button
                                type="button"
                                onClick={() => aprobar.mutate(g.id)}
                                disabled={aprobar.isPending}
                                title="Aprobar la cuenta: el graduado podrá ingresar"
                                className="inline-flex items-center gap-1.5 rounded-tema bg-primario px-2.5 py-1.5 text-xs font-semibold text-sobre-primario hover:bg-marino disabled:opacity-60"
                              >
                                <IconoActivar width={15} height={15} /> Aprobar
                              </button>
                            )}
                            {g.cuenta_pendiente && puedeEliminar && (
                              <BotonConfirmar
                                pregunta="¿Rechazar la solicitud? Se borran el registro y la cuenta."
                                confirmar="Rechazar"
                                ocupado={rechazar.isPending}
                                alConfirmar={() => rechazar.mutate(g.id)}
                              >
                                <IconoDesactivar width={15} height={15} /> Rechazar
                              </BotonConfirmar>
                            )}
                            {!g.cuenta_pendiente && puedeEditar && (
                              <button
                                type="button"
                                onClick={() => abrirEditar(g)}
                                title="Editar graduado"
                                className="inline-flex items-center gap-1.5 rounded-tema px-2.5 py-1.5 text-xs font-semibold text-titulo hover:bg-superficie"
                              >
                                <IconoEditar width={15} height={15} /> Editar
                              </button>
                            )}
                            {g.foto && puedeEditar && (
                              <BotonConfirmar
                                pregunta="¿Quitar su foto del directorio?"
                                confirmar="Quitar"
                                ocupado={quitarFoto.isPending}
                                alConfirmar={() => quitarFoto.mutate(g.id)}
                              >
                                <IconoImagen width={15} height={15} /> Quitar foto
                              </BotonConfirmar>
                            )}
                            {!g.cuenta_pendiente && puedeEliminar && (
                              <BotonConfirmar
                                pregunta="¿Eliminar graduado?"
                                confirmar="Eliminar"
                                ocupado={eliminar.isPending}
                                alConfirmar={() => eliminar.mutate(g.id)}
                              >
                                <IconoEliminar width={15} height={15} /> Eliminar
                              </BotonConfirmar>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>

      {/* Modal para crear o editar graduado */}
      {modalAbierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          {/* Fondo oscuro translúcido */}
          <div
            className="fixed inset-0 bg-negro/60 backdrop-blur-xs transition-opacity"
            onClick={cerrarModal}
            aria-hidden="true"
          />

          {/* Contenido del modal */}
          <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-tema border border-borde-tarjeta bg-tarjeta p-6 sombra-suave">
            <h2 id="modal-titulo" className="mb-1 text-xl font-bold text-titulo">
              {graduadoSeleccionado ? 'Editar graduado' : 'Registrar nuevo graduado'}
            </h2>
            <p className="mb-6 text-sm text-texto-suave">
              {graduadoSeleccionado
                ? 'Actualice su foto, su información académica y de contacto y, si tiene cuenta, su contraseña.'
                : 'Complete los campos para registrar un nuevo graduado en el sistema.'}
            </p>

            {graduadoSeleccionado && <SubirFotoGraduado graduado={graduadoSeleccionado} deLaCarrera />}
            <FormularioGraduado graduado={graduadoSeleccionado} alTerminar={cerrarModal} />
            {graduadoSeleccionado && !graduadoSeleccionado.cuenta_pendiente && <ClaveGraduado graduado={graduadoSeleccionado} />}
          </div>
        </div>
      )}
    </div>
  )
}
