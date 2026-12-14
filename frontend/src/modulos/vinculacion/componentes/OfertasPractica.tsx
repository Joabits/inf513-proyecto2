import { useState } from 'react'
import { mensajeDeError } from '@/compartido/api/errores'
import { usePermiso } from '@/compartido/sesion/usePermiso'
import { Boton } from '@/compartido/ui/Boton'
import { BotonConfirmar } from '@/compartido/ui/BotonConfirmar'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoAgregar, IconoCalendario, IconoEditar, IconoEliminar, IconoEmpresa, IconoOcultar, IconoVer } from '@/compartido/ui/Iconos'
import { Modal } from '@/compartido/ui/Modal'
import { eliminarOfertaPractica } from '../api/practicas'
import { useCambiarOfertas, useOfertasPractica } from '../hooks/usePracticas'
import { desdeSemestre, fechaLarga, tituloOferta } from '../ofertas'
import type { ModalidadPractica, OfertaPracticaPanel } from '../tipos'
import { FormOfertaPractica } from './FormOfertaPractica'

/** Lo que ve hoy el visitante, con palabras y un ícono distinto: el color solo acompaña. */
function EstadoOferta({ oferta }: { oferta: OfertaPracticaPanel }) {
  if (!oferta.publicada) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-texto-suave/60 px-3 py-1 text-sm font-bold text-texto-suave">
        <IconoOcultar width={16} height={16} aria-hidden="true" />
        Borrador
      </span>
    )
  }
  if (oferta.vencida) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-superficie px-3 py-1 text-sm font-bold text-texto-suave">
        <IconoCalendario width={16} height={16} aria-hidden="true" />
        Cerrada: ya no se ve
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-primario px-3 py-1 text-sm font-bold text-sobre-primario">
      <IconoVer width={16} height={16} aria-hidden="true" />
      Publicada
    </span>
  )
}

type Ventana = { tipo: 'nueva' } | { tipo: 'editar'; oferta: OfertaPracticaPanel } | null

/**
 * Panel: las ofertas de práctica de las empresas. Arriba las que están abiertas o por publicar (la que cierra antes
 * primero) y al final las cerradas, que se pueden reutilizar cambiando la fecha o eliminar.
 */
export function OfertasPractica({ modalidades }: { modalidades: ModalidadPractica[] }) {
  const { data: ofertas, isPending, isError, refetch } = useOfertasPractica()
  const puedeCrear = usePermiso('vinculacion.crear')
  const puedeEditar = usePermiso('vinculacion.editar')
  const puedeEliminar = usePermiso('vinculacion.eliminar')
  const eliminar = useCambiarOfertas(eliminarOfertaPractica)
  const [ventana, setVentana] = useState<Ventana>(null)
  const cerrar = () => setVentana(null)

  return (
    <section aria-labelledby="titulo-ofertas" className="space-y-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <h2 id="titulo-ofertas" className="text-lg font-bold text-titulo">
            Ofertas de práctica
          </h2>
          <p className="text-sm text-texto-suave">
            Las pasantías y prácticas que ofrecen las empresas. La página muestra las publicadas hasta su fecha de cierre; el estudiante postula
            directamente con la empresa.
          </p>
        </div>
        {puedeCrear && (
          <Boton type="button" aria-haspopup="dialog" onClick={() => setVentana({ tipo: 'nueva' })} className="flex items-center gap-2 text-sm">
            <IconoAgregar width={16} height={16} aria-hidden="true" />
            Nueva oferta
          </Boton>
        )}
      </div>

      {isPending && <EstadoCarga />}

      {isError && (
        <div className="space-y-3 text-center">
          <MensajeError texto="No se pudieron cargar las ofertas." />
          <Boton variante="borde" onClick={() => refetch()}>
            Reintentar
          </Boton>
        </div>
      )}

      {eliminar.isError && (
        <p role="alert" className="text-sm font-semibold text-acento">
          {mensajeDeError(eliminar.error)}
        </p>
      )}

      {ofertas && ofertas.length === 0 && (
        <p className="rounded-tema border border-dashed border-borde p-6 text-center text-sm text-texto-suave">
          Todavía no hay ofertas. Mientras no haya ninguna abierta, la página de prácticas no muestra esta sección.
        </p>
      )}

      {ofertas && ofertas.length > 0 && (
        <ul className="divide-y divide-borde border-y border-borde">
          {ofertas.map((oferta) => {
            const semestre = desdeSemestre(oferta.semestre_minimo)
            const titulo = tituloOferta(oferta)
            return (
              <li key={oferta.id} className={`flex flex-wrap items-center gap-x-6 gap-y-3 py-4 ${oferta.publicada && !oferta.vencida ? '' : 'text-texto-suave'}`}>
                {/* El logo o la foto, para reconocerla de un vistazo; sin imagen, el ícono de empresa */}
                <div className="flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-tema border border-borde bg-white">
                  {oferta.imagen ? (
                    <img src={oferta.imagen} alt="" className="h-full w-full object-contain" />
                  ) : (
                    <IconoEmpresa width={22} height={22} aria-hidden="true" className="text-gray-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1 basis-64">
                  <p className="break-words font-semibold text-titulo">{oferta.cargo}</p>
                  <p className="break-words text-sm">{oferta.empresa}</p>
                  <p className="mt-1 text-sm text-texto-suave">
                    {oferta.vencida ? 'Cerró el ' : 'Cierra el '}
                    {fechaLarga(oferta.cierre)}
                    {oferta.modalidad && <>. {oferta.modalidad}</>}
                    {semestre && <>. {semestre}</>}
                  </p>
                </div>
                <EstadoOferta oferta={oferta} />
                {(puedeEditar || puedeEliminar) && (
                  <div className="flex flex-wrap gap-2">
                    {puedeEditar && (
                      <Boton
                        type="button"
                        variante="borde"
                        aria-haspopup="dialog"
                        aria-label={`Editar ${titulo}`}
                        onClick={() => setVentana({ tipo: 'editar', oferta })}
                        className="flex items-center gap-2 text-sm"
                      >
                        <IconoEditar width={16} height={16} aria-hidden="true" />
                        Editar
                      </Boton>
                    )}
                    {puedeEliminar && (
                      <BotonConfirmar
                        pregunta="¿Eliminar esta oferta?"
                        confirmar="Sí, eliminar"
                        etiqueta={`Eliminar ${titulo}`}
                        ocupado={eliminar.isPending && eliminar.variables === oferta.id}
                        deshabilitado={eliminar.isPending}
                        alConfirmar={() => eliminar.mutate(oferta.id)}
                      >
                        <IconoEliminar width={16} height={16} aria-hidden="true" />
                        Eliminar
                      </BotonConfirmar>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {ventana && (
        <Modal
          titulo={ventana.tipo === 'nueva' ? 'Nueva oferta de práctica' : 'Editar oferta de práctica'}
          descripcion={ventana.tipo === 'editar' ? tituloOferta(ventana.oferta) : 'Se publica al guardarla, salvo que la dejes como borrador.'}
          alCerrar={cerrar}
        >
          <FormOfertaPractica oferta={ventana.tipo === 'editar' ? ventana.oferta : undefined} modalidades={modalidades} alTerminar={cerrar} />
        </Modal>
      )}
    </section>
  )
}
