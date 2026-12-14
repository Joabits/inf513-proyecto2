<?php

namespace App\Compartido\Validacion;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Foto del encabezado que sube la Carrera para una página del portal (SGOE, prácticas), con su descripción.
 * Igual que la revisión de la foto en el panel (compartido/encabezados/revisarFoto.ts): si cambia aquí, cambia allá.
 */
class FotoEncabezadoRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('foto_descripcion'))) {
            $this->merge(['foto_descripcion' => trim($this->input('foto_descripcion'))]);
        }
    }

    public function rules(): array
    {
        return [
            // Va en el encabezado a 960 × 600 px: más chica se vería borrosa
            'foto' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096', 'dimensions:min_width=960,min_height=600'],
            // Texto alternativo: lo leen los lectores de pantalla en lugar de la foto
            'foto_descripcion' => ['required', 'string', 'min:10', 'max:150'],
        ];
    }

    public function messages(): array
    {
        return [
            'foto.required' => 'Elige una foto.',
            'foto.uploaded' => 'No se pudo subir la foto. Revisa que pese menos de 4 MB.',
            'foto.image' => 'El archivo debe ser una imagen JPG, PNG o WebP.',
            'foto.mimes' => 'El archivo debe ser una imagen JPG, PNG o WebP.',
            'foto.max' => 'La foto no debe pesar más de 4 MB.',
            'foto.dimensions' => 'La foto debe medir al menos 960 × 600 píxeles.',
            'foto_descripcion.required' => 'Describe en pocas palabras qué se ve en la foto.',
            'foto_descripcion.min' => 'Describe en pocas palabras qué se ve en la foto (al menos 10 caracteres).',
            'foto_descripcion.max' => 'Usa como máximo 150 caracteres.',
        ];
    }
}
