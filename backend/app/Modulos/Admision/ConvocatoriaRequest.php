<?php

namespace App\Modulos\Admision;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Datos de una convocatoria (la de la modalidad de la ruta) y las materias del examen, en orden.
 * Los textos son opcionales mientras se prepara; para publicarla hacen falta su nombre y la fecha de cierre.
 * Los interruptores publicada y en_portada, si no vienen, se conservan.
 */
class ConvocatoriaRequest extends FormRequest
{
    public const MAXIMO_MATERIAS = 12;

    /** Campo => largo máximo */
    private const TEXTOS = [
        'nombre' => 150,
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
                $valor = trim(preg_replace('/\s+/', ' ', $valor));
                $limpio[$campo] = $valor === '' ? null : $valor;
            }
        }

        $this->merge($limpio);
    }

    public function rules(): array
    {
        return [
            'nombre' => ['nullable', 'string', 'max:150'],
            'inscripcion_desde' => ['nullable', 'date_format:Y-m-d'],
            'inscripcion_hasta' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:inscripcion_desde'],
            'costo' => ['nullable', 'string', 'max:100'],
            'lugar_pago' => ['nullable', 'string', 'max:300'],
            'informes' => ['nullable', 'string', 'max:60'],
            'enlace_convocatoria' => ['nullable', 'string', 'max:300', 'url:https'],
            'publicada' => ['sometimes', 'boolean'],
            'en_portada' => ['sometimes', 'boolean'],
            'materias' => ['present', 'array', 'max:'.self::MAXIMO_MATERIAS],
            'materias.*.nombre' => ['required', 'string', 'max:80', 'distinct:ignore_case'],
        ];
    }

    /** Si la convocatoria queda publicada (la que llega o, si no llega, la que ya tenía), necesita nombre y cierre. */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->has('publicada')) {
                    return;
                }

                $publicada = $this->has('publicada')
                    ? filter_var($this->input('publicada'), FILTER_VALIDATE_BOOLEAN)
                    : (bool) Convocatoria::where('modalidad', $this->route('modalidad'))->value('publicada');
                if (! $publicada) {
                    return;
                }

                $exigidos = [
                    'nombre' => 'Para publicar la convocatoria, escribe su nombre.',
                    'inscripcion_hasta' => 'Para publicar la convocatoria, elige la fecha de cierre.',
                ];
                foreach ($exigidos as $campo => $mensaje) {
                    if ($this->input($campo) === null && ! $validator->errors()->has($campo)) {
                        $validator->errors()->add($campo, $mensaje);
                    }
                }
            },
        ];
    }

    public function attributes(): array
    {
        return [
            'nombre' => 'nombre de la convocatoria',
            'inscripcion_desde' => 'inicio de inscripciones',
            'inscripcion_hasta' => 'cierre de inscripciones',
            'costo' => 'costo',
            'lugar_pago' => 'lugar de pago',
            'informes' => 'informes',
            'enlace_convocatoria' => 'enlace de la convocatoria',
            'publicada' => 'publicada',
            'en_portada' => 'aviso en la página de inicio',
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
            'publicada.boolean' => 'Indica si la convocatoria está publicada.',
            'en_portada.boolean' => 'Indica si el aviso se muestra en la página de inicio.',
            'materias.present' => 'Envía la lista de materias, aunque esté vacía.',
            'materias.max' => 'Puedes poner como máximo '.self::MAXIMO_MATERIAS.' materias.',
            'materias.*.nombre.required' => 'Escribe el nombre de la materia.',
            'materias.*.nombre.max' => 'Usa como máximo 80 caracteres.',
            'materias.*.nombre.distinct' => 'Esa materia ya está en la lista.',
        ];
    }
}
