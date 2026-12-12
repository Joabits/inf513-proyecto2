<?php

namespace App\Modulos\Sgoe;

use Illuminate\Foundation\Http\FormRequest;

/** El mapa completo: una lista por nivel. Solo los misionales pueden ser paralelos. */
class ProcesosRequest extends FormRequest
{
    public const MAXIMO_POR_NIVEL = 10;

    public function rules(): array
    {
        $reglas = [];
        foreach (Proceso::NIVELES as $nivel) {
            $reglas[$nivel] = ['present', 'array', 'max:'.self::MAXIMO_POR_NIVEL];
            $reglas["$nivel.*.nombre"] = ['required', 'string', 'max:80', 'distinct:ignore_case'];
        }
        $reglas['misional.*.paralelo'] = ['sometimes', 'boolean'];

        return $reglas;
    }

    public function attributes(): array
    {
        return collect(Proceso::NIVELES)->mapWithKeys(fn ($nivel) => ["$nivel.*.nombre" => 'nombre'])->all();
    }

    public function messages(): array
    {
        return collect(Proceso::NIVELES)
            ->mapWithKeys(fn ($nivel) => ["$nivel.*.nombre.distinct" => 'Ya hay otro proceso con ese nombre en este nivel.'])->all();
    }
}
