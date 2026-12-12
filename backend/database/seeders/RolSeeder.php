<?php

namespace Database\Seeders;

use App\Models\Rol;
use Illuminate\Database\Seeder;

class RolSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            [Rol::DIRECTOR, 'Director de Carrera', 'Administra usuarios, bitácora, estadísticas y supervisa todo el portal.'],
            [Rol::EDITOR_INSTITUCIONAL, 'Editor Institucional', 'Gestiona la información institucional, académica, de investigación y vinculación.'],
            [Rol::EDITOR_COMUNICACION, 'Editor de Comunicación', 'Gestiona noticias, eventos, galería y mensajes de contacto.'],
            // El slug sigue siendo 'usuario'; en pantalla es «Graduado», porque solo los graduados tienen este rol
            [Rol::USUARIO, 'Graduado', 'Actualiza sus propios datos y su foto del Directorio de Graduados. No gestiona el portal.'],
        ];

        foreach ($roles as [$slug, $nombre, $descripcion]) {
            Rol::updateOrCreate(['slug' => $slug], compact('nombre', 'descripcion'));
        }
    }
}
