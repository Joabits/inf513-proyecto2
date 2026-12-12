<?php

namespace App\Modulos\Sgoe;

use App\Compartido\Busqueda\FuenteBusqueda;
use App\Compartido\Busqueda\Texto;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

/**
 * Textos de la página del SGOE (una sola fila). El resultado nombra la sección donde aparecen los términos.
 * También se encuentra por su nombre y sus siglas: «SGOE», «ISO 21001», «calidad».
 */
class FuenteSgoe implements FuenteBusqueda
{
    /** Columna => nombre de la sección en la página */
    private const SECCIONES = [
        'presentacion' => 'Sistema de Gestión para Organizaciones Educativas',
        'politica' => 'Política de Gestión Organizacional',
        'acreditacion' => 'Relación con la acreditación',
        'estructura_documental' => 'Estructura documental',
    ];

    /** Otras formas de nombrar el sistema */
    private const NOMBRES = ['SGOE', 'NB/ISO 21001', 'ISO 21001', 'Sistema de gestión de calidad'];

    public function tipo(): string
    {
        return 'sgoe';
    }

    public function etiqueta(): string
    {
        return 'Sistema de gestión (SGOE)';
    }

    public function consulta(): Builder
    {
        return Sgoe::query();
    }

    public function columnas(): array
    {
        $fijos = array_map(fn ($nombre) => DB::getPdo()->quote($nombre), [...array_values(self::SECCIONES), ...self::NOMBRES]);

        return [...array_keys(self::SECCIONES), ...$fijos];
    }

    public function orden(): array
    {
        return [];
    }

    public function resultado(Model $fila, array $terminos): array
    {
        $columnas = array_keys(self::SECCIONES);

        // 1) La sección cuyo nombre se buscó; 2) la que tiene todos los términos; 3) la primera con alguno
        $columna = collect($columnas)->first(fn ($c) => collect($terminos)->contains(fn ($t) => Texto::contiene(self::SECCIONES[$c], [$t])))
            ?? collect($columnas)->first(fn ($c) => Texto::contiene($fila->{$c}, $terminos))
            ?? collect($columnas)->first(fn ($c) => collect($terminos)->contains(fn ($t) => Texto::contiene($fila->{$c}, [$t])))
            ?? 'presentacion';

        return [
            'titulo' => self::SECCIONES[$columna],
            'resumen' => Texto::fragmento($fila->{$columna}, $terminos) ?? Texto::fragmento($fila->presentacion, $terminos),
            'meta' => 'Norma NB/ISO 21001:2025',
            'ruta' => '/sgoe',
            'externo' => false,
        ];
    }
}
