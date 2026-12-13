<?php

namespace App\Modulos\Vinculacion;

use App\Compartido\Busqueda\FuenteBusqueda;
use App\Compartido\Busqueda\Texto;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model as Fila;

/** Pasantías y prácticas empresariales: los textos de la página (presentación y proceso). */
class FuentePracticas implements FuenteBusqueda
{
    private const COLUMNAS = ['presentacion', 'proceso'];

    public function tipo(): string
    {
        return 'practicas';
    }

    public function etiqueta(): string
    {
        return 'Prácticas empresariales';
    }

    public function consulta(): Builder
    {
        return Practicas::query();
    }

    public function columnas(): array
    {
        return self::COLUMNAS;
    }

    public function orden(): array
    {
        return [['id', 'asc']];
    }

    public function resultado(Fila $fila, array $terminos): array
    {
        /** @var Practicas $fila */
        $texto = collect(self::COLUMNAS)->map(fn ($c) => $fila->{$c})->first(fn ($t) => Texto::contiene($t, $terminos)) ?? $fila->presentacion;

        return [
            'titulo' => 'Pasantías y prácticas empresariales',
            'resumen' => Texto::fragmento($texto, $terminos) ?? $texto,
            'meta' => 'Vinculación',
            'ruta' => '/practicas',
            'externo' => false,
        ];
    }
}
