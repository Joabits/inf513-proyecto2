import { Link } from 'react-router'
import { IconoGraduacion } from '@/compartido/ui/Iconos'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { DirectorioGraduados } from '../componentes/DirectorioGraduados'

/** /graduados: solo el directorio. La página del Programa ALUMNI CAE (/alumni) lo incluye al final. */
export function ListaGraduados() {
  return (
    <div className="mx-auto max-w-6xl">
      <TituloPagina
        titulo="Directorio de Graduados"
        subtitulo="Registro y consulta académica de los profesionales titulados de la carrera."
      />

      <section
        aria-label="Cuenta de graduado"
        className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6"
      >
        <div className="flex items-center gap-4">
          <IconoGraduacion className="h-9 w-9 shrink-0 text-acento" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-bold text-titulo">¿Eres graduado de la Carrera?</h2>
            <p className="text-sm text-texto-suave">
              Solicita tu cuenta para aparecer en el directorio y mantener tus datos al día. ¿Ya apareces en el directorio? Pide tu
              cuenta en la Dirección de Carrera.
            </p>
          </div>
        </div>
        <Link
          to="/alumni/solicitar-cuenta"
          className="rounded-tema bg-primario px-4 py-2 font-semibold text-sobre-primario transition-colors hover:bg-marino"
        >
          Solicitar mi cuenta
        </Link>
      </section>

      <DirectorioGraduados />
    </div>
  )
}
