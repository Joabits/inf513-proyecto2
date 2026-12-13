<?php

namespace App\Modulos\Innova;

use Illuminate\Foundation\Http\FormRequest;

/** «Cómo contratar»: el texto para las empresas y sus etapas, en orden. */
class ContratacionRequest extends FormRequest
{
    public const MAXIMO = 8;

    public function rules(): array
    {
        return [
            'contratacion' => ['nullable', 'string', 'max:1000'],
            'etapas' => ['present', 'array', 'max:'.self::MAXIMO],
            'etapas.*.nombre' => ['required', 'string', 'max:160', 'distinct:ignore_case'],
        ];
    }

    public function attributes(): array
    {
        return ['contratacion' => 'texto para las empresas', 'etapas.*.nombre' => 'etapa'];
    }

    public function messages(): array
    {
        return ['etapas.*.nombre.distinct' => 'Esa etapa ya está en la lista.'];
    }
}
