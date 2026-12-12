import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { aplicarErrores } from '@/compartido/api/errores'
import { Boton } from '@/compartido/ui/Boton'
import { BotonConfirmar } from '@/compartido/ui/BotonConfirmar'
import { useCambiosSinGuardar } from '@/compartido/ui/cambiosSinGuardar'
import { Campo, CLASE_ENTRADA } from '@/compartido/ui/Campo'
import { IconoEliminar } from '@/compartido/ui/Iconos'
import { SelectorCampo } from '@/compartido/ui/Selector'
import { eliminarMateria, guardarMateria } from '../api'
import { nombreSemestre, normalizar } from '../formato'
import { esquemaMateria, type DatosMateria, type MateriaValidada } from '../malla.esquema'
import type { MateriaPlan, PlanDetalle } from '../tipos'
import { useGuardarPlan } from '../useMalla'

const texto = (n: number | null) => (n === null ? '' : String(n))

const valoresDe = (materia: MateriaPlan | null, semestre: number): DatosMateria => ({
  sigla: materia?.sigla ?? '',
  nombre: materia?.nombre ?? '',
  semestre: String(materia?.semestre ?? semestre),
  horas_teoricas: texto(materia?.horas_teoricas ?? null),
  horas_practicas: texto(materia?.horas_practicas ?? null),
  creditos: texto(materia?.creditos ?? null),
  optativa: materia?.optativa ?? false,
  prerrequisitos: materia?.prerrequisitos ?? [],
})

/**
 * Crear o editar una materia del plan. Los requisitos se eligen entre las materias de semestres anteriores:
 * lo que se ve marcado es lo que se guarda, así la malla nunca pide cursar antes algo que viene después.
 */
export function FormMateria({ plan, materia, semestre, alTerminar }: { plan: PlanDetalle; materia: MateriaPlan | null; semestre: number; alTerminar: () => void }) {
  const guardar = useGuardarPlan(plan.id, ({ datos, requisitos }: { datos: MateriaValidada; requisitos: number[] }) =>
    guardarMateria(plan.id, materia?.id ?? null, datos, requisitos),
  )
  const eliminar = useGuardarPlan(plan.id, () => eliminarMateria(plan.id, materia!.id))
  const [filtro, setFiltro] = useState('')

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isDirty },
  } = useForm<DatosMateria, unknown, MateriaValidada>({ resolver: zodResolver(esquemaMateria), defaultValues: valoresDe(materia, semestre) })
  const elegido = Number(useWatch({ control, name: 'semestre' }))
  const marcados = useWatch({ control, name: 'prerrequisitos' })
  useCambiosSinGuardar(isDirty)

  // Requisitos posibles: materias de semestres anteriores, agrupadas por semestre
  const buscado = normalizar(filtro.trim())
  const grupos = new Map<number, MateriaPlan[]>()
  for (const m of plan.materias) {
    if (m.semestre >= elegido || m.id === materia?.id) continue
    if (buscado && !normalizar(`${m.sigla} ${m.nombre}`).includes(buscado)) continue
    grupos.set(m.semestre, [...(grupos.get(m.semestre) ?? []), m])
  }
  const anteriores = [...grupos].sort(([a], [b]) => a - b)

  const validos = new Set(plan.materias.filter((m) => m.semestre < elegido).map((m) => m.id))
  const requisitos = marcados.filter((id) => validos.has(id))
  const piden = materia ? plan.materias.filter((m) => m.prerrequisitos.includes(materia.id)) : []

  const alternar = (id: number) =>
    setValue('prerrequisitos', marcados.includes(id) ? marcados.filter((r) => r !== id) : [...marcados, id], { shouldDirty: true })

  const enviar = (datos: MateriaValidada) =>
    guardar.mutate({ datos, requisitos }, { onSuccess: alTerminar, onError: (e) => aplicarErrores(e, setError) })

  const entrada = (campo: 'sigla' | 'nombre' | 'horas_teoricas' | 'horas_practicas' | 'creditos') => ({
    id: `materia-${campo}`,
    'aria-describedby': `materia-${campo}-info`,
    'aria-invalid': !!errors[campo],
    className: CLASE_ENTRADA,
    ...register(campo),
  })

  const semestres = Array.from({ length: plan.semestres }, (_, i) => ({ valor: String(i + 1), etiqueta: nombreSemestre(i + 1) }))

  return (
    <form onSubmit={handleSubmit(enviar)} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <Campo id="materia-sigla" etiqueta="Sigla" error={errors.sigla?.message}>
          <input placeholder="ADM-100" autoCapitalize="characters" {...entrada('sigla')} />
        </Campo>
        <Campo id="materia-nombre" etiqueta="Nombre" error={errors.nombre?.message}>
          <input {...entrada('nombre')} />
        </Campo>
      </div>

      <div className="grid gap-4 sm:grid-cols-[13rem_repeat(3,minmax(0,1fr))]">
        <Campo id="materia-semestre" etiqueta="Semestre" error={errors.semestre?.message}>
          <SelectorCampo control={control} name="semestre" id="materia-semestre" opciones={semestres} />
        </Campo>
        <Campo id="materia-horas_teoricas" etiqueta="Horas teóricas" error={errors.horas_teoricas?.message}>
          <input inputMode="numeric" {...entrada('horas_teoricas')} />
        </Campo>
        <Campo id="materia-horas_practicas" etiqueta="Horas prácticas" error={errors.horas_practicas?.message}>
          <input inputMode="numeric" {...entrada('horas_practicas')} />
        </Campo>
        <Campo id="materia-creditos" etiqueta="Créditos" error={errors.creditos?.message}>
          <input inputMode="numeric" {...entrada('creditos')} />
        </Campo>
      </div>

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-titulo" {...register('optativa')} />
        <span>
          <span className="font-semibold text-titulo">Opción de graduación</span>
          <span className="block text-texto-suave">
            Materia optativa: el estudiante elige una sola. Si todas las de un semestre lo son, la página las muestra juntas.
          </span>
        </span>
      </label>

      <fieldset className="min-w-0">
        <legend className="text-sm font-semibold text-titulo">Requisitos</legend>
        <p className="text-sm text-texto-suave">
          {elegido > 1 ? 'Materias que hay que aprobar antes. Solo se eligen de semestres anteriores.' : 'Las materias del primer semestre no tienen requisitos.'}
        </p>
        {elegido > 1 && (
          <>
            <input
              type="search"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              placeholder="Buscar por sigla o nombre"
              aria-label="Buscar entre las materias de semestres anteriores"
              className={`${CLASE_ENTRADA} mt-2`}
            />
            <div className="mt-3 max-h-64 space-y-4 overflow-y-auto rounded-tema border border-borde p-3">
              {anteriores.length === 0 && <p className="text-sm text-texto-suave">Ninguna materia coincide.</p>}
              {anteriores.map(([numero, materias]) => (
                <div key={numero}>
                  <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-texto-suave">{nombreSemestre(numero)}</p>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {materias.map((m) => (
                      <label key={m.id} className="flex items-start gap-2 text-sm">
                        <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-titulo" checked={marcados.includes(m.id)} onChange={() => alternar(m.id)} />
                        <span>
                          <span className="font-semibold text-titulo">{m.sigla}</span> {m.nombre}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-sm text-texto-suave" aria-live="polite">
              {requisitos.length === 0 ? 'Sin requisitos.' : requisitos.length === 1 ? '1 requisito elegido.' : `${requisitos.length} requisitos elegidos.`}
            </p>
          </>
        )}
        {errors.prerrequisitos?.message && <p className="mt-1 text-sm font-semibold text-acento">{errors.prerrequisitos.message}</p>}
      </fieldset>

      {errors.root?.message && <p className="text-sm font-semibold text-acento">{errors.root.message}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-borde pt-4">
        {materia ? (
          <BotonConfirmar
            pregunta={piden.length ? `¿Eliminar? ${piden.map((m) => m.sigla).join(', ')} la ${piden.length === 1 ? 'pide' : 'piden'} como requisito.` : '¿Eliminar esta materia?'}
            confirmar="Sí, eliminar"
            ocupado={eliminar.isPending}
            alConfirmar={() => eliminar.mutate(undefined, { onSuccess: alTerminar })}
          >
            <IconoEliminar width={16} height={16} /> Eliminar materia
          </BotonConfirmar>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Boton type="button" variante="borde" onClick={alTerminar}>
            Cancelar
          </Boton>
          <Boton type="submit" disabled={guardar.isPending}>
            {guardar.isPending ? 'Guardando...' : materia ? 'Guardar cambios' : 'Agregar materia'}
          </Boton>
        </div>
      </div>
    </form>
  )
}
