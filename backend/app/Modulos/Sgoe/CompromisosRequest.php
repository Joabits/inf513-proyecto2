<?php

namespace App\Modulos\Sgoe;

use Illuminate\Foundation\Http\FormRequest;

class CompromisosRequest extends FormRequest
{
    public const MAXIMO = 12;

    public function rules(): array
    {
        return [
            'compromisos' => ['present', 'array', 'max:'.self::MAXIMO],
            'compromisos.*.titulo' => ['required', 'string', 'max:100', 'distinct:ignore_case'],
            'compromisos.*.descripcion' => ['required', 'string', 'max:400'],
        ];
    }

    public function attributes(): array
    {
        return ['compromisos.*.titulo' => 'título', 'compromisos.*.descripcion' => 'descripción'];
    }

    public function messages(): array
    {
        return ['compromisos.*.titulo.distinct' => 'Ya hay otro compromiso con ese título.'];
    }
}
