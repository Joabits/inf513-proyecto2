import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { TarjetaVinculacion } from '../componentes/TarjetaVinculacion'
import { useContenidoVinculacion, useVinculaciones } from '../hooks/useVinculacion'

export function ListaVinculacion() {
  const { data: vinculaciones, isLoading, isError } = useVinculaciones()
  const { data: contenido } = useContenidoVinculacion()
  // Cada línea en blanco separa un párrafo, como en las demás secciones
  const introduccion = (contenido?.presentacion ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* El mismo encabezado que el resto del portal: ruta de navegación, título y foto de la sección */}
      <TituloPagina
        titulo="Convenios y vinculación"
        subtitulo="Convenios institucionales, alianzas estratégicas y proyectos de cooperación de la Carrera."
      />

      {introduccion.length > 0 && (
        <div className="max-w-3xl space-y-3 text-lg leading-relaxed text-texto">
          {introduccion.map((parrafo, i) => (
            // Texto fijo que no se reordena: la posición sirve como clave
            <p key={i}>{parrafo}</p>
          ))}
        </div>
      )}

      {isLoading && (
        <div className="flex flex-col items-center justify-center py-16 space-y-4">
          <div className="w-10 h-10 border-4 border-primario border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-texto">Cargando vinculaciones...</p>
        </div>
      )}

      {isError && (
        <div role="alert" className="rounded-tema border border-primario/30 bg-primario/10 p-3 text-center text-sm font-semibold text-acento">
          Ocurrió un error al cargar la información de convenios y vinculaciones. Intente nuevamente más tarde.
        </div>
      )}

      {!isLoading && !isError && (!vinculaciones || vinculaciones.length === 0) && (
        <div className="text-center py-16 bg-fondo border border-borde rounded-tema p-8">
          <p className="text-base text-texto">
            No hay convenios o vinculaciones publicadas en este momento.
          </p>
        </div>
      )}

      {!isLoading && !isError && vinculaciones && vinculaciones.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {vinculaciones.map((v) => (
            <TarjetaVinculacion key={v.id} vinculacion={v} />
          ))}
        </div>
      )}
    </div>
  )
}
