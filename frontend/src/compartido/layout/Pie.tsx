import type { ReactNode } from 'react'
import { EnlaceConfigurable } from '@/compartido/configuracion/EnlaceConfigurable'
import { NOMBRE_RED } from '@/compartido/configuracion/tipos'
import { IconoRed } from '@/compartido/ui/IconoRed'
import { enlaceTelefono, enlaceWhatsapp, formatoWhatsapp, useConfiguracion } from '@/compartido/configuracion/useConfiguracion'
import { MarcaCarrera } from '@/compartido/marca/LogoCarrera'
import { IconoCorreo, IconoHorario, IconoMensaje, IconoSiguiente, IconoTelefono, IconoUbicacion } from '@/compartido/ui/Iconos'
import { useContadorVisitas } from '@/compartido/visitas/useContadorVisitas'

const ANIO = new Date().getFullYear()

const ENLACE = 'text-texto-suave underline-offset-4 transition-colors hover:text-acento hover:underline'
const TITULO = 'text-sm font-bold uppercase tracking-wider text-titulo'

function Dato({ icono, children }: { icono: ReactNode; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 shrink-0 text-acento" aria-hidden="true">
        {icono}
      </span>
      <div className="min-w-0">{children}</div>
    </li>
  )
}

/**
 * Registra la visita de cada página (req. 7) sin mostrar el número: el contador ya no se ve en el pie, pero las
 * visitas siguen alimentando los gráficos de Estadísticas. Va en el pie de todas las plantillas.
 */
function RegistroVisitas() {
  useContadorVisitas()
  return null
}

/**
 * Pie del portal con el logo, el contacto y los enlaces.
 * Usa el mismo fondo que la página (claro u oscuro según el modo), sin líneas divisorias.
 * Los datos de contacto, las redes y los enlaces se editan en el panel (CU-28).
 */
export function Pie() {
  const { data: configuracion } = useConfiguracion()
  const contacto = configuracion?.contacto
  const redes = configuracion?.redes ?? []
  const enlaces = configuracion?.enlaces ?? []

  return (
    <footer className="mt-auto bg-fondo text-texto">
      <div className="contenedor grid gap-8 py-10 sm:grid-cols-2 sm:gap-10 md:py-14 lg:grid-cols-[1.4fr_1fr_1fr] lg:gap-16">
        <div className="sm:col-span-2 lg:col-span-1">
          <MarcaCarrera />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-texto-suave">
            Carrera de Administración de Empresas. Formamos profesionales para gerenciar y liderar organizaciones.
            Acreditada ante el CEUB.
          </p>
          {redes.length > 0 && (
            <ul aria-label="Redes sociales" className="mt-6 flex flex-wrap gap-2">
              {redes.map(({ red, url }) => (
                <li key={red}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="zona-tactil-alto inline-flex items-center gap-1.5 rounded-full border border-borde px-3 py-1 text-xs font-semibold text-titulo transition-colors hover:border-primario hover:text-acento"
                  >
                    <IconoRed red={red} size={14} />
                    {NOMBRE_RED[red]}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        {contacto && (
          <div>
            <h2 className={TITULO}>Contacto</h2>
            <address className="not-italic">
              <ul className="mt-5 space-y-3 text-sm text-texto-suave">
                <Dato icono={<IconoUbicacion width={18} height={18} />}>
                  <p>{contacto.direccion}</p>
                  <p>{[contacto.referencia, contacto.ciudad].filter(Boolean).join(' · ')}</p>
                </Dato>
                {contacto.telefono && (
                  <Dato icono={<IconoTelefono width={18} height={18} />}>
                    <a href={enlaceTelefono(contacto.telefono)} className={ENLACE}>
                      {contacto.telefono}
                    </a>
                  </Dato>
                )}
                {contacto.whatsapp && (
                  <Dato icono={<IconoMensaje width={18} height={18} />}>
                    <a href={enlaceWhatsapp(contacto.whatsapp)} target="_blank" rel="noopener noreferrer" className={ENLACE}>
                      WhatsApp {formatoWhatsapp(contacto.whatsapp)}
                    </a>
                  </Dato>
                )}
                {contacto.correo && (
                  <Dato icono={<IconoCorreo width={18} height={18} />}>
                    <a href={`mailto:${contacto.correo}`} className={`${ENLACE} break-all`}>
                      {contacto.correo}
                    </a>
                  </Dato>
                )}
                {contacto.horario && <Dato icono={<IconoHorario width={18} height={18} />}>{contacto.horario}</Dato>}
              </ul>
            </address>
          </div>
        )}

        {enlaces.length > 0 && (
          <div>
            <h2 className={TITULO}>Enlaces</h2>
            <ul className="mt-5 space-y-2.5 text-sm">
              {enlaces.map((enlace) => (
                <li key={`${enlace.titulo}-${enlace.url}`} className="flex items-center gap-2">
                  <IconoSiguiente width={14} height={14} aria-hidden="true" className="shrink-0 text-acento" />
                  <EnlaceConfigurable url={enlace.url} className={ENLACE}>
                    {enlace.titulo}
                  </EnlaceConfigurable>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="contenedor flex flex-col gap-2 pb-8 text-xs text-texto-suave sm:flex-row sm:items-center sm:justify-between">
        <p>© {ANIO} Carrera de Administración de Empresas · FCEE · UAGRM</p>
        <RegistroVisitas />
      </div>
    </footer>
  )
}

/**
 * Pie corto del panel y de la pantalla de ingreso: los derechos.
 * enContenedor: alinea el texto con la cabecera de ancho centrado (pantalla de ingreso).
 */
export function PieSimple({ enContenedor = false }: { enContenedor?: boolean }) {
  return (
    <footer className="mt-auto">
      <div
        className={`flex flex-col gap-2 py-4 text-xs text-texto-suave sm:flex-row sm:items-center sm:justify-between ${enContenedor ? 'contenedor' : 'px-4 lg:px-8'}`}
      >
        <p>© {ANIO} Carrera de Administración de Empresas · FCEE · UAGRM</p>
        <RegistroVisitas />
      </div>
    </footer>
  )
}
