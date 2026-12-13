<?php

namespace App\Modulos\Admision;

use Illuminate\Foundation\Http\FormRequest;

/** Cómo inscribirse: la nota bajo los requisitos y las dos listas completas, en orden. */
class InscripcionRequest extends FormRequest
{
    public const MAXIMO_PASOS = 10;

    public const MAXIMO_REQUISITOS = 15;

    protected function prepareForValidation(): void
    {
        $nota = $this->input('nota');
        if (is_string($nota)) {
            $nota = trim(preg_replace("/\n{3,}/", "\n\n", str_replace(["\r\n", "\r"], "\n", $nota)));
            $this->merge(['nota' => $nota === '' ? null : $nota]);
        }
    }

    public function rules(): array
    {
        return [
            'nota' => ['nullable', 'string', 'max:600'],
            'pasos' => ['present', 'array', 'max:'.self::MAXIMO_PASOS],
            'pasos.*.titulo' => ['required', 'string', 'max:120'],
            'pasos.*.descripcion' => ['nullable', 'string', 'max:400'],
            'pasos.*.enlace' => ['nullable', 'string', 'max:300', 'url:https'],
            'requisitos' => ['present', 'array', 'max:'.self::MAXIMO_REQUISITOS],
            'requisitos.*.nombre' => ['required', 'string', 'max:200', 'distinct:ignore_case'],
        ];
    }

    public function attributes(): array
    {
        return [
            'nota' => 'nota',
            'pasos' => 'pasos',
            'pasos.*.titulo' => 'título',
            'pasos.*.descripcion' => 'descripción',
            'pasos.*.enlace' => 'enlace',
            'requisitos' => 'requisitos',
            'requisitos.*.nombre' => 'requisito',
        ];
    }

    public function messages(): array
    {
        return [
            'nota.max' => 'Usa como máximo 600 caracteres.',
            'pasos.present' => 'Envía la lista de pasos, aunque esté vacía.',
            'pasos.max' => 'Puedes poner como máximo '.self::MAXIMO_PASOS.' pasos.',
            'pasos.*.titulo.required' => 'Escribe el título del paso.',
            'pasos.*.titulo.max' => 'Usa como máximo 120 caracteres.',
            'pasos.*.descripcion.max' => 'Usa como máximo 400 caracteres.',
            'pasos.*.enlace.max' => 'Usa como máximo 300 caracteres.',
            'pasos.*.enlace.url' => 'El enlace debe ser una dirección web que empiece con https://.',
            'requisitos.present' => 'Envía la lista de requisitos, aunque esté vacía.',
            'requisitos.max' => 'Puedes poner como máximo '.self::MAXIMO_REQUISITOS.' requisitos.',
            'requisitos.*.nombre.required' => 'Escribe el requisito.',
            'requisitos.*.nombre.max' => 'Usa como máximo 200 caracteres.',
            'requisitos.*.nombre.distinct' => 'Ese requisito ya está en la lista.',
        ];
    }
}
