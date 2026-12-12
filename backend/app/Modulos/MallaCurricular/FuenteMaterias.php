<?php

namespace App\Modulos\MallaCurricular;

use App\Compartido\Busqueda\FuenteBusqueda;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

/** Materias de los planes publicados: se encuentran por nombre o por sigla. Los borradores no aparecen. */
class FuenteMaterias implements FuenteBusqueda
{
    public function tipo(): string
    {
        return 'materia';
    }

    public function etiqueta(): string
    {
        return 'Materias';
    }

    public function consulta(): Builder
    {
        return Materia::query()->with('plan')->whereHas('plan', fn (Builder $plan) => $plan->publicados());
    }

    public function columnas(): array
    {
        return ['nombre', 'sigla'];
    }

    public function orden(): array
    {
        // La misma materia en varios planes: primero la del plan vigente
        $vigentePrimero = DB::raw("(select case when malla_plan.estado = 'vigente' then 0 else 1 end from malla_plan where malla_plan.id = malla_materias.plan_id)");

        return [[$vigentePrimero, 'asc'], ['semestre', 'asc'], ['orden', 'asc']];
    }

    public function resultado(Model $fila, array $terminos): array
    {
        /** @var Materia $fila */
        $vigente = $fila->plan->estado === PlanEstudios::VIGENTE;

        return [
            'titulo' => $fila->nombre,
            'resumen' => null,
            'meta' => "{$fila->sigla} · {$fila->semestre}.º semestre".($vigente ? '' : " · plan {$fila->plan->codigo} (anterior)"),
            'ruta' => $vigente ? '/malla-curricular' : '/malla-curricular?plan='.rawurlencode($fila->plan->codigo),
            'externo' => false,
        ];
    }
}
