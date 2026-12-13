<?php

namespace App\Modulos\Innova;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class ActualizarInnovaRequest extends FormRequest
{
    /** Redes de INNOVA y los sitios a los que puede apuntar cada una (se aceptan subdominios como www. o m.). */
    public const REDES = [
        'facebook' => ['Facebook', ['facebook.com', 'fb.com']],
        'instagram' => ['Instagram', ['instagram.com']],
        'tiktok' => ['TikTok', ['tiktok.com']],
    ];

    /** Instagram y TikTok agregan al enlace compartido datos de quien lo compartió (?igsh=, ?_t=): el perfil no los necesita. */
    private const SIN_PARAMETROS = ['instagram', 'tiktok'];

    protected function prepareForValidation(): void
    {
        $limpio = [];

        foreach (['presentacion', 'mision', 'vision', 'correo'] as $campo) {
            $valor = $this->input($campo);
            if (is_string($valor)) {
                $valor = trim(preg_replace("/\n{3,}/", "\n\n", str_replace(["\r\n", "\r"], "\n", $valor)));
                $limpio[$campo] = $valor === '' && $campo !== 'presentacion' ? null : $valor;
            }
        }

        foreach (['ubicacion', 'whatsapp', ...array_keys(self::REDES)] as $campo) {
            $valor = $this->input($campo);
            if (! is_string($valor)) {
                continue;
            }

            $valor = trim(preg_replace('/\s+/', ' ', $valor));

            if ($campo === 'whatsapp') {
                $valor = preg_replace('/[\s+().-]/', '', $valor);
                // Un celular de Bolivia escrito sin el código de país (75518122): se le agrega el 591
                if (preg_match('/^[67][0-9]{7}$/', $valor)) {
                    $valor = '591'.$valor;
                }
            }

            if (in_array($campo, self::SIN_PARAMETROS, true)) {
                $valor = preg_replace('/[?#].*$/', '', $valor);
            }

            $limpio[$campo] = $valor === '' ? null : $valor;
        }

        $this->merge($limpio);
    }

    public function rules(): array
    {
        return [
            'presentacion' => ['required', 'string', 'min:20', 'max:2000'],
            'mision' => ['nullable', 'string', 'max:1000'],
            'vision' => ['nullable', 'string', 'max:1000'],
            'correo' => ['nullable', 'string', 'email', 'max:120'],
            'ubicacion' => ['nullable', 'string', 'max:160'],
            'whatsapp' => ['nullable', 'string', 'regex:/^[0-9]{10,15}$/'],
            'facebook' => ['nullable', 'string', 'max:300', 'url:https'],
            'instagram' => ['nullable', 'string', 'max:300', 'url:https'],
            'tiktok' => ['nullable', 'string', 'max:300', 'url:https'],
            'recibe_solicitudes' => ['required', 'boolean'],
        ];
    }

    public function attributes(): array
    {
        return [
            'presentacion' => 'presentación',
            'mision' => 'misión',
            'vision' => 'visión',
            'correo' => 'correo electrónico',
            'ubicacion' => 'ubicación',
            'whatsapp' => 'WhatsApp',
            'facebook' => 'enlace de Facebook',
            'instagram' => 'enlace de Instagram',
            'tiktok' => 'enlace de TikTok',
            'recibe_solicitudes' => 'recepción de solicitudes',
        ];
    }

    public function messages(): array
    {
        $mensajes = ['whatsapp.regex' => 'Escribe el número de WhatsApp, por ejemplo 75518122 o, si no es de Bolivia, con el código de país.'];

        foreach (array_keys(self::REDES) as $red) {
            $mensajes["$red.url"] = 'El enlace debe ser una dirección web que empiece con https://.';
        }

        return $mensajes;
    }

    /** Evita pegar el enlace de una red en otra (por ejemplo, el de Instagram en Facebook). */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                foreach (self::REDES as $red => [$nombre, $dominios]) {
                    $url = $this->input($red);
                    if (! is_string($url) || $validator->errors()->has($red)) {
                        continue;
                    }

                    $host = strtolower((string) parse_url($url, PHP_URL_HOST));
                    $esDeLaRed = array_filter($dominios, fn (string $d) => $host === $d || str_ends_with($host, '.'.$d));

                    if (! $esDeLaRed) {
                        $validator->errors()->add($red, "El enlace no es de $nombre.");
                    }
                }
            },
        ];
    }
}
