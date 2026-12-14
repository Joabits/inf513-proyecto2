import { FormFotoEncabezado } from '@/compartido/encabezados/FormFotoEncabezado'
import { quitarFotoPracticas, subirFotoPracticas } from '../api/practicas'
import { useGuardarPracticas } from '../hooks/usePracticas'
import type { ContenidoPracticas } from '../tipos'

/** Prácticas: la foto del encabezado de su página. Sin una propia se muestra la predeterminada del portal. */
export function FormFotoPracticas({ contenido, editable }: { contenido: ContenidoPracticas; editable: boolean }) {
  const subir = useGuardarPracticas(subirFotoPracticas)
  const quitar = useGuardarPracticas<void>(quitarFotoPracticas)

  return (
    <FormFotoEncabezado
      id="practicas"
      ruta="/practicas"
      foto={contenido.foto}
      descripcion={contenido.foto_descripcion}
      ejemplo="Estudiantes de la Carrera en su pasantía en una empresa"
      editable={editable}
      subir={subir}
      quitar={quitar}
    />
  )
}
