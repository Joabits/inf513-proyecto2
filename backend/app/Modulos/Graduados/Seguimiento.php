<?php

namespace App\Modulos\Graduados;

/**
 * Seguimiento a titulados (Programa ALUMNI CAE): opciones que puede elegir el graduado y reglas para guardar sus
 * respuestas. El frontend tiene las mismas opciones en graduados/seguimiento.ts.
 */
final class Seguimiento
{
    public const SITUACIONES = [
        'dependiente' => 'Trabaja en una empresa o institución',
        'independiente' => 'Trabaja por cuenta propia o tiene su emprendimiento',
        'busca_empleo' => 'Busca empleo',
        'estudia' => 'Se dedica a estudiar',
        'otra' => 'Otra situación',
    ];

    /** Situaciones en las que el graduado está trabajando: piden el área y, en relación de dependencia, la empresa. */
    public const TRABAJA = ['dependiente', 'independiente'];

    public const SECTORES = [
        'publico' => 'Público',
        'privado' => 'Privado',
        'ong' => 'ONG u organismo internacional',
    ];

    public const AREAS = [
        'gerencia' => 'Gerencia y administración general',
        'finanzas' => 'Finanzas y contabilidad',
        'marketing' => 'Marketing y ventas',
        'talento_humano' => 'Talento humano',
        'operaciones' => 'Producción, operaciones y logística',
        'comercio_exterior' => 'Comercio exterior',
        'consultoria' => 'Consultoría y proyectos',
        'docencia' => 'Docencia e investigación',
        'otra' => 'Otra área',
    ];

    public const TEMAS = [
        'finanzas' => 'Finanzas y tributación',
        'marketing_digital' => 'Marketing digital',
        'talento_humano' => 'Gestión del talento humano',
        'proyectos' => 'Gestión de proyectos',
        'emprendimiento' => 'Emprendimiento e innovación',
        'comercio_exterior' => 'Comercio exterior',
        'datos' => 'Análisis de datos y herramientas digitales',
        'liderazgo' => 'Liderazgo y habilidades blandas',
        'calidad' => 'Gestión de la calidad (normas ISO)',
        'posgrado' => 'Maestría o doctorado',
    ];

    /** Cada cuánto se le pide al graduado que confirme sus datos. */
    public const MESES_VIGENCIA = 12;

    /** Respuestas que se borran cuando el graduado no participa. */
    private const RESPUESTAS = ['situacion_laboral', 'empresa', 'cargo', 'sector', 'area_desempeno', 'ciudad', 'formacion_continua', 'temas_actualizacion'];

    /**
     * Deja las respuestas como se guardan. Si el graduado no participa se borran todas; si participa, se quitan las
     * que no corresponden a su situación (la empresa de quien busca empleo, el sector de quien emprende). En los
     * dos casos queda la fecha en que respondió: así no se le vuelve a preguntar hasta dentro de un año.
     * Sin la casilla de participación (el personal edita los datos académicos) no se toca nada del seguimiento.
     */
    public static function preparar(array $datos): array
    {
        if (! array_key_exists('consentimiento_seguimiento', $datos)) {
            return $datos;
        }

        $datos['seguimiento_actualizado_en'] = now();

        if (! $datos['consentimiento_seguimiento']) {
            return [...$datos, ...array_fill_keys(self::RESPUESTAS, null), 'interes_asociacion' => false];
        }

        $situacion = $datos['situacion_laboral'] ?? null;
        if (! in_array($situacion, self::TRABAJA, true)) {
            $datos['empresa'] = $datos['cargo'] = $datos['area_desempeno'] = null;
        }
        if ($situacion !== 'dependiente') {
            $datos['sector'] = null;
        }

        $temas = array_values(array_unique($datos['temas_actualizacion'] ?? []));
        $datos['temas_actualizacion'] = $temas === [] ? null : $temas;

        return $datos;
    }

    /** El nombre que se muestra de una opción guardada, o vacío si no hay. */
    public static function nombre(array $opciones, ?string $clave): string
    {
        return $clave === null ? '' : ($opciones[$clave] ?? $clave);
    }
}
