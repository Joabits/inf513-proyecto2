import { IconoBajar, IconoCalendario } from '@/compartido/ui/Iconos'
import { descargarDocumento } from '../api/documentos'
import { formatoFecha, formatoTamano, nombreFormato } from '../formato'
import type { Documento } from '../tipos/index'

/**
 * Documento público (CU-05). El formato se ve antes de hacer clic: un formulario en Word se completa,
 * un reglamento en PDF solo se lee. El botón es de borde para que la cuadrícula no se llene de bloques rojos:
 * el rojo aparece al pasar el cursor, como acento. Para un lector de pantalla, cada botón dice qué descarga.
 * En el celular van dos por fila: la tarjeta tiene menos relleno y el botón dice solo «Descargar».
 */
export function TarjetaDocumento({ documento }: { documento: Documento }) {
  const formato = nombreFormato(documento.tipo)
  const peso = typeof documento.tamano === 'number' ? formatoTamano(documento.tamano) : documento.tamano
  const categoria = typeof documento.categoria === 'object' && documento.categoria !== null ? documento.categoria.nombre : documento.categoria
  const fecha = documento.creado ?? documento.creado_en

  return (
    <article className="flex h-full flex-col rounded-tema border border-borde-tarjeta bg-tarjeta p-3.5 sombra-suave sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        {categoria && (
          <span className="inline-flex min-w-0 items-center rounded-tema border border-borde bg-superficie px-2 py-0.5 text-xs font-semibold text-titulo sm:px-2.5">
            {categoria}
          </span>
        )}
        {formato && (
          <span className="shrink-0 rounded-tema bg-chip px-2 py-0.5 text-xs font-bold tracking-wide text-sobre-chip" title={`Archivo ${formato}`}>
            {formato}
          </span>
        )}
      </div>

      <h3 className="mt-3 line-clamp-4 break-words hyphens-auto text-base font-bold leading-snug text-titulo sm:line-clamp-3 sm:text-lg">{documento.titulo}</h3>

      {documento.descripcion && <p className="mt-2 line-clamp-3 break-words text-xs text-texto-suave sm:text-sm">{documento.descripcion}</p>}

      {/* mt-auto: fecha, peso y botón quedan al fondo y alineados en toda la fila, sea cual sea el largo del título */}
      <div className="mt-auto pt-4 sm:pt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-borde pt-3 text-xs text-texto-suave sm:mb-4 sm:pt-4">
          {fecha && (
            <span className="flex items-center gap-1.5">
              <IconoCalendario width={14} height={14} aria-hidden="true" />
              {formatoFecha(fecha)}
            </span>
          )}
          {peso && <span className="font-medium">{peso}</span>}
        </div>

        <a
          href={descargarDocumento(documento.id)}
          download
          className="inline-flex w-full items-center justify-center gap-2 rounded-tema border border-borde px-2 py-2 text-sm font-semibold text-titulo transition-colors duration-200 hover:border-primario hover:bg-primario hover:text-sobre-primario focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario sm:px-4 sm:py-2.5"
        >
          <IconoBajar width={16} height={16} aria-hidden="true" className="shrink-0" />
          <span>
            Descargar
            {formato && <span className="hidden sm:inline"> {formato}</span>}
          </span>
          <span className="sr-only">: {documento.titulo}</span>
        </a>
      </div>
    </article>
  )
}
