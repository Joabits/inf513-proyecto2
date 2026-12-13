import { Link, useSearchParams } from 'react-router'
import { usePermiso } from '@/compartido/sesion/usePermiso'
import { Boton } from '@/compartido/ui/Boton'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoExterno } from '@/compartido/ui/Iconos'
import { Pestanas } from '@/compartido/ui/Pestanas'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { FormConvocatoria } from '../componentes/FormConvocatoria'
import { FormInscripcion } from '../componentes/FormInscripcion'
import { FormModalidades } from '../componentes/FormModalidades'
import { GestorAfiches } from '../componentes/GestorAfiches'
import { useAdmision } from '../useAdmision'

const SECCIONES = [
  { id: 'convocatoria', titulo: 'Convocatoria' },
  { id: 'inscripcion', titulo: 'Pasos y requisitos' },
  { id: 'modalidades', titulo: 'Modalidades' },
  { id: 'afiches', titulo: 'Afiches' },
]

/** Panel › Admisión: lo edita quien edita la información académica (Director y Editor Institucional). */
export function GestionAdmision() {
  const { data, isPending, isError, refetch } = useAdmision()
  const editable = usePermiso('informacion_academica.editar')
  const [parametros, setParametros] = useSearchParams()
  const pedida = parametros.get('seccion')
  const activa = SECCIONES.some((s) => s.id === pedida) ? pedida! : SECCIONES[0].id

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <TituloPagina
          titulo="Admisión"
          subtitulo="Convocatoria, pasos para inscribirse, requisitos, modalidades de ingreso y afiches de la página de admisión. Revísalos cada semestre."
        />
        <Link
          to="/admision"
          target="_blank"
          className="mb-6 inline-flex items-center gap-2 rounded-tema border border-borde px-4 py-2 text-sm font-semibold text-titulo transition-colors hover:border-titulo"
        >
          Ver la página <IconoExterno width={16} height={16} />
        </Link>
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

      {data && (
        <>
          {!editable && (
            <p className="mb-6 rounded-tema border border-borde-tarjeta bg-tarjeta p-4 text-sm text-texto-suave sombra-suave">
              Tu rol puede ver esta información, pero no modificarla.
            </p>
          )}

          <Pestanas
            etiqueta="Secciones de admisión"
            opciones={SECCIONES}
            activa={activa}
            alCambiar={(id) => setParametros({ seccion: id }, { replace: true })}
          />

          {/* Los paneles ocultos siguen montados: cambiar de pestaña no pierde lo escrito */}
          <div role="tabpanel" id="panel-convocatoria" aria-labelledby="pestana-convocatoria" hidden={activa !== 'convocatoria'} className="pt-6">
            <fieldset disabled={!editable} className="min-w-0">
              <FormConvocatoria info={data} />
            </fieldset>
          </div>
          <div role="tabpanel" id="panel-inscripcion" aria-labelledby="pestana-inscripcion" hidden={activa !== 'inscripcion'} className="pt-6">
            {/* La nota vive en la fila de la convocatoria: el servidor la crea si todavía no existe */}
            <fieldset disabled={!editable} className="min-w-0">
              <FormInscripcion info={data} />
            </fieldset>
          </div>
          <div role="tabpanel" id="panel-modalidades" aria-labelledby="pestana-modalidades" hidden={activa !== 'modalidades'} className="pt-6">
            <fieldset disabled={!editable} className="min-w-0">
              <FormModalidades modalidades={data.modalidades} />
            </fieldset>
          </div>
          <div role="tabpanel" id="panel-afiches" aria-labelledby="pestana-afiches" hidden={activa !== 'afiches'} className="pt-6">
            <GestorAfiches afiches={data.afiches} editable={editable} />
          </div>
        </>
      )}
    </div>
  )
}
