<?php

namespace App\Modulos\Sgoe;

use App\Compartido\Busqueda\FuenteBusqueda;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/** Procesos del mapa del SGOE (planificación estratégica, graduación...): el resultado abre el mapa en /sgoe. */
class FuenteProcesosSgoe implements FuenteBusqueda
{
    private const NIVELES = ['estrategico' => 'Proceso estratégico', 'misional' => 'Proceso misional', 'soporte' => 'Proceso de soporte'];

    public function tipo(): string
    {
        return 'proceso_sgoe';
    }

    public function etiqueta(): string
    {
        return 'Procesos del SGOE';
    }

    public function consulta(): Builder
    {
        return Proceso::query();
    }

    public function columnas(): array
    {
        return ['nombre'];
    }

    public function orden(): array
    {
        return [['nivel', 'asc'], ['orden', 'asc']];
    }

    public function resultado(Model $fila, array $terminos): array
    {
        /** @var Proceso $fila */
        return [
            'titulo' => $fila->nombre,
            'resumen' => null,
            'meta' => self::NIVELES[$fila->nivel].' del Sistema de Gestión para Organizaciones Educativas',
            'ruta' => '/sgoe#mapa',
            'externo' => false,
        ];
    }
}
