<?php

namespace App\Modulos\MallaCurricular;

use App\Compartido\Servicios\Bitacora;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * CU-02 Consultar malla curricular (un plan publicado, organizado por semestre) y su administración en el panel:
 * planes con versiones (borrador, vigente, anterior) y las materias de cada plan.
 */
class MallaService
{
    public function __construct(private Bitacora $bitacora) {}

    // ---------- Portal ----------

    /** El plan pedido por su código, o el vigente. Solo planes publicados. */
    public function publica(?string $codigo): array
    {
        $publicados = PlanEstudios::publicados()->get()
            ->sortBy(fn (PlanEstudios $p) => [$p->estado === PlanEstudios::VIGENTE ? 0 : 1, -$p->id])->values();

        $plan = $codigo !== null
            ? $publicados->firstWhere('codigo', $codigo) ?? abort(404, 'Ese plan de estudios no está publicado.')
            : $publicados->first();

        return [
            ...$this->malla($plan),
            'planes' => $publicados->map(fn (PlanEstudios $p) => $p->only(['codigo', 'estado', 'descripcion']))->all(),
        ];
    }

    /** Datos del plan y sus materias por semestre, con lo que habilita cada una y los totales. */
    public function malla(?PlanEstudios $plan): array
    {
        if (! $plan) {
            return ['plan' => null, 'semestres' => []];
        }

        $materias = $plan->materias()->with('prerrequisitos:id,sigla')->get();

        // Para cada materia, las que habilita: las que la tienen como prerrequisito
        $habilita = [];
        foreach ($materias as $materia) {
            foreach ($materia->prerrequisitos as $requisito) {
                $habilita[$requisito->sigla][] = $materia->sigla;
            }
        }

        $semestres = $materias->groupBy('semestre')->map(fn (Collection $delSemestre, $numero) => [
            'numero' => $numero,
            'materias' => $delSemestre->map(fn (Materia $m) => [
                'sigla' => $m->sigla,
                'nombre' => $m->nombre,
                'horas_teoricas' => $m->horas_teoricas,
                'horas_practicas' => $m->horas_practicas,
                'creditos' => $m->creditos,
                'optativa' => $m->optativa,
                'prerrequisitos' => $m->prerrequisitos->pluck('sigla')->values()->all(),
                'habilita' => $habilita[$m->sigla] ?? [],
            ])->values()->all(),
            'totales' => $this->totales($delSemestre),
        ])->values()->all();

        return [
            'plan' => [
                ...$plan->only(['codigo', 'estado', 'descripcion', 'nivel', 'sistema', 'semestres', 'titulaciones', 'nota_graduacion']),
                'total_materias' => $this->totalMaterias($materias),
                'total_creditos' => $materias->where('optativa', false)->sum('creditos'),
            ],
            'semestres' => $semestres,
        ];
    }

    /** Las optativas de graduación cuentan como una sola materia: el estudiante elige una. */
    private function totalMaterias(Collection $materias): int
    {
        return $materias->where('optativa', false)->count() + ($materias->contains('optativa', true) ? 1 : 0);
    }

    private function totales(Collection $materias): array
    {
        $obligatorias = $materias->where('optativa', false);

        return [
            'horas_teoricas' => $obligatorias->sum('horas_teoricas'),
            'horas_practicas' => $obligatorias->sum('horas_practicas'),
            'creditos' => $obligatorias->sum('creditos'),
        ];
    }

    // ---------- Panel: planes ----------

    public function planes(): array
    {
        return PlanEstudios::withCount([
            'materias as obligatorias' => fn ($q) => $q->where('optativa', false),
            'materias as optativas' => fn ($q) => $q->where('optativa', true),
        ])->get()
            ->sortBy(fn (PlanEstudios $p) => [array_search($p->estado, [PlanEstudios::VIGENTE, PlanEstudios::BORRADOR, PlanEstudios::ANTERIOR], true), -$p->id])
            ->map(fn (PlanEstudios $p) => [
                ...$p->only(['id', 'codigo', 'estado', 'descripcion', 'semestres']),
                // Las optativas de graduación cuentan como una sola materia, igual que en la página
                'total_materias' => $p->obligatorias + ($p->optativas > 0 ? 1 : 0),
                'actualizado' => $p->updated_at?->toIso8601String(),
            ])->values()->all();
    }

    /** El plan con todos sus datos y las materias tal como se editan (con sus ids). */
    public function detalle(PlanEstudios $plan): array
    {
        $materias = $plan->materias()->with('prerrequisitos:id')->get();

        return [
            ...$plan->only(['id', 'codigo', 'estado', 'descripcion', 'nivel', 'sistema', 'semestres', 'titulaciones', 'nota_graduacion']),
            'total_materias' => $this->totalMaterias($materias),
            'total_creditos' => $materias->where('optativa', false)->sum('creditos'),
            'materias' => $materias->map(fn (Materia $m) => [
                ...$m->only(['id', 'sigla', 'nombre', 'semestre', 'horas_teoricas', 'horas_practicas', 'creditos', 'optativa', 'orden']),
                'prerrequisitos' => $m->prerrequisitos->pluck('id')->values()->all(),
            ])->all(),
        ];
    }

    /** Plan nuevo en borrador: vacío o copia de otro plan, con sus materias y prerrequisitos. */
    public function crearPlan(array $datos, User $usuario): PlanEstudios
    {
        $origen = isset($datos['copiar_de']) ? PlanEstudios::findOrFail($datos['copiar_de']) : null;

        $plan = DB::transaction(function () use ($datos, $origen) {
            $plan = PlanEstudios::create([
                'codigo' => $datos['codigo'],
                'estado' => PlanEstudios::BORRADOR,
                'descripcion' => null,
                'nivel' => $origen->nivel ?? 'Licenciatura',
                'sistema' => $origen->sistema ?? 'Semestralizado',
                'semestres' => $origen->semestres ?? 10,
                'titulaciones' => $origen?->titulaciones,
                'nota_graduacion' => $origen?->nota_graduacion,
            ]);

            if ($origen) {
                $nuevas = [];
                $copiadas = $origen->materias()->with('prerrequisitos:id')->get();
                foreach ($copiadas as $materia) {
                    $nuevas[$materia->id] = $plan->materias()->create($materia->only($materia->getFillable()))->id;
                }
                foreach ($copiadas as $materia) {
                    $requisitos = $materia->prerrequisitos->pluck('id')->map(fn ($id) => $nuevas[$id])->all();
                    Materia::find($nuevas[$materia->id])->prerrequisitos()->attach($requisitos);
                }
            }

            return $plan;
        });

        $this->bitacora->accion($usuario, 'crear', 'Malla curricular', $origen
            ? "Plan {$plan->codigo} (copia del plan {$origen->codigo})"
            : "Plan {$plan->codigo}");

        return $plan;
    }

    public function actualizarPlan(PlanEstudios $plan, array $datos, User $usuario): void
    {
        $antes = $plan->getAttributes();
        $plan->update($datos);
        $this->bitacora->accion($usuario, 'editar', 'Malla curricular', "Datos del plan {$plan->codigo}", Bitacora::comparar($antes, $plan));
    }

    /**
     * Publica u oculta un plan. Solo hay un vigente: al hacer vigente otro, el que lo era pasa a anterior.
     * El vigente no se oculta directamente: primero se publica otro como vigente.
     */
    public function cambiarEstado(PlanEstudios $plan, string $estado, User $usuario): void
    {
        if ($plan->estado === $estado) {
            return;
        }
        if ($plan->estado === PlanEstudios::VIGENTE) {
            throw ValidationException::withMessages(['estado' => 'El plan vigente no se puede ocultar ni pasar a anterior: primero publique otro plan como vigente.']);
        }
        if ($estado === PlanEstudios::VIGENTE && ! $plan->materias()->exists()) {
            throw ValidationException::withMessages(['estado' => 'Agregue las materias del plan antes de publicarlo como vigente.']);
        }

        DB::transaction(function () use ($plan, $estado) {
            if ($estado === PlanEstudios::VIGENTE) {
                PlanEstudios::where('estado', PlanEstudios::VIGENTE)->update(['estado' => PlanEstudios::ANTERIOR]);
            }
            $plan->update(['estado' => $estado]);
        });

        $texto = ['vigente' => 'publicado como vigente', 'anterior' => 'publicado como plan anterior', 'borrador' => 'oculto (borrador)'][$estado];
        $this->bitacora->accion($usuario, 'editar', 'Malla curricular', "Plan {$plan->codigo}: {$texto}");
    }

    public function eliminarPlan(PlanEstudios $plan, User $usuario): void
    {
        if ($plan->estado === PlanEstudios::VIGENTE) {
            throw ValidationException::withMessages(['estado' => 'El plan vigente no se puede eliminar: primero publique otro plan como vigente.']);
        }

        $plan->delete();
        $this->bitacora->accion($usuario, 'eliminar', 'Malla curricular', "Plan {$plan->codigo}");
    }

    // ---------- Panel: materias ----------

    public function guardarMateria(PlanEstudios $plan, ?Materia $materia, array $datos, User $usuario): Materia
    {
        $requisitos = $datos['prerrequisitos'] ?? [];
        unset($datos['prerrequisitos']);

        $nueva = $materia === null;
        $materia ??= new Materia(['plan_id' => $plan->id]);
        $antes = $materia->getAttributes();

        // Una materia nueva, o que cambia de semestre, va al final de su semestre
        if ($nueva || $materia->semestre !== (int) $datos['semestre']) {
            $datos['orden'] = (int) $plan->materias()->where('semestre', $datos['semestre'])->max('orden') + 1;
        }

        DB::transaction(function () use ($plan, $materia, $datos, $requisitos) {
            $materia->fill($datos);
            $materia->plan_id = $plan->id;
            $materia->save();
            $materia->prerrequisitos()->sync($requisitos);
        });

        $this->bitacora->accion(
            $usuario,
            $nueva ? 'crear' : 'editar',
            'Malla curricular',
            "Plan {$plan->codigo}: {$materia->sigla} {$materia->nombre}",
            $nueva ? null : Bitacora::comparar($antes, $materia),
        );

        return $materia;
    }

    /** Sube o baja la materia un lugar dentro de su semestre. */
    public function moverMateria(PlanEstudios $plan, Materia $materia, string $direccion): void
    {
        $vecina = $plan->materias()->where('semestre', $materia->semestre)
            ->where('orden', $direccion === 'arriba' ? '<' : '>', $materia->orden)
            ->reorder('orden', $direccion === 'arriba' ? 'desc' : 'asc')
            ->first();

        if (! $vecina) {
            return;
        }

        DB::transaction(function () use ($materia, $vecina) {
            [$materia->orden, $vecina->orden] = [$vecina->orden, $materia->orden];
            $materia->save();
            $vecina->save();
        });
    }

    public function eliminarMateria(PlanEstudios $plan, Materia $materia, User $usuario): void
    {
        $materia->delete();
        $this->bitacora->accion($usuario, 'eliminar', 'Malla curricular', "Plan {$plan->codigo}: {$materia->sigla} {$materia->nombre}");
    }
}
