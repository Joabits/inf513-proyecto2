import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { BarraGuardar } from '@/compartido/ui/BarraGuardar'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { Interruptor } from '@/compartido/ui/Interruptor'
import { actualizarPresentacion } from '../api'
import { esquemaPresentacion, type DatosPresentacion } from '../innova.esquema'
import type { ContenidoInnova } from '../tipos'
import { useGuardarInnova } from '../useInnova'

const SECCION = 'space-y-5 rounded-tema border border-borde-tarjeta bg-tarjeta p-5 sombra-suave sm:p-6 [&>legend+*]:clear-both'
const LEYENDA = 'float-left mb-1 w-full text-lg font-bold text-titulo'

/** Enlaces de las redes de INNOVA. De Instagram y TikTok se puede pegar el enlace de «Compartir perfil»: se guarda sin lo que va después del «?». */
const REDES = [
  { campo: 'facebook', etiqueta: 'Facebook', ejemplo: 'https://www.facebook.com/…' },
  { campo: 'instagram', etiqueta: 'Instagram', ejemplo: 'https://www.instagram.com/…' },
  { campo: 'tiktok', etiqueta: 'TikTok', ejemplo: 'https://www.tiktok.com/@…' },
] as const

const valoresDe = (contenido: ContenidoInnova | null): DatosPresentacion => ({
  presentacion: contenido?.presentacion ?? '',
  mision: contenido?.mision ?? '',
  vision: contenido?.vision ?? '',
  correo: contenido?.correo ?? '',
  ubicacion: contenido?.ubicacion ?? '',
  // Se guarda con el 591; un celular de Bolivia se muestra sin él, como pide la ayuda del campo
  whatsapp: contenido?.whatsapp?.replace(/^591(?=[67][0-9]{7}$)/, '') ?? '',
  facebook: contenido?.facebook ?? '',
  instagram: contenido?.instagram ?? '',
  tiktok: contenido?.tiktok ?? '',
  recibe_solicitudes: contenido?.recibe_solicitudes ?? true,
})

export function FormPresentacionInnova({ contenido }: { contenido: ContenidoInnova | null }) {
  const guardar = useGuardarInnova(actualizarPresentacion)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosPresentacion>({ resolver: zodResolver(esquemaPresentacion), defaultValues: valoresDe(contenido) })
  const valores = useWatch({ control })

  const enviar = (datos: DatosPresentacion) =>
    guardar.mutate(datos, { onSuccess: (info) => reset(valoresDe(info.contenido)), onError: (e) => aplicarErrores(e, setError) })

  const entrada = (campo: Exclude<keyof DatosPresentacion, 'recibe_solicitudes'>) => ({
    id: `innova-${campo}`,
    'aria-describedby': `innova-${campo}-info`,
    'aria-invalid': !!errors[campo],
    className: CLASE_ENTRADA,
    ...register(campo),
  })

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-6">
      <fieldset className={SECCION}>
        <legend className={LEYENDA}>Recepción de solicitudes</legend>
        <Interruptor
          id="innova-recibe_solicitudes"
          etiqueta="Recibir solicitudes de servicio"
          ayuda="Si lo desactivas, la página de INNOVA avisa que por ahora no recibe solicitudes y oculta el formulario."
          {...register('recibe_solicitudes')}
        />
      </fieldset>

      <fieldset className={SECCION}>
        <legend className={LEYENDA}>Presentación</legend>
        <Campo
          id="innova-presentacion"
          etiqueta="¿Qué es INNOVA?"
          ayuda="Deja una línea en blanco para separar párrafos."
          error={errors.presentacion?.message}
          usados={valores.presentacion?.length}
          limite={2000}
        >
          <textarea rows={6} {...entrada('presentacion')} />
        </Campo>
        <div className="grid gap-5 lg:grid-cols-2">
          <Campo id="innova-mision" etiqueta="Misión" opcional error={errors.mision?.message} usados={valores.mision?.length} limite={1000}>
            <textarea rows={4} {...entrada('mision')} />
          </Campo>
          <Campo id="innova-vision" etiqueta="Visión" opcional error={errors.vision?.message} usados={valores.vision?.length} limite={1000}>
            <textarea rows={4} {...entrada('vision')} />
          </Campo>
        </div>
      </fieldset>

      <fieldset className={SECCION}>
        <legend className={LEYENDA}>Contacto</legend>
        <p className="text-sm text-texto-suave">
          Se muestra en la página de INNOVA, junto al formulario de solicitud. Son los datos de INNOVA, no los de la Carrera; deja
          vacío lo que no uses.
        </p>
        <Campo id="innova-ubicacion" etiqueta="Ubicación" opcional error={errors.ubicacion?.message} usados={valores.ubicacion?.length} limite={160}>
          <input type="text" placeholder="Módulo, planta y edificio" {...entrada('ubicacion')} />
        </Campo>
        <div className="grid gap-5 lg:grid-cols-2">
          <Campo id="innova-whatsapp" etiqueta="WhatsApp" opcional ayuda="Un celular de Bolivia, sin el 591: 70000000." error={errors.whatsapp?.message}>
            <input type="text" inputMode="tel" autoComplete="off" placeholder="70000000" {...entrada('whatsapp')} />
          </Campo>
          <Campo id="innova-correo" etiqueta="Correo" opcional error={errors.correo?.message}>
            <input type="email" placeholder="innova@gmail.com" {...entrada('correo')} />
          </Campo>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          {REDES.map(({ campo, etiqueta, ejemplo }) => (
            <Campo key={campo} id={`innova-${campo}`} etiqueta={etiqueta} opcional error={errors[campo]?.message}>
              <input type="url" autoComplete="off" placeholder={ejemplo} {...entrada(campo)} />
            </Campo>
          ))}
        </div>

        <BarraGuardar sucio={isDirty} guardando={guardar.isPending} guardado={guardar.isSuccess && !isDirty} error={errors.root?.message} />
      </fieldset>
    </form>
  )
}
