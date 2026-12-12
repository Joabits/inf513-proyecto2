<?php

namespace Database\Seeders;

use App\Modulos\Graduados\ProgramaAlumni;
use App\Modulos\Graduados\ServicioAlumni;
use Illuminate\Database\Seeder;

/**
 * Programa ALUMNI CAE: los textos que entregó la Carrera (apartado 9 «Graduados – Alumni», diciembre de 2026).
 * Solo se carga si está vacío, para no borrar lo que edite el personal desde Gestión de Graduados.
 */
class AlumniSeeder extends Seeder
{
    public function run(): void
    {
        if (! ProgramaAlumni::exists()) {
            ProgramaAlumni::create([
                'presentacion' => 'La Carrera de Administración de Empresas cuenta con el Programa ALUMNI CAE, una iniciativa institucional orientada a establecer un vínculo permanente con sus graduados y titulados.',
                'linea_seguimiento' => 'Recopilación sistemática de información sobre la inserción laboral, trayectoria profesional y necesidades de actualización de los graduados, como insumo para la evaluación y mejora del diseño curricular y los procesos formativos de la Carrera.',
                'linea_asociacion' => 'Espacio institucional de vinculación, participación y comunidad entre los graduados y la Carrera, concebido como una red institucional que permita mantener el contacto, compartir oportunidades y fortalecer la identidad profesional.',
            ]);
        }

        if (! ServicioAlumni::exists()) {
            $servicios = [
                ['Cursos de actualización', 'Información sobre cursos de actualización, seminarios y talleres organizados por la Carrera.', '/eventos'],
                ['Posgrado en la FCEE', 'Difusión de programas de posgrado y beneficios ofrecidos por la Unidad de Postgrado de la FCEE.', null],
                ['Vinculación con empresas', 'Oportunidades de vinculación con el sector empresarial y participación en actividades académicas e institucionales.', '/vinculacion'],
                ['Oportunidades laborales', 'Difusión de oportunidades laborales relevantes para el perfil profesional del Licenciado en Administración de Empresas.', null],
            ];

            foreach ($servicios as $orden => [$titulo, $descripcion, $enlace]) {
                ServicioAlumni::create(compact('titulo', 'descripcion', 'enlace', 'orden'));
            }
        }
    }
}
