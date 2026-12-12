import { useState } from 'react'
import { Boton } from '@/compartido/ui/Boton'
import { CLASE_CAJA } from '@/compartido/ui/Campo'
import { ChipIcono } from '@/compartido/ui/ChipIcono'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { IconoBuscar, IconoConstruccion } from '@/compartido/ui/Iconos'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { useIrAlAncla } from '@/compartido/navegacion/useIrAlAncla'
import { FotoPersona } from '../componentes/FotoPersona'
import { GRUPOS, type Grupo, type Persona } from '../tipos'
import { useDocentesPublico } from '../useDocentes'

/** Quien encabeza la Carrera: foto y nombre más grandes, antes que el resto. En el celular, la foto va al lado del nombre. */
function PersonaDestacada({ persona }: { persona: Persona }) {
  return (
    <article className="flex items-center gap-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:gap-10 sm:p-10">
      <FotoPersona nombre={persona.nombre} foto={persona.foto} tamano="xl" />
      <div className="min-w-0">
        <h2 className="text-2xl leading-tight text-titulo md:text-4xl">{persona.nombre}</h2>
        <p className="mt-1 text-texto-suave sm:mt-2 sm:text-lg">{persona.cargo}</p>
        <span aria-hidden="true" className="mt-4 block h-1 w-10 rounded-full bg-primario sm:mt-5 sm:w-14" />
      </div>
    </article>
  )
}

/** Tarjeta de directorio: foto centrada, nombre y cargo debajo. */
function TarjetaPersona({ persona, enPares }: { persona: Persona; enPares: boolean }) {
  return (
    // Dos por fila desde el celular, hasta 3 en computadora, y la última fila centrada: con 5 personas quedan 3 + 2, no 4 + 1
    <li
      className={`flex w-[calc(50%-0.375rem)] flex-col items-center rounded-tema border border-borde-tarjeta bg-tarjeta px-3 py-5 text-center sombra-suave sm:w-[calc(50%-0.625rem)] sm:px-5 sm:py-7 ${
        enPares ? '' : 'lg:w-[calc(33.333%-0.84rem)]'
      }`}
    >
      <FotoPersona nombre={persona.nombre} foto={persona.foto} tamano="lg" />
      <p className="mt-3 text-sm font-bold leading-snug text-titulo sm:mt-4 sm:text-base">{persona.nombre}</p>
      <p className="mt-1 text-xs leading-snug text-texto-suave sm:text-sm">{persona.cargo}</p>
    </li>
  )
}

const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** Bajo «Personal docente», el «Docente:» del cargo sobra: quedan las materias. */
const materiasDe = (cargo: string) => cargo.replace(/^docente\s*:?\s*/i, '')

/**
 * Plantel docente: son muchos, así que van en una lista compacta con buscador (en tarjetas grandes, el plantel ocupaba
 * 24 pantallas en el celular). Se busca por nombre o por materia, sin importar tildes ni mayúsculas.
 */
function ListaDocentes({ lista }: { lista: Persona[] }) {
  const [busqueda, setBusqueda] = useState('')
  const termino = normalizar(busqueda.trim())
  const visibles = termino ? lista.filter((p) => normalizar(`${p.nombre} ${p.cargo}`).includes(termino)) : lista

  return (
    <>
      <div className="relative mt-6 max-w-md">
        <label htmlFor="buscar-docente" className="sr-only">
          Buscar docente o materia
        </label>
        <IconoBuscar width={18} height={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-texto-suave" />
        <input
          id="buscar-docente"
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar docente o materia"
          className={`${CLASE_CAJA} py-2.5 pl-10`}
        />
      </div>
      <p role="status" className="sr-only">
        {termino ? `${visibles.length} de ${lista.length} docentes` : ''}
      </p>

      {visibles.length > 0 ? (
        <ul className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibles.map((persona) => (
            <li key={persona.id} className="flex items-center gap-3 border-b border-borde py-3.5">
              <FotoPersona nombre={persona.nombre} foto={persona.foto} />
              <div className="min-w-0">
                <p className="font-semibold leading-snug text-titulo">{persona.nombre}</p>
                {materiasDe(persona.cargo) && <p className="mt-0.5 text-sm leading-snug text-texto-suave">{materiasDe(persona.cargo)}</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-texto-suave">Ningún docente coincide con «{busqueda.trim()}».</p>
      )}
    </>
  )
}

/**
 * Página pública «Autoridades y docentes» (CU-24). La persona destacada va primero y sola;
 * los grupos sin personas no se muestran, salvo docentes, que avisa que está en construcción.
 */
export function Docentes() {
  const { data: personas, isPending, isError, refetch } = useDocentesPublico()
  // Desde el buscador se llega al grupo de la persona (#titulo-autoridad)
  useIrAlAncla(!!personas)

  if (isPending) return <EstadoCarga />

  if (isError) {
    return (
      <div className="mx-auto max-w-xl space-y-4 py-16 text-center">
        <MensajeError texto="No se pudo cargar la información de autoridades y docentes." />
        <Boton variante="borde" onClick={() => refetch()}>
          Reintentar
        </Boton>
      </div>
    )
  }

  const destacadas = personas.filter((p) => p.destacado)

  return (
    <div className="mx-auto max-w-6xl">
      <TituloPagina titulo="Autoridades y docentes" subtitulo="Quienes dirigen la Carrera, el personal administrativo y el plantel docente." />

      {destacadas.length > 0 && (
        <section aria-label="Dirección de la Carrera" className="mb-14 space-y-5 md:mb-20">
          {destacadas.map((persona) => (
            <PersonaDestacada key={persona.id} persona={persona} />
          ))}
        </section>
      )}

      {(Object.keys(GRUPOS) as Grupo[]).map((grupo) => {
        const lista = personas.filter((p) => p.grupo === grupo && !p.destacado)
        if (lista.length === 0 && grupo !== 'docente') return null
        // Las autoridades van de a dos: Rector y Vicerrectora, después Decano y Vicedecano
        const enPares = grupo === 'autoridad'

        return (
          <section key={grupo} aria-labelledby={`titulo-${grupo}`} className="mb-14 md:mb-20">
            <h2 id={`titulo-${grupo}`} className="scroll-mt-28 text-3xl text-titulo">
              {GRUPOS[grupo]}
            </h2>

            {lista.length > 0 && grupo === 'docente' ? (
              <ListaDocentes lista={lista} />
            ) : lista.length > 0 ? (
              <ul className={`mt-6 flex flex-wrap justify-center gap-3 sm:mt-8 sm:gap-5 ${enPares ? 'mx-auto max-w-3xl' : ''}`}>
                {lista.map((persona) => (
                  <TarjetaPersona key={persona.id} persona={persona} enPares={enPares} />
                ))}
              </ul>
            ) : (
              <div className="mt-8 flex items-center gap-4 rounded-tema border border-borde-tarjeta bg-tarjeta p-6 sombra-suave">
                <ChipIcono icono={IconoConstruccion} />
                <p className="text-texto">
                  <span className="block font-semibold text-titulo">En construcción</span>
                  La nómina del personal docente se publicará próximamente.
                </p>
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
