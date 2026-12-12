<?php

namespace App\Modulos\MallaCurricular;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class EstadoPlanRequest extends FormRequest
{
    public function rules(): array
    {
        return ['estado' => ['required', Rule::in(PlanEstudios::ESTADOS)]];
    }
}
