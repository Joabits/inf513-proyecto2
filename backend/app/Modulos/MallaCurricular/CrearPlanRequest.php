<?php

namespace App\Modulos\MallaCurricular;

use Illuminate\Foundation\Http\FormRequest;

/** Plan nuevo: su código y, si se quiere, el plan del que copia la malla. */
class CrearPlanRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'codigo' => is_string($this->codigo) ? trim($this->codigo) : $this->codigo,
            'copiar_de' => $this->copiar_de === '' ? null : $this->copiar_de,
        ]);
    }

    public function rules(): array
    {
        return [
            'codigo' => ['required', 'string', 'max:20', 'unique:malla_plan,codigo'],
            'copiar_de' => ['nullable', 'integer', 'exists:malla_plan,id'],
        ];
    }

    public function attributes(): array
    {
        return ['codigo' => 'código del plan', 'copiar_de' => 'plan a copiar'];
    }

    public function messages(): array
    {
        return ['codigo.unique' => 'Ya hay un plan con ese código.'];
    }
}
