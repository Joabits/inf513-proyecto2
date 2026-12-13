<?php

namespace App\Modulos\Admision;

use Illuminate\Foundation\Http\FormRequest;

/** Las modalidades de ingreso, completas y en orden. */
class ModalidadesRequest extends FormRequest
{
    public const MAXIMO = 6;

    public function rules(): array
    {
        return [
            'modalidades' => ['present', 'array', 'max:'.self::MAXIMO],
            'modalidades.*.nombre' => ['required', 'string', 'max:120'],
            'modalidades.*.descripcion' => ['required', 'string', 'max:600'],
        ];
    }

    public function attributes(): array
    {
        return [
            'modalidades' => 'modalidades',
            'modalidades.*.nombre' => 'nombre',
            'modalidades.*.descripcion' => 'descripción',
        ];
    }

    public function messages(): array
    {
        return [
            'modalidades.present' => 'Envía la lista de modalidades, aunque esté vacía.',
            'modalidades.max' => 'Puedes poner como máximo '.self::MAXIMO.' modalidades.',
            'modalidades.*.nombre.required' => 'Escribe el nombre de la modalidad.',
            'modalidades.*.nombre.max' => 'Usa como máximo 120 caracteres.',
            'modalidades.*.descripcion.required' => 'Escribe en qué consiste la modalidad.',
            'modalidades.*.descripcion.max' => 'Usa como máximo 600 caracteres.',
        ];
    }
}
