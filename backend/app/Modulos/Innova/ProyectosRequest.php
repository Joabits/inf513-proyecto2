<?php

namespace App\Modulos\Innova;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Proyectos con empresas e interacción social: el texto de la sección y la lista completa de proyectos. */
class ProyectosRequest extends FormRequest
{
    public const MAXIMO = 30;

    public function rules(): array
    {
        return [
            'interaccion_social' => ['nullable', 'string', 'max:1000'],
            'proyectos' => ['present', 'array', 'max:'.self::MAXIMO],
            'proyectos.*.titulo' => ['required', 'string', 'max:160'],
            'proyectos.*.organizacion' => ['nullable', 'string', 'max:160'],
            'proyectos.*.descripcion' => ['nullable', 'string', 'max:400'],
            'proyectos.*.estado' => ['required', Rule::in(array_keys(ProyectoInnova::ESTADOS))],
            'proyectos.*.gestion' => ['nullable', 'integer', 'min:2000', 'max:'.(now()->year + 1)],
        ];
    }

    public function attributes(): array
    {
        return [
            'interaccion_social' => 'texto de la sección',
            'proyectos.*.titulo' => 'nombre del proyecto',
            'proyectos.*.organizacion' => 'organización',
            'proyectos.*.descripcion' => 'descripción',
            'proyectos.*.estado' => 'estado',
            'proyectos.*.gestion' => 'gestión',
        ];
    }

    public function messages(): array
    {
        return [
            'proyectos.*.estado.in' => 'Elija si el proyecto está en curso o culminado.',
            'proyectos.*.gestion.*' => 'Escriba el año de la gestión, por ejemplo '.now()->year.'.',
        ];
    }
}
