import { Link } from 'react-router'
import { IconoCalendario, IconoNoticias } from '@/compartido/ui/Iconos'
import type { Noticia } from '../tipos'

/**
 * Toda la tarjeta es un solo enlace (antes había dos al mismo destino, el título y «Leer más»).
 * Mismo comportamiento que las tarjetas de la portada: sube 2 px, la sombra crece y el foco de teclado se ve.
 * En el celular es una fila: foto chica a la izquierda, fecha y título a la derecha (una foto grande por noticia
 * ocupaba media pantalla); desde 640 px, la foto va arriba con el resumen.
 */
export function TarjetaNoticia({ noticia }: { noticia: Noticia }) {
  const fecha = noticia.publicada_en || noticia.creada_en

  return (
    <Link
      to={`/noticias/${noticia.id}`}
      className="group flex h-full overflow-hidden rounded-tema sm:flex-col border border-borde-tarjeta bg-tarjeta sombra-suave transition duration-200 ease-out hover:-translate-y-0.5 hover:sombra-elevada focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      {noticia.imagen ? (
        <img src={noticia.imagen} alt="" loading="lazy" className="aspect-square w-28 shrink-0 bg-fondo object-cover sm:aspect-video sm:w-full" />
      ) : (
        <div aria-hidden="true" className="flex aspect-square w-28 shrink-0 items-center justify-center bg-fondo text-texto-suave sm:aspect-video sm:w-full">
          <IconoNoticias width={36} height={36} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-5">
        {fecha && (
          <p className="flex items-center gap-1.5 text-xs text-texto-suave sm:text-sm">
            <IconoCalendario width={15} height={15} aria-hidden="true" /> {fecha}
          </p>
        )}
        <h2 className="mt-1.5 line-clamp-3 break-words text-base leading-snug text-titulo sm:mt-2 sm:line-clamp-2 sm:text-lg transition-colors duration-200 group-hover:text-acento">
          {noticia.titulo}
        </h2>
        <p className="mt-2 line-clamp-3 flex-1 break-words text-sm leading-relaxed text-texto-suave max-sm:hidden">{noticia.resumen}</p>
        <span className="mt-4 text-sm font-semibold text-acento max-sm:hidden">Leer la noticia →</span>
      </div>
    </Link>
  )
}
