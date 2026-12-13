<?php

namespace App\Modulos\Admision;

use Illuminate\Foundation\Http\FormRequest;

/** Datos de la convocatoria vigente y las materias del examen, en orden. Todos los textos son opcionales. */
class ConvocatoriaRequest extends FormRequest
{
    public const MAXIMO_MATERIAS = 12;

    /** Campo => largo máximo */
    private const TEXTOS = [
        'presentacion' => 1500,
        'convocatoria' => 150,
        'costo' => 100,
        'lugar_pago' => 300,
        'informes' => 60,
        'enlace_convocatoria' => 300,
    ];

    protected function prepareForValidation(): void
    {
        $limpio = [];
        foreach (array_keys(self::TEXTOS) as $campo) {
            $valor = $this->input($campo);
            if (is_string($valor)) {
                $valor = $campo === 'presentacion'
                    ? trim(preg_replace("/\n{3,}/", "\n\n", str_replace(["\r\n", "\r"], "\n", $valor)))
                    : trim(preg_replace('/\s+/', ' ', $valor));
                $limpio[$campo] = $valor === '' ? null : $valor;
            }
        }

        $this->merge($limpio);
    }

    public function rules(): array
    {
        return [
            'presentacion' => ['nullable', 'string', 'max:1500'],
            'convocatoria' => ['nullable', 'string', 'max:150'],
            'inscripcion_desde' => ['nullable', 'date_format:Y-m-d'],
            'inscripcion_hasta' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:inscripcion_desde'],
            'costo' => ['nullable', 'string', 'max:100'],
            'lugar_pago' => ['nullable', 'string', 'max:300'],
            'informes' => ['nullable', 'string', 'max:60'],
            'enlace_convocatoria' => ['nullable', 'string', 'max:300', 'url:https'],
            'materias' => ['present', 'array', 'max:'.self::MAXIMO_MATERIAS],
            'materias.*.nombre' => ['required', 'string', 'max:80', 'distinct:ignore_case'],
        ];
    }

    public function attributes(): array
    {
        return [
            'presentacion' => 'presentación',
            'convocatoria' => 'convocatoria',
            'inscripcion_desde' => 'inicio de inscripciones',
            'inscripcion_hasta' => 'cierre de inscripciones',
            'costo' => 'costo',
            'lugar_pago' => 'lugar de pago',
            'informes' => 'informes',
            'enlace_convocatoria' => 'enlace de la convocatoria',
            'materias' => 'materias del examen',
            'materias.*.nombre' => 'materia',
        ];
    }

    public function messages(): array
    {
        $mensajes = [];
        foreach (self::TEXTOS as $campo => $largo) {
            $mensajes["$campo.max"] = "Usa como máximo $largo caracteres.";
        }

        return [
            ...$mensajes,
            'inscripcion_desde.date_format' => 'Elige una fecha válida.',
            'inscripcion_hasta.date_format' => 'Elige una fecha válida.',
            'inscripcion_hasta.after_or_equal' => 'La fecha de cierre no puede ser anterior a la de inicio.',
            'enlace_convocatoria.url' => 'El enlace debe ser una dirección web que empiece con https://.',
            'materias.present' => 'Envía la lista de materias, aunque esté vacía.',
            'materias.max' => 'Puedes poner como máximo '.self::MAXIMO_MATERIAS.' materias.',
            'materias.*.nombre.required' => 'Escribe el nombre de la materia.',
            'materias.*.nombre.max' => 'Usa como máximo 80 caracteres.',
            'materias.*.nombre.distinct' => 'Esa materia ya está en la lista.',
        ];
    }
}
