import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { DatosDeContacto } from '../componentes/DatosDeContacto'
import { FormMensaje } from '../componentes/FormMensaje'
import { MapaUbicacion } from '../componentes/MapaUbicacion'

/** CU-08 Enviar mensaje de contacto. */
export function Contacto() {
  return (
    <div className="mx-auto max-w-6xl">
      <TituloPagina
        titulo="Contacto"
        subtitulo="¿Tienes una consulta sobre la Carrera, la titulación o los trámites? Escríbenos o visítanos."
      />
      <div className="grid gap-8 lg:grid-cols-[1fr_1.5fr] lg:gap-10">
        <DatosDeContacto />
        <FormMensaje />
      </div>
      <MapaUbicacion />
    </div>
  )
}
