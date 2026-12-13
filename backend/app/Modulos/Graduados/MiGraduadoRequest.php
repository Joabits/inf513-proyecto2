<?php

namespace App\Modulos\Graduados;

use Illuminate\Validation\Rule;

/**
 * CU-10: los mismos datos, reglas y mensajes que carga el personal (sin la foto ni la cuenta, que aquí no se tocan).
 * El CI no puede repetir el de otro graduado, pero sí el propio al actualizar.
 *
 * Además, el seguimiento a titulados (Programa ALUMNI CAE): solo si marca que participa se validan y guardan sus
 * respuestas; si no, Seguimiento::preparar las borra. Sin la casilla (clientes anteriores) no se toca el seguimiento.
 */
class MiGraduadoRequest extends Request
{
    private const SI_PARTICIPA = 'exclude_unless:consentimiento_seguimiento,true';

    protected function prepareForValidation(): void
    {
        // Correo en minúsculas, nombre sin espacios de más y gestiones con formato, igual que en el panel
        parent::prepareForValidation();

        $limpio = [];
        foreach (['empresa', 'cargo', 'ciudad', 'formacion_continua'] as $campo) {
            if (is_string($this->input($campo))) {
                $valor = trim($this->input($campo));
                $limpio[$campo] = $valor === '' ? null : $valor;
            }
        }
        foreach (['sector', 'area_desempeno'] as $campo) {
            if ($this->input($campo) === '') {
                $limpio[$campo] = null;
            }
        }

        $this->merge($limpio);
    }

    public function rules(): array
    {
        $propio = Model::where('cuenta_id', $this->user()->id)->value('id');

        return [
            ...parent::rules(),
            'ci' => ['required', 'string', 'max:20', Rule::unique('graduados', 'ci')->ignore($propio)],

            'consentimiento_seguimiento' => ['sometimes', 'boolean'],
            'situacion_laboral' => [self::SI_PARTICIPA, 'required', Rule::in(array_keys(Seguimiento::SITUACIONES))],
            'empresa' => [self::SI_PARTICIPA, 'required_if:situacion_laboral,dependiente', 'nullable', 'string', 'max:150'],
            'cargo' => [self::SI_PARTICIPA, 'nullable', 'string', 'max:150'],
            'sector' => [self::SI_PARTICIPA, 'required_if:situacion_laboral,dependiente', 'nullable', Rule::in(array_keys(Seguimiento::SECTORES))],
            'area_desempeno' => [self::SI_PARTICIPA, 'required_if:situacion_laboral,dependiente,independiente', 'nullable', Rule::in(array_keys(Seguimiento::AREAS))],
            'ciudad' => [self::SI_PARTICIPA, 'nullable', 'string', 'max:120'],
            'formacion_continua' => [self::SI_PARTICIPA, 'nullable', 'string', 'max:1000'],
            'temas_actualizacion' => [self::SI_PARTICIPA, 'nullable', 'array', 'max:'.count(Seguimiento::TEMAS)],
            'temas_actualizacion.*' => [self::SI_PARTICIPA, 'distinct', Rule::in(array_keys(Seguimiento::TEMAS))],
            'interes_asociacion' => [self::SI_PARTICIPA, 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            ...parent::messages(),
            'situacion_laboral.required' => 'Elige a qué te dedicas actualmente.',
            'situacion_laboral.in' => 'Elige una de las situaciones de la lista.',
            'empresa.required_if' => 'Escribe la empresa o institución donde trabajas.',
            'empresa.max' => 'El nombre de la empresa no debe superar los 150 caracteres.',
            'cargo.max' => 'El cargo no debe superar los 150 caracteres.',
            'sector.required_if' => 'Elige el sector de la empresa o institución.',
            'sector.in' => 'Elige uno de los sectores de la lista.',
            'area_desempeno.required_if' => 'Elige el área en la que trabajas.',
            'area_desempeno.in' => 'Elige una de las áreas de la lista.',
            'ciudad.max' => 'La ciudad no debe superar los 120 caracteres.',
            'formacion_continua.max' => 'La formación no debe superar los 1000 caracteres.',
            'temas_actualizacion.*.in' => 'Elige los temas de la lista.',
            'temas_actualizacion.*.distinct' => 'Hay un tema repetido.',
        ];
    }
}
