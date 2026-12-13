<?php

namespace App\Modulos\Admision;

use App\Compartido\Busqueda\FuenteBusqueda;
use App\Compartido\Busqueda\Texto;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

/**
 * Página de admisión (una sola fila): se encuentra por la convocatoria, sus textos, los requisitos y las modalidades.
 * Las dos listas se buscan juntas, unidas en un solo texto con una subconsulta.
 */
class FuenteAdmision implements FuenteBusqueda
{
    /** Otras formas de nombrar la página */
    private const NOMBRES = ['Admisión de nuevos estudiantes', 'Modalidades de ingreso', 'Inscripción'];

    public function tipo(): string
    {
        return 'admision';
    }

    public function etiqueta(): string
    {
        return 'Admisión';
    }

    public function consulta(): Builder
    {
        return Admision::query();
    }

    public function columnas(): array
    {
        // Une los elementos de una lista en un solo texto: string_agg en PostgreSQL, group_concat en SQLite (pruebas)
        $unir = DB::getDriverName() === 'pgsql' ? 'string_agg' : 'group_concat';
        $fijos = array_map(fn ($nombre) => DB::getPdo()->quote($nombre), self::NOMBRES);

        return [
            'convocatoria',
            'presentacion',
            'nota',
            "(SELECT {$unir}(r.nombre, ' ') FROM admision_requisitos r WHERE r.admision_id = admision.id)",
            "(SELECT {$unir}(m.nombre || ' ' || m.descripcion, ' ') FROM admision_modalidades m WHERE m.admision_id = admision.id)",
            ...$fijos,
        ];
    }

    public function orden(): array
    {
        return [];
    }

    public function resultado(Model $fila, array $terminos): array
    {
        /** @var Admision $fila */
        // El resumen muestra dónde aparecen los términos: la presentación, una modalidad, un requisito o la nota
        $textos = [
            $fila->presentacion,
            ...$fila->modalidades->map(fn (Modalidad $m) => "{$m->nombre}: {$m->descripcion}"),
            ...$fila->requisitos->pluck('nombre'),
            $fila->nota,
        ];
        $texto = collect($textos)->first(fn ($t) => Texto::contiene($t, $terminos))
            ?? collect($textos)->first(fn ($t) => collect($terminos)->contains(fn ($termino) => Texto::contiene($t, [$termino])))
            ?? $fila->presentacion;

        return [
            'titulo' => 'Admisión',
            'resumen' => Texto::fragmento($texto, $terminos),
            'meta' => $fila->convocatoria ?? 'Nuevos estudiantes',
            'ruta' => '/admision',
            'externo' => false,
        ];
    }
}
