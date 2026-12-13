import type { Vinculacion } from '../tipos'

interface Props {
  vinculacion: Vinculacion
}

/**
 * Convenio o actividad de vinculación. Desde 768 px el logo va arriba, a lo ancho; en el celular es una miniatura
 * al lado del título (una foto grande por tarjeta, en una sola columna, ocupaba media pantalla).
 */
export function TarjetaVinculacion({ vinculacion }: Props) {
  return (
    <article className="flex flex-col overflow-hidden bg-tarjeta border border-borde-tarjeta rounded-tema sombra-suave hover:sombra-elevada transition-shadow">
      {vinculacion.imagen && (
        // La imagen es el logo de la institución (la portada lo muestra en «Nuestras alianzas»): va entera, sobre blanco
        <div className="hidden h-48 w-full items-center justify-center border-b border-borde-tarjeta bg-white p-6 md:flex">
          <img src={vinculacion.imagen} alt={vinculacion.titulo} loading="lazy" className="max-h-full max-w-full object-contain" />
        </div>
      )}

      <div className="flex flex-col flex-1 p-4 justify-between space-y-4 md:p-5">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            {vinculacion.imagen && (
              // Miniatura del celular: el título está al lado, así que el texto alternativo quedaría repetido
              <img src={vinculacion.imagen} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-tema border border-borde-tarjeta bg-white object-contain p-1.5 md:hidden" />
            )}
            <h3 className="text-titulo text-lg font-bold leading-snug md:text-xl">{vinculacion.titulo}</h3>
          </div>
          <p className="text-texto text-sm whitespace-pre-line leading-relaxed">
            {vinculacion.descripcion}
          </p>
        </div>

        <div className="pt-2 space-y-3">
          {vinculacion.enlace && (
            <a
              href={vinculacion.enlace}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-4 py-2 bg-primario text-sobre-primario text-sm font-medium rounded-tema hover:opacity-90 transition-opacity"
            >
              Más información
            </a>
          )}

          {(vinculacion.creado_en || vinculacion.autor) && (
            <div className="text-xs text-texto-suave border-t border-borde pt-2 flex items-center justify-between">
              {vinculacion.autor && <span>Por: {vinculacion.autor}</span>}
              {vinculacion.creado_en && <span>{vinculacion.creado_en}</span>}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
