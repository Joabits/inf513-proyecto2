import { Link } from 'react-router'
import { usePermiso } from '@/compartido/sesion/usePermiso'
import { IconoGraduacion } from '@/compartido/ui/Iconos'
import { useMiGraduado } from '../hooks/useGraduados'
import { pendienteDe } from '../seguimiento'

/**
 * Aviso en la portada del panel para el graduado (rol Graduado): sus datos faltan o su seguimiento tiene más de un año.
 * Para el personal no aparece ni consulta nada.
 */
export function AvisoSeguimiento() {
  const esGraduado = usePermiso('mi_graduado.ver')
  const { data: graduado, isSuccess } = useMiGraduado(esGraduado)
  const texto = isSuccess ? pendienteDe(graduado) : null

  if (!esGraduado || !texto) return null

  return (
    <div role="status" className="mb-6 flex flex-wrap items-center gap-4 rounded-tema border border-primario/30 bg-primario/10 p-4 sm:p-5">
      <IconoGraduacion className="h-8 w-8 shrink-0 text-acento" aria-hidden="true" />
      <p className="min-w-[14rem] flex-1 text-texto">{texto}</p>
      <Link
        to="/mi-cuenta/graduado"
        className="rounded-tema bg-primario px-4 py-2 text-sm font-semibold text-sobre-primario transition-colors hover:bg-marino"
      >
        Actualizar mis datos
      </Link>
    </div>
  )
}
