<?php

namespace App\Modulos\Vinculacion;

use App\Compartido\Busqueda\FuenteBusqueda;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model as Fila;

/** Requisitos de las prácticas (carta de solicitud, hoja de vida...): el resultado abre la página en la lista. */
class FuenteRequisitosPractica implements FuenteBusqueda
{
    public function tipo(): string
    {
        return 'requisito_practica';
    }

    public function etiqueta(): string
    {
        return 'Requisitos para la práctica';
    }

    public function consulta(): Builder
    {
        return RequisitoPractica::query();
    }

    public function columnas(): array
    {
        return ['nombre'];
    }

    public function orden(): array
    {
        return [['orden', 'asc'], ['id', 'asc']];
    }

    public function resultado(Fila $fila, array $terminos): array
    {
        /** @var RequisitoPractica $fila */
        return [
            'titulo' => $fila->nombre,
            'resumen' => 'Requisito que presenta el estudiante para su práctica empresarial.',
            'meta' => 'Prácticas empresariales',
            'ruta' => '/practicas#requisitos',
            'externo' => false,
        ];
    }
}
