import { IconoLuna, IconoSol } from '@/compartido/ui/Iconos'
import { useTema } from './contexto'

/** Botón de la cabecera que pasa de modo día a modo noche y al revés. Muestra el modo al que se cambia. */
export function BotonModo() {
  const { modoActivo, alternar } = useTema()
  const texto = modoActivo === 'oscuro' ? 'Cambiar a modo día' : 'Cambiar a modo noche'

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={texto}
      title={texto}
      className="grid h-10 w-10 place-items-center rounded-full text-titulo transition-colors hover:bg-superficie"
    >
      {modoActivo === 'oscuro' ? <IconoSol aria-hidden="true" /> : <IconoLuna aria-hidden="true" />}
    </button>
  )
}
