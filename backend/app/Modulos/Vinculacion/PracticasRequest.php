<?php

namespace App\Modulos\Vinculacion;

use Illuminate\Foundation\Http\FormRequest;

/** La página completa de prácticas: textos, categoría de documentos y las dos listas, en orden. */
class PracticasRequest extends FormRequest
{
    public const MAXIMO_MODALIDADES = 6;

    public const MAXIMO_REQUISITOS = 15;

    public function rules(): array
    {
        return [
            'presentacion' => ['required', 'string', 'max:2000'],
            'proceso' => ['nullable', 'string', 'max:2000'],
            'categoria_documentos_id' => ['nullable', 'integer', 'exists:documento_categorias,id'],
            'modalidades' => ['present', 'array', 'max:'.self::MAXIMO_MODALIDADES],
            'modalidades.*.nombre' => ['required', 'string', 'max:80', 'distinct:ignore_case'],
            'modalidades.*.descripcion' => ['required', 'string', 'max:300'],
            'requisitos' => ['present', 'array', 'max:'.self::MAXIMO_REQUISITOS],
            'requisitos.*.nombre' => ['required', 'string', 'max:200', 'distinct:ignore_case'],
        ];
    }

    public function attributes(): array
    {
        return [
            'presentacion' => 'presentación',
            'proceso' => 'proceso',
            'categoria_documentos_id' => 'categoría de documentos',
            'modalidades.*.nombre' => 'nombre',
            'modalidades.*.descripcion' => 'descripción',
            'requisitos.*.nombre' => 'requisito',
        ];
    }

    public function messages(): array
    {
        return [
            'modalidades.*.nombre.distinct' => 'Ya hay otra modalidad con ese nombre.',
            'requisitos.*.nombre.distinct' => 'Ese requisito ya está en la lista.',
            'categoria_documentos_id.exists' => 'Esa categoría ya no existe. Elige otra de la lista.',
        ];
    }
}
