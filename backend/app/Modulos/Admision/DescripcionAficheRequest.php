<?php

namespace App\Modulos\Admision;

use Illuminate\Foundation\Http\FormRequest;

/** La descripción de un afiche: la leen los lectores de pantalla en lugar de la imagen. */
class DescripcionAficheRequest extends FormRequest
{
    public const REGLAS = ['descripcion' => ['required', 'string', 'max:200']];

    public const MENSAJES = [
        'descripcion.required' => 'Describe en pocas palabras qué muestra el afiche.',
        'descripcion.max' => 'Usa como máximo 200 caracteres.',
    ];

    public function rules(): array
    {
        return self::REGLAS;
    }

    public function messages(): array
    {
        return self::MENSAJES;
    }
}
