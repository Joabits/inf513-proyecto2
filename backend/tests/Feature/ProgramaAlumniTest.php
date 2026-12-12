<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use App\Modulos\Graduados\Model as Graduado;
use App\Modulos\Graduados\ServicioAlumni;
use Database\Seeders\AlumniSeeder;
use Database\Seeders\PermisoSeeder;
use Database\Seeders\RolSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Programa ALUMNI CAE: la página del programa y el seguimiento a titulados. */
class ProgramaAlumniTest extends TestCase
{
    use RefreshDatabase;

    private const ACADEMICOS = [
        'nombre_completo' => 'Lucía Rojas Vaca', 'ci' => '7788990', 'correo' => 'lucia@ejemplo.com', 'telefono' => '',
        'gestion_ingreso' => 'I-2016', 'gestion_egreso' => 'II-2021', 'modalidad' => 'Tesis de Grado', 'titulo_tema' => '',
    ];

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolSeeder::class, PermisoSeeder::class, AlumniSeeder::class]);
    }

    private function cuenta(string $rol): User
    {
        return User::factory()->create(['rol_id' => Rol::where('slug', $rol)->value('id')]);
    }

    private function guardarMisDatos(User $cuenta, array $seguimiento)
    {
        return $this->actingAs($cuenta)->putJson('/api/mi-cuenta/graduado', [...self::ACADEMICOS, ...$seguimiento]);
    }

    // ---------- Página del programa ----------

    public function test_el_visitante_ve_el_programa_con_los_textos_de_la_carrera(): void
    {
        $this->getJson('/api/alumni/programa')
            ->assertOk()
            ->assertJsonPath('contenido.presentacion', fn ($t) => str_contains($t, 'Programa ALUMNI CAE'))
            ->assertJsonCount(4, 'servicios')
            ->assertJsonPath('servicios.0.titulo', 'Cursos de actualización')
            ->assertJsonPath('servicios.0.enlace', '/eventos');
    }

    public function test_editar_el_programa_exige_el_permiso_de_graduados_y_queda_en_la_bitacora(): void
    {
        $textos = [
            'presentacion' => 'El Programa ALUMNI CAE acompaña a los graduados de la Carrera.',
            'linea_seguimiento' => 'Encuesta anual sobre inserción laboral y necesidades de actualización.',
            'linea_asociacion' => 'Red de graduados que comparte oportunidades y actividades.',
        ];

        $this->putJson('/api/gestion/alumni/programa', $textos)->assertUnauthorized();
        $this->actingAs($this->cuenta(Rol::EDITOR_COMUNICACION))->putJson('/api/gestion/alumni/programa', $textos)->assertForbidden();

        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $this->actingAs($editor)->putJson('/api/gestion/alumni/programa', $textos)
            ->assertOk()
            ->assertJsonPath('contenido.linea_asociacion', $textos['linea_asociacion']);

        $this->assertDatabaseHas('alumni_programa', ['user_id' => $editor->id]);
        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'accion' => 'editar', 'recurso' => 'Programa ALUMNI: presentación']);
    }

    public function test_los_servicios_se_guardan_en_orden_y_el_enlace_es_del_portal_o_https(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $servicios = [
            ['titulo' => 'Ofertas laborales', 'descripcion' => 'Empleos para graduados.', 'enlace' => 'https://empleos.ejemplo.com/cae'],
            ['titulo' => 'Seminarios', 'descripcion' => 'Seminarios de actualización.', 'enlace' => '/eventos'],
            ['titulo' => 'Asociación', 'descripcion' => 'Reuniones de la Asociación de Graduados.', 'enlace' => ''],
        ];

        $this->actingAs($editor)->putJson('/api/gestion/alumni/servicios', ['servicios' => $servicios])
            ->assertOk()
            ->assertJsonCount(3, 'servicios')
            ->assertJsonPath('servicios.0.titulo', 'Ofertas laborales')
            ->assertJsonPath('servicios.2.enlace', null);

        foreach (['javascript:alert(1)', '//otro-sitio.com', 'www.ejemplo.com'] as $enlace) {
            $this->actingAs($editor)->putJson('/api/gestion/alumni/servicios', ['servicios' => [
                ['titulo' => 'Malo', 'descripcion' => 'Enlace no permitido.', 'enlace' => $enlace],
            ]])->assertJsonValidationErrors('servicios.0.enlace');
        }

        $this->assertSame(3, ServicioAlumni::count());
    }

    // ---------- Seguimiento a titulados ----------

    public function test_el_graduado_que_trabaja_guarda_su_situacion_laboral(): void
    {
        $cuenta = $this->cuenta(Rol::USUARIO);

        $this->guardarMisDatos($cuenta, [
            'consentimiento_seguimiento' => true,
            'situacion_laboral' => 'dependiente',
            'empresa' => '  Banco Ganadero ',
            'cargo' => 'Analista de créditos',
            'sector' => 'privado',
            'area_desempeno' => 'finanzas',
            'ciudad' => 'Santa Cruz de la Sierra',
            'temas_actualizacion' => ['finanzas', 'datos'],
            'interes_asociacion' => true,
        ])->assertCreated()
            ->assertJsonPath('data.seguimiento.participa', true)
            ->assertJsonPath('data.seguimiento.empresa', 'Banco Ganadero')
            ->assertJsonPath('data.seguimiento.temas_actualizacion', ['finanzas', 'datos'])
            ->assertJsonPath('data.seguimiento.pendiente', false);

        $this->assertNotNull(Graduado::where('cuenta_id', $cuenta->id)->value('seguimiento_actualizado_en'));
    }

    public function test_en_relacion_de_dependencia_pide_empresa_sector_y_area(): void
    {
        $this->guardarMisDatos($this->cuenta(Rol::USUARIO), [
            'consentimiento_seguimiento' => true,
            'situacion_laboral' => 'dependiente',
        ])->assertJsonValidationErrors(['empresa', 'sector', 'area_desempeno']);

        $this->guardarMisDatos($this->cuenta(Rol::USUARIO), [
            'consentimiento_seguimiento' => true,
        ])->assertJsonValidationErrors(['situacion_laboral']);
    }

    public function test_se_borran_las_respuestas_que_no_corresponden_a_su_situacion(): void
    {
        $cuenta = $this->cuenta(Rol::USUARIO);
        $this->guardarMisDatos($cuenta, [
            'consentimiento_seguimiento' => true, 'situacion_laboral' => 'dependiente', 'empresa' => 'YPFB',
            'cargo' => 'Jefe de compras', 'sector' => 'publico', 'area_desempeno' => 'operaciones',
        ])->assertCreated();

        // Ahora emprende: ya no hay sector
        $this->guardarMisDatos($cuenta, [
            'consentimiento_seguimiento' => true, 'situacion_laboral' => 'independiente', 'empresa' => 'Café del Centro',
            'sector' => 'publico', 'area_desempeno' => 'gerencia',
        ])->assertOk()->assertJsonPath('data.seguimiento.sector', null)->assertJsonPath('data.seguimiento.empresa', 'Café del Centro');

        // Busca empleo: ni empresa, ni cargo, ni área
        $this->guardarMisDatos($cuenta, [
            'consentimiento_seguimiento' => true, 'situacion_laboral' => 'busca_empleo', 'empresa' => 'Café del Centro', 'area_desempeno' => 'gerencia',
        ])->assertOk()
            ->assertJsonPath('data.seguimiento.empresa', null)
            ->assertJsonPath('data.seguimiento.cargo', null)
            ->assertJsonPath('data.seguimiento.area_desempeno', null);
    }

    public function test_si_no_participa_se_borran_sus_respuestas_pero_queda_que_respondio(): void
    {
        $cuenta = $this->cuenta(Rol::USUARIO);
        $this->guardarMisDatos($cuenta, [
            'consentimiento_seguimiento' => true, 'situacion_laboral' => 'estudia', 'ciudad' => 'Madrid', 'interes_asociacion' => true,
        ])->assertCreated();

        // Las respuestas que mande sin participar no se guardan
        $this->guardarMisDatos($cuenta, ['consentimiento_seguimiento' => false, 'situacion_laboral' => 'estudia', 'ciudad' => 'Madrid'])
            ->assertOk()
            ->assertJsonPath('data.seguimiento.participa', false)
            ->assertJsonPath('data.seguimiento.situacion_laboral', null)
            ->assertJsonPath('data.seguimiento.ciudad', null)
            ->assertJsonPath('data.seguimiento.interes_asociacion', false)
            ->assertJsonPath('data.seguimiento.pendiente', false);
    }

    public function test_sin_la_casilla_de_participacion_no_se_toca_el_seguimiento(): void
    {
        $cuenta = $this->cuenta(Rol::USUARIO);
        $this->guardarMisDatos($cuenta, ['consentimiento_seguimiento' => true, 'situacion_laboral' => 'estudia'])->assertCreated();

        $this->guardarMisDatos($cuenta, ['telefono' => '70011223'])
            ->assertOk()
            ->assertJsonPath('data.seguimiento.situacion_laboral', 'estudia');
    }

    public function test_al_ano_de_responder_se_le_pide_actualizar(): void
    {
        $cuenta = $this->cuenta(Rol::USUARIO);
        $this->guardarMisDatos($cuenta, ['consentimiento_seguimiento' => true, 'situacion_laboral' => 'estudia'])->assertCreated();

        $this->travel(13)->months();

        $this->actingAs($cuenta)->getJson('/api/mi-cuenta/graduado')->assertJsonPath('data.seguimiento.pendiente', true);
    }

    public function test_el_personal_no_cambia_el_seguimiento_y_el_directorio_no_lo_publica(): void
    {
        $cuenta = $this->cuenta(Rol::USUARIO);
        $this->guardarMisDatos($cuenta, [
            'consentimiento_seguimiento' => true, 'situacion_laboral' => 'dependiente', 'empresa' => 'Banco Ganadero',
            'sector' => 'privado', 'area_desempeno' => 'finanzas',
        ])->assertCreated();
        $graduado = Graduado::where('cuenta_id', $cuenta->id)->first();

        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $this->actingAs($editor)->putJson("/api/gestion/graduados/{$graduado->id}", [
            ...self::ACADEMICOS, 'telefono' => '70000001', 'consentimiento_seguimiento' => false, 'empresa' => 'Otra',
        ])->assertOk()->assertJsonPath('data.seguimiento.empresa', 'Banco Ganadero');

        $publico = $this->getJson('/api/graduados')->assertOk()->json('data.0');
        foreach (['seguimiento', 'empresa', 'situacion_laboral', 'ci', 'correo'] as $campo) {
            $this->assertArrayNotHasKey($campo, $publico);
        }
    }

    public function test_los_indicadores_cuentan_solo_a_quienes_participan(): void
    {
        $this->getJson('/api/gestion/graduados/seguimiento')->assertUnauthorized();

        $respuestas = [
            ['situacion_laboral' => 'dependiente', 'empresa' => 'A', 'sector' => 'privado', 'area_desempeno' => 'finanzas', 'temas_actualizacion' => ['finanzas', 'datos']],
            ['situacion_laboral' => 'dependiente', 'empresa' => 'B', 'sector' => 'publico', 'area_desempeno' => 'finanzas', 'temas_actualizacion' => ['datos'], 'interes_asociacion' => true],
            ['situacion_laboral' => 'independiente', 'area_desempeno' => 'marketing'],
            ['situacion_laboral' => 'busca_empleo', 'temas_actualizacion' => ['datos']],
        ];
        foreach ($respuestas as $i => $respuesta) {
            $this->actingAs($this->cuenta(Rol::USUARIO))->putJson('/api/mi-cuenta/graduado', [
                ...self::ACADEMICOS, 'ci' => "100{$i}", 'consentimiento_seguimiento' => true, ...$respuesta,
            ])->assertCreated();
        }
        // No participa: no cuenta en los indicadores, pero sí como graduado
        $this->actingAs($this->cuenta(Rol::USUARIO))->putJson('/api/mi-cuenta/graduado', [
            ...self::ACADEMICOS, 'ci' => '2000', 'consentimiento_seguimiento' => false,
        ])->assertCreated();

        $this->actingAs($this->cuenta(Rol::EDITOR_COMUNICACION))->getJson('/api/gestion/graduados/seguimiento')->assertForbidden();

        $datos = $this->actingAs($this->cuenta(Rol::EDITOR_INSTITUCIONAL))->getJson('/api/gestion/graduados/seguimiento')
            ->assertOk()
            ->assertJsonPath('data.graduados', 5)
            ->assertJsonPath('data.participan', 4)
            ->assertJsonPath('data.al_dia', 4)
            ->assertJsonPath('data.trabajan', 3)
            ->assertJsonPath('data.interes_asociacion', 1)
            ->assertJsonPath('data.area.0', ['nombre' => 'Finanzas y contabilidad', 'total' => 2])
            ->assertJsonPath('data.temas.0', ['nombre' => 'Análisis de datos y herramientas digitales', 'total' => 3])
            ->json('data');

        $this->assertEqualsCanonicalizing(
            [['nombre' => 'Privado', 'total' => 1], ['nombre' => 'Público', 'total' => 1]],
            $datos['sector'],
        );
        $this->assertSame(['nombre' => 'Trabaja en una empresa o institución', 'total' => 2], $datos['situacion'][0]);
    }

    public function test_la_exportacion_lleva_el_seguimiento_con_el_nombre_de_cada_opcion(): void
    {
        $this->guardarMisDatos($this->cuenta(Rol::USUARIO), [
            'consentimiento_seguimiento' => true, 'situacion_laboral' => 'dependiente', 'empresa' => 'Banco Ganadero',
            'sector' => 'privado', 'area_desempeno' => 'finanzas', 'temas_actualizacion' => ['finanzas', 'posgrado'],
        ])->assertCreated();

        $csv = $this->actingAs($this->cuenta(Rol::EDITOR_INSTITUCIONAL))->get('/api/gestion/graduados/exportar')
            ->assertOk()->streamedContent();

        $this->assertStringContainsString('"Situación laboral"', $csv);
        $this->assertStringContainsString('"Trabaja en una empresa o institución","Banco Ganadero"', $csv);
        $this->assertStringContainsString('"Finanzas y tributación; Maestría o doctorado"', $csv);

        $filas = array_map('str_getcsv', array_filter(explode("\n", substr($csv, 3))));
        $this->assertCount(count($filas[0]), $filas[1], 'Cada fila tiene tantas columnas como la cabecera');
    }
}
