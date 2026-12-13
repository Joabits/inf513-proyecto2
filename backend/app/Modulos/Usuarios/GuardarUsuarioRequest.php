<?php

namespace App\Modulos\Usuarios;

use App\Models\Rol;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Crear y editar una cuenta. Al editar no se toca la contraseña:
 * tiene su propia acción (CambiarClaveRequest).
 *
 * Aquí solo se crean cuentas del personal. Las de graduados se crean en Graduados, junto con su registro, y una cuenta
 * no pasa de graduado a personal ni al revés: así no queda una cuenta de graduado sin sus datos ni un registro de
 * graduado ligado a una cuenta del personal.
 */
class GuardarUsuarioRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $nombre = $this->input('nombre');
        $email = $this->input('email');

        // PostgreSQL distingue mayúsculas: los correos se guardan siempre en minúsculas.
        // Lo que no sea texto se deja igual para que la regla "string" lo rechace.
        $this->merge([
            'nombre' => is_string($nombre) ? preg_replace('/\s+/u', ' ', trim($nombre)) : $nombre,
            'email' => is_string($email) ? Str::lower(trim($email)) : $email,
        ]);
    }

    public function rules(): array
    {
        $usuario = $this->route('usuario');

        $reglas = [
            // Hasta 255, como la columna: la cuenta de un graduado lleva su nombre completo, que admite ese largo
            'nombre' => ['required', 'string', 'min:3', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($usuario)],
            'rol_id' => ['required', 'integer', 'exists:roles,id', $this->rolSegunLaCuenta($usuario)],
        ];

        if ($usuario === null) {
            $reglas['password'] = ['required', 'string', 'max:255', 'confirmed', ...CambiarClaveRequest::reglasClave()];
            $reglas['activo'] = ['sometimes', 'boolean'];
        }

        return $reglas;
    }

    public function attributes(): array
    {
        return ['nombre' => 'nombre', 'email' => 'correo electrónico', 'rol_id' => 'rol', 'password' => 'contraseña'];
    }

    public function messages(): array
    {
        return [
            'email.unique' => 'Ya existe una cuenta con ese correo electrónico.',
            'rol_id.required' => 'Elige un rol.',
            'rol_id.exists' => 'El rol elegido no existe.',
        ];
    }

    /** El rol Graduado solo lo tienen las cuentas de graduados, que se crean desde Graduados. */
    private function rolSegunLaCuenta(mixed $usuario): Closure
    {
        return function (string $atributo, mixed $valor, Closure $falla) use ($usuario) {
            $esGraduado = (int) $valor === (int) Rol::where('slug', Rol::USUARIO)->value('id');
            $eraGraduado = $usuario?->rol?->slug === Rol::USUARIO;

            if ($esGraduado && ! $eraGraduado) {
                $falla('Las cuentas de graduados se crean desde Graduados, junto con sus datos.');
            } elseif ($eraGraduado && ! $esGraduado) {
                $falla('Es la cuenta de un graduado: no puede pasar al personal. Crea una cuenta nueva para esa persona.');
            }
        };
    }
}
