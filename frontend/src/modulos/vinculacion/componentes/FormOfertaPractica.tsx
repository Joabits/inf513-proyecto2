import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { Boton } from '@/compartido/ui/Boton'
import { useCambiosSinGuardar } from '@/compartido/ui/cambiosSinGuardar'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { Interruptor } from '@/compartido/ui/Interruptor'
import { SelectorCampo, type OpcionSelector } from '@/compartido/ui/Selector'
import { SelectorFechaCampo } from '@/compartido/ui/SelectorFecha'
import { actualizarOfertaPractica, crearOfertaPractica } from '../api/practicas'
import { LIMITES_OFERTA, ofertaSchema, SEMESTRE_MAXIMO, type DatosOferta } from '../esquema/ofertaSchema'
import { useCambiarOfertas } from '../hooks/usePracticas'
import { hoyIso } from '../ofertas'
import type { ModalidadPractica, OfertaPracticaPanel } from '../tipos'

type CampoTexto = keyof typeof LIMITES_OFERTA

const SEMESTRES: OpcionSelector[] = [
  { valor: '', etiqueta: 'Sin mínimo' },
  ...Array.from({ length: SEMESTRE_MAXIMO }, (_, i) => ({ valor: String(i + 1), etiqueta: `Desde ${i + 1}.º semestre` })),
]

const valoresDe = (oferta?: OfertaPracticaPanel): DatosOferta => ({
  empresa: oferta?.empresa ?? '',
  cargo: oferta?.cargo ?? '',
  descripcion: oferta?.descripcion ?? '',
  modalidad: oferta?.modalidad ?? '',
  semestre_minimo: oferta?.semestre_minimo ? String(oferta.semestre_minimo) : '',
  cierre: oferta?.cierre.slice(0, 10) ?? '',
  enlace: oferta?.enlace ?? '',
  contacto: oferta?.contacto ?? '',
  // Una oferta nueva se publica al guardarla, salvo que se apague
  publicada: oferta?.publicada ?? true,
})

/**
 * Agregar o editar una oferta de práctica, dentro de una ventana del panel. La modalidad se elige de las que tiene
 * la página; si la de la oferta ya no existe, se muestra igual para que se vea qué cambiar.
 */
export function FormOfertaPractica(props: { oferta?: OfertaPracticaPanel; modalidades: ModalidadPractica[]; alTerminar: () => void }) {
  const { oferta, modalidades, alTerminar } = props
  const prefijo = oferta ? `oferta-${oferta.id}` : 'oferta-nueva'
  const guardar = useCambiarOfertas((datos: DatosOferta) => (oferta ? actualizarOfertaPractica(oferta.id, datos) : crearOfertaPractica(datos)))
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosOferta>({ resolver: zodResolver(ofertaSchema), defaultValues: valoresDe(oferta) })
  const valores = useWatch({ control })
  useCambiosSinGuardar(isDirty)

  const nombres = modalidades.map((m) => m.nombre)
  const opcionesModalidad: OpcionSelector[] = [
    { valor: '', etiqueta: 'Cualquiera' },
    ...nombres.map((nombre) => ({ valor: nombre, etiqueta: nombre })),
    ...(oferta?.modalidad && !nombres.includes(oferta.modalidad) ? [{ valor: oferta.modalidad, etiqueta: `${oferta.modalidad} (ya no está en la página)` }] : []),
  ]

  const enviar = (datos: DatosOferta) => guardar.mutate(datos, { onSuccess: alTerminar, onError: (e) => aplicarErrores(e, setError) })

  const id = (campo: string) => `${prefijo}-${campo}`

  const texto = (campo: CampoTexto) => ({
    id: id(campo),
    error: errors[campo]?.message,
    usados: valores[campo]?.length,
    limite: LIMITES_OFERTA[campo],
  })

  const entrada = (campo: CampoTexto) => ({
    id: id(campo),
    'aria-describedby': `${id(campo)}-info`,
    'aria-invalid': !!errors[campo],
    className: CLASE_ENTRADA,
    ...register(campo),
  })

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Campo etiqueta="Empresa" {...texto('empresa')}>
          <input placeholder="Ej. Distribuidora Andina S.R.L." {...entrada('empresa')} />
        </Campo>
        <Campo etiqueta="Puesto o área" {...texto('cargo')}>
          <input placeholder="Ej. Practicante de marketing" {...entrada('cargo')} />
        </Campo>
      </div>

      <Campo etiqueta="Qué hará el estudiante" ayuda="Las tareas y lo que aprenderá, en pocas líneas." {...texto('descripcion')}>
        <textarea rows={4} {...entrada('descripcion')} />
      </Campo>

      <div className="grid gap-5 md:grid-cols-2">
        <Campo id={id('modalidad')} etiqueta="Modalidad" opcional error={errors.modalidad?.message}>
          <SelectorCampo
            control={control}
            name="modalidad"
            id={id('modalidad')}
            aria-describedby={`${id('modalidad')}-info`}
            aria-invalid={!!errors.modalidad}
            opciones={opcionesModalidad}
          />
        </Campo>
        <Campo id={id('semestre_minimo')} etiqueta="Semestre mínimo" opcional error={errors.semestre_minimo?.message}>
          <SelectorCampo
            control={control}
            name="semestre_minimo"
            id={id('semestre_minimo')}
            aria-describedby={`${id('semestre_minimo')}-info`}
            aria-invalid={!!errors.semestre_minimo}
            opciones={SEMESTRES}
          />
        </Campo>
      </div>

      <Campo
        id={id('cierre')}
        etiqueta="Se puede postular hasta"
        ayuda="Ese día todavía se ve en la página; al día siguiente se oculta sola."
        error={errors.cierre?.message}
      >
        <SelectorFechaCampo
          control={control}
          name="cierre"
          id={id('cierre')}
          aria-describedby={`${id('cierre')}-info`}
          aria-invalid={!!errors.cierre}
          min={valores.publicada ? hoyIso() : undefined}
        />
      </Campo>

      <fieldset className="min-w-0 space-y-5 rounded-tema border border-borde bg-superficie p-4">
        <legend className="px-1 text-sm font-bold text-titulo">Cómo postular</legend>
        <p className="text-sm text-texto-suave">El estudiante postula directamente con la empresa. Escribe al menos uno de los dos.</p>
        <Campo etiqueta="Enlace para postular" ayuda="La página de la convocatoria o del formulario. Debe empezar con https://." {...texto('enlace')}>
          <input inputMode="url" placeholder="https://..." {...entrada('enlace')} />
        </Campo>
        <Campo etiqueta="Contacto" ayuda="Un correo o un teléfono, con el nombre de la persona si lo tienes." {...texto('contacto')}>
          <input placeholder="Ej. practicas@empresa.com" {...entrada('contacto')} />
        </Campo>
      </fieldset>

      <div className="border-t border-borde pt-5">
        <Interruptor
          id={id('publicada')}
          etiqueta="Publicada en la página de prácticas"
          ayuda="Apágala para guardarla como borrador: queda aquí, pero los visitantes no la ven."
          {...register('publicada')}
        />
      </div>

      {errors.root && (
        <p role="alert" className="text-sm font-semibold text-acento">
          {errors.root.message}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3 border-t border-borde pt-5">
        <Boton type="button" variante="borde" onClick={alTerminar}>
          Cancelar
        </Boton>
        <Boton type="submit" disabled={guardar.isPending}>
          {guardar.isPending ? 'Guardando...' : oferta ? 'Guardar cambios' : 'Agregar oferta'}
        </Boton>
      </div>
    </form>
  )
}
