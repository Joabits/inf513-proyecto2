import { useMemo, useState } from 'react'
import { Boton } from '@/compartido/ui/Boton'
import { CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoBuscar, IconoGraduacion } from '@/compartido/ui/Iconos'
import { useGraduadosPublicos } from '../hooks/useGraduados'
import { FotoGraduado } from './FotoGraduado'

const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** Directorio público de graduados: buscador y tarjetas, solo con datos académicos. */
export function DirectorioGraduados() {
  const { data: graduados, isPending, isError, refetch } = useGraduadosPublicos()
  const [busqueda, setBusqueda] = useState('')

  const graduadosFiltrados = useMemo(() => {
    const buscado = normalizar(busqueda.trim())
    return (graduados ?? []).filter((g) => {
      if (!buscado) return true
      return (
        normalizar(g.nombre_completo).includes(buscado) ||
        normalizar(g.gestion_ingreso).includes(buscado) ||
        normalizar(g.gestion_egreso).includes(buscado) ||
        normalizar(g.modalidad).includes(buscado) ||
        (g.titulo_tema && normalizar(g.titulo_tema).includes(buscado))
      )
    })
  }, [graduados, busqueda])

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <div className="relative min-w-[280px] max-w-md flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-texto-suave">
            <IconoBuscar width={18} height={18} />
          </span>
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, gestión, modalidad o tema..."
            aria-label="Buscar en el directorio de graduados"
            className={`${CLASE_ENTRADA} !mt-0 pl-10`}
          />
        </div>
      </div>

      {isPending && <EstadoCarga />}

      {isError && (
        <div className="space-y-4 py-8 text-center">
          <MensajeError texto="No se pudo cargar la lista de graduados. Intente nuevamente." />
          <Boton type="button" variante="borde" onClick={() => refetch()} className="text-sm">
            Reintentar
          </Boton>
        </div>
      )}

      {graduados && (
        <>
          {graduados.length === 0 ? (
            <div className="rounded-tema border border-borde-tarjeta bg-tarjeta p-12 text-center text-texto-suave sombra-suave">
              <IconoGraduacion className="mx-auto mb-3 h-12 w-12 text-texto-suave/50" />
              <p className="text-base font-medium">No hay graduados registrados aún.</p>
            </div>
          ) : graduadosFiltrados.length === 0 ? (
            <div className="rounded-tema border border-borde-tarjeta bg-tarjeta p-12 text-center text-texto-suave sombra-suave">
              <p className="text-base">No se encontraron graduados que coincidan con la búsqueda.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {graduadosFiltrados.map((g) => (
                // Nombre arriba; modalidad y gestiones (ingreso – egreso) en una línea; el tema como texto común
                <div key={g.id} className="rounded-tema border border-borde-tarjeta bg-tarjeta p-6 sombra-suave">
                  <div className="flex items-center gap-3">
                    <FotoGraduado nombre={g.nombre_completo} foto={g.foto} decorativa />
                    <div className="min-w-0">
                      <h3 className="text-base font-bold leading-snug text-titulo">{g.nombre_completo}</h3>
                      <p className="mt-0.5 text-sm text-texto-suave">
                        {g.modalidad}, {g.gestion_ingreso} – {g.gestion_egreso}
                      </p>
                    </div>
                  </div>

                  {g.titulo_tema && (
                    <p className="mt-4 line-clamp-3 border-t border-borde pt-3 text-sm leading-relaxed text-texto">
                      <span className="text-texto-suave">Tema: </span>
                      {g.titulo_tema}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  )
}
