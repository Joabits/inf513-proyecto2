import { useState } from 'react'
import { Boton } from '@/compartido/ui/Boton'
import { EstadoCarga, MensajeError } from '@/compartido/ui/EstadoCarga'
import { TituloPagina } from '@/compartido/ui/TituloPagina'
import { FormularioGraduado } from '../componentes/FormularioGraduado'
import { SubirFotoGraduado } from '../componentes/SubirFotoGraduado'
import { useGuardarMiGraduado, useMiGraduado } from '../hooks/useGraduados'
import { pendienteDe } from '../seguimiento'

/**
 * CU-10 Registrar o actualizar datos de graduado: el propio graduado (rol Graduado) carga y mantiene al día sus datos.
 * Así la Carrera puede hacer seguimiento a sus titulados. En el directorio público solo se ven nombre, gestiones,
 * modalidad y tema; el CI, el correo, el teléfono y el seguimiento a titulados los ve solo el personal autorizado.
 * Si nunca respondió el seguimiento, o lo respondió hace más de un año, se le pide que lo actualice.
 */
export function MisDatosGraduado() {
  const { data: graduado, isPending, isError, refetch } = useMiGraduado()
  const guardar = useGuardarMiGraduado()
  const [guardado, setGuardado] = useState(false)

  return (
    <div>
      <TituloPagina
        titulo="Mis datos de graduado"
        subtitulo="Registra y mantén al día tus datos para que la Carrera pueda acompañar a sus titulados."
      />

      {isPending && <EstadoCarga />}

      {isError && (
        <div className="space-y-4 py-8 text-center">
          <MensajeError texto="No se pudieron cargar tus datos. Revisa tu conexión e intenta de nuevo." />
          <Boton type="button" variante="borde" onClick={() => refetch()} className="text-sm">
            Reintentar
          </Boton>
        </div>
      )}

      {!isPending && !isError && (
        <div className="rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6">
          <SubirFotoGraduado graduado={graduado ?? null} />

          <p className="mb-5 text-sm leading-relaxed text-texto-suave">
            {graduado
              ? 'Estos son los datos que tienes registrados. Corrige lo que haya cambiado y guarda.'
              : 'Todavía no registraste tus datos. Completa el formulario para aparecer en el directorio de graduados.'}{' '}
            En el directorio público solo se muestran tu nombre, tu foto (si la hay), tus gestiones, la modalidad y el tema de
            graduación; tu situación laboral nunca se publica.
          </p>

          {!guardado && pendienteDe(graduado ?? null) && (
            <p role="status" className="mb-5 rounded-tema border border-primario/30 bg-primario/10 px-4 py-3 text-sm font-semibold text-texto">
              {pendienteDe(graduado ?? null)}
            </p>
          )}

          {guardado && (
            <p role="status" className="mb-5 rounded-tema bg-chip px-4 py-3 text-sm font-semibold text-sobre-chip">
              Tus datos se guardaron.
            </p>
          )}

          <FormularioGraduado
            // Se vuelve a montar cuando llegan los datos guardados, para que el formulario los muestre
            key={graduado?.id ?? 'nuevo'}
            graduado={graduado}
            alGuardar={async (valores) => {
              setGuardado(false)
              await guardar.mutateAsync(valores)
              setGuardado(true)
            }}
          />
        </div>
      )}
    </div>
  )
}
