<?php

namespace App\Modulos\Graduados;

use Illuminate\Http\Request;
use Illuminate\Support\Arr;

/**
 * CU-10: los datos que recibe el propio graduado en Mis datos. Lo mismo que ve el personal, menos quién del personal
 * cargó el registro (su nombre y su correo no le corresponden).
 */
class MiGraduadoResource extends Resource
{
    public function toArray(Request $request): array
    {
        return Arr::except(parent::toArray($request), ['user_id', 'autor']);
    }
}
