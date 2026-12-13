<?php

namespace App\Modulos\Vinculacion;

use App\Compartido\Servicios\Bitacora;
use App\Http\Controllers\Controller as BaseController;
use Illuminate\Support\Arr;

/** Texto de introducción de la página «Convenios y vinculación». */
class ContenidoController extends BaseController
{
    public function __construct(private Bitacora $bitacora) {}

    public function mostrar(): array
    {
        return ['presentacion' => Contenido::query()->value('presentacion')];
    }

    public function actualizar(ContenidoRequest $request): array
    {
        $contenido = Contenido::first() ?? new Contenido;
        $antes = $contenido->getAttributes();

        // La introducción es opcional: vacía, la página no la muestra (la columna no admite null)
        $contenido->presentacion = $request->validated()['presentacion'] ?? '';
        $contenido->user_id = $request->user()->id;
        $contenido->save();

        $cambios = $antes === [] ? null : (Arr::except(Bitacora::comparar($antes, $contenido) ?? [], ['user_id']) ?: null);
        $this->bitacora->accion($request->user(), 'editar', 'Convenios y vinculación: introducción', null, $cambios);

        return $this->mostrar();
    }
}
