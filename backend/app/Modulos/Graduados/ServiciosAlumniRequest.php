<?php

namespace App\Modulos\Graduados;

use Illuminate\Foundation\Http\FormRequest;

class ServiciosAlumniRequest extends FormRequest
{
    public const MAXIMO = 12;

    protected function prepareForValidation(): void
    {
        $servicios = $this->input('servicios');
        if (! is_array($servicios)) {
            return;
        }

        $this->merge(['servicios' => array_map(function ($servicio) {
            if (is_array($servicio)) {
                foreach (['titulo', 'descripcion', 'enlace'] as $campo) {
                    if (is_string($servicio[$campo] ?? null)) {
                        $servicio[$campo] = trim($servicio[$campo]);
                    }
                }
                $servicio['enlace'] = ($servicio['enlace'] ?? '') === '' ? null : $servicio['enlace'];
            }

            return $servicio;
        }, $servicios)]);
    }

    public function rules(): array
    {
        return [
            'servicios' => ['present', 'array', 'max:'.self::MAXIMO],
            'servicios.*.titulo' => ['required', 'string', 'max:80', 'distinct:ignore_case'],
            'servicios.*.descripcion' => ['required', 'string', 'max:300'],
            // Una página del portal («/noticias») o una dirección completa («https://...»)
            'servicios.*.enlace' => ['nullable', 'string', 'max:255', 'regex:#^(/[^/\s]|https?://)\S*$#'],
        ];
    }

    public function attributes(): array
    {
        return [
            'servicios.*.titulo' => 'título',
            'servicios.*.descripcion' => 'descripción',
            'servicios.*.enlace' => 'enlace',
        ];
    }

    public function messages(): array
    {
        return [
            'servicios.*.titulo.distinct' => 'Ya hay otro servicio con ese título.',
            'servicios.*.enlace.regex' => 'El enlace debe ser una página del portal (por ejemplo /noticias) o una dirección que empiece con https://.',
        ];
    }
}
