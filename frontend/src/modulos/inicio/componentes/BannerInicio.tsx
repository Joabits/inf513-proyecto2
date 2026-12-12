import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Pause, Play } from 'lucide-react'
import { IconoAnterior, IconoSiguiente } from '@/compartido/ui/Iconos'
import type { Banner } from '../tipos'
import { EnlaceInicio } from './EnlaceInicio'

/** Cada imagen se queda 6 segundos. */
const INTERVALO_MS = 6000
/** Lo que tarda en deslizarse de una imagen a la siguiente. */
const DESLIZ_MS = 500
/** Píxeles que hay que mover el dedo o el mouse para que cuente como arrastre (y no como clic o temblor). */
const INICIO_ARRASTRE = 8

const reducirMovimiento = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Flechas encima de la foto: solo el trazo blanco del ícono, sin círculo ni fondo, medio transparentes para no tapar
 * la imagen. Se aclaran del todo al pasar el cursor por el banner o al llegar con el teclado. La sombra suave del
 * trazo es lo único que las hace legibles sobre fotos claras (edificios blancos, cielo). Se tocan en 44 × 44 px.
 */
const FLECHA =
  'absolute top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-white opacity-60 ' +
  'drop-shadow-[0_1px_3px_rgb(0_0_0/0.6)] transition-opacity hover:opacity-100 group-hover:opacity-90 ' +
  'focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-white'

/**
 * Carrusel de la portada: avanza solo, se desliza con el dedo o arrastrando con el mouse, tiene flechas tenues a los
 * lados de la foto y puntos debajo (no encima, para no tapar los textos de la foto).
 *
 * - Las imágenes van en una tira que se mueve: al arrastrar, la foto sigue al dedo y se ve asomar la siguiente; al
 *   soltar pasa a esa (si se arrastró lo suficiente) o vuelve a su lugar. Es circular: después de la última viene la 1.ª.
 * - Se detiene mientras el cursor está encima, se arrastra o se navega con el teclado, para que nadie pierda lo que lee.
 * - Tiene un botón de pausa: todo lo que se mueve solo más de 5 s debe poder detenerse (WCAG 2.2.2).
 * - Con «reducir movimiento» del sistema no avanza solo y cambia de imagen sin deslizarse.
 * - Con el teclado, las flechas izquierda y derecha.
 *
 * Va dentro de la columna de la página, con la proporción de las imágenes (8:3, 1920 × 720 px).
 */
export function BannerInicio({ banners }: { banners: Banner[] }) {
  const total = banners.length
  const hayVarias = total > 1
  // Posición en la tira [copia de la última, 1.ª, 2.ª, …, última, copia de la 1.ª]: la 1.ª imagen está en la 1.
  // Las copias de los extremos permiten seguir en círculo; al llegar a una copia se salta, sin animación, a la real.
  const [posicion, setPosicion] = useState(1)
  const [animar, setAnimar] = useState(true)
  const [arrastre, setArrastre] = useState(0)
  const [arrastrando, setArrastrando] = useState(false)
  const [pausado, setPausado] = useState(reducirMovimiento)
  const [encima, setEncima] = useState(false)
  const gesto = useRef<{ id: number; x: number; y: number; activo: boolean } | null>(null)
  // Tras un arrastre, el navegador dispara un clic al soltar: no debe abrir el enlace del banner
  const huboArrastre = useRef(false)

  const pos = Math.min(posicion, total + 1)
  const enCopia = pos === 0 || pos === total + 1
  const actual = hayVarias ? (((pos - 1) % total) + total) % total : 0
  const avanza = hayVarias && !pausado && !encima && !arrastrando

  const siguientePosicion = (p: number, paso: 1 | -1) => {
    if (p === 0 || p >= total + 1) return p // en una copia: se espera el salto a la imagen real
    const destino = p + paso
    return reducirMovimiento() ? ((destino - 1 + total) % total) + 1 : destino
  }
  const pasar = (paso: 1 | -1) => {
    setAnimar(!reducirMovimiento())
    setPosicion((p) => siguientePosicion(p, paso))
  }
  const ir = (i: number) => {
    setAnimar(!reducirMovimiento())
    setPosicion(i + 1)
  }

  // Un temporizador por imagen: al elegir una a mano, la cuenta vuelve a empezar
  useEffect(() => {
    if (!avanza) return
    const temporizador = window.setTimeout(() => {
      setAnimar(!reducirMovimiento())
      setPosicion((p) => (p === 0 || p >= total + 1 ? p : reducirMovimiento() ? (p % total) + 1 : p + 1))
    }, INTERVALO_MS)
    return () => window.clearTimeout(temporizador)
  }, [avanza, actual, total])

  // Al terminar de deslizarse hasta una copia, salto sin animación a la imagen real (no se nota: es la misma foto)
  useEffect(() => {
    if (!enCopia) return
    const salto = window.setTimeout(() => {
      setAnimar(false)
      setPosicion(pos === 0 ? total : 1)
    }, DESLIZ_MS)
    return () => window.clearTimeout(salto)
  }, [enCopia, pos, total])

  function empezar(e: PointerEvent<HTMLDivElement>) {
    huboArrastre.current = false
    if (!hayVarias || (e.pointerType === 'mouse' && e.button !== 0)) return
    gesto.current = { id: e.pointerId, x: e.clientX, y: e.clientY, activo: false }
  }

  function mover(e: PointerEvent<HTMLDivElement>) {
    const g = gesto.current
    if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (!g.activo) {
      // Si el dedo va más hacia arriba o abajo, es para mover la página: el carrusel no se mete
      if (Math.abs(dy) > INICIO_ARRASTRE && Math.abs(dy) > Math.abs(dx)) gesto.current = null
      if (Math.abs(dx) < INICIO_ARRASTRE || Math.abs(dx) < Math.abs(dy)) return
      g.activo = true
      e.currentTarget.setPointerCapture(e.pointerId)
      setArrastrando(true)
      if (enCopia) {
        // Se empezó a arrastrar justo después de llegar a una copia: primero el salto a la imagen real
        setAnimar(false)
        setPosicion(pos === 0 ? total : 1)
      }
    }
    setArrastre(dx)
  }

  function soltar(e: PointerEvent<HTMLDivElement>, cancelado = false) {
    const g = gesto.current
    gesto.current = null
    if (!g?.activo) return
    huboArrastre.current = true
    const dx = cancelado ? 0 : e.clientX - g.x
    // Pasa de imagen con un arrastre de un 20 % del ancho (o 80 px en pantallas anchas); si no, vuelve a su lugar
    const umbral = Math.min(80, e.currentTarget.clientWidth * 0.2)
    setArrastrando(false)
    setArrastre(0)
    if (dx <= -umbral) pasar(1)
    else if (dx >= umbral) pasar(-1)
    else setAnimar(true)
  }

  const tira = hayVarias ? [banners[total - 1], ...banners, banners[0]] : banners

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Imágenes de la Carrera"
      className="mb-8 md:mb-10"
      onMouseEnter={() => setEncima(true)}
      onMouseLeave={() => setEncima(false)}
      onFocus={() => setEncima(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setEncima(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') pasar(-1)
        if (e.key === 'ArrowRight') pasar(1)
      }}
    >
      <div className="group relative">
        {/* Mientras avanza solo no se anuncia cada cambio; detenido, el lector de pantalla sí lee la imagen elegida.
            En 8:3 llega a la mitad de la pantalla en una laptop (1280 × 800) y tapa el nombre de la Carrera: desde lg la
            altura se limita al 42 % de la pantalla (máximo 28 rem) y la foto se recorta un poco arriba y abajo.
            touch-pan-y: el navegador sigue moviendo la página hacia arriba y abajo; lo horizontal lo maneja el carrusel */}
        <div
          aria-live={avanza ? 'off' : 'polite'}
          className={`relative aspect-[8/3] touch-pan-y select-none overflow-hidden rounded-tema bg-superficie sombra-suave lg:aspect-auto lg:h-[min(42svh,28rem)] ${
            hayVarias ? 'cursor-grab active:cursor-grabbing' : ''
          }`}
          onPointerDown={empezar}
          onPointerMove={mover}
          onPointerUp={(e) => soltar(e)}
          onPointerCancel={(e) => soltar(e, true)}
          // Los banners son enlaces: sin esto, el navegador empieza a arrastrar el enlace y cancela el gesto
          onDragStart={(e) => e.preventDefault()}
          onClickCapture={(e) => {
            if (!huboArrastre.current) return
            e.preventDefault()
            e.stopPropagation()
            huboArrastre.current = false
          }}
        >
          <div
            className="flex h-full"
            style={{
              transform: hayVarias ? `translateX(calc(${-pos * 100}% + ${arrastre}px))` : undefined,
              transition: animar && !arrastrando ? `transform ${DESLIZ_MS}ms cubic-bezier(0.25, 0.8, 0.25, 1)` : 'none',
            }}
          >
            {tira.map((banner, j) => {
              const copia = hayVarias && (j === 0 || j === total + 1)
              const visible = hayVarias ? j === pos : true
              // La imagen elegida y las de al lado se cargan ya, para que al arrastrar no asome un recuadro vacío
              const cerca = !hayVarias || Math.abs(j - pos) <= 1 || (pos <= 1 && j === total) || (pos >= total && j === 1)
              const imagen = (
                <img
                  src={banner.imagen}
                  alt={copia ? '' : banner.texto_alternativo}
                  loading={cerca ? 'eager' : 'lazy'}
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              )

              return (
                <div key={copia ? `copia-${j}` : banner.id} inert={!visible} aria-hidden={!visible} className="h-full w-full shrink-0">
                  {banner.enlace ? <EnlaceInicio destino={banner.enlace}>{imagen}</EnlaceInicio> : imagen}
                </div>
              )
            })}
          </div>
        </div>

        {hayVarias && (
          <>
            <button type="button" aria-label="Imagen anterior" onClick={() => pasar(-1)} className={`${FLECHA} left-1 sm:left-3`}>
              <IconoAnterior width={30} height={30} strokeWidth={1.5} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Imagen siguiente" onClick={() => pasar(1)} className={`${FLECHA} right-1 sm:right-3`}>
              <IconoSiguiente width={30} height={30} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {hayVarias && (
        <div className="mt-3 flex items-center justify-center">
          {banners.map((banner, i) => (
            // Zona táctil de 26 × 44 px; el punto visible es más chico
            <button
              key={banner.id}
              type="button"
              aria-label={`Imagen ${i + 1} de ${total}: ${banner.texto_alternativo}`}
              aria-current={i === actual}
              onClick={() => ir(i)}
              className="zona-tactil-alto grid h-6 place-items-center px-2 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-titulo"
            >
              {i === actual ? (
                // El punto elegido se alarga y se llena mientras dura la imagen
                <span className="block h-2.5 w-9 overflow-hidden rounded-full bg-primario/25">
                  <span
                    key={`${actual}-${avanza}`}
                    className="block h-full origin-left rounded-full bg-primario"
                    style={
                      avanza
                        ? { animation: `progreso-banner ${INTERVALO_MS}ms linear forwards` }
                        : { transform: 'scaleX(1)' }
                    }
                  />
                </span>
              ) : (
                <span className="block h-2.5 w-2.5 rounded-full bg-borde transition-colors hover:bg-titulo" />
              )}
            </button>
          ))}

          <button
            type="button"
            aria-label={pausado ? 'Reanudar el carrusel' : 'Pausar el carrusel'}
            aria-pressed={pausado}
            onClick={() => setPausado((p) => !p)}
            className="zona-tactil ml-2.5 grid h-6 w-6 place-items-center rounded-full text-texto-suave transition-colors hover:text-acento focus-visible:outline-2 focus-visible:outline-titulo"
          >
            {pausado ? <Play width={13} height={13} fill="currentColor" aria-hidden="true" /> : <Pause width={13} height={13} fill="currentColor" aria-hidden="true" />}
          </button>
        </div>
      )}
    </section>
  )
}
