import { createContext, useContext, useEffect } from 'react'

/** Lo provee <Modal>: el formulario de adentro le avisa si tiene cambios sin guardar. */
export const ContextoCambiosSinGuardar = createContext<((hay: boolean) => void) | null>(null)

/**
 * El formulario avisa al modal que tiene cambios sin guardar, así cerrar con Escape, la X o el fondo pregunta
 * antes de perderlos. Fuera de un modal no hace nada.
 */
export function useCambiosSinGuardar(hayCambios: boolean) {
  const avisar = useContext(ContextoCambiosSinGuardar)
  useEffect(() => {
    avisar?.(hayCambios)
    return () => avisar?.(false)
  }, [avisar, hayCambios])
}
