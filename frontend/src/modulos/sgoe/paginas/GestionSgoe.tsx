import { Link, useSearchParams } from 'react-router'
import { usePermiso } from '@/compartido/sesion/usePermiso'
import { Boton } from '@/compartido/ui/Boton'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoExterno } from '@/compartido/ui/Iconos'
import { Pestanas } from '@/compartido/ui/Pestanas'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { FormCompromisos } from '../componentes/FormCompromisos'
import { FormFotoSgoe } from '../componentes/FormFotoSgoe'
import { FormProcesos } from '../componentes/FormProcesos'
import { FormTextosSgoe } from '../componentes/FormTextosSgoe'
import { useSgoe } from '../useSgoe'

const SECCIONES = [
  { id: 'textos', titulo: 'Textos' },
  { id: 'politica', titulo: 'Compromisos' },
  { id: 'mapa', titulo: 'Mapa de procesos' },
  { id: 'foto', titulo: 'Foto' },
]

/** Panel › Sistema de gestión (SGOE): lo edita quien edita la información institucional. */
export function GestionSgoe() {
  const { data, isPending, isError, refetch } = useSgoe()
  const editable = usePermiso('institucional.editar')
  const [parametros, setParametros] = useSearchParams()
  const pedida = parametros.get('seccion')
  const activa = SECCIONES.some((s) => s.id === pedida) ? pedida! : SECCIONES[0].id

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <TituloPagina
          titulo="Sistema de gestión (SGOE)"
          subtitulo="Página del Sistema de Gestión para Organizaciones Educativas: política, compromisos, mapa de procesos y foto del encabezado."
        />
        <Link
          to="/sgoe"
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
              Su rol puede ver esta información, pero no modificarla.
            </p>
          )}

          <Pestanas
            etiqueta="Secciones del sistema de gestión"
            opciones={SECCIONES}
            activa={activa}
            alCambiar={(id) => setParametros({ seccion: id }, { replace: true })}
          />

          {/* Los paneles ocultos siguen montados: cambiar de pestaña no pierde lo escrito */}
          <div role="tabpanel" id="panel-textos" aria-labelledby="pestana-textos" hidden={activa !== 'textos'} className="pt-6">
            <fieldset disabled={!editable} className="min-w-0">
              <FormTextosSgoe contenido={data.contenido} editable={editable} />
            </fieldset>
          </div>
          <div role="tabpanel" id="panel-politica" aria-labelledby="pestana-politica" hidden={activa !== 'politica'} className="pt-6">
            {data.contenido ? (
              <fieldset disabled={!editable} className="min-w-0">
                <FormCompromisos compromisos={data.compromisos} />
              </fieldset>
            ) : (
              <p className="text-texto-suave">Primero guarde los textos de la página; después, los compromisos.</p>
            )}
          </div>
          <div role="tabpanel" id="panel-mapa" aria-labelledby="pestana-mapa" hidden={activa !== 'mapa'} className="pt-6">
            {data.contenido ? (
              <fieldset disabled={!editable} className="min-w-0">
                <FormProcesos procesos={data.procesos} />
              </fieldset>
            ) : (
              <p className="text-texto-suave">Primero guarde los textos de la página; después, el mapa de procesos.</p>
            )}
          </div>
          <div role="tabpanel" id="panel-foto" aria-labelledby="pestana-foto" hidden={activa !== 'foto'} className="pt-6">
            {data.contenido ? (
              <FormFotoSgoe contenido={data.contenido} editable={editable} />
            ) : (
              <p className="text-texto-suave">Primero guarde los textos de la página; después, la foto.</p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
