<?php

namespace App\Modulos\Graduados;

use Illuminate\Foundation\Http\FormRequest;

/**
 * La foto del graduado para el Directorio de Graduados: la sube el propio graduado desde Mis datos o la Carrera desde
 * el panel. Las mismas reglas que las fotos del personal; el panel las reutiliza al registrar o editar
 * (GuardarGraduadoRequest), donde la foto es opcional.
 */
class FotoGraduadoRequest extends FormRequest
{
    public const REGLAS = ['image', 'mimes:jpg,jpeg,png,webp', 'max:4096', 'dimensions:min_width=300,min_height=300'];

    /** Los mensajes de REGLAS, para quien las reutiliza. */
    public static function mensajes(): array
    {
        return [
            'foto.uploaded' => 'No se pudo subir la fotografía. Pruebe con una imagen de menos de 4 MB.',
            'foto.image' => 'La fotografía debe ser una imagen JPG, PNG o WebP.',
            'foto.mimes' => 'La fotografía debe ser una imagen JPG, PNG o WebP.',
            'foto.max' => 'La fotografía no debe pesar más de 4 MB.',
            'foto.dimensions' => 'La fotografía debe medir al menos 300 × 300 píxeles.',
        ];
    }

    public function rules(): array
    {
        return [
            'foto' => ['required', ...self::REGLAS],
        ];
    }

    public function messages(): array
    {
        return [
            'foto.required' => 'Elija una fotografía.',
            ...self::mensajes(),
        ];
    }
}
