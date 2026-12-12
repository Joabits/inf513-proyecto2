<?php

namespace App\Modulos\Vinculacion;

use Illuminate\Foundation\Http\FormRequest;

class ContenidoRequest extends FormRequest
{
    public function rules(): array
    {
        return ['presentacion' => ['required', 'string', 'max:1500']];
    }

    public function attributes(): array
    {
        return ['presentacion' => 'texto de introducción'];
    }
}
