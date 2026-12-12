<?php

namespace App\Modulos\Sgoe;

use Illuminate\Foundation\Http\FormRequest;

class SgoeRequest extends FormRequest
{
    private const TEXTOS = ['presentacion', 'politica', 'acreditacion', 'estructura_documental'];

    protected function prepareForValidation(): void
    {
        $limpio = [];
        foreach (self::TEXTOS as $campo) {
            $valor = $this->input($campo);
            if (is_string($valor)) {
                $valor = trim(preg_replace("/\n{3,}/", "\n\n", str_replace(["\r\n", "\r"], "\n", $valor)));
                $limpio[$campo] = $valor === '' && in_array($campo, ['acreditacion', 'estructura_documental'], true) ? null : $valor;
            }
        }
        if ($this->input('categoria_documentos_id') === '') {
            $limpio['categoria_documentos_id'] = null;
        }

        $this->merge($limpio);
    }

    public function rules(): array
    {
        return [
            'presentacion' => ['required', 'string', 'min:20', 'max:2000'],
            'politica' => ['required', 'string', 'min:20', 'max:2000'],
            'acreditacion' => ['nullable', 'string', 'max:2000'],
            'estructura_documental' => ['nullable', 'string', 'max:2000'],
            'categoria_documentos_id' => ['nullable', 'integer', 'exists:documento_categorias,id'],
        ];
    }

    public function attributes(): array
    {
        return [
            'presentacion' => 'presentación',
            'politica' => 'política',
            'acreditacion' => 'relación con la acreditación',
            'estructura_documental' => 'estructura documental',
            'categoria_documentos_id' => 'categoría de documentos',
        ];
    }
}
