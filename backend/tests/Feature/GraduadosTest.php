<?php

namespace Tests\Feature;

use App\Compartido\Servicios\Bitacora;
use App\Models\Permiso;
use App\Models\Rol;
use App\Models\User;
use App\Modulos\Graduados\Model as Graduado;
use App\Modulos\Graduados\Seguimiento;
use Database\Seeders\PermisoSeeder;
use Database\Seeders\RolSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class GraduadosTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolSeeder::class, PermisoSeeder::class]);
    }

    private function editor(string $rol = Rol::EDITOR_INSTITUCIONAL): User
    {
        return User::factory()->create(['rol_id' => Rol::where('slug', $rol)->value('id')]);
    }

    public function test_sin_sesion_no_puede_ver_panel(): void
    {
        $this->getJson('/api/gestion/graduados')
            ->assertUnauthorized();
    }

    public function test_visitante_puede_consultar_graduados_publicos(): void
    {
        $editor = $this->editor();
        Graduado::create([
            'nombre_completo' => 'Mario Gomez',
            'ci' => '1234567',
            'correo' => 'mario@ejemplo.com',
            'telefono' => '70000000',
            'gestion_ingreso' => 'I-2018',
            'gestion_egreso' => 'II-2023',
            'modalidad' => 'Tesis de Grado',
            'titulo_tema' => 'Sistema de información',
            'user_id' => $editor->id,
        ]);

        $this->getJson('/api/graduados')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.nombre_completo', 'Mario Gomez')
            ->assertJsonPath('data.0.modalidad', 'Tesis de Grado');
    }

    private function graduado(array $datos = []): Graduado
    {
        return Graduado::create([
            'nombre_completo' => 'Mario Gomez', 'ci' => '1234567', 'correo' => 'mario@ejemplo.com',
            'gestion_ingreso' => 'I-2018', 'gestion_egreso' => 'II-2023', 'modalidad' => 'Tesis de Grado',
            'user_id' => $this->editor()->id, ...$datos,
        ]);
    }

    public function test_exportar_exige_el_permiso_exportar_y_queda_en_la_bitacora(): void
    {
        $this->graduado();

        $this->actingAs($this->editor(Rol::EDITOR_COMUNICACION))->get('/api/gestion/graduados/exportar')->assertForbidden();
        $this->actingAs($this->editor())->get('/api/gestion/graduados/exportar')->assertOk();

        $this->assertTrue(\DB::table('bitacora')->where('accion', 'exportar')->where('recurso', 'Graduados')->exists());
    }

    public function test_exportar_lleva_solo_lo_buscado(): void
    {
        $this->graduado();
        $this->graduado(['nombre_completo' => 'Lucía Pérez', 'ci' => '7654321', 'modalidad' => 'Examen de Grado']);

        $csv = $this->actingAs($this->editor())->get('/api/gestion/graduados/exportar?buscar=lucia')->streamedContent();

        $this->assertStringContainsString('Lucía Pérez', $csv);
        $this->assertStringNotContainsString('Mario Gomez', $csv);
    }

    public function test_exportar_busca_en_los_mismos_datos_que_la_pantalla(): void
    {
        // La pantalla busca en nombre, CI, modalidad y tema; el correo y las gestiones no cuentan
        $this->graduado(['correo' => 'lucia@ejemplo.com', 'gestion_egreso' => 'II-2019']);
        $this->graduado(['nombre_completo' => 'Lucía Pérez', 'ci' => '7654321', 'titulo_tema' => 'Plan de negocios 2019']);

        $porCorreo = $this->actingAs($this->editor())->get('/api/gestion/graduados/exportar?buscar=lucia@')->streamedContent();
        $this->assertStringNotContainsString('Mario Gomez', $porCorreo);

        $porAnio = $this->actingAs($this->editor())->get('/api/gestion/graduados/exportar?buscar=2019')->streamedContent();
        $this->assertStringContainsString('Lucía Pérez', $porAnio);
        $this->assertStringNotContainsString('Mario Gomez', $porAnio);

        $this->actingAs($this->editor())->getJson('/api/gestion/graduados?buscar=2019')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.nombre_completo', 'Lucía Pérez');
    }

    public function test_el_panel_filtra_sin_distinguir_tildes(): void
    {
        $this->graduado();
        $this->graduado(['nombre_completo' => 'Lucía Pérez', 'ci' => '7654321']);

        $this->actingAs($this->editor())->getJson('/api/gestion/graduados?buscar=PEREZ')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.nombre_completo', 'Lucía Pérez');
    }

    public function test_crear_editar_y_eliminar_quedan_en_la_bitacora(): void
    {
        $editor = $this->editor();
        $datos = ['nombre_completo' => 'Ana Paz', 'ci' => '999', 'gestion_ingreso' => 'I-2018', 'gestion_egreso' => 'II-2023', 'modalidad' => 'Tesis de Grado'];

        $id = $this->actingAs($editor)->postJson('/api/gestion/graduados', $datos)->assertCreated()->json('data.id');
        $this->actingAs($editor)->putJson("/api/gestion/graduados/{$id}", [...$datos, 'modalidad' => 'Examen de Grado'])->assertOk();
        $this->actingAs($editor)->deleteJson("/api/gestion/graduados/{$id}")->assertOk();

        $acciones = \DB::table('bitacora')->where('recurso', "Graduado #{$id}")->pluck('accion')->all();
        $this->assertSame(['crear', 'editar', 'eliminar'], $acciones);
        $cambios = json_decode(\DB::table('bitacora')->where('recurso', "Graduado #{$id}")->where('accion', 'editar')->value('cambios'), true);
        $this->assertSame(['antes' => 'Tesis de Grado', 'despues' => 'Examen de Grado'], $cambios['modalidad']);
    }

    public function test_el_graduado_registra_y_actualiza_sus_propios_datos(): void
    {
        $cuenta = $this->editor(Rol::USUARIO);
        $datos = ['nombre_completo' => 'Rosa Vaca', 'ci' => '4455667', 'gestion_ingreso' => 'I-2017', 'gestion_egreso' => 'II-2022', 'modalidad' => 'Proyecto de Grado'];

        $this->actingAs($cuenta)->getJson('/api/mi-cuenta/graduado')->assertOk()->assertJsonPath('data', null);

        $this->actingAs($cuenta)->putJson('/api/mi-cuenta/graduado', $datos)->assertCreated();
        $this->actingAs($cuenta)->putJson('/api/mi-cuenta/graduado', [...$datos, 'telefono' => '70011223'])->assertOk();

        $this->assertSame(1, Graduado::count(), 'Actualizar no debe crear un segundo registro');
        $graduado = Graduado::first();
        $this->assertSame($cuenta->id, $graduado->cuenta_id);
        $this->assertSame('70011223', $graduado->telefono);
        $this->actingAs($cuenta)->getJson('/api/mi-cuenta/graduado')->assertJsonPath('data.ci', '4455667');
    }

    public function test_el_graduado_no_puede_usar_el_ci_de_otro(): void
    {
        $this->graduado(['ci' => '1234567']);
        $cuenta = $this->editor(Rol::USUARIO);

        $this->actingAs($cuenta)->putJson('/api/mi-cuenta/graduado', [
            'nombre_completo' => 'Otra Persona', 'ci' => '1234567', 'gestion_ingreso' => 'I-2017', 'gestion_egreso' => 'II-2022', 'modalidad' => 'Tesis de Grado',
        ])->assertUnprocessable()->assertJsonValidationErrors('ci');
    }

    public function test_mis_datos_de_graduado_es_solo_para_el_rol_usuario(): void
    {
        $this->getJson('/api/mi-cuenta/graduado')->assertUnauthorized();
        $this->actingAs($this->editor())->getJson('/api/mi-cuenta/graduado')->assertForbidden();
    }

    public function test_el_directorio_publico_no_expone_datos_personales(): void
    {
        $editor = $this->editor();
        Graduado::create([
            'nombre_completo' => 'Mario Gomez',
            'ci' => '1234567',
            'correo' => 'mario@ejemplo.com',
            'telefono' => '70000000',
            'gestion_ingreso' => 'I-2018',
            'gestion_egreso' => 'II-2023',
            'modalidad' => 'Tesis de Grado',
            'user_id' => $editor->id,
        ]);

        $respuesta = $this->getJson('/api/graduados')->assertOk();

        foreach (['ci', 'correo', 'telefono', 'user_id', 'autor'] as $campo) {
            $respuesta->assertJsonMissingPath("data.0.{$campo}");
        }
        $this->assertStringNotContainsString('1234567', $respuesta->getContent());
        $this->assertStringNotContainsString('mario@ejemplo.com', $respuesta->getContent());
        $this->assertStringNotContainsString($editor->email, $respuesta->getContent());
    }

    public function test_exportar_csv_sin_sesion_da_error(): void
    {
        $this->getJson('/api/gestion/graduados/exportar')
            ->assertUnauthorized();
    }

    public function test_editor_puede_exportar_csv(): void
    {
        $editor = $this->editor();
        Graduado::create([
            'nombre_completo' => 'Mario Gomez',
            'ci' => '1234567',
            'correo' => 'mario@ejemplo.com',
            'telefono' => '70000000',
            'gestion_ingreso' => 'I-2018',
            'gestion_egreso' => 'II-2023',
            'modalidad' => 'Tesis de Grado',
            'titulo_tema' => 'Sistema de información',
            'user_id' => $editor->id,
        ]);

        $response = $this->actingAs($editor)
            ->get('/api/gestion/graduados/exportar');

        $response->assertOk();
        $this->assertStringContainsString('text/csv', $response->headers->get('Content-Type'));
        $content = $response->streamedContent();
        $this->assertStringContainsString("\xEF\xBB\xBF", $content);
        $this->assertStringContainsString('Nombre,CI,Correo', $content);
        $this->assertStringContainsString('"Gestión Ingreso"', $content);
        $this->assertStringContainsString('Mario Gomez', $content);
    }

    public function test_editor_crea_un_graduado(): void
    {
        $editor = $this->editor();

        $datos = [
            'nombre_completo' => 'Carlos Alberto Mendoza Rojas',
            'ci' => '8945123',
            'correo' => 'carlos.mendoza@ejemplo.com',
            'telefono' => '71234567',
            'gestion_ingreso' => 'I-2019',
            'gestion_egreso' => 'II-2024',
            'modalidad' => 'Tesis de Grado',
            'titulo_tema' => 'Optimización de procesos administrativos con IA',
        ];

        $this->actingAs($editor)
            ->postJson('/api/gestion/graduados', $datos)
            ->assertStatus(201)
            ->assertJsonPath('data.ci', '8945123')
            ->assertJsonPath('data.nombre_completo', 'Carlos Alberto Mendoza Rojas');

        $this->assertDatabaseHas('graduados', [
            'ci' => '8945123',
            'nombre_completo' => 'Carlos Alberto Mendoza Rojas',
            'user_id' => $editor->id,
        ]);
    }

    public function test_editor_edita_un_graduado(): void
    {
        $editor = $this->editor();

        $graduado = Graduado::create([
            'nombre_completo' => 'Ana Maria Lopez Flores',
            'ci' => '4567890',
            'correo' => 'ana.lopez@ejemplo.com',
            'telefono' => '78901234',
            'gestion_ingreso' => 'I-2018',
            'gestion_egreso' => 'I-2023',
            'modalidad' => 'Proyecto de Grado',
            'titulo_tema' => 'Plan de marketing digital para pymes',
            'user_id' => $editor->id,
        ]);

        $cambios = [
            'nombre_completo' => 'Ana Maria Lopez Flores de Perez',
            'ci' => '4567890',
            'correo' => 'ana.perez@ejemplo.com',
            'telefono' => '79999999',
            'gestion_ingreso' => 'I-2018',
            'gestion_egreso' => 'I-2023',
            'modalidad' => 'Examen de Grado',
            'titulo_tema' => 'Plan de marketing digital y finanzas',
        ];

        $this->actingAs($editor)
            ->putJson("/api/gestion/graduados/{$graduado->id}", $cambios)
            ->assertOk()
            ->assertJsonPath('data.nombre_completo', 'Ana Maria Lopez Flores de Perez')
            ->assertJsonPath('data.modalidad', 'Examen de Grado');

        $this->assertDatabaseHas('graduados', [
            'id' => $graduado->id,
            'nombre_completo' => 'Ana Maria Lopez Flores de Perez',
            'modalidad' => 'Examen de Grado',
        ]);
    }

    /** Los datos académicos de un alta válida, para variar uno por prueba. */
    private function alta(array $cambios = []): array
    {
        return [
            'nombre_completo' => 'Ana Paz Rojas', 'ci' => '8945123', 'correo' => 'ana@ejemplo.com', 'gestion_ingreso' => 'I-2019',
            'gestion_egreso' => 'II-2024', 'modalidad' => 'Tesis de Grado', 'titulo_tema' => 'Plan de negocios', ...$cambios,
        ];
    }

    public function test_eliminar_un_graduado_con_cuenta_elimina_su_cuenta(): void
    {
        $cuenta = User::factory()->create(['email' => 'rosa@ejemplo.com', 'password' => 'Clave2026x', 'rol_id' => Rol::where('slug', Rol::USUARIO)->value('id')]);
        $graduado = $this->graduado(['cuenta_id' => $cuenta->id]);

        // Ya ingresó alguna vez: su historial en la bitácora se conserva sin la cuenta
        app(Bitacora::class)->ingreso($cuenta);

        $this->actingAs($this->editor())->deleteJson("/api/gestion/graduados/{$graduado->id}")->assertOk();

        $this->assertModelMissing($graduado);
        $this->assertModelMissing($cuenta);
        $this->assertSame('Mario Gomez y su cuenta (rosa@ejemplo.com)', DB::table('bitacora')->where('accion', 'eliminar')->where('recurso', "Graduado #{$graduado->id}")->value('detalle'));
        $this->assertTrue(DB::table('bitacora')->where('tipo', 'ingreso_ok')->where('usuario', 'rosa@ejemplo.com')->whereNull('user_id')->exists());

        // Ya no puede ingresar ni volver a cargar sus datos
        auth()->forgetGuards();
        $this->withHeader('Referer', 'http://'.config('sanctum.stateful')[0]);
        $this->postJson('/api/login', ['email' => 'rosa@ejemplo.com', 'password' => 'Clave2026x'])->assertUnprocessable();
    }

    public function test_eliminar_no_borra_una_cuenta_del_personal(): void
    {
        $director = $this->editor(Rol::DIRECTOR);
        $graduado = $this->graduado(['cuenta_id' => $director->id]);

        // El panel sabe que esa cuenta no es la del graduado: no promete borrarla ni ofrece cambiarle la contraseña
        $this->actingAs($this->editor())->getJson('/api/gestion/graduados')
            ->assertJsonPath('data.0.cuenta.de_graduado', false)->assertJsonPath('data.0.cuenta.correo', $director->email);
        $csv = $this->actingAs($this->editor())->get('/api/gestion/graduados/exportar')->streamedContent();
        $this->assertStringContainsString('Cuenta del personal', $csv);

        $this->actingAs($this->editor())->deleteJson("/api/gestion/graduados/{$graduado->id}")->assertOk();

        $this->assertModelMissing($graduado);
        $this->assertModelExists($director);
        $this->assertSame('Mario Gomez', DB::table('bitacora')->where('accion', 'eliminar')->value('detalle'));
    }

    public function test_la_exportacion_neutraliza_formulas(): void
    {
        // Un nombre que llega por la solicitud pública, sin sesión
        $this->postJson('/api/graduados/solicitudes', [
            ...$this->alta(['nombre_completo' => '=HYPERLINK("http://x.test","clic")', 'ci' => '7654321', 'correo' => 'lucia@ejemplo.com']),
            'password' => 'Clave2026x', 'password_confirmation' => 'Clave2026x',
        ])->assertCreated();

        // Y un dato del seguimiento que escribe el propio graduado en Mis datos
        $cuenta = $this->editor(Rol::USUARIO);
        $this->actingAs($cuenta)->putJson('/api/mi-cuenta/graduado', [
            ...$this->alta(['ci' => '4455667', 'correo' => null]),
            'consentimiento_seguimiento' => true, 'situacion_laboral' => 'dependiente', 'empresa' => '@SUM(1)',
            'sector' => 'privado', 'area_desempeno' => array_key_first(Seguimiento::AREAS),
        ])->assertCreated();

        $csv = $this->actingAs($this->editor())->get('/api/gestion/graduados/exportar')->streamedContent();

        $this->assertStringContainsString("'=HYPERLINK", $csv);
        $this->assertStringContainsString("'@SUM(1)", $csv);
        $this->assertStringNotContainsString(',=HYPERLINK', $csv);
        $this->assertStringNotContainsString('"=HYPERLINK', $csv);
    }

    public function test_la_exportacion_indica_el_estado_de_la_cuenta(): void
    {
        $this->graduado(); // sin cuenta
        $this->postJson('/api/graduados/solicitudes', [
            ...$this->alta(['nombre_completo' => 'Lucía Pérez', 'ci' => '7654321', 'correo' => 'lucia@ejemplo.com']),
            'password' => 'Clave2026x', 'password_confirmation' => 'Clave2026x',
        ])->assertCreated();
        $activa = User::factory()->create(['email' => 'rosa@ejemplo.com', 'rol_id' => Rol::where('slug', Rol::USUARIO)->value('id')]);
        $this->graduado(['nombre_completo' => 'Rosa Vaca', 'ci' => '4455667', 'cuenta_id' => $activa->id]);

        $csv = $this->actingAs($this->editor())->get('/api/gestion/graduados/exportar')->streamedContent();
        $filas = array_map('str_getcsv', array_filter(explode("\n", str_replace("\xEF\xBB\xBF", '', $csv))));
        $encabezado = array_shift($filas);
        $porNombre = collect($filas)->keyBy(0)->map(fn ($fila) => array_combine($encabezado, $fila));

        $this->assertContains('Título o tema de graduación', $encabezado);
        $this->assertSame('Sin cuenta', $porNombre['Mario Gomez']['Cuenta']);
        $this->assertSame('', $porNombre['Mario Gomez']['Correo para ingresar']);
        $this->assertSame('Por aprobar', $porNombre['Lucía Pérez']['Cuenta']);
        $this->assertSame('lucia@ejemplo.com', $porNombre['Lucía Pérez']['Correo para ingresar']);
        $this->assertSame('Activa', $porNombre['Rosa Vaca']['Cuenta']);
        $this->assertSame('rosa@ejemplo.com', $porNombre['Rosa Vaca']['Correo para ingresar']);
    }

    public function test_el_panel_respeta_los_limites_del_formulario(): void
    {
        $editor = $this->editor();

        $casos = [
            'gestion_ingreso' => str_repeat('I', 51),
            'titulo_tema' => str_repeat('a', 501),
            'correo' => str_repeat('a', 250).'@ejemplo.com',
            'modalidad' => 'Cualquier cosa',
            'nombre_completo' => 'Al',
        ];
        foreach ($casos as $campo => $valor) {
            $this->actingAs($editor)->postJson('/api/gestion/graduados', $this->alta([$campo => $valor]))
                ->assertUnprocessable()->assertJsonValidationErrors($campo);
        }
        $this->actingAs($editor)->postJson('/api/gestion/graduados', $this->alta(['modalidad' => 'Cualquier cosa']))
            ->assertJsonPath('errors.modalidad.0', 'Elija una modalidad de la lista.');
        $this->assertSame(0, Graduado::count());

        // Mis datos del graduado sigue las mismas reglas
        $this->actingAs($this->editor(Rol::USUARIO))->putJson('/api/mi-cuenta/graduado', $this->alta(['modalidad' => 'Cualquier cosa']))
            ->assertUnprocessable()->assertJsonValidationErrors('modalidad');

        // Los nombres de campo se leen en castellano
        $this->actingAs($editor)->postJson('/api/gestion/graduados', $this->alta(['telefono' => str_repeat('7', 21)]))
            ->assertJsonPath('errors.telefono.0', 'El teléfono no debe superar los 20 caracteres.');
    }

    public function test_la_gestion_se_normaliza_y_debe_tener_el_formato(): void
    {
        $editor = $this->editor();

        $this->actingAs($editor)->postJson('/api/gestion/graduados', $this->alta(['gestion_ingreso' => '1-2018', 'gestion_egreso' => ' ii - 2023 ']))
            ->assertCreated()->assertJsonPath('data.gestion_ingreso', 'I-2018')->assertJsonPath('data.gestion_egreso', 'II-2023');

        foreach (['2018', 'Primer semestre 2018', 'III-2018', 'I-1890', 'I/2018'] as $gestion) {
            $this->actingAs($editor)->postJson('/api/gestion/graduados', $this->alta(['ci' => '1111111', 'gestion_ingreso' => $gestion]))
                ->assertUnprocessable()->assertJsonValidationErrors('gestion_ingreso');
        }

        // El egreso no puede ser anterior al ingreso; el mismo semestre sí
        $this->actingAs($editor)->postJson('/api/gestion/graduados', $this->alta(['ci' => '1111111', 'gestion_ingreso' => 'II-2020', 'gestion_egreso' => 'I-2020']))
            ->assertUnprocessable()->assertJsonPath('errors.gestion_egreso.0', 'La gestión de egreso no puede ser anterior a la de ingreso.');
        $this->actingAs($editor)->postJson('/api/gestion/graduados', $this->alta(['ci' => '1111111', 'gestion_ingreso' => 'II-2020', 'gestion_egreso' => 'II-2020']))
            ->assertCreated();

        // Igual en Mis datos
        $this->actingAs($this->editor(Rol::USUARIO))->putJson('/api/mi-cuenta/graduado', $this->alta(['ci' => '2222222', 'gestion_ingreso' => 'I-2024', 'gestion_egreso' => 'II-2019']))
            ->assertUnprocessable()->assertJsonValidationErrors('gestion_egreso');
    }

    public function test_el_correo_se_guarda_en_minusculas(): void
    {
        $id = $this->actingAs($this->editor())->postJson('/api/gestion/graduados', $this->alta(['correo' => '  Ana.Paz@Ejemplo.COM ', 'nombre_completo' => '  Ana   Paz  Rojas ']))
            ->assertCreated()->json('data.id');
        $this->assertSame('ana.paz@ejemplo.com', Graduado::find($id)->correo);
        $this->assertSame('Ana Paz Rojas', Graduado::find($id)->nombre_completo);

        $cuenta = $this->editor(Rol::USUARIO);
        $this->actingAs($cuenta)->putJson('/api/mi-cuenta/graduado', $this->alta(['ci' => '4455667', 'correo' => 'Rosa.Vaca@GMAIL.com']))->assertCreated();
        $this->assertSame('rosa.vaca@gmail.com', Graduado::where('cuenta_id', $cuenta->id)->value('correo'));
    }

    public function test_el_panel_rechaza_un_ci_repetido_al_crear_y_al_editar(): void
    {
        $editor = $this->editor();
        $this->graduado(['ci' => '1234567']);
        $otro = $this->graduado(['nombre_completo' => 'Lucía Pérez', 'ci' => '7654321']);

        $this->actingAs($editor)->postJson('/api/gestion/graduados', $this->alta(['ci' => '1234567']))
            ->assertUnprocessable()->assertJsonPath('errors.ci.0', 'Ya existe un graduado registrado con ese CI.');
        $this->actingAs($editor)->putJson("/api/gestion/graduados/{$otro->id}", $this->alta(['ci' => '1234567']))
            ->assertUnprocessable()->assertJsonValidationErrors('ci');
        // Su propio CI sí
        $this->actingAs($editor)->putJson("/api/gestion/graduados/{$otro->id}", $this->alta(['ci' => '7654321']))->assertOk();

        // Si es el de una solicitud por aprobar, se dice dónde está
        $this->postJson('/api/graduados/solicitudes', [
            ...$this->alta(['ci' => '9999999', 'correo' => 'lucia@ejemplo.com']), 'password' => 'Clave2026x', 'password_confirmation' => 'Clave2026x',
        ])->assertCreated();
        $this->actingAs($editor)->postJson('/api/gestion/graduados', $this->alta(['ci' => '9999999']))
            ->assertUnprocessable()->assertJsonPath('errors.ci.0', fn ($m) => str_contains($m, 'solicitud de cuenta pendiente'));
    }

    public function test_un_id_no_numerico_da_404(): void
    {
        $editor = $this->editor();

        $this->actingAs($editor)->deleteJson('/api/gestion/graduados/abc')->assertNotFound();
        $this->actingAs($editor)->putJson('/api/gestion/graduados/abc', $this->alta())->assertNotFound();
        $this->actingAs($editor)->patchJson('/api/gestion/graduados/abc/cuenta')->assertNotFound();
        $this->actingAs($editor)->deleteJson('/api/gestion/graduados/999999')->assertNotFound();
    }

    public function test_mis_datos_no_expone_al_autor(): void
    {
        $editor = $this->editor();
        $cuenta = $this->editor(Rol::USUARIO);
        $this->graduado(['cuenta_id' => $cuenta->id, 'user_id' => $editor->id]);

        $respuesta = $this->actingAs($cuenta)->getJson('/api/mi-cuenta/graduado')->assertOk()->assertJsonPath('data.ci', '1234567');
        $respuesta->assertJsonMissingPath('data.autor')->assertJsonMissingPath('data.user_id');
        $this->assertStringNotContainsString($editor->email, $respuesta->getContent());

        $guardado = $this->actingAs($cuenta)->putJson('/api/mi-cuenta/graduado', $this->alta(['ci' => '1234567']))->assertOk();
        $this->assertStringNotContainsString($editor->email, $guardado->getContent());

        // El personal sí ve quién lo registró
        $this->actingAs($editor)->getJson('/api/gestion/graduados')->assertJsonPath('data.0.autor.email', $editor->email);
    }

    /** @return array<string, array{string, string, string, bool}> [permiso, método, ruta, lleva datos] */
    public static function rutasDelPanel(): array
    {
        return [
            'ver' => ['graduados.ver', 'GET', '/api/gestion/graduados', false],
            'indicadores' => ['graduados.ver', 'GET', '/api/gestion/graduados/seguimiento', false],
            'crear' => ['graduados.crear', 'POST', '/api/gestion/graduados', true],
            'editar' => ['graduados.editar', 'PUT', '/api/gestion/graduados/{id}', true],
            'eliminar' => ['graduados.eliminar', 'DELETE', '/api/gestion/graduados/{id}', false],
            'aprobar' => ['graduados.editar', 'PATCH', '/api/gestion/graduados/{id}/cuenta', false],
            'rechazar' => ['graduados.eliminar', 'DELETE', '/api/gestion/graduados/{id}/solicitud', false],
            'subir foto' => ['graduados.editar', 'POST', '/api/gestion/graduados/{id}/foto', false],
            'quitar foto' => ['graduados.editar', 'DELETE', '/api/gestion/graduados/{id}/foto', false],
            'clave' => ['graduados.editar', 'PUT', '/api/gestion/graduados/{id}/clave', false],
            'exportar' => ['graduados.exportar', 'GET', '/api/gestion/graduados/exportar', false],
        ];
    }

    #[DataProvider('rutasDelPanel')]
    public function test_cada_ruta_del_panel_exige_su_permiso(string $permiso, string $metodo, string $ruta, bool $conDatos): void
    {
        // Un rol con todos los permisos de graduados menos el que se prueba
        $rol = Rol::create(['slug' => 'casi_todo', 'nombre' => 'Casi todo', 'descripcion' => 'Prueba']);
        $rol->permisos()->sync(Permiso::where('recurso', 'graduados')->where('slug', '!=', $permiso)->pluck('id'));
        $cuenta = User::factory()->create(['rol_id' => $rol->id]);
        $graduado = $this->graduado();

        $this->actingAs($cuenta)
            ->json($metodo, str_replace('{id}', (string) $graduado->id, $ruta), $conDatos ? $this->alta() : [])
            ->assertForbidden();
    }
}
