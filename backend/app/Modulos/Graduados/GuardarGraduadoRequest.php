<?php

namespace App\Modulos\Graduados;

use App\Models\Rol;
use App\Modulos\Usuarios\CambiarClaveRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * CU-18: la Carrera registra o edita un graduado desde el panel, en un solo envío (multipart, o JSON sin foto):
 *  - sus datos académicos (Request);
 *  - su foto para el directorio, opcional («quitar_foto» la quita al editar);
 *  - su cuenta para ingresar al portal, opcional: «crear_cuenta» la crea con el correo del formulario y una
 *    contraseña; al editar, «cambiar_clave» le asigna una contraseña nueva.
 *
 * La contraseña se valida solo si uno de los interruptores está encendido: encendido y sin contraseña es un error
 * claro, nunca se descarta en silencio. El rol, el estado y el enlace de la cuenta los fija el servidor: ninguna regla
 * los acepta y el controlador pasa al modelo solo Request::CAMPOS.
 */
class GuardarGraduadoRequest extends Request
{
    public function rules(): array
    {
        $reglas = [
            ...parent::rules(),
            'foto' => ['nullable', ...FotoGraduadoRequest::REGLAS],
            'crear_cuenta' => ['sometimes', 'boolean'],
        ];

        if ($this->esEdicion()) {
            $reglas['quitar_foto'] = ['sometimes', 'boolean'];
            $reglas['cambiar_clave'] = ['sometimes', 'boolean'];
        }

        if ($this->boolean('crear_cuenta')) {
            // Con él ingresará: obligatorio y de nadie más (está en minúsculas, así que la mayúscula no lo esquiva)
            $reglas['correo'] = ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')];
        }

        if ($this->boolean('crear_cuenta') || $this->cambiaClave()) {
            $reglas['password'] = ['required', 'string', 'max:255', 'confirmed', ...CambiarClaveRequest::reglasClave()];
        }

        return $reglas;
    }

    /** Al editar, la cuenta tiene que poder recibir lo que se pide (ver las reglas de cada caso). */
    public function after(): array
    {
        return [...parent::after(), fn (Validator $validador) => $this->validarCuenta($validador)];
    }

    public function messages(): array
    {
        return [
            ...parent::messages(),
            'ci.unique' => $this->ciDeUnaSolicitud()
                ? 'Ya existe un graduado registrado con ese CI. Tiene una solicitud de cuenta pendiente en la lista.'
                : 'Ya existe un graduado registrado con ese CI.',
            'correo.required' => 'Escriba el correo del graduado: con él ingresará al portal.',
            'correo.unique' => 'Ya hay una cuenta con ese correo.',
            'password.required' => 'Escriba una contraseña para la cuenta del graduado.',
            'password.confirmed' => 'Las contraseñas no coinciden.',
            ...FotoGraduadoRequest::mensajes(),
        ];
    }

    private function esEdicion(): bool
    {
        return $this->route('id') !== null;
    }

    private function cambiaClave(): bool
    {
        return $this->esEdicion() && $this->boolean('cambiar_clave');
    }

    /**
     * Crear la cuenta solo si no tiene una y no es una solicitud por aprobar. Cambiar la contraseña solo de una cuenta
     * de graduado ya aprobada: nunca la de alguien del personal.
     */
    private function validarCuenta(Validator $validador): void
    {
        if (! $this->esEdicion() || (! $this->boolean('crear_cuenta') && ! $this->cambiaClave())) {
            return;
        }

        $graduado = Model::with('cuenta.rol')->find($this->route('id'));
        if ($graduado === null) {
            return; // el controlador responde 404
        }

        if ($this->boolean('crear_cuenta')) {
            if ($graduado->cuenta_id !== null) {
                $validador->errors()->add('crear_cuenta', 'Este graduado ya tiene una cuenta para ingresar.');
            } elseif ($graduado->solicitud_pendiente) {
                $validador->errors()->add('crear_cuenta', 'Apruebe primero su solicitud de cuenta.');
            }
        }

        if ($this->cambiaClave()) {
            if ($graduado->cuenta?->rol?->slug !== Rol::USUARIO) {
                $validador->errors()->add('password', 'Este graduado no tiene una cuenta de graduado para ingresar al portal.');
            } elseif ($graduado->solicitud_pendiente) {
                $validador->errors()->add('password', 'Apruebe primero su solicitud de cuenta.');
            }
        }
    }

    /** El CI repetido es el de una solicitud de cuenta que espera aprobación: se dice dónde encontrarla. */
    private function ciDeUnaSolicitud(): bool
    {
        $ci = $this->input('ci');

        return is_string($ci) && $ci !== ''
            && Model::where('ci', $ci)->where('solicitud_pendiente', true)
                ->when($this->route('id'), fn ($consulta, $id) => $consulta->whereKeyNot($id))
                ->exists();
    }
}
