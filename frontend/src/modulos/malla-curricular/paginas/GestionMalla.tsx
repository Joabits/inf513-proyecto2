import { useState } from 'react'
import { Link } from 'react-router'
import { mensajeDeError } from '@/compartido/api/errores'
import { usePermiso } from '@/compartido/sesion/usePermiso'
import { Boton } from '@/compartido/ui/Boton'
import { BotonConfirmar } from '@/compartido/ui/BotonConfirmar'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoAgregar, IconoEditar, IconoEliminar, IconoExterno } from '@/compartido/ui/Iconos'
import { Modal } from '@/compartido/ui/Modal'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { cambiarEstadoPlan, eliminarPlan } from '../api'
import { EstadoPlan } from '../componentes/EstadoPlan'
import { NuevoPlan } from '../componentes/NuevoPlan'
import type { EstadoPlan as Estado, PlanResumen } from '../tipos'
import { useCambiarPlanes, usePlanes } from '../useMalla'

const ACCIONES: Record<Estado, { estado: Estado; texto: string }[]> = {
  borrador: [
    { estado: 'vigente', texto: 'Publicar como vigente' },
    { estado: 'anterior', texto: 'Publicar como plan anterior' },
  ],
  anterior: [
    { estado: 'vigente', texto: 'Hacer vigente' },
    { estado: 'borrador', texto: 'Ocultar' },
  ],
  vigente: [],
}

const AYUDA: Record<Estado, string> = {
  vigente: 'Es el que la página muestra primero y el que usa la información académica.',
  anterior: 'Sigue publicado: el visitante puede elegirlo arriba de la malla.',
  borrador: 'Solo se ve en el panel.',
}

function FilaPlan({ plan, editable }: { plan: PlanResumen; editable: boolean }) {
  const cambiar = useCambiarPlanes((estado: Estado) => cambiarEstadoPlan(plan.id, estado))
  const eliminar = useCambiarPlanes(() => eliminarPlan(plan.id))
  const error = cambiar.error ?? eliminar.error

  return (
    <li className="rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl text-titulo">Plan {plan.codigo}</h2>
            <EstadoPlan estado={plan.estado} />
          </div>
          {plan.descripcion && <p className="mt-1 text-texto">{plan.descripcion}</p>}
          <p className="mt-1 text-sm text-texto-suave">
            {plan.total_materias} materias · {plan.semestres} semestres. {AYUDA[plan.estado]}
          </p>
        </div>
        <Link
          to={`/gestion/malla-curricular/${plan.id}`}
          className="inline-flex items-center gap-2 rounded-tema bg-primario px-4 py-2 text-sm font-semibold text-sobre-primario transition-colors hover:bg-marino"
        >
          <IconoEditar width={16} height={16} aria-hidden="true" />
          {editable ? 'Editar malla' : 'Ver malla'}
        </Link>
      </div>

      {editable && plan.estado !== 'vigente' && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-borde pt-4">
          {ACCIONES[plan.estado].map(({ estado, texto }) => (
            <Boton key={estado} type="button" variante="borde" disabled={cambiar.isPending} onClick={() => cambiar.mutate(estado)} className="text-sm">
              {texto}
            </Boton>
          ))}
          <BotonConfirmar
            pregunta={`¿Eliminar el plan ${plan.codigo} y su malla?`}
            confirmar="Sí, eliminar"
            ocupado={eliminar.isPending}
            alConfirmar={() => eliminar.mutate(undefined)}
          >
            <IconoEliminar width={16} height={16} /> Eliminar
          </BotonConfirmar>
        </div>
      )}
      {error && <p className="mt-3 text-sm font-semibold text-acento">{mensajeDeError(error)}</p>}
    </li>
  )
}

/** Panel › Malla curricular: los planes de estudio (vigente, anteriores publicados y borradores). */
export function GestionMalla() {
  const { data: planes, isPending, isError, refetch } = usePlanes()
  const editable = usePermiso('informacion_academica.editar')
  const [creando, setCreando] = useState(false)

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <TituloPagina
          titulo="Malla curricular"
          subtitulo="Planes de estudio de la Carrera: el vigente, los anteriores que siguen publicados y los que se preparan en borrador."
        />
        <div className="mb-6 flex flex-wrap gap-2">
          <Link
            to="/malla-curricular"
            target="_blank"
            className="inline-flex items-center gap-2 rounded-tema border border-borde px-4 py-2 text-sm font-semibold text-titulo transition-colors hover:border-titulo"
          >
            Ver la página <IconoExterno width={16} height={16} />
          </Link>
          {editable && planes && (
            <Boton type="button" aria-haspopup="dialog" onClick={() => setCreando(true)} className="flex items-center gap-2 text-sm">
              <IconoAgregar width={16} height={16} /> Nuevo plan
            </Boton>
          )}
        </div>
      </div>

      {isPending && <EstadoCarga />}

      {isError && (
        <div className="space-y-4 text-center">
          <MensajeError />
          <Boton variante="borde" onClick={() => refetch()}>
            Reintentar
          </Boton>
        </div>
      )}

      {planes && (
        <>
          {creando && (
            <Modal
              titulo="Nuevo plan de estudios"
              descripcion="Se crea como borrador: no se ve en la página hasta que lo publiques."
              ancho="md"
              alCerrar={() => setCreando(false)}
            >
              <NuevoPlan planes={planes} alCancelar={() => setCreando(false)} />
            </Modal>
          )}
          {planes.length === 0 && <p className="py-10 text-center text-texto-suave">Todavía no hay planes de estudio.</p>}
          <ul className="space-y-4">
            {planes.map((plan) => (
              <FilaPlan key={plan.id} plan={plan} editable={editable} />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
