<?php

namespace Database\Seeders;

use App\Modulos\Vinculacion\Contenido;
use Illuminate\Database\Seeder;

/**
 * Introducción de «Convenios y vinculación»: el texto que entregó la Carrera (apartado 7, diciembre de 2026).
 * Solo se carga si todavía no hay, para no borrar lo que edite el personal desde el panel.
 */
class VinculacionSeeder extends Seeder
{
    public function run(): void
    {
        if (! Contenido::exists()) {
            Contenido::create([
                'presentacion' => 'Los estudiantes de la Carrera de Administración de Empresas se benefician de los convenios interinstitucionales gestionados por la Facultad de Ciencias Económicas y Empresariales, que facilitan la vinculación con organizaciones públicas, privadas y del sector productivo.',
            ]);
        }
    }
}
