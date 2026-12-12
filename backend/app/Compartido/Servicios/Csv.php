<?php

namespace App\Compartido\Servicios;

/**
 * Celdas seguras para las exportaciones CSV (Bitácora, Graduados). Muchos de esos textos los escribe cualquiera
 * (una solicitud del portal, un mensaje): una celda que empieza con = + - @ la ejecutaría Excel como fórmula
 * (inyección CSV). Se antepone un apóstrofo para que quede como texto; un teléfono «+591…» también lo lleva.
 */
final class Csv
{
    private const INICIO_PELIGROSO = ['=', '+', '-', '@', "\t", "\r"];

    public static function celda(?string $valor): ?string
    {
        if ($valor !== null && $valor !== '' && in_array($valor[0], self::INICIO_PELIGROSO, true)) {
            return "'".$valor;
        }

        return $valor;
    }

    /** Una fila completa, lista para fputcsv: cada valor como texto seguro (null queda vacío). */
    public static function fila(array $valores): array
    {
        return array_map(fn (mixed $valor) => self::celda($valor === null ? null : (string) $valor), array_values($valores));
    }
}
