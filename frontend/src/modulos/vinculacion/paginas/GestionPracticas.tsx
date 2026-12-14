import { Link } from 'react-router'
import { usePermiso } from '@/compartido/sesion/usePermiso'
import { Boton } from '@/compartido/ui/Boton'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoExterno } from '@/compartido/ui/Iconos'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { FormFotoPracticas } from '../componentes/FormFotoPracticas'
import { FormPracticas } from '../componentes/FormPracticas'
import { OfertasPractica } from '../componentes/OfertasPractica'
import { usePracticas } from '../hooks/usePracticas'

/** Panel: ofertas de las empresas, textos, modalidades, requisitos, documentos y foto del encabezado de la página de prácticas. */
export function GestionPracticas() {
  const { data, isPending, isError, refetch } = usePracticas()
  const editable = usePermiso('vinculacion.editar')

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <TituloPagina
          titulo="Pasantías y prácticas empresariales"
          subtitulo="Ofertas de las empresas, modalidades, requisitos, documentos y foto del encabezado que muestra la página de pasantías y prácticas."
        />
        <Link
          to="/practicas"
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
          {/* Lo que más cambia va primero: las ofertas abren y cierran durante el año; los textos casi no cambian */}
          <div className="mb-8">
            <OfertasPractica modalidades={data.modalidades} />
          </div>
          <fieldset disabled={!editable} className="min-w-0">
            <FormPracticas info={data} editable={editable} />
          </fieldset>
          <div className="mt-8">
            {data.contenido ? (
              <FormFotoPracticas contenido={data.contenido} editable={editable} />
            ) : (
              <p className="text-texto-suave">Primero guarda los textos de la página; después, la foto del encabezado.</p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
