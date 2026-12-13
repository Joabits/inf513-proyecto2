import { Link } from 'react-router'
import { usePermiso } from '@/compartido/sesion/usePermiso'
import { Boton } from '@/compartido/ui/Boton'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoExterno } from '@/compartido/ui/Iconos'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { FormPracticas } from '../componentes/FormPracticas'
import { usePracticas } from '../hooks/usePracticas'

/** Panel: textos, modalidades, requisitos y documentos de la página de prácticas. */
export function GestionPracticas() {
  const { data, isPending, isError, refetch } = usePracticas()
  const editable = usePermiso('vinculacion.editar')

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <TituloPagina titulo="Pasantías y prácticas empresariales" subtitulo="Modalidades, requisitos y documentos que muestra la página de pasantías y prácticas." />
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
              Su rol puede ver esta información, pero no modificarla.
            </p>
          )}
          <fieldset disabled={!editable} className="min-w-0">
            <FormPracticas info={data} editable={editable} />
          </fieldset>
        </>
      )}
    </div>
  )
}
