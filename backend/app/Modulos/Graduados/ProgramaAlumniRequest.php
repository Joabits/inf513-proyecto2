<?php

namespace App\Modulos\Graduados;

use Illuminate\Foundation\Http\FormRequest;

class ProgramaAlumniRequest extends FormRequest
{
    private const TEXTOS = ['presentacion', 'linea_seguimiento', 'linea_asociacion'];

    protected function prepareForValidation(): void
    {
        $limpio = [];
        foreach (self::TEXTOS as $campo) {
            $valor = $this->input($campo);
            if (is_string($valor)) {
                $limpio[$campo] = trim(preg_replace("/\n{3,}/", "\n\n", str_replace(["\r\n", "\r"], "\n", $valor)));
            }
        }

        $this->merge($limpio);
    }

    public function rules(): array
    {
        return [
            'presentacion' => ['required', 'string', 'min:20', 'max:2000'],
            'linea_seguimiento' => ['required', 'string', 'min:20', 'max:1000'],
            'linea_asociacion' => ['required', 'string', 'min:20', 'max:1000'],
        ];
    }

    public function attributes(): array
    {
        return [
            'presentacion' => 'presentación',
            'linea_seguimiento' => 'seguimiento a titulados',
            'linea_asociacion' => 'Asociación de Graduados',
        ];
    }
}
