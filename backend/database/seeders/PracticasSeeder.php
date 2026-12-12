<?php

namespace Database\Seeders;

use App\Modulos\Documentos\Categoria;
use App\Modulos\Vinculacion\ModalidadPractica;
use App\Modulos\Vinculacion\Practicas;
use App\Modulos\Vinculacion\RequisitoPractica;
use Illuminate\Database\Seeder;

/**
 * Pasantías y prácticas empresariales: los textos que entregó la Carrera (apartado 7, diciembre de 2026) y la
 * categoría de Documentos para las cartas modelo. Solo se carga lo que falta, para no borrar lo que edite el
 * personal desde el panel. Las cartas modelo las sube el personal en Documentos: la Carrera todavía no las envió.
 */
class PracticasSeeder extends Seeder
{
    public const CATEGORIA = 'Prácticas empresariales';

    private const MODALIDADES = [
        ['Voluntarias', 'A partir del quinto semestre.'],
        ['Asistidas', 'Como requisito de la materia ADM450 – Práctica Empresarial.'],
    ];

    private const REQUISITOS = [
        'Carta de solicitud de práctica dirigida al Director de Carrera, indicando los datos de la empresa.',
        'Carta de compromiso de prácticas.',
        'Histórico académico.',
        'Fotocopia de carnet de identidad.',
        'Hoja de vida.',
    ];

    public function run(): void
    {
        $categoria = Categoria::firstOrCreate(['nombre' => self::CATEGORIA]);

        if (! Practicas::exists()) {
            Practicas::create([
                'presentacion' => 'La Carrera de Administración de Empresas promueve la inserción de sus estudiantes en el entorno empresarial a través de prácticas empresariales, permitiéndoles aplicar los conocimientos adquiridos en contextos organizacionales reales.',
                'proceso' => 'Con la documentación completa, la Carrera gestiona la carta de solicitud de práctica ante la empresa y realiza el acompañamiento correspondiente hasta la culminación de la pasantía.',
                'categoria_documentos_id' => $categoria->id,
            ]);
        }

        if (! ModalidadPractica::exists()) {
            foreach (self::MODALIDADES as $orden => [$nombre, $descripcion]) {
                ModalidadPractica::create(compact('nombre', 'descripcion', 'orden'));
            }
        }

        if (! RequisitoPractica::exists()) {
            foreach (self::REQUISITOS as $orden => $nombre) {
                RequisitoPractica::create(compact('nombre', 'orden'));
            }
        }
    }
}
