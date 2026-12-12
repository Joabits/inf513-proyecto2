<?php

namespace App\Modulos\Innova;

use App\Compartido\Busqueda\FuenteBusqueda;
use App\Compartido\Busqueda\Texto;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model as Fila;

/** Proyectos de INNOVA con empresas e interacción social: el resultado abre la página de INNOVA en esa sección. */
class FuenteProyectosInnova implements FuenteBusqueda
{
    public function tipo(): string
    {
        return 'proyecto_innova';
    }

    public function etiqueta(): string
    {
        return 'Proyectos de INNOVA';
    }

    public function consulta(): Builder
    {
        return ProyectoInnova::query();
    }

    public function columnas(): array
    {
        return ['titulo', 'organizacion', 'descripcion'];
    }

    public function orden(): array
    {
        return [['orden', 'asc'], ['id', 'asc']];
    }

    public function resultado(Fila $fila, array $terminos): array
    {
        /** @var ProyectoInnova $fila */
        $resumen = $fila->descripcion ?? $fila->organizacion ?? '';

        return [
            'titulo' => $fila->titulo,
            'resumen' => Texto::fragmento($resumen, $terminos) ?? $resumen,
            'meta' => 'Proyecto de INNOVA · '.ProyectoInnova::ESTADOS[$fila->estado],
            'ruta' => '/empresa-junior#proyectos',
            'externo' => false,
        ];
    }
}
