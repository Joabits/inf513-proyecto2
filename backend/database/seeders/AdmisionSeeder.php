<?php

namespace Database\Seeders;

use App\Modulos\Admision\Admision;
use App\Modulos\Admision\Convocatoria;
use App\Modulos\Admision\Modalidad;
use App\Modulos\Admision\Paso;
use App\Modulos\Admision\Requisito;
use Illuminate\Database\Seeder;

/**
 * Admisión: la página (presentación, nota, pasos, requisitos y modalidades) y sus dos convocatorias, tomadas de
 * admision.uagrm.edu.bo y de las páginas de la FCEE:
 * - CUP: la convocatoria oficial de diciembre de 2026 (CUP I-2027), publicada.
 * - PSA: un borrador sin publicar para la de 2027, con lo que se repite cada año (materias, lugar de pago, informes).
 *   El PSA 1/2026 de la FCEE (admision.uagrm.edu.bo/convocatoria/911) tuvo inscripciones del 20/02 al 12/03/2026.
 * Cada parte se carga una sola vez: si ya existe, es del personal y no se toca.
 * Los afiches no se siembran: los sube el personal cada semestre.
 */
class AdmisionSeeder extends Seeder
{
    private const ENLACE_CONVOCATORIA = 'https://admision.uagrm.edu.bo/convocatoria/982';

    private const INFORMES = '73378271';

    /** Las mismas para el CUP y el PSA */
    private const MATERIAS = ['Historia', 'Lenguaje', 'Matemáticas', 'Psicología'];

    /** [título, descripción, enlace] */
    private const PASOS = [
        ['Regístrate en la preinscripción', 'Llena el formulario de preinscripción de la convocatoria en la página de admisión de la UAGRM.', self::ENLACE_CONVOCATORIA],
        ['Llena el formulario de datos de la Facultad', 'Es obligatorio completar todo el formulario.', 'https://forms.gle/WU89vnBA1LPN6wMt5'],
        ['Paga la matrícula', 'En las ventanillas de la FCEE (Módulo 244, planta baja) o con QR desde la página de pagos de la UAGRM.', 'https://caja.uagrm.edu.bo/consultas_externos/HabilitarExternos/Ver_PagosHabilitados'],
        ['Agenda tu cita de atención', 'Elige el día y la hora para presentar tus documentos.', 'https://atencion.uagrm.edu.bo/reservas'],
        ['Finaliza tu inscripción', 'En el Campus Universitario, Pabellón 145 (Departamento de Admisión Universitaria), con todos los requisitos.', 'https://maps.app.goo.gl/o1wvjtTbZEv99QFh9'],
    ];

    private const REQUISITOS = [
        'Libreta de notas del último curso (copia simple).',
        'Título de bachiller (copia simple).',
        'Cédula de identidad (copia simple).',
        'Formulario de preinscripción impreso.',
        'Recibo del pago de la matrícula (valorado).',
    ];

    private const MODALIDADES = [
        ['Prueba de Suficiencia Académica (PSA)', 'Una evaluación que vale el 100 % de la nota final y se toma antes del inicio de cada periodo, con plazas distribuidas para cada carrera.'],
        ['Curso Preuniversitario (CUP)', 'Un curso de al menos 192 horas, presencial o virtual, que prepara a los bachilleres para ingresar a la carrera. Tiene hasta dos pruebas parciales y una evaluación final, y puede ofrecerse hasta dos veces por año.'],
        ['Admisiones especiales', 'Ingreso directo de bachilleres destacados, de bachilleres con discapacidad y de deportistas destacados, según los reglamentos de la UAGRM.'],
    ];

    public function run(): void
    {
        $this->pagina();

        $this->convocatoria('cup', [
            'nombre' => 'Curso Preuniversitario (CUP) I-2027',
            'inscripcion_desde' => '2026-12-10',
            'inscripcion_hasta' => '2027-01-08',
            'costo' => '700 Bs',
            'lugar_pago' => 'Caja Facultativa de la FCEE (Módulo 244, planta baja) o con QR en la página de pagos de la UAGRM.',
            'informes' => self::INFORMES,
            'enlace_convocatoria' => self::ENLACE_CONVOCATORIA,
            'publicada' => true,
        ]);

        // Sin fechas, costo ni enlace hasta que salga la convocatoria oficial
        $this->convocatoria('psa', [
            'nombre' => 'Prueba de Suficiencia Académica (PSA) I-2027',
            'lugar_pago' => 'Caja Facultativa de la FCEE',
            'informes' => self::INFORMES,
            'publicada' => false,
        ]);
    }

    /** La página con sus listas, si todavía no existe. */
    private function pagina(): void
    {
        if (Admision::exists()) {
            return;
        }

        Admision::create([
            'presentacion' => 'La Carrera de Administración de Empresas recibe a sus nuevos estudiantes a través de las modalidades de admisión de la UAGRM. En la Facultad de Ciencias Económicas y Empresariales (FCEE) el ingreso se abre por convocatoria, hasta dos veces al año: aquí encontrarás la convocatoria vigente, los requisitos y los pasos para inscribirte.',
            'nota' => 'Presenta toda la documentación en original y dos copias simples, dentro de un folder amarillo. Los originales son solo para validar los datos: no se entrega ningún documento original.',
        ]);

        foreach (self::PASOS as $orden => [$titulo, $descripcion, $enlace]) {
            Paso::create(compact('titulo', 'descripcion', 'enlace', 'orden'));
        }

        foreach (self::REQUISITOS as $orden => $nombre) {
            Requisito::create(compact('nombre', 'orden'));
        }

        foreach (self::MODALIDADES as $orden => [$nombre, $descripcion]) {
            Modalidad::create(compact('nombre', 'descripcion', 'orden'));
        }
    }

    /** La convocatoria de la modalidad con las materias del examen, si todavía no existe. */
    private function convocatoria(string $modalidad, array $datos): void
    {
        if (Convocatoria::where('modalidad', $modalidad)->exists()) {
            return;
        }

        $convocatoria = Convocatoria::create(['modalidad' => $modalidad, ...$datos]);
        foreach (self::MATERIAS as $orden => $nombre) {
            $convocatoria->materias()->create(compact('nombre', 'orden'));
        }
    }
}
