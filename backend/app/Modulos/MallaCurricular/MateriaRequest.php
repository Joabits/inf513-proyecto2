<?php

namespace App\Modulos\MallaCurricular;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Una materia del plan. La sigla no se repite en el plan y los prerrequisitos son materias del mismo plan de
 * semestres anteriores: así la malla nunca pide cursar antes algo que viene después.
 */
class MateriaRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $limpio = [];
        if (is_string($this->sigla)) {
            $limpio['sigla'] = mb_strtoupper(preg_replace('/\s+/', '', $this->sigla));
        }
        if (is_string($this->nombre)) {
            $limpio['nombre'] = trim(preg_replace('/\s+/', ' ', $this->nombre));
        }
        foreach (['horas_teoricas', 'horas_practicas', 'creditos'] as $campo) {
            if ($this->input($campo) === '') {
                $limpio[$campo] = null;
            }
        }
        $this->merge($limpio);
    }

    public function rules(): array
    {
        /** @var PlanEstudios $plan */
        $plan = $this->route('plan');
        $materia = $this->route('materia');

        return [
            'sigla' => [
                'required', 'string', 'max:10', 'regex:/^[A-ZÑ0-9][A-ZÑ0-9-]*$/u',
                Rule::unique('malla_materias', 'sigla')->where('plan_id', $plan->id)->ignore($materia?->id),
            ],
            'nombre' => ['required', 'string', 'max:120'],
            'semestre' => ['required', 'integer', 'min:1', 'max:'.$plan->semestres],
            'horas_teoricas' => ['nullable', 'integer', 'min:0', 'max:40'],
            'horas_practicas' => ['nullable', 'integer', 'min:0', 'max:40'],
            'creditos' => ['nullable', 'integer', 'min:0', 'max:40'],
            'optativa' => ['boolean'],
            'prerrequisitos' => ['present', 'array'],
            'prerrequisitos.*' => ['integer', 'distinct', Rule::exists('malla_materias', 'id')->where('plan_id', $plan->id)],
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            if ($validator->errors()->hasAny(['semestre', 'prerrequisitos', 'prerrequisitos.*'])) {
                return;
            }

            $semestre = (int) $this->input('semestre');
            $materia = $this->route('materia');
            $requisitos = Materia::whereIn('id', $this->input('prerrequisitos', []))->get();

            if ($materia && $requisitos->contains('id', $materia->id)) {
                $validator->errors()->add('prerrequisitos', 'Una materia no puede ser requisito de sí misma.');

                return;
            }

            $tarde = $requisitos->filter(fn (Materia $r) => $r->semestre >= $semestre)->pluck('sigla');
            if ($tarde->isNotEmpty()) {
                $validator->errors()->add('prerrequisitos', 'Los requisitos tienen que ser de semestres anteriores: '.$tarde->implode(', ').' no lo es.');
            }

            // Si cambia de semestre, las materias que la piden tienen que seguir viniendo después
            if ($materia) {
                $antes = $materia->habilita()->where('semestre', '<=', $semestre)->pluck('sigla');
                if ($antes->isNotEmpty()) {
                    $validator->errors()->add('semestre', 'No puede ir en ese semestre: '.$antes->implode(', ').' la pide como requisito y viene antes o en el mismo semestre.');
                }
            }
        }];
    }

    public function attributes(): array
    {
        return [
            'horas_teoricas' => 'horas teóricas',
            'horas_practicas' => 'horas prácticas',
            'creditos' => 'créditos',
            'prerrequisitos.*' => 'requisito',
        ];
    }

    public function messages(): array
    {
        return [
            'sigla.unique' => 'Ya hay una materia con esa sigla en este plan.',
            'sigla.regex' => 'Usa letras, números y guion, por ejemplo ADM-100.',
            'semestre.max' => 'El plan tiene :max semestres. Para usar más, cambia la duración en los datos del plan.',
        ];
    }
}
