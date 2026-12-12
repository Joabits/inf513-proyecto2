<?php

namespace App\Modulos\Graduados;

use App\Compartido\Servicios\Bitacora;
use App\Http\Controllers\Controller as BaseController;
use Illuminate\Support\Facades\DB;

/** Programa ALUMNI CAE: la página pública /alumni y su edición en Gestión de Graduados. */
class ProgramaAlumniController extends BaseController
{
    public function __construct(private Bitacora $bitacora) {}

    /** Público: presentación, líneas de trabajo y servicios del programa. */
    public function mostrar(): array
    {
        $programa = ProgramaAlumni::first();

        return [
            'contenido' => $programa?->only(['presentacion', 'linea_seguimiento', 'linea_asociacion']),
            'servicios' => ServicioAlumni::orderBy('orden')->get()
                ->map(fn (ServicioAlumni $s) => $s->only(['id', 'titulo', 'descripcion', 'enlace']))->all(),
        ];
    }

    public function actualizarContenido(ProgramaAlumniRequest $request): array
    {
        $programa = ProgramaAlumni::first() ?? new ProgramaAlumni;
        $antes = $programa->getAttributes();

        $programa->fill($request->validated());
        $programa->user_id = $request->user()->id;
        $programa->save();

        $cambios = $antes === [] ? null : Bitacora::comparar($antes, $programa);
        $this->bitacora->accion($request->user(), 'editar', 'Programa ALUMNI: presentación', null, $cambios);

        return $this->mostrar();
    }

    /** La lista se guarda completa: su posición es el orden en que se muestra. */
    public function guardarServicios(ServiciosAlumniRequest $request): array
    {
        DB::transaction(function () use ($request) {
            ServicioAlumni::query()->delete();

            foreach (array_values($request->validated('servicios')) as $orden => $servicio) {
                ServicioAlumni::create([...$servicio, 'orden' => $orden]);
            }
        });

        $this->bitacora->accion($request->user(), 'editar', 'Programa ALUMNI: servicios');

        return $this->mostrar();
    }
}
