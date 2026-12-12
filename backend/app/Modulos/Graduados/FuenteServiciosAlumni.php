<?php

namespace App\Modulos\Graduados;

use App\Compartido\Busqueda\FuenteBusqueda;
use App\Compartido\Busqueda\Texto;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model as Fila;

/** Servicios del Programa ALUMNI CAE (cursos, posgrado, ofertas laborales...): el resultado abre /alumni. */
class FuenteServiciosAlumni implements FuenteBusqueda
{
    public function tipo(): string
    {
        return 'servicio_alumni';
    }

    public function etiqueta(): string
    {
        return 'Programa ALUMNI';
    }

    public function consulta(): Builder
    {
        return ServicioAlumni::query();
    }

    public function columnas(): array
    {
        return ['titulo', 'descripcion'];
    }

    public function orden(): array
    {
        return [['orden', 'asc'], ['id', 'asc']];
    }

    public function resultado(Fila $fila, array $terminos): array
    {
        /** @var ServicioAlumni $fila */
        return [
            'titulo' => $fila->titulo,
            'resumen' => Texto::fragmento($fila->descripcion, $terminos) ?? $fila->descripcion,
            'meta' => 'Servicio del Programa ALUMNI CAE para graduados',
            'ruta' => '/alumni',
            'externo' => false,
        ];
    }
}
