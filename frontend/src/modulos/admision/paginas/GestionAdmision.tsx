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
import { MODALIDADES } from '../formato'
import type { ModalidadConvocatoria } from '../tipos'
import { useGestionAdmision } from '../useAdmision'

const CONVOCATORIAS: ModalidadConvocatoria[] = ['cup', 'psa']

const SECCIONES = [
  { id: 'cup', titulo: 'CUP' },
  { id: 'psa', titulo: 'PSA' },
  { id: 'inscripcion', titulo: 'Pasos y requisitos' },
  { id: 'presentacion', titulo: 'Presentación y modalidades' },
]

/** Pestañas de antes de separar el CUP y el PSA, por si quedaron en un enlace o un marcador */
const ANTERIORES: Record<string, string> = { convocatoria: 'cup', afiches: 'cup', modalidades: 'presentacion' }

function seccionDe(pedida: string | null) {
  if (!pedida) return SECCIONES[0].id
  if (SECCIONES.some((s) => s.id === pedida)) return pedida
  return ANTERIORES[pedida] ?? SECCIONES[0].id
}

/** Panel › Admisión: lo edita quien edita la información académica (Director y Editor Institucional). */
export function GestionAdmision() {
  const { data, isPending, isError, refetch } = useGestionAdmision()
  const editable = usePermiso('informacion_academica.editar')
  const [parametros, setParametros] = useSearchParams()
  const activa = seccionDe(parametros.get('seccion'))

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <TituloPagina
          titulo="Admisión"
          subtitulo="Las convocatorias del CUP y del PSA con sus afiches, los pasos para inscribirse, los requisitos y las modalidades de ingreso de la página de admisión. Revísalos cada semestre."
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
          {CONVOCATORIAS.map((modalidad) => {
            // El servidor siempre manda las dos (las crea si faltan)
            const convocatoria = data.convocatorias.find((c) => c.modalidad === modalidad)
            return (
              <div
                key={modalidad}
                role="tabpanel"
                id={`panel-${modalidad}`}
                aria-labelledby={`pestana-${modalidad}`}
                hidden={activa !== modalidad}
                className="space-y-6 pt-6"
              >
                {convocatoria ? (
                  <>
                    <fieldset disabled={!editable} className="min-w-0">
                      <FormConvocatoria convocatoria={convocatoria} />
                    </fieldset>
                    {/* Los afiches se guardan al momento, aparte del formulario */}
                    <GestorAfiches modalidad={modalidad} afiches={convocatoria.afiches} editable={editable} />
                  </>
                ) : (
                  <MensajeError texto={`No se pudo cargar la convocatoria del ${MODALIDADES[modalidad]}. Recarga la página.`} />
                )}
              </div>
            )
          })}
          <div role="tabpanel" id="panel-inscripcion" aria-labelledby="pestana-inscripcion" hidden={activa !== 'inscripcion'} className="pt-6">
            {/* La nota vive en la fila de la página: el servidor la crea si todavía no existe */}
            <fieldset disabled={!editable} className="min-w-0">
              <FormInscripcion info={data} />
            </fieldset>
          </div>
          <div role="tabpanel" id="panel-presentacion" aria-labelledby="pestana-presentacion" hidden={activa !== 'presentacion'} className="pt-6">
            <fieldset disabled={!editable} className="min-w-0">
              <FormModalidades info={data} />
            </fieldset>
          </div>
        </>
      )}
    </div>
  )
}
