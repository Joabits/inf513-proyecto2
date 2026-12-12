<?php

namespace App\Modulos\Graduados;

use Illuminate\Foundation\Http\FormRequest;

/** La foto que el graduado sube para el Directorio de Graduados: las mismas reglas que las fotos del personal. */
class FotoGraduadoRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'foto' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096', 'dimensions:min_width=300,min_height=300'],
        ];
    }

    public function messages(): array
    {
        return [
            'foto.required' => 'Elija una fotografía.',
            'foto.uploaded' => 'No se pudo subir la fotografía. Pruebe con una imagen de menos de 4 MB.',
            'foto.image' => 'La fotografía debe ser una imagen JPG, PNG o WebP.',
            'foto.mimes' => 'La fotografía debe ser una imagen JPG, PNG o WebP.',
            'foto.max' => 'La fotografía no debe pesar más de 4 MB.',
            'foto.dimensions' => 'La fotografía debe medir al menos 300 × 300 píxeles.',
        ];
    }
}
