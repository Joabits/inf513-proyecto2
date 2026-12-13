<?php

namespace App\Modulos\Admision;

use Illuminate\Foundation\Http\FormRequest;

/** Un afiche nuevo de la convocatoria, con su descripción (texto alternativo). */
class AficheRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'imagen' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120', 'dimensions:min_width=400'],
            ...DescripcionAficheRequest::REGLAS,
        ];
    }

    public function messages(): array
    {
        return [
            'imagen.required' => 'Elige la imagen del afiche.',
            'imagen.uploaded' => 'No se pudo subir la imagen. Revisa que pese menos de 5 MB.',
            'imagen.image' => 'El archivo debe ser una imagen JPG, PNG o WebP.',
            'imagen.mimes' => 'El archivo debe ser una imagen JPG, PNG o WebP.',
            'imagen.max' => 'La imagen no debe pesar más de 5 MB.',
            'imagen.dimensions' => 'La imagen debe medir al menos 400 píxeles de ancho.',
            ...DescripcionAficheRequest::MENSAJES,
        ];
    }
}
