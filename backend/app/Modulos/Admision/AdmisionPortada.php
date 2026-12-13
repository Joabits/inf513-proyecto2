<?php

namespace App\Modulos\Admision;

use App\Compartido\Portada\SeccionPortada;

/**
 * Avisos de las convocatorias de admisión en la portada (CU-01): uno por convocatoria publicada y con el aviso
 * encendido (en_portada), solo mientras sus inscripciones están abiertas o por abrirse, según las fechas que el
 * personal carga cada semestre; se va solo cuando cierran. Sin fechas no hay aviso: la portada no puede decir si la
 * convocatoria sigue en pie. Primero las abiertas y después las próximas, por fecha de inicio.
 */
class AdmisionPortada implements SeccionPortada
{
    public function clave(): string
    {
        return 'admision';
    }

    public function elementos(): array
    {
        // Las fechas se guardan como AAAA-MM-DD: comparadas como texto, siguen el orden del calendario
        $hoy = now()->toDateString();
        $avisos = [];

        $convocatorias = Convocatoria::query()->where('publicada', true)->where('en_portada', true)->get();
        foreach (Convocatoria::ordenar($convocatorias) as $convocatoria) {
            $desde = $convocatoria->inscripcion_desde;
            $hasta = $convocatoria->inscripcion_hasta;
            if ((! $desde && ! $hasta) || ($hasta && $hoy > $hasta)) {
                continue;
            }

            $avisos[] = [
                'modalidad' => $convocatoria->modalidad,
                'convocatoria' => $convocatoria->nombre,
                'estado' => $desde && $hoy < $desde ? 'proxima' : 'abierta',
                'desde' => $desde,
                'hasta' => $hasta,
                'ruta' => '/admision',
            ];
        }

        // Orden estable: las abiertas en el orden de las modalidades; las próximas, por fecha de inicio
        usort($avisos, fn (array $a, array $b) => [$a['estado'] === 'abierta' ? 0 : 1, $a['estado'] === 'proxima' ? $a['desde'] : '']
            <=> [$b['estado'] === 'abierta' ? 0 : 1, $b['estado'] === 'proxima' ? $b['desde'] : '']);

        return $avisos;
    }
}
