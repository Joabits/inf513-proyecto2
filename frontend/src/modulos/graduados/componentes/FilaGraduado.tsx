import { useState } from 'react'
import { mensajeDeError } from '@/compartido/api/errores'
import { usePermiso } from '@/compartido/sesion/usePermiso'
import { BotonConfirmar } from '@/compartido/ui/BotonConfirmar'
import { IconoActivar, IconoDesactivar, IconoEditar, IconoEliminar, IconoImagen } from '@/compartido/ui/Iconos'
import { Modal } from '@/compartido/ui/Modal'
import { estadoCuentaDe, textoCuenta, tieneCuentaDeGraduado } from '../cuenta'
import { useAprobarCuentaGraduado, useEliminarGraduado, useQuitarFotoGraduado, useRechazarSolicitudGraduado } from '../hooks/useGraduados'
import { nombreDe, SITUACIONES } from '../seguimiento'
import type { Graduado } from '../tipos'
import { FormularioGraduadoPanel } from './FormularioGraduadoPanel'
import { FotoGraduado } from './FotoGraduado'

/** Cómo va el seguimiento de un graduado, para saber a quién recordarle. Sin cuenta de graduado no puede responderlo. */
function estadoSeguimiento(g: Graduado): { texto: string; detalle?: string } {
  const s = g.seguimiento
  if (!tieneCuentaDeGraduado(g)) return { texto: 'No puede responder: sin cuenta' }
  if (!s?.actualizado) return { texto: 'Sin responder' }
  if (!s.participa) return { texto: s.pendiente ? 'No participa · hace más de un año' : 'No participa' }
  return { texto: s.pendiente ? 'Desactualizado' : 'Al día', detalle: nombreDe(SITUACIONES, s.situacion_laboral) }
}

/** Qué dice la página después de aprobar: con la cuenta, con qué correo ingresa. */
function avisoAprobada(nombre: string, guardado: Graduado) {
  if (guardado.cuenta?.de_graduado) return `Se aprobó la cuenta de ${nombre}: ya puede ingresar con ${guardado.cuenta.correo}.`
  if (!guardado.cuenta) return `Se aprobaron los datos de ${nombre}. Ya no tiene cuenta para ingresar: se puede crear desde Editar.`
  return `Se aprobaron los datos de ${nombre}.`
}

const ETIQUETA = 'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold'

type Accion = 'aprobar' | 'rechazar' | 'eliminar' | 'quitarFoto'

interface Props {
  graduado: Graduado
  /** Muestra el aviso de la página. Con «enfocar», el foco va al aviso: el botón que se pulsó ya no está */
  avisar: (texto: string, opciones?: { enfocar?: boolean }) => void
}

/**
 * Un graduado de la lista del panel, con sus acciones. Cada fila tiene sus propias acciones: si una falla, el error se
 * ve en esa fila (el de la última que se intentó), y mientras una trabaja las demás de la fila esperan. Cada acción
 * dice en el aviso de la página qué hizo. Los botones dicen de quién son al lector de pantalla. Editar se abre en una
 * ventana.
 */
export function FilaGraduado({ graduado: g, avisar }: Props) {
  const [editando, setEditando] = useState(false)
  const [ultima, setUltima] = useState<Accion | null>(null)
  const aprobar = useAprobarCuentaGraduado()
  const rechazar = useRechazarSolicitudGraduado()
  const eliminar = useEliminarGraduado()
  const quitarFoto = useQuitarFotoGraduado()
  const puedeEditar = usePermiso('graduados.editar')
  const puedeEliminar = usePermiso('graduados.eliminar')

  const nombre = g.nombre_completo
  const estado = estadoCuentaDe(g)
  const pendiente = estado === 'por_aprobar'
  // Solo una cuenta de graduado se borra con el registro; una del personal enlazada se conserva (Service::eliminar)
  const cuentaGraduado = g.cuenta?.de_graduado ? g.cuenta : null
  const cuenta = textoCuenta(g)
  const seguimiento = estadoSeguimiento(g)
  const ocupada = aprobar.isPending || rechazar.isPending || eliminar.isPending || quitarFoto.isPending
  const errores: Record<Accion, Error | null> = {
    aprobar: aprobar.error,
    rechazar: rechazar.error,
    eliminar: eliminar.error,
    quitarFoto: quitarFoto.error,
  }
  const error = ultima ? errores[ultima] : null

  const alAprobar = () => {
    setUltima('aprobar')
    aprobar.mutate(g.id, { onSuccess: (guardado) => avisar(avisoAprobada(nombre, guardado), { enfocar: true }) })
  }

  const alRechazar = () => {
    setUltima('rechazar')
    const borrado = cuentaGraduado ? 'se borraron su registro y su cuenta' : 'se borró su registro'
    rechazar.mutate(g.id, { onSuccess: () => avisar(`Se rechazó la solicitud de ${nombre}: ${borrado}.`, { enfocar: true }) })
  }

  const alEliminar = () => {
    setUltima('eliminar')
    const yCuenta = cuentaGraduado ? ` y su cuenta para ingresar (${cuentaGraduado.correo})` : ''
    eliminar.mutate(g.id, { onSuccess: () => avisar(`Se eliminó a ${nombre}${yCuenta}.`, { enfocar: true }) })
  }

  const alQuitarFoto = () => {
    setUltima('quitarFoto')
    quitarFoto.mutate(g.id, { onSuccess: () => avisar(`Se quitó la foto de ${nombre} del directorio.`, { enfocar: true }) })
  }

  return (
    <tr className="transition-colors hover:bg-superficie/60">
      <td className="px-5 py-4 font-semibold text-titulo">
        <div className="flex items-center gap-2.5">
          <FotoGraduado nombre={nombre} foto={g.foto} tamano="sm" decorativa />
          <span>{nombre}</span>
        </div>

        {/* El estado de la cuenta, siempre como texto */}
        <div className="mt-1 text-xs font-normal">
          {estado === 'por_aprobar' || estado === 'desactivada' ? (
            <span className={`${ETIQUETA} ${pendiente ? 'bg-primario/10 text-acento' : 'border border-primario text-acento'}`}>{cuenta.texto}</span>
          ) : (
            <span className={estado === 'activa' ? 'text-texto [overflow-wrap:anywhere]' : 'text-texto-suave'}>{cuenta.texto}</span>
          )}
          {cuenta.correo && <div className="mt-0.5 text-texto-suave [overflow-wrap:anywhere]">{cuenta.correo}</div>}
        </div>

        {g.titulo_tema && <div className="mt-0.5 line-clamp-1 text-xs font-normal text-texto-suave">{g.titulo_tema}</div>}

        {!pendiente && (
          <div className="mt-1 text-xs font-normal text-texto">
            <span className="font-semibold text-titulo">Seguimiento:</span> {seguimiento.texto}
            {seguimiento.detalle && <span className="text-texto-suave"> · {seguimiento.detalle}</span>}
          </div>
        )}
      </td>
      <td data-titulo="CI" className="whitespace-nowrap px-5 py-4 text-texto">
        {g.ci}
      </td>
      <td data-titulo="Gestión" className="whitespace-nowrap px-5 py-4 text-texto">
        {g.gestion_ingreso} — {g.gestion_egreso}
      </td>
      <td data-titulo="Modalidad" className="px-5 py-4 text-texto">
        <span className="inline-flex rounded-full border border-borde px-2.5 py-0.5 text-xs font-semibold text-titulo">{g.modalidad}</span>
      </td>
      {/* Sin nowrap en la celda: la pregunta de una confirmación (con el nombre y el correo) se parte en renglones dentro
          de un ancho fijo, en vez de ensanchar la tabla y quedar recortada a la derecha */}
      <td className="px-5 py-4 text-right">
        <div className="flex flex-wrap items-center justify-end gap-2 lg:ml-auto lg:max-w-sm">
          {pendiente && puedeEditar && (
            <button
              type="button"
              onClick={alAprobar}
              disabled={ocupada}
              aria-label={aprobar.isPending ? undefined : `Aprobar la cuenta de ${nombre}`}
              title="Aprobar la cuenta: el graduado podrá ingresar"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-tema bg-primario px-2.5 py-1.5 text-xs font-semibold text-sobre-primario hover:bg-marino disabled:opacity-60"
            >
              <IconoActivar width={15} height={15} /> {aprobar.isPending ? 'Aprobando...' : 'Aprobar'}
            </button>
          )}
          {pendiente && puedeEliminar && (
            <BotonConfirmar
              pregunta={`¿Rechazar la solicitud de ${nombre}? ${cuentaGraduado ? 'Se borran su registro y su cuenta.' : 'Se borra su registro.'}`}
              confirmar="Rechazar"
              textoOcupado="Rechazando..."
              ocupado={rechazar.isPending}
              deshabilitado={ocupada}
              etiqueta={`Rechazar la solicitud de ${nombre}`}
              alConfirmar={alRechazar}
            >
              <IconoDesactivar width={15} height={15} /> Rechazar
            </BotonConfirmar>
          )}
          {!pendiente && puedeEditar && (
            <button
              type="button"
              onClick={() => setEditando(true)}
              disabled={ocupada}
              aria-haspopup="dialog"
              aria-label={`Editar a ${nombre}`}
              title="Editar graduado"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-tema px-2.5 py-1.5 text-xs font-semibold text-titulo hover:bg-superficie disabled:opacity-60"
            >
              <IconoEditar width={15} height={15} /> Editar
            </button>
          )}
          {g.foto && puedeEditar && (
            <BotonConfirmar
              pregunta={`¿Quitar la foto de ${nombre} del directorio?`}
              confirmar="Quitar"
              textoOcupado="Quitando..."
              ocupado={quitarFoto.isPending}
              deshabilitado={ocupada}
              etiqueta={`Quitar la foto de ${nombre}`}
              alConfirmar={alQuitarFoto}
            >
              <IconoImagen width={15} height={15} /> Quitar foto
            </BotonConfirmar>
          )}
          {!pendiente && puedeEliminar && (
            <BotonConfirmar
              pregunta={
                cuentaGraduado
                  ? `¿Eliminar a ${nombre}? También se elimina su cuenta para ingresar (${cuentaGraduado.correo}).`
                  : `¿Eliminar a ${nombre}?`
              }
              confirmar="Eliminar"
              ocupado={eliminar.isPending}
              deshabilitado={ocupada}
              etiqueta={`Eliminar a ${nombre}`}
              alConfirmar={alEliminar}
            >
              <IconoEliminar width={15} height={15} /> Eliminar
            </BotonConfirmar>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-2 text-left text-sm font-semibold text-acento lg:ml-auto lg:max-w-sm lg:text-right">
            {mensajeDeError(error)}
          </p>
        )}

        {editando && (
          <Modal titulo="Editar graduado" descripcion={nombre} alCerrar={() => setEditando(false)}>
            <FormularioGraduadoPanel
              graduado={g}
              alCancelar={() => setEditando(false)}
              alGuardar={(aviso) => {
                setEditando(false)
                avisar(aviso)
              }}
            />
          </Modal>
        )}
      </td>
    </tr>
  )
}
