<?php

namespace App\Modulos\Graduados;

use Illuminate\Validation\Validator;

/**
 * La gestión académica de ingreso o egreso: el semestre (I o II), un guion y el año, como «I-2019» o «II-2024».
 * El formulario de React (graduados/esquema) normaliza y valida igual: si cambia aquí, cambia allá.
 */
final class Gestion
{
    public const PATRON = '/^(I|II)-(19[6-9]\d|20\d{2})$/';

    public const MENSAJE_ORDEN = 'La gestión de egreso no puede ser anterior a la de ingreso.';

    /**
     * Mayúsculas y sin espacios; «1-2018» pasa a «I-2018» y «2-2018» a «II-2018». Lo que no es texto se deja igual
     * para que la regla «string» lo rechace.
     */
    public static function normalizar(mixed $valor): mixed
    {
        if (! is_string($valor)) {
            return $valor;
        }

        $valor = mb_strtoupper(preg_replace('/\s+/u', '', $valor));

        return preg_replace(['/^1-(\d{4})$/', '/^2-(\d{4})$/'], ['I-$1', 'II-$1'], $valor);
    }

    /** Para comparar dos gestiones: año × 2 + semestre. Null si no tiene el formato. */
    public static function orden(mixed $gestion): ?int
    {
        if (! is_string($gestion) || ! preg_match(self::PATRON, $gestion, $partes)) {
            return null;
        }

        return (int) $partes[2] * 2 + ($partes[1] === 'II' ? 1 : 0);
    }

    /** Agrega el error en gestion_egreso si es anterior a la de ingreso (solo cuando las dos tienen el formato). */
    public static function validarOrden(Validator $validador, array $datos): void
    {
        $ingreso = self::orden($datos['gestion_ingreso'] ?? null);
        $egreso = self::orden($datos['gestion_egreso'] ?? null);

        if ($ingreso !== null && $egreso !== null && $egreso < $ingreso && ! $validador->errors()->has('gestion_egreso')) {
            $validador->errors()->add('gestion_egreso', self::MENSAJE_ORDEN);
        }
    }
}
