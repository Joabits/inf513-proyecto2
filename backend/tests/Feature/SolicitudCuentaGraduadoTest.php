<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use App\Modulos\Graduados\Model as Graduado;
use Database\Seeders\PermisoSeeder;
use Database\Seeders\RolSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** CU-10: el graduado solicita su cuenta desde el portal; la Carrera la aprueba o la rechaza en el panel (CU-18). */
class SolicitudCuentaGraduadoTest extends TestCase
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

    private function solicitud(array $cambios = []): array
    {
        return [
            'nombre_completo' => 'Lucía Pérez Rojas', 'ci' => '7654321', 'correo' => 'Lucia.Perez@Ejemplo.com', 'telefono' => '70012345',
            'gestion_ingreso' => 'I-2017', 'gestion_egreso' => 'II-2022', 'modalidad' => 'Tesis de Grado', 'titulo_tema' => 'Plan de negocios',
            'password' => 'clave2026', 'password_confirmation' => 'clave2026', ...$cambios,
        ];
    }

    public function test_el_graduado_solicita_su_cuenta_y_queda_inactiva(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud())->assertCreated();

        $cuenta = User::where('email', 'lucia.perez@ejemplo.com')->firstOrFail();
        $this->assertFalse((bool) $cuenta->activo);
        $this->assertSame(Rol::USUARIO, $cuenta->rol->slug);
        $graduado = Graduado::where('ci', '7654321')->firstOrFail();
        $this->assertSame($cuenta->id, $graduado->cuenta_id);
        $this->assertSame('lucia.perez@ejemplo.com', $graduado->correo);
        $this->assertTrue($graduado->solicitud_pendiente);
        $this->assertTrue(DB::table('bitacora')->where('accion', 'solicitar')->where('recurso', "Graduado #{$graduado->id}")->exists());

        $this->actingAs($this->editor())->patchJson("/api/gestion/graduados/{$graduado->id}/cuenta")->assertOk();
        $this->assertFalse($graduado->fresh()->solicitud_pendiente);
        $this->assertTrue($cuenta->fresh()->activo);
    }

    public function test_no_puede_ingresar_hasta_que_la_carrera_aprueba_su_cuenta(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud())->assertCreated();
        $graduado = Graduado::where('ci', '7654321')->firstOrFail();

        // El ingreso abre sesión solo desde el origen de la SPA (Sanctum), como en AutenticacionTest
        $this->withHeader('Referer', 'http://'.config('sanctum.stateful')[0]);
        $this->postJson('/api/login', ['email' => 'lucia.perez@ejemplo.com', 'password' => 'clave2026'])
            ->assertUnprocessable()->assertJsonPath('errors.email.0', fn ($m) => str_contains($m, 'todavía no fue aprobada'));
        // Con otra contraseña, el mensaje de siempre: no revela que la cuenta existe
        $this->postJson('/api/login', ['email' => 'lucia.perez@ejemplo.com', 'password' => 'otra2026'])
            ->assertUnprocessable()->assertJsonPath('errors.email.0', fn ($m) => ! str_contains($m, 'aprobada'));

        $this->actingAs($this->editor())->patchJson("/api/gestion/graduados/{$graduado->id}/cuenta")
            ->assertOk()->assertJsonPath('data.cuenta_pendiente', false)->assertJsonPath('data.cuenta.activa', true);
        $this->assertTrue(DB::table('bitacora')->where('accion', 'aprobar')->where('recurso', "Graduado #{$graduado->id}")->exists());

        auth()->forgetGuards();
        $this->postJson('/api/login', ['email' => 'lucia.perez@ejemplo.com', 'password' => 'clave2026'])->assertSuccessful();
    }

    public function test_el_directorio_publico_no_muestra_las_solicitudes_pendientes(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud())->assertCreated();
        $graduado = Graduado::where('ci', '7654321')->firstOrFail();

        $this->getJson('/api/graduados')->assertOk()->assertJsonCount(0, 'data');
        $this->actingAs($this->editor())->getJson('/api/gestion/graduados')
            ->assertOk()->assertJsonPath('data.0.cuenta_pendiente', true)->assertJsonPath('data.0.cuenta.correo', 'lucia.perez@ejemplo.com');

        $this->actingAs($this->editor())->patchJson("/api/gestion/graduados/{$graduado->id}/cuenta")->assertOk();
        $this->getJson('/api/graduados')->assertOk()->assertJsonCount(1, 'data')->assertJsonMissingPath('data.0.ci');
    }

    public function test_correo_y_ci_repetidos_o_contrasena_debil_no_se_aceptan(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud())->assertCreated();

        $this->postJson('/api/graduados/solicitudes', $this->solicitud(['ci' => '1111111']))
            ->assertUnprocessable()->assertJsonValidationErrors('correo');
        $this->postJson('/api/graduados/solicitudes', $this->solicitud(['correo' => 'otra@ejemplo.com']))
            ->assertUnprocessable()
            ->assertJsonPath('errors.ci.0', 'Ya hay un graduado registrado con ese CI. Si es usted, pida en la Dirección de Carrera que le creen su cuenta para ingresar.');
        $this->postJson('/api/graduados/solicitudes', $this->solicitud(['ci' => '2222222', 'correo' => 'otra@ejemplo.com', 'password' => 'abc', 'password_confirmation' => 'abc']))
            ->assertUnprocessable()->assertJsonValidationErrors('password');
        $this->assertSame(1, Graduado::count());
    }

    public function test_si_llena_el_campo_trampa_responde_igual_pero_no_crea_nada(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud(['sitio_web' => 'https://spam.example']))->assertCreated();

        $this->assertSame(0, Graduado::count());
        $this->assertFalse(User::where('email', 'lucia.perez@ejemplo.com')->exists());
    }

    public function test_rechazar_borra_el_registro_y_la_cuenta(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud())->assertCreated();
        $graduado = Graduado::where('ci', '7654321')->firstOrFail();

        $this->actingAs($this->editor())->deleteJson("/api/gestion/graduados/{$graduado->id}/solicitud")
            ->assertOk()->assertJsonPath('mensaje', 'Solicitud rechazada: se eliminaron el registro y la cuenta.');

        $this->assertSame(0, Graduado::count());
        $this->assertFalse(User::where('email', 'lucia.perez@ejemplo.com')->exists());
        $this->assertSame(
            'Lucía Pérez Rojas y su cuenta (lucia.perez@ejemplo.com)',
            DB::table('bitacora')->where('accion', 'rechazar')->where('recurso', "Graduado #{$graduado->id}")->value('detalle'),
        );
    }

    public function test_solo_quien_gestiona_graduados_aprueba_y_solo_si_hay_solicitud(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud())->assertCreated();
        $graduado = Graduado::where('ci', '7654321')->firstOrFail();

        $this->patchJson("/api/gestion/graduados/{$graduado->id}/cuenta")->assertUnauthorized();
        $this->actingAs($this->editor(Rol::EDITOR_COMUNICACION))->patchJson("/api/gestion/graduados/{$graduado->id}/cuenta")->assertForbidden();

        $sinCuenta = Graduado::create(['nombre_completo' => 'Mario Gomez', 'ci' => '1234567', 'gestion_ingreso' => 'I-2015',
            'gestion_egreso' => 'II-2020', 'modalidad' => 'Tesis de Grado', 'user_id' => $this->editor()->id]);
        $this->actingAs($this->editor())->patchJson("/api/gestion/graduados/{$sinCuenta->id}/cuenta")->assertUnprocessable();
        $this->actingAs($this->editor())->deleteJson("/api/gestion/graduados/{$sinCuenta->id}/solicitud")->assertUnprocessable();
    }

    public function test_la_modalidad_y_las_gestiones_se_validan_como_en_el_panel(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud(['modalidad' => 'Cualquier cosa']))
            ->assertUnprocessable()->assertJsonPath('errors.modalidad.0', 'Elija una modalidad de la lista.');
        $this->postJson('/api/graduados/solicitudes', $this->solicitud(['gestion_ingreso' => 'II-2023', 'gestion_egreso' => 'I-2018']))
            ->assertUnprocessable()->assertJsonPath('errors.gestion_egreso.0', 'La gestión de egreso no puede ser anterior a la de ingreso.');
        $this->postJson('/api/graduados/solicitudes', $this->solicitud(['gestion_ingreso' => 'Primer semestre 2017', 'titulo_tema' => str_repeat('a', 501)]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('gestion_ingreso')
            ->assertJsonPath('errors.titulo_tema.0', 'El título o tema no debe superar los 500 caracteres.');
        $this->assertSame(0, Graduado::count());
    }

    public function test_la_gestion_de_la_solicitud_se_normaliza(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud(['gestion_ingreso' => '1-2017', 'gestion_egreso' => 'ii-2022']))->assertCreated();

        $graduado = Graduado::where('ci', '7654321')->firstOrFail();
        $this->assertSame('I-2017', $graduado->gestion_ingreso);
        $this->assertSame('II-2022', $graduado->gestion_egreso);
    }

    public function test_una_cuenta_desactivada_no_es_una_solicitud(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud())->assertCreated();
        $graduado = Graduado::where('ci', '7654321')->firstOrFail();
        $this->actingAs($this->editor())->patchJson("/api/gestion/graduados/{$graduado->id}/cuenta")->assertOk();

        // El Director la desactiva en Usuarios
        $cuenta = $graduado->cuenta;
        $cuenta->update(['activo' => false]);

        $this->actingAs($this->editor())->getJson('/api/gestion/graduados')
            ->assertJsonPath('data.0.cuenta_pendiente', false)->assertJsonPath('data.0.cuenta.activa', false);
        // El motivo llega en errors (la fila del panel lo muestra con mensajeDeError)
        $this->actingAs($this->editor())->patchJson("/api/gestion/graduados/{$graduado->id}/cuenta")
            ->assertUnprocessable()->assertJsonPath('errors.cuenta.0', 'Este graduado ya no tiene una cuenta por aprobar.');
        $this->assertFalse($cuenta->fresh()->activo, 'Aprobar no reactiva una cuenta que el Director desactivó');
        $this->actingAs($this->editor())->deleteJson("/api/gestion/graduados/{$graduado->id}/solicitud")
            ->assertUnprocessable()->assertJsonPath('errors.cuenta.0', 'Este graduado ya no tiene una solicitud de cuenta pendiente.');
        $this->assertModelExists($graduado);

        // Sigue fuera del directorio mientras su cuenta esté desactivada
        $this->getJson('/api/graduados')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_borrar_la_cuenta_pendiente_no_publica_el_registro(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud())->assertCreated();
        $graduado = Graduado::where('ci', '7654321')->firstOrFail();
        $director = $this->editor(Rol::DIRECTOR);

        $this->actingAs($director)->deleteJson("/api/gestion/usuarios/{$graduado->cuenta_id}")->assertSuccessful();

        $this->assertNull($graduado->fresh()->cuenta_id);
        $this->assertTrue($graduado->fresh()->solicitud_pendiente);
        $this->getJson('/api/graduados')->assertOk()->assertJsonCount(0, 'data');

        // La Carrera igual puede aprobar los datos: entonces sí se publican
        $this->actingAs($this->editor())->patchJson("/api/gestion/graduados/{$graduado->id}/cuenta")
            ->assertOk()->assertJsonPath('data.cuenta', null)->assertJsonPath('data.cuenta_pendiente', false);
        $this->getJson('/api/graduados')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_rechazar_una_solicitud_sin_cuenta_no_dice_que_borro_la_cuenta(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud())->assertCreated();
        $graduado = Graduado::where('ci', '7654321')->firstOrFail();
        $this->actingAs($this->editor(Rol::DIRECTOR))->deleteJson("/api/gestion/usuarios/{$graduado->cuenta_id}")->assertSuccessful();

        $this->actingAs($this->editor())->deleteJson("/api/gestion/graduados/{$graduado->id}/solicitud")
            ->assertOk()->assertJsonPath('mensaje', 'Solicitud rechazada: se eliminó el registro (ya no tenía cuenta).');
        $this->assertModelMissing($graduado);
        $this->assertSame('Lucía Pérez Rojas', DB::table('bitacora')->where('accion', 'rechazar')->value('detalle'));
    }

    /**
     * Activar en Usuarios la cuenta de una solicitud es aprobarla (como antes de que la solicitud tuviera su marca): no
     * queda una cuenta activa que el panel sigue mostrando «por aprobar». Rechazar ya no la deja suelta, y Aprobar no
     * puede reactivarla después de que el Director la desactive.
     */
    public function test_activar_en_usuarios_una_solicitud_es_aprobarla(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud())->assertCreated();
        $graduado = Graduado::where('ci', '7654321')->firstOrFail();
        $director = $this->editor(Rol::DIRECTOR);

        $this->actingAs($director)->patchJson("/api/gestion/usuarios/{$graduado->cuenta_id}/estado", ['activo' => true])->assertOk();

        $this->assertFalse($graduado->fresh()->solicitud_pendiente);
        $this->assertTrue(DB::table('bitacora')->where('accion', 'aprobar')->where('recurso', "Graduado #{$graduado->id}")->exists());
        $this->actingAs($this->editor())->getJson('/api/gestion/graduados')
            ->assertJsonPath('data.0.cuenta_pendiente', false)->assertJsonPath('data.0.cuenta.activa', true);
        $this->getJson('/api/graduados')->assertOk()->assertJsonCount(1, 'data');

        // Ya no es una solicitud: Rechazar no borra el registro ni deja la cuenta suelta
        $this->actingAs($this->editor())->deleteJson("/api/gestion/graduados/{$graduado->id}/solicitud")->assertUnprocessable();
        $this->assertModelExists($graduado);

        // El Director la desactiva: Aprobar no la reactiva
        $this->actingAs($director)->patchJson("/api/gestion/usuarios/{$graduado->cuenta_id}/estado", ['activo' => false])->assertOk();
        $this->actingAs($this->editor())->patchJson("/api/gestion/graduados/{$graduado->id}/cuenta")->assertUnprocessable();
        $this->assertFalse(User::findOrFail($graduado->cuenta_id)->activo);
    }

    /** Datos que quedaron «pendientes con la cuenta activa» antes de la regla anterior: Rechazar también borra la cuenta. */
    public function test_rechazar_borra_la_cuenta_de_la_solicitud_aunque_este_activa(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud())->assertCreated();
        $graduado = Graduado::where('ci', '7654321')->firstOrFail();
        User::whereKey($graduado->cuenta_id)->update(['activo' => true]);

        $this->actingAs($this->editor())->deleteJson("/api/gestion/graduados/{$graduado->id}/solicitud")
            ->assertOk()->assertJsonPath('mensaje', 'Solicitud rechazada: se eliminaron el registro y la cuenta.');

        $this->assertModelMissing($graduado);
        $this->assertFalse(User::where('email', 'lucia.perez@ejemplo.com')->exists());

        // La cuenta ya no existe: no puede volver a cargar los datos rechazados en Mis datos
        auth()->forgetGuards();
        $this->withHeader('Referer', 'http://'.config('sanctum.stateful')[0]);
        $this->postJson('/api/login', ['email' => 'lucia.perez@ejemplo.com', 'password' => 'clave2026'])->assertUnprocessable();
        $this->getJson('/api/graduados')->assertOk()->assertJsonCount(0, 'data');
    }

    /**
     * El relleno de la migración marca como solicitud una cuenta de graduado inactiva que nunca ingresó, salvo que la
     * bitácora diga que ya se aprobó (y después el Director la desactivó antes del primer ingreso).
     */
    public function test_el_relleno_de_la_migracion_no_marca_las_cuentas_ya_aprobadas(): void
    {
        $rol = Rol::where('slug', Rol::USUARIO)->value('id');
        $registro = function (string $ci, ?User $cuenta) {
            return Graduado::create([
                'nombre_completo' => "Graduado {$ci}", 'ci' => $ci, 'gestion_ingreso' => 'I-2015', 'gestion_egreso' => 'II-2020',
                'modalidad' => 'Tesis de Grado', 'cuenta_id' => $cuenta?->id, 'user_id' => $cuenta?->id,
            ]);
        };
        $inactiva = fn () => User::factory()->create(['rol_id' => $rol, 'activo' => false]);

        $solicitud = $registro('1000001', $inactiva());
        $ingreso = $registro('1000002', $inactiva());
        DB::table('bitacora')->insert(['user_id' => $ingreso->cuenta_id, 'tipo' => 'ingreso_ok', 'created_at' => now()]);
        $aprobada = $registro('1000003', $inactiva());
        DB::table('bitacora')->insert(['tipo' => 'accion', 'accion' => 'aprobar', 'recurso' => "Graduado #{$aprobada->id}", 'created_at' => now()]);
        $activada = $registro('1000004', $inactiva());
        DB::table('bitacora')->insert(['tipo' => 'auditoria', 'accion' => 'activar_usuario', 'recurso' => "Usuario #{$activada->cuenta_id}", 'created_at' => now()]);
        $activa = $registro('1000005', User::factory()->create(['rol_id' => $rol, 'activo' => true]));
        $sinCuenta = $registro('1000006', null);

        $migracion = require database_path('migrations/2026_12_12_180000_add_solicitud_pendiente_to_graduados_table.php');
        $migracion->down();
        $migracion->up();

        $pendientes = Graduado::where('solicitud_pendiente', true)->pluck('id')->all();
        $this->assertSame([$solicitud->id], $pendientes);
        foreach ([$ingreso, $aprobada, $activada, $activa, $sinCuenta] as $graduado) {
            $this->assertFalse($graduado->fresh()->solicitud_pendiente);
        }
    }

    public function test_los_saltos_de_linea_del_tema_se_guardan_como_en_el_panel(): void
    {
        $this->postJson('/api/graduados/solicitudes', $this->solicitud(['titulo_tema' => "Plan de negocios\r\npara pymes"]))->assertCreated();

        $this->assertSame("Plan de negocios\npara pymes", Graduado::where('ci', '7654321')->value('titulo_tema'));
    }

    public function test_aprobar_no_activa_una_cuenta_que_no_es_de_graduado(): void
    {
        $editorInactivo = $this->editor(Rol::EDITOR_COMUNICACION);
        $editorInactivo->update(['activo' => false]);
        $graduado = Graduado::create([
            'nombre_completo' => 'Mario Gomez', 'ci' => '1234567', 'gestion_ingreso' => 'I-2015', 'gestion_egreso' => 'II-2020',
            'modalidad' => 'Tesis de Grado', 'user_id' => $editorInactivo->id, 'cuenta_id' => $editorInactivo->id, 'solicitud_pendiente' => true,
        ]);

        $this->actingAs($this->editor())->patchJson("/api/gestion/graduados/{$graduado->id}/cuenta")->assertOk();
        $this->assertFalse($editorInactivo->fresh()->activo);

        Graduado::whereKey($graduado->id)->update(['solicitud_pendiente' => true]);
        $this->actingAs($this->editor())->deleteJson("/api/gestion/graduados/{$graduado->id}/solicitud")
            ->assertOk()->assertJsonPath('mensaje', 'Solicitud rechazada: se eliminó el registro. La cuenta enlazada es del personal y se conserva.');
        $this->assertModelMissing($graduado);
        $this->assertModelExists($editorInactivo);
    }

    public function test_las_solicitudes_tienen_limite_por_conexion(): void
    {
        // El campo trampa responde igual sin crear nada: sirve para gastar los intentos
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/graduados/solicitudes', $this->solicitud(['sitio_web' => 'https://spam.example']))->assertCreated();
        }

        $this->postJson('/api/graduados/solicitudes', $this->solicitud())->assertStatus(429);
        $this->assertSame(0, Graduado::count());
    }
}
