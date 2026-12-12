<?php

namespace Database\Seeders;

use App\Modulos\Documentos\Categoria;
use App\Modulos\Sgoe\Compromiso;
use App\Modulos\Sgoe\Proceso;
use App\Modulos\Sgoe\Sgoe;
use Illuminate\Database\Seeder;

/**
 * SGOE: los textos que entregó la Carrera (apartado 11 «Sistema de Gestión para Organizaciones Educativas»,
 * diciembre de 2026) y la categoría de Documentos para el manual, las fichas de proceso y demás documentos.
 * Solo se carga lo que falta, para no borrar lo que edite el personal desde el panel.
 */
class SgoeSeeder extends Seeder
{
    public const CATEGORIA = 'Sistema de gestión (SGOE)';

    private const COMPROMISOS = [
        ['Formación profesional', 'Actualización y rediseño curricular alineado a las necesidades del entorno empresarial, económico y social.'],
        ['Efectividad de la gestión académica', 'Planificación, ejecución, seguimiento y evaluación de los procesos académicos.'],
        ['Investigación e interacción social', 'Participación de docentes y estudiantes en proyectos que contribuyan a la solución de problemas organizacionales y sociales.'],
        ['Vinculación con el sector empresarial', 'Participación de estudiantes en la Empresa Junior y otras iniciativas de vinculación con organizaciones públicas y privadas.'],
        ['Seguimiento y relacionamiento con graduados', 'Mecanismos sistemáticos para conocer la inserción laboral y trayectoria profesional de los graduados como insumo de mejora curricular y de los procesos formativos.'],
        ['Satisfacción y atención de las partes interesadas', 'Identificación y atención de necesidades de estudiantes, docentes, empleadores, graduados y demás actores pertinentes.'],
        ['Competencia e innovación educativa', 'Desarrollo de competencias del personal docente y administrativo incorporando metodologías de enseñanza que mejoren los resultados formativos.'],
        ['Cumplimiento y mejora continua', 'Cumplimiento de requisitos legales, reglamentarios e institucionales, con mejora continua del SGOE.'],
    ];

    /** nivel => [nombre, paralelo]. Los misionales sin «paralelo» son la trayectoria del estudiante, en orden. */
    private const PROCESOS = [
        'estrategico' => [
            ['Planificación estratégica', false], ['Diseño y rediseño curricular', false],
            ['Autoevaluación y acreditación', false], ['Gestión y mejora continua', false],
        ],
        'misional' => [
            ['Programación académica', false], ['Admisión, control y registro', false], ['Seguimiento académico', false],
            ['Graduación', false], ['Investigación', true], ['Extensión e interacción social', true],
            ['Programas y cursos', true], ['Seguimiento a graduados', true],
        ],
        'soporte' => [
            ['Gestión administrativa y financiera', false], ['Gestión del talento humano', false],
            ['Gestión de imagen institucional', false], ['Servicios generales', false],
        ],
    ];

    public function run(): void
    {
        $categoria = Categoria::firstOrCreate(['nombre' => self::CATEGORIA]);

        if (! Sgoe::exists()) {
            Sgoe::create([
                'presentacion' => 'La Carrera de Administración de Empresas se encuentra implementando un Sistema de Gestión para Organizaciones Educativas (SGOE) basado en la norma NB/ISO 21001:2025, con el propósito de gestionar de manera sistemática sus procesos académicos y administrativos, fortalecer la calidad de la formación profesional y responder a las necesidades de sus estudiantes y demás partes interesadas.',
                'politica' => 'Comprometida con la formación integral de profesionales competentes, éticos y socialmente responsables, la Carrera orienta su gestión educativa hacia la excelencia académica, la pertinencia de la formación profesional y la satisfacción de las necesidades y expectativas de sus partes interesadas, asumiendo compromisos en las siguientes áreas:',
                'acreditacion' => 'La implementación del SGOE complementa y fortalece el proceso de acreditación de la Carrera ante el CEUB, al ordenar los procesos académicos y administrativos bajo estándares de gestión que facilitan el cumplimiento de las acciones de mejora comprometidas. A su vez, los indicadores de desempeño definidos en el SGOE generan información que alimenta directamente los criterios e indicadores requeridos por los procesos de acreditación.',
                'estructura_documental' => 'El SGOE cuenta con una estructura documental que incluye política de gestión organizacional, manual del sistema, fichas de proceso, procedimientos operativos, diagramas de flujo, registros e indicadores de desempeño, respaldando la trazabilidad y la gestión ordenada de las actividades académicas y administrativas de la Carrera.',
                'categoria_documentos_id' => $categoria->id,
            ]);
        }

        if (! Compromiso::exists()) {
            foreach (self::COMPROMISOS as $orden => [$titulo, $descripcion]) {
                Compromiso::create(compact('titulo', 'descripcion', 'orden'));
            }
        }

        if (! Proceso::exists()) {
            foreach (self::PROCESOS as $nivel => $procesos) {
                foreach ($procesos as $orden => [$nombre, $paralelo]) {
                    Proceso::create(compact('nivel', 'nombre', 'paralelo', 'orden'));
                }
            }
        }
    }
}
