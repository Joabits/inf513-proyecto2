<?php

namespace App\Modulos\Innova;

use Illuminate\Foundation\Http\FormRequest;

/** «Postúlate a INNOVA»: el texto para los estudiantes y las áreas a las que pueden postularse. */
class PostulacionRequest extends FormRequest
{
    public const MAXIMO = 10;

    public function rules(): array
    {
        return [
            'postulacion' => ['nullable', 'string', 'max:1000'],
            'areas' => ['present', 'array', 'max:'.self::MAXIMO],
            'areas.*.nombre' => ['required', 'string', 'max:80', 'distinct:ignore_case'],
        ];
    }

    public function attributes(): array
    {
        return ['postulacion' => 'texto para los estudiantes', 'areas.*.nombre' => 'área'];
    }

    public function messages(): array
    {
        return ['areas.*.nombre.distinct' => 'Esa área ya está en la lista.'];
    }
}
