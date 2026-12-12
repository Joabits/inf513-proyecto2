<?php

namespace App\Modulos\MallaCurricular;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Panel › Malla curricular: planes de estudio con versiones y sus materias. */
class GestionMallaController extends Controller
{
    public function __construct(private MallaService $servicio) {}

    public function planes(): array
    {
        return ['data' => $this->servicio->planes()];
    }

    public function crear(CrearPlanRequest $request): array
    {
        $plan = $this->servicio->crearPlan($request->validated(), $request->user());

        return ['data' => $this->servicio->detalle($plan)];
    }

    public function detalle(PlanEstudios $plan): array
    {
        return ['data' => $this->servicio->detalle($plan)];
    }

    public function actualizar(DatosPlanRequest $request, PlanEstudios $plan): array
    {
        $this->servicio->actualizarPlan($plan, $request->validated(), $request->user());

        return ['data' => $this->servicio->detalle($plan->refresh())];
    }

    public function cambiarEstado(EstadoPlanRequest $request, PlanEstudios $plan): array
    {
        $this->servicio->cambiarEstado($plan, $request->validated('estado'), $request->user());

        return ['data' => $this->servicio->planes()];
    }

    public function eliminar(Request $request, PlanEstudios $plan)
    {
        $this->servicio->eliminarPlan($plan, $request->user());

        return response()->noContent();
    }

    public function crearMateria(MateriaRequest $request, PlanEstudios $plan): array
    {
        $this->servicio->guardarMateria($plan, null, $request->validated(), $request->user());

        return ['data' => $this->servicio->detalle($plan->refresh())];
    }

    public function actualizarMateria(MateriaRequest $request, PlanEstudios $plan, Materia $materia): array
    {
        $this->servicio->guardarMateria($plan, $materia, $request->validated(), $request->user());

        return ['data' => $this->servicio->detalle($plan->refresh())];
    }

    public function moverMateria(Request $request, PlanEstudios $plan, Materia $materia): array
    {
        $direccion = $request->validate(['direccion' => ['required', Rule::in(['arriba', 'abajo'])]])['direccion'];
        $this->servicio->moverMateria($plan, $materia, $direccion);

        return ['data' => $this->servicio->detalle($plan)];
    }

    public function eliminarMateria(Request $request, PlanEstudios $plan, Materia $materia): array
    {
        $this->servicio->eliminarMateria($plan, $materia, $request->user());

        return ['data' => $this->servicio->detalle($plan->refresh())];
    }
}
