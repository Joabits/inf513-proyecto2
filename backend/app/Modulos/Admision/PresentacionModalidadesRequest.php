<?php

namespace App\Modulos\Admision;

use Illuminate\Foundation\Http\FormRequest;

/** La presentación de la página (opcional) y las modalidades de ingreso, completas y en orden. */
class PresentacionModalidadesRequest extends FormRequest
{
    public const MAXIMO = 6;

    public const MAXIMO_PRESENTACION = 1500;

    /** Saltos de línea uniformes y a lo sumo un renglón en blanco seguido; vacía queda en null. */
    protected function prepareForValidation(): void
    {
        $presentacion = $this->input('presentacion');
        if (is_string($presentacion)) {
            $presentacion = trim(preg_replace("/\n{3,}/", "\n\n", str_replace(["\r\n", "\r"], "\n", $presentacion)));
            $this->merge(['presentacion' => $presentacion === '' ? null : $presentacion]);
        }
    }

    public function rules(): array
    {
        return [
            'presentacion' => ['nullable', 'string', 'max:'.self::MAXIMO_PRESENTACION],
            'modalidades' => ['present', 'array', 'max:'.self::MAXIMO],
            'modalidades.*.nombre' => ['required', 'string', 'max:120'],
            'modalidades.*.descripcion' => ['required', 'string', 'max:600'],
        ];
    }

    public function attributes(): array
    {
        return [
            'presentacion' => 'presentación',
            'modalidades' => 'modalidades',
            'modalidades.*.nombre' => 'nombre',
            'modalidades.*.descripcion' => 'descripción',
        ];
    }

    public function messages(): array
    {
        return [
            'presentacion.max' => 'Usa como máximo '.self::MAXIMO_PRESENTACION.' caracteres.',
            'modalidades.present' => 'Envía la lista de modalidades, aunque esté vacía.',
            'modalidades.max' => 'Puedes poner como máximo '.self::MAXIMO.' modalidades.',
            'modalidades.*.nombre.required' => 'Escribe el nombre de la modalidad.',
            'modalidades.*.nombre.max' => 'Usa como máximo 120 caracteres.',
            'modalidades.*.descripcion.required' => 'Escribe en qué consiste la modalidad.',
            'modalidades.*.descripcion.max' => 'Usa como máximo 600 caracteres.',
        ];
    }
}
