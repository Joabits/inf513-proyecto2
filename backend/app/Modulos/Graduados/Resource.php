<?php

namespace App\Modulos\Graduados;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class Resource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre_completo' => $this->nombre_completo,
            'ci' => $this->ci,
            'correo' => $this->correo,
            'telefono' => $this->telefono,
            'gestion_ingreso' => $this->gestion_ingreso,
            'gestion_egreso' => $this->gestion_egreso,
            'modalidad' => $this->modalidad,
            'titulo_tema' => $this->titulo_tema,
            'foto' => $this->urlFoto(),
            'user_id' => $this->user_id,
            'autor' => $this->autor ? [
                'id' => $this->autor->id,
                'name' => $this->autor->name,
                'email' => $this->autor->email,
            ] : null,
            // CU-10: la cuenta propia del graduado, si tiene; «pendiente» = la solicitó y falta aprobarla
            'cuenta' => $this->cuenta ? [
                'correo' => $this->cuenta->email,
                'activa' => (bool) $this->cuenta->activo,
            ] : null,
            'cuenta_pendiente' => $this->cuentaPendiente(),
            // Seguimiento a titulados: lo ve el propio graduado y el personal con permiso; el directorio público no
            'seguimiento' => [
                'participa' => (bool) $this->consentimiento_seguimiento,
                'situacion_laboral' => $this->situacion_laboral,
                'empresa' => $this->empresa,
                'cargo' => $this->cargo,
                'sector' => $this->sector,
                'area_desempeno' => $this->area_desempeno,
                'ciudad' => $this->ciudad,
                'formacion_continua' => $this->formacion_continua,
                'temas_actualizacion' => $this->temas_actualizacion ?? [],
                'interes_asociacion' => (bool) $this->interes_asociacion,
                'actualizado' => $this->seguimiento_actualizado_en?->toIso8601String(),
                'pendiente' => $this->seguimientoPendiente(),
            ],
            'creado' => $this->created_at?->toIso8601String(),
            'actualizado' => $this->updated_at?->toIso8601String(),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
