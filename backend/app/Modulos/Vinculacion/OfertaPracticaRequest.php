<?php

namespace App\Modulos\Vinculacion;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Datos de una oferta de práctica. Toda oferta dice cómo postular (un enlace, un contacto o los dos), y para
 * publicarla su fecha de cierre no puede haber pasado: una oferta publicada y vencida no la vería nadie.
 */
class OfertaPracticaRequest extends FormRequest
{
    public const SEMESTRE_MAXIMO = 10;

    /** Campo => largo máximo */
    public const LARGOS = [
        'empresa' => 120,
        'cargo' => 120,
        'descripcion' => 600,
        'enlace' => 300,
        'contacto' => 150,
    ];

    /** Los textos llegan sin espacios de más; un texto o un semestre vacíos se guardan como null. */
    protected function prepareForValidation(): void
    {
        $limpio = [];
        foreach (['empresa', 'cargo', 'modalidad', 'enlace', 'contacto', 'descripcion'] as $campo) {
            $valor = $this->input($campo);
            if (! is_string($valor)) {
                continue;
            }
            // La descripción conserva sus saltos de línea; los demás campos son de una sola línea
            $valor = $campo === 'descripcion'
                ? preg_replace("/\n{3,}/", "\n\n", preg_replace('/[ \t]+/', ' ', str_replace("\r", '', trim($valor))))
                : trim(preg_replace('/\s+/', ' ', $valor));
            $limpio[$campo] = $valor === '' ? null : $valor;
        }
        if ($this->input('semestre_minimo') === '') {
            $limpio['semestre_minimo'] = null;
        }

        $this->merge($limpio);
    }

    public function rules(): array
    {
        return [
            'empresa' => ['required', 'string', 'max:'.self::LARGOS['empresa']],
            'cargo' => ['required', 'string', 'max:'.self::LARGOS['cargo']],
            'descripcion' => ['required', 'string', 'max:'.self::LARGOS['descripcion']],
            // Una de las modalidades de la página, tal como se llama ahora
            'modalidad' => ['nullable', 'string', Rule::in(ModalidadPractica::pluck('nombre')->all())],
            'semestre_minimo' => ['nullable', 'integer', 'between:1,'.self::SEMESTRE_MAXIMO],
            'cierre' => ['required', 'date_format:Y-m-d'],
            'enlace' => ['nullable', 'string', 'max:'.self::LARGOS['enlace'], 'url:https'],
            'contacto' => ['nullable', 'string', 'max:'.self::LARGOS['contacto']],
            'publicada' => ['required', 'boolean'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                $errores = $validator->errors();
                if ($this->input('enlace') === null && $this->input('contacto') === null && ! $errores->has('enlace') && ! $errores->has('contacto')) {
                    $errores->add('enlace', 'Di cómo postular: escribe un enlace, un contacto o los dos.');
                }

                $publicada = filter_var($this->input('publicada'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
                if ($publicada && ! $errores->has('cierre') && $this->input('cierre') < today()->toDateString()) {
                    $errores->add('cierre', 'Esa fecha ya pasó. Para publicar la oferta, elige hoy o una fecha posterior.');
                }
            },
        ];
    }

    public function attributes(): array
    {
        return [
            'empresa' => 'empresa',
            'cargo' => 'puesto o área',
            'descripcion' => 'descripción',
            'modalidad' => 'modalidad',
            'semestre_minimo' => 'semestre mínimo',
            'cierre' => 'fecha de cierre',
            'enlace' => 'enlace para postular',
            'contacto' => 'contacto',
            'publicada' => 'publicada',
        ];
    }

    public function messages(): array
    {
        $mensajes = [];
        foreach (self::LARGOS as $campo => $largo) {
            $mensajes["$campo.max"] = "Usa como máximo $largo caracteres.";
        }

        return [
            ...$mensajes,
            'empresa.required' => 'Escribe el nombre de la empresa.',
            'cargo.required' => 'Escribe el puesto o el área de la práctica.',
            'descripcion.required' => 'Cuenta en pocas líneas qué hará el estudiante.',
            'modalidad.in' => 'Elige una de las modalidades de la lista.',
            'semestre_minimo.integer' => 'Elige un semestre de la lista.',
            'semestre_minimo.between' => 'Elige un semestre del 1 al '.self::SEMESTRE_MAXIMO.'.',
            'cierre.required' => 'Elige hasta qué fecha se puede postular.',
            'cierre.date_format' => 'Elige una fecha válida.',
            'enlace.url' => 'El enlace debe ser una dirección web que empiece con https://.',
            'publicada.required' => 'Indica si la oferta está publicada.',
            'publicada.boolean' => 'Indica si la oferta está publicada.',
        ];
    }
}
