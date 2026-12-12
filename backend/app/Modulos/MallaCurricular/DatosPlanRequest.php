<?php

namespace App\Modulos\MallaCurricular;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/** Datos generales del plan: código, a quién se aplica, nivel, régimen, duración, titulaciones y nota. */
class DatosPlanRequest extends FormRequest
{
    public const MAXIMO_SEMESTRES = 14;

    protected function prepareForValidation(): void
    {
        $limpio = [];
        foreach (['codigo', 'descripcion', 'nivel', 'sistema', 'titulaciones', 'nota_graduacion'] as $campo) {
            $valor = $this->input($campo);
            if (is_string($valor)) {
                $valor = trim(str_replace(["\r\n", "\r"], "\n", $valor));
                if ($campo === 'titulaciones') {
                    // Una titulación por línea, sin líneas vacías
                    $valor = implode("\n", array_filter(array_map('trim', explode("\n", $valor))));
                }
                $limpio[$campo] = $valor === '' && in_array($campo, ['descripcion', 'titulaciones', 'nota_graduacion'], true) ? null : $valor;
            }
        }
        $this->merge($limpio);
    }

    public function rules(): array
    {
        $plan = $this->route('plan');

        return [
            'codigo' => ['required', 'string', 'max:20', Rule::unique('malla_plan', 'codigo')->ignore($plan->id)],
            'descripcion' => ['nullable', 'string', 'max:300'],
            'nivel' => ['required', 'string', 'max:60'],
            'sistema' => ['required', 'string', 'max:60'],
            'semestres' => ['required', 'integer', 'min:1', 'max:'.self::MAXIMO_SEMESTRES],
            'titulaciones' => ['nullable', 'string', 'max:1000'],
            'nota_graduacion' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /** No se puede acortar el plan si quedan materias en los semestres que se quitan. */
    public function after(): array
    {
        return [function (Validator $validator) {
            if ($validator->errors()->has('semestres')) {
                return;
            }
            $ultimo = (int) $this->route('plan')->materias()->max('semestre');
            if ($ultimo > (int) $this->input('semestres')) {
                $validator->errors()->add('semestres', "Hay materias en el semestre {$ultimo}: muévalas o elimínelas antes de acortar el plan.");
            }
        }];
    }

    public function attributes(): array
    {
        return [
            'codigo' => 'código del plan',
            'descripcion' => 'a quién se aplica',
            'sistema' => 'régimen',
            'semestres' => 'duración',
            'nota_graduacion' => 'nota sobre la graduación',
        ];
    }

    public function messages(): array
    {
        return ['codigo.unique' => 'Ya hay un plan con ese código.'];
    }
}
