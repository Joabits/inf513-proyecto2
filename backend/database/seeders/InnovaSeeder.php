<?php

namespace Database\Seeders;

use App\Modulos\Innova\AreaInnova;
use App\Modulos\Innova\EtapaInnova;
use App\Modulos\Innova\Innova;
use App\Modulos\Innova\ProyectoInnova;
use App\Modulos\Innova\ServicioInnova;
use Illuminate\Database\Seeder;

/**
 * Empresa Junior INNOVA: los textos que entregó la Carrera (apartado 7 «Vinculación y Extensión», diciembre de 2026).
 *
 * Solo se carga lo que falta, para no borrar lo que edite el personal desde el panel. La excepción es el contenido de
 * ejemplo que se cargó antes de recibir la información: si la presentación o los servicios siguen siendo
 * exactamente ese ejemplo, se reemplazan por los de la Carrera. Los proyectos no se cargan: la Carrera no los envió.
 */
class InnovaSeeder extends Seeder
{
    /** Presentación de ejemplo de la primera versión: si sigue intacta, nadie la editó. */
    private const PRESENTACION_EJEMPLO = 'INNOVA es la Empresa Junior de la Carrera de Administración de Empresas: un equipo de estudiantes que, con la guía de docentes de la Carrera, brinda asesoría a emprendedores, pequeñas empresas y organizaciones de Santa Cruz.';

    private const SERVICIOS_EJEMPLO = ['Plan de negocios', 'Estudio de mercado', 'Diagnóstico organizacional', 'Capacitación empresarial'];

    private const TEXTOS = [
        'presentacion' => "INNOVA – Diagnóstico & Propuestas es la Empresa Junior de la Carrera de Administración de Empresas, integrada por estudiantes de la Carrera bajo la supervisión de un docente guía. Opera en el marco del Reglamento interno de las Empresas Universitarias Junior de la FCEE, con el propósito de complementar la formación académica mediante la prestación de servicios reales a organizaciones del entorno.\n\nA través de sus servicios, INNOVA constituye el canal de consultoría, interacción social y vinculación empresarial de la Carrera.",
        'mision' => 'Fortalecer la formación académica y profesional de los estudiantes de la Carrera de Administración de Empresas mediante la prestación de servicios de consultoría en el departamento de Santa Cruz.',
        'vision' => 'Ser en los próximos cinco años una empresa junior líder del entorno universitario, proyectándose como el puente entre la academia y el sector empresarial, para transformar a sus miembros en profesionales de excelencia con una red de contactos de alto valor.',
    ];

    /** Contacto, ya en el formato que guarda ActualizarInnovaRequest (WhatsApp con el 591, enlaces sin parámetros). */
    private const CONTACTO = [
        'ubicacion' => 'Módulo 255 (Planta Baja), FCEE – Ciudad Universitaria UAGRM',
        'whatsapp' => '59175518122',
        'correo' => 'recursoshumanos.innova.adm@gmail.com',
        'facebook' => 'https://www.facebook.com/share/1AGvSwS8jj/',
        'instagram' => 'https://www.instagram.com/innova.fcee',
        'tiktok' => 'https://www.tiktok.com/@innova.fcee',
    ];

    private const SECCIONES = [
        'contratacion' => 'Las organizaciones interesadas en los servicios de INNOVA pueden contactarse directamente a través de sus canales oficiales. El proceso de contratación contempla las siguientes etapas:',
        'postulacion' => 'Los estudiantes de Administración de Empresas pueden postularse a INNOVA para integrar sus equipos de trabajo en las siguientes áreas:',
        'interaccion_social' => "La Carrera de Administración de Empresas contempla el desarrollo de actividades de interacción social y vinculación con el entorno a través de su Empresa Junior INNOVA, con proyectos orientados a diagnóstico, capacitación y mejora organizacional en PYMES y organizaciones del departamento de Santa Cruz.\n\nA la fecha, INNOVA cuenta con varios proyectos culminados y en proceso de ejecución.",
    ];

    private const SERVICIOS = [
        ['Diagnóstico Organizacional y Propuestas de Mejora', 'Evaluación integral de estructura, procesos, recursos y capacidades, con propuestas concretas y hoja de ruta.'],
        ['Mystery Shopper de Procesos Internos', 'Evaluación del cumplimiento de procedimientos operativos y calidad de atención al cliente.'],
        ['Desarrollo de Habilidades Blandas', 'Talleres presenciales en comunicación efectiva, liderazgo, trabajo en equipo e inteligencia emocional aplicada.'],
        ['Paquete Integral', 'Integración de los tres servicios adaptada a la organización.'],
    ];

    private const ETAPAS = [
        'Contacto inicial y reunión exploratoria.',
        'Definición de alcance y propuesta técnico-económica.',
        'Firma de acuerdo y planificación.',
        'Ejecución y entrega de resultados.',
    ];

    private const AREAS = ['Recursos Humanos', 'Marketing', 'Finanzas', 'Producción y Operaciones'];

    public function run(): void
    {
        $innova = Innova::first() ?? new Innova(['recibe_solicitudes' => true]);

        if (! $innova->exists || $innova->presentacion === self::PRESENTACION_EJEMPLO) {
            $innova->fill(self::TEXTOS);
        }
        // Un campo vacío puede ser a propósito: el contacto se carga solo si nunca se llenó ninguno de sus datos,
        // y el texto de cada sección, solo si su lista también está vacía (la sección nunca se editó).
        if (collect(self::CONTACTO)->keys()->every(fn ($campo) => blank($innova->{$campo}))) {
            $innova->fill(self::CONTACTO);
        }
        $listaVacia = [
            'contratacion' => ! EtapaInnova::exists(),
            'postulacion' => ! AreaInnova::exists(),
            'interaccion_social' => ! ProyectoInnova::exists(),
        ];
        foreach (self::SECCIONES as $campo => $texto) {
            if ($listaVacia[$campo] && blank($innova->{$campo})) {
                $innova->{$campo} = $texto;
            }
        }
        $innova->save();

        $actuales = ServicioInnova::orderBy('orden')->pluck('nombre')->all();
        if ($actuales === [] || $actuales === self::SERVICIOS_EJEMPLO) {
            ServicioInnova::query()->delete();
            foreach (self::SERVICIOS as $orden => [$nombre, $descripcion]) {
                ServicioInnova::create(compact('nombre', 'descripcion', 'orden'));
            }
        }

        if (! EtapaInnova::exists()) {
            foreach (self::ETAPAS as $orden => $nombre) {
                EtapaInnova::create(compact('nombre', 'orden'));
            }
        }

        if (! AreaInnova::exists()) {
            foreach (self::AREAS as $orden => $nombre) {
                AreaInnova::create(compact('nombre', 'orden'));
            }
        }
    }
}
