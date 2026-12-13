<?php

namespace App\Modulos\Graduados;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Los datos académicos de un graduado, con las mismas reglas que el formulario de React (graduados/esquema): si
 * cambian aquí, cambian allá. La usan el panel (GuardarGraduadoRequest) y Mis datos del graduado (MiGraduadoRequest).
 * La foto y la cuenta para ingresar no van aquí: solo el panel las recibe.
 */
class Request extends FormRequest
{
    /** Los datos del registro que se guardan tal como llegan, después de validarlos. Nada más pasa al modelo. */
    public const CAMPOS = ['nombre_completo', 'ci', 'correo', 'telefono', 'gestion_ingreso', 'gestion_egreso', 'modalidad', 'titulo_tema'];

    /** Cómo se nombra cada campo en los mensajes de error, en lugar de su nombre técnico (también en el portal). */
    public const NOMBRES = [
        'nombre_completo' => 'nombre completo',
        'ci' => 'CI',
        'correo' => 'correo electrónico',
        'telefono' => 'teléfono',
        'gestion_ingreso' => 'gestión de ingreso',
        'gestion_egreso' => 'gestión de egreso',
        'modalidad' => 'modalidad de graduación',
        'titulo_tema' => 'título o tema de graduación',
        'foto' => 'fotografía',
        'password' => 'contraseña',
    ];

    public function authorize(): bool
    {
        return true;
    }

    /**
     * El correo en minúsculas (el ingreso compara así), el nombre sin espacios de más, las gestiones con el formato
     * I-2019 y los saltos de línea del tema como \n. TrimStrings y ConvertEmptyStringsToNull ya recortan y vacían el resto.
     */
    protected function prepareForValidation(): void
    {
        $this->merge(self::normalizar($this->all()));
    }

    /**
     * La usan el panel y Mis datos; la solicitud del portal hace lo mismo (SolicitudCuentaRequest). Solo toca los
     * campos que llegan como texto: lo demás lo rechaza la regla «string».
     *
     * El panel envía multipart (va con la foto) y el navegador manda ahí cada salto de línea como \r\n; Mis datos y
     * la solicitud envían JSON, con \n. Se guardan todos como \n: así el límite de 500 caracteres cuenta lo mismo que
     * el formulario y el texto queda igual venga de donde venga.
     */
    public static function normalizar(array $entrada): array
    {
        $limpio = [];
        foreach (['nombre_completo', 'correo', 'gestion_ingreso', 'gestion_egreso', 'titulo_tema'] as $campo) {
            $valor = $entrada[$campo] ?? null;
            if (! is_string($valor)) {
                continue;
            }
            $limpio[$campo] = match ($campo) {
                'correo' => Str::lower(trim($valor)),
                'nombre_completo' => preg_replace('/\s+/u', ' ', trim($valor)),
                'titulo_tema' => self::saltosDeLinea($valor),
                default => Gestion::normalizar($valor),
            };
        }

        return $limpio;
    }

    /** Los saltos de línea como \n (los formularios multipart los mandan como \r\n). */
    public static function saltosDeLinea(string $texto): string
    {
        return str_replace(["\r\n", "\r"], "\n", $texto);
    }

    public function rules(): array
    {
        $id = $this->route('id') ?? $this->route('graduado');

        return [
            'nombre_completo' => ['required', 'string', 'min:3', 'max:255'],
            'ci' => ['required', 'string', 'max:20', Rule::unique('graduados', 'ci')->ignore($id)],
            'correo' => ['nullable', 'string', 'email', 'max:255'],
            'telefono' => ['nullable', 'string', 'max:20'],
            'gestion_ingreso' => ['required', 'string', 'max:50', 'regex:'.Gestion::PATRON],
            'gestion_egreso' => ['required', 'string', 'max:50', 'regex:'.Gestion::PATRON],
            'modalidad' => ['required', 'string', Rule::in(Model::MODALIDADES)],
            'titulo_tema' => ['nullable', 'string', 'max:500'],
        ];
    }

    /** La gestión de egreso no puede ser anterior a la de ingreso. */
    public function after(): array
    {
        return [fn (Validator $validador) => Gestion::validarOrden($validador, $this->all())];
    }

    public function attributes(): array
    {
        return self::NOMBRES;
    }

    public function messages(): array
    {
        return [
            'nombre_completo.required' => 'El nombre completo es obligatorio.',
            'nombre_completo.string' => 'El nombre completo debe ser una cadena de texto.',
            'nombre_completo.min' => 'El nombre completo debe tener al menos 3 caracteres.',
            'nombre_completo.max' => 'El nombre completo no debe superar los 255 caracteres.',
            'ci.required' => 'El CI es obligatorio.',
            'ci.string' => 'El CI debe ser una cadena de texto.',
            'ci.max' => 'El CI no debe superar los 20 caracteres.',
            'ci.unique' => 'Ya existe un graduado registrado con ese CI.',
            'correo.email' => 'El correo electrónico debe tener un formato válido.',
            'correo.max' => 'El correo electrónico no debe superar los 255 caracteres.',
            'telefono.max' => 'El teléfono no debe superar los 20 caracteres.',
            'gestion_ingreso.required' => 'La gestión de ingreso es obligatoria.',
            'gestion_ingreso.max' => 'La gestión de ingreso no debe superar los 50 caracteres.',
            'gestion_ingreso.regex' => 'Escribe la gestión de ingreso como I-2019 o II-2024: el semestre (I o II), un guion y el año.',
            'gestion_egreso.required' => 'La gestión de egreso es obligatoria.',
            'gestion_egreso.max' => 'La gestión de egreso no debe superar los 50 caracteres.',
            'gestion_egreso.regex' => 'Escribe la gestión de egreso como I-2019 o II-2024: el semestre (I o II), un guion y el año.',
            'modalidad.required' => 'La modalidad de graduación es obligatoria.',
            'modalidad.in' => 'Elige una modalidad de la lista.',
            'titulo_tema.max' => 'El título o tema no debe superar los 500 caracteres.',
        ];
    }
}
