import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { MarcaCarrera } from '@/compartido/marca/LogoCarrera'
import { useMenu } from '@/compartido/menu/useMenu'
import { useSesion } from '@/compartido/sesion/useSesion'
import { BotonModo } from '@/compartido/tema/BotonModo'
import { IconoBuscar, IconoCerrar, IconoIngresar, IconoMenu } from '@/compartido/ui/Iconos'
import { Buscador } from './Buscador'
import { MenuEscritorio } from './MenuEscritorio'
import { MenuMovil } from './MenuMovil'
import { MenuUsuario } from './MenuUsuario'

const botonIcono = 'grid h-10 w-10 shrink-0 place-items-center rounded-full text-titulo transition-colors hover:bg-superficie'

/** Ancho mínimo de pantalla para intentar mostrar el menú en la fila (laptops y PC). */
const ANCHO_ESCRITORIO = 1024

/**
 * El cuadro de búsqueda va en la fila solo en pantallas anchas; más angostas, es un botón con lupa. Así el menú entra
 * en la fila desde 1280 px, el ancho de muchas laptops (con el cuadro necesitaba unos 1.270 px y se escondía en ☰).
 */
const CON_CUADRO = 'min-[1440px]:block'
const SIN_CUADRO = 'min-[1440px]:hidden'

/**
 * Cabecera de UNA sola fila (64 px en celular, 72 px en PC), sin líneas divisorias:
 *   logo · menú (si cabe) · buscador · visualización · mi cuenta (con sesión) · ☰ (si el menú no cabe)
 *
 * La cabecera MIDE si el menú cabe en la fila. Si no cabe (pantalla chica, tema Niños
 * o letra agrandada), lo oculta y muestra el botón ☰ con el menú lateral.
 * Fondo sólido del modo, igual que la página: sin sombra ni desenfoque al bajar.
 */
export function Cabecera() {
  const { data: menu } = useMenu()
  const { data: usuario } = useSesion()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [buscarAbierto, setBuscarAbierto] = useState(false)
  const [menuCabe, setMenuCabe] = useState(() => window.innerWidth >= 1280)
  const cerrarMenu = useCallback(() => setMenuAbierto(false), [])

  const fila = useRef<HTMLDivElement>(null)
  const logo = useRef<HTMLAnchorElement>(null)
  const listaMenu = useRef<HTMLUListElement>(null)
  const acciones = useRef<HTMLDivElement>(null)
  const hamburguesa = useRef<HTMLButtonElement>(null)

  const publico = menu?.publico ?? []

  // ¿Entran logo + menú + acciones en el ancho disponible?
  useLayoutEffect(() => {
    const elementos = [fila.current, logo.current, listaMenu.current, acciones.current]
    if (elementos.some((e) => !e)) return
    const [f, l, m, a] = elementos as HTMLElement[]

    const medir = () => {
      const estilo = getComputedStyle(f)
      const util = f.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight)
      const espacio = parseFloat(estilo.columnGap) || 0
      // El botón ☰ no cuenta: desaparece cuando el menú está en la fila
      const boton = hamburguesa.current
      const anchoHamburguesa = boton && boton.offsetParent ? boton.offsetWidth + 4 : 0
      const necesario = l.offsetWidth + m.offsetWidth + (a.offsetWidth - anchoHamburguesa) + espacio * 2
      setMenuCabe(window.innerWidth >= ANCHO_ESCRITORIO && necesario <= util)
    }

    medir()
    const observador = new ResizeObserver(medir)
    elementos.forEach((e) => observador.observe(e as HTMLElement))
    return () => observador.disconnect()
  }, [])

  return (
    <header className="sticky top-0 z-40 bg-fondo">
      <div ref={fila} className="contenedor flex h-16 items-center gap-2 sm:gap-4 lg:h-18">
        <Link ref={logo} to="/" className="shrink-0" aria-label="Inicio: Carrera de Administración de Empresas">
          <MarcaCarrera />
        </Link>

        {/* Cuando no cabe, el menú sigue en la página (invisible e inerte) solo para poder medirlo */}
        <nav
          aria-label="Navegación principal"
          aria-hidden={!menuCabe}
          inert={!menuCabe}
          className={menuCabe ? 'flex flex-1 justify-center' : 'pointer-events-none invisible absolute left-0 top-0 h-0 w-0 overflow-hidden'}
        >
          <MenuEscritorio ref={listaMenu} opciones={publico} />
        </nav>

        <div ref={acciones} className={`flex shrink-0 items-center gap-0.5 sm:gap-1 ${menuCabe ? '' : 'ml-auto'}`}>
          <div className={`mr-1 hidden w-40 ${CON_CUADRO}`}>
            <Buscador id="buscar-escritorio" placeholder="Buscar..." />
          </div>

          <button
            type="button"
            className={`${botonIcono} ${SIN_CUADRO}`}
            aria-label={buscarAbierto ? 'Cerrar búsqueda' : 'Abrir búsqueda'}
            aria-expanded={buscarAbierto}
            onClick={() => setBuscarAbierto(!buscarAbierto)}
          >
            {buscarAbierto ? <IconoCerrar /> : <IconoBuscar />}
          </button>

          <BotonModo />

          {usuario && (
            <div className="hidden lg:block">
              <MenuUsuario usuario={usuario} />
            </div>
          )}

          {/* Sin sesión: los graduados (y el personal) entran desde aquí; en celular, solo el ícono */}
          {usuario === null && (
            <Link
              to="/gestion/ingresar"
              title="Ingresar: graduados y personal de la Carrera"
              className="flex h-10 shrink-0 items-center gap-2 rounded-full border border-borde px-2.5 text-sm font-semibold text-titulo transition-colors hover:border-titulo sm:px-4"
            >
              <IconoIngresar width={18} height={18} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Ingresar</span>
            </Link>
          )}

          {!menuCabe && (
            <button ref={hamburguesa} type="button" className={botonIcono} aria-label="Abrir menú" onClick={() => setMenuAbierto(true)}>
              <IconoMenu />
            </button>
          )}
        </div>
      </div>

      {/* Búsqueda desplegable cuando la fila no lleva el cuadro */}
      {buscarAbierto && (
        <div className={`contenedor pb-3 ${SIN_CUADRO}`}>
          <Buscador id="buscar-desplegable" autoFocus alBuscar={() => setBuscarAbierto(false)} />
        </div>
      )}

      {/* Si el menú vuelve a caber en la fila, el menú lateral se cierra solo */}
      <MenuMovil abierto={menuAbierto && !menuCabe} alCerrar={cerrarMenu} publico={publico} usuario={usuario} />
    </header>
  )
}
