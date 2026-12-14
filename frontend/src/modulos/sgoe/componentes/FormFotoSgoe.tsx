import { FormFotoEncabezado } from '@/compartido/encabezados/FormFotoEncabezado'
import { quitarFotoSgoe, subirFotoSgoe } from '../api'
import { useGuardarSgoe } from '../useSgoe'
import type { ContenidoSgoe } from '../tipos'

/** SGOE: la foto del encabezado de su página. Sin una propia se muestra la entrega del certificado ISO 9001:2015. */
export function FormFotoSgoe({ contenido, editable }: { contenido: ContenidoSgoe; editable: boolean }) {
  const subir = useGuardarSgoe(subirFotoSgoe)
  const quitar = useGuardarSgoe<void>(quitarFotoSgoe)

  return (
    <FormFotoEncabezado
      id="sgoe"
      ruta="/sgoe"
      foto={contenido.foto}
      descripcion={contenido.foto_descripcion}
      ejemplo="Docentes de la Carrera en la auditoría interna del SGOE"
      editable={editable}
      subir={subir}
      quitar={quitar}
    />
  )
}
