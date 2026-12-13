<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use App\Modulos\Graduados\Model as Graduado;
use Database\Seeders\PermisoSeeder;
use Database\Seeders\RolSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Tests\TestCase;

/**
 * CU-18: la Carrera registra un graduado con su foto y su cuenta para ingresar al portal en un solo envío, y desde
 * Editar le crea la cuenta que no tenía o le asigna una contraseña nueva.
 */
class AltaGraduadoTest extends TestCase
{
    use RefreshDatabase;

    private const CLAVE = 'Graduada2026';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolSeeder::class, PermisoSeeder::class]);
        Storage::fake('public');
    }

    private function cuenta(string $rol = Rol::EDITOR_INSTITUCIONAL, array $datos = []): User
    {
        return User::factory()->create(['rol_id' => Rol::where('slug', $rol)->value('id'), ...$datos]);
    }

    private function datos(array $cambios = []): array
    {
        return [
            'nombre_completo' => 'Ana Paz Rojas', 'ci' => '8945123', 'correo' => 'Ana.Paz@Ejemplo.COM', 'telefono' => '71234567',
            'gestion_ingreso' => 'I-2019', 'gestion_egreso' => 'II-2024', 'modalidad' => 'Tesis de Grado', 'titulo_tema' => 'Plan de negocios',
            ...$cambios,
        ];
    }

    private function conCuenta(array $cambios = []): array
    {
        return $this->datos(['crear_cuenta' => '1', 'password' => self::CLAVE, 'password_confirmation' => self::CLAVE, ...$cambios]);
    }

    private function foto(string $nombre = 'ana.jpg'): UploadedFile
    {
        return UploadedFile::fake()->image($nombre, 400, 400);
    }

    /** Como lo envía el panel: un formulario (multipart cuando lleva foto). */
    private function registrar(User $quien, array $datos)
    {
        return $this->actingAs($quien)->post('/api/gestion/graduados', $datos, ['Accept' => 'application/json']);
    }

    /** Editar con foto: POST con _method=PUT, porque PHP no lee archivos en un PUT. */
    private function editar(User $quien, Graduado $graduado, array $datos)
    {
        return $this->actingAs($quien)->post("/api/gestion/graduados/{$graduado->id}", ['_method' => 'PUT', ...$datos], ['Accept' => 'application/json']);
    }

    private function graduado(array $datos = []): Graduado
    {
        return Graduado::create([...$this->datos(['correo' => 'ana.paz@ejemplo.com']), 'user_id' => $this->cuenta()->id, ...$datos]);
    }

    private function cuentasDeGraduado(): int
    {
        return User::whereHas('rol', fn ($rol) => $rol->where('slug', Rol::USUARIO))->count();
    }

    public function test_registra_con_foto_y_cuenta_activa(): void
    {
        $editor = $this->cuenta();

        $respuesta = $this->registrar($editor, $this->conCuenta(['foto' => $this->foto()]))
            ->assertCreated()
            ->assertJsonPath('data.correo', 'ana.paz@ejemplo.com')
            ->assertJsonPath('data.cuenta', ['correo' => 'ana.paz@ejemplo.com', 'activa' => true, 'de_graduado' => true])
            ->assertJsonPath('data.cuenta_pendiente', false)
            ->assertJsonMissingPath('data.created_at')
            ->assertJsonMissingPath('data.password');

        $graduado = Graduado::findOrFail($respuesta->json('data.id'));
        $this->assertNotNull($respuesta->json('data.foto'));
        $this->assertStringStartsWith('graduados/', $graduado->foto);
        Storage::disk('public')->assertExists($graduado->foto);

        $cuenta = User::where('email', 'ana.paz@ejemplo.com')->firstOrFail();
        $this->assertSame(Rol::USUARIO, $cuenta->rol->slug);
        $this->assertTrue($cuenta->activo);
        $this->assertTrue(Hash::check(self::CLAVE, $cuenta->password));
        $this->assertSame('Ana Paz Rojas', $cuenta->name);
        $this->assertSame($cuenta->id, $graduado->cuenta_id);
        $this->assertSame($editor->id, $graduado->user_id);
        $this->assertFalse($graduado->solicitud_pendiente);
    }

    public function test_el_graduado_registrado_puede_ingresar_y_aparece_en_el_directorio(): void
    {
        $this->registrar($this->cuenta(), $this->conCuenta(['foto' => $this->foto()]))->assertCreated();
        auth()->forgetGuards();

        // El ingreso abre sesión solo desde el origen de la SPA (Sanctum), como en AutenticacionTest
        $this->withHeader('Referer', 'http://'.config('sanctum.stateful')[0]);
        $this->postJson('/api/login', ['email' => 'ana.paz@ejemplo.com', 'password' => self::CLAVE])->assertSuccessful();

        $this->getJson('/api/mi-cuenta/graduado')->assertOk()->assertJsonPath('data.ci', '8945123');
        $this->getJson('/api/graduados')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.nombre_completo', 'Ana Paz Rojas');
    }

    public function test_sin_foto_ni_cuenta_funciona_como_antes(): void
    {
        $editor = $this->cuenta();
        $usuarios = User::count();

        $this->actingAs($editor)->postJson('/api/gestion/graduados', $this->datos())
            ->assertCreated()
            ->assertJsonPath('data.foto', null)
            ->assertJsonPath('data.cuenta', null)
            ->assertJsonPath('data.cuenta_pendiente', false);

        $this->assertSame($usuarios, User::count());
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_con_foto_y_sin_cuenta(): void
    {
        $editor = $this->cuenta();
        $usuarios = User::count();

        $id = $this->registrar($editor, $this->datos(['foto' => $this->foto(), 'crear_cuenta' => '0']))
            ->assertCreated()->assertJsonPath('data.cuenta', null)->json('data.id');

        Storage::disk('public')->assertExists(Graduado::findOrFail($id)->foto);
        $this->assertSame($usuarios, User::count());
    }

    public function test_sin_crear_cuenta_la_contrasena_se_ignora(): void
    {
        $editor = $this->cuenta();
        $usuarios = User::count();

        $this->registrar($editor, $this->datos(['crear_cuenta' => '0', 'password' => self::CLAVE, 'password_confirmation' => self::CLAVE]))
            ->assertCreated()->assertJsonPath('data.cuenta', null);

        $this->assertSame($usuarios, User::count());
    }

    public function test_la_cuenta_exige_correo_y_contrasena(): void
    {
        $editor = $this->cuenta();

        $this->registrar($editor, $this->conCuenta(['correo' => '']))
            ->assertUnprocessable()->assertJsonPath('errors.correo.0', 'Escribe el correo del graduado: con él ingresará al portal.');
        $this->registrar($editor, $this->conCuenta(['password' => '', 'password_confirmation' => '']))
            ->assertUnprocessable()->assertJsonPath('errors.password.0', 'Escribe una contraseña para la cuenta del graduado.');
        $this->registrar($editor, $this->conCuenta(['password_confirmation' => 'Otra2026x']))
            ->assertUnprocessable()->assertJsonPath('errors.password.0', 'Las contraseñas no coinciden.');

        $this->assertSame(0, Graduado::count());
        $this->assertSame(0, $this->cuentasDeGraduado());
    }

    public function test_la_contrasena_cumple_las_reglas_de_usuarios(): void
    {
        $editor = $this->cuenta();

        foreach (['corta1', 'solamenteletras', '12345678'] as $clave) {
            $this->registrar($editor, $this->conCuenta(['password' => $clave, 'password_confirmation' => $clave]))
                ->assertUnprocessable()->assertJsonValidationErrors('password');
        }

        $this->assertSame(0, Graduado::count());
    }

    public function test_el_correo_no_puede_ser_de_otra_cuenta(): void
    {
        $editor = $this->cuenta();
        $director = $this->cuenta(Rol::DIRECTOR, ['email' => 'director@uagrm.edu.bo']);

        $this->registrar($editor, $this->conCuenta(['correo' => 'Director@UAGRM.edu.bo']))
            ->assertUnprocessable()->assertJsonPath('errors.correo.0', 'Ya hay una cuenta con ese correo.');

        // También el de quien solicitó su cuenta desde el portal y espera la aprobación
        $this->postJson('/api/graduados/solicitudes', [
            ...$this->datos(['ci' => '7654321', 'correo' => 'lucia.perez@ejemplo.com']),
            'password' => self::CLAVE, 'password_confirmation' => self::CLAVE,
        ])->assertCreated();
        $this->registrar($editor, $this->conCuenta(['correo' => 'LUCIA.PEREZ@ejemplo.com']))
            ->assertUnprocessable()->assertJsonPath('errors.correo.0', 'Ya hay una cuenta con ese correo.');

        $this->assertSame('director@uagrm.edu.bo', $director->fresh()->email);
        $this->assertFalse(Graduado::where('ci', '8945123')->exists());
    }

    public function test_rol_y_estado_no_se_toman_de_la_peticion(): void
    {
        $editor = $this->cuenta();
        $otro = $this->cuenta(Rol::DIRECTOR);

        $id = $this->registrar($editor, $this->conCuenta([
            'rol_id' => (string) Rol::where('slug', Rol::DIRECTOR)->value('id'),
            'activo' => '0',
            'cuenta_id' => (string) $otro->id,
            'user_id' => (string) $otro->id,
            'solicitud_pendiente' => '1',
        ]))->assertCreated()->json('data.id');

        $graduado = Graduado::with('cuenta.rol')->findOrFail($id);
        $this->assertSame(Rol::USUARIO, $graduado->cuenta->rol->slug);
        $this->assertTrue($graduado->cuenta->activo);
        $this->assertNotSame($otro->id, $graduado->cuenta_id);
        $this->assertSame($editor->id, $graduado->user_id);
        $this->assertFalse($graduado->solicitud_pendiente);
    }

    public function test_la_foto_cumple_las_mismas_reglas(): void
    {
        $editor = $this->cuenta();
        $usuarios = User::count();

        $this->registrar($editor, $this->conCuenta(['foto' => UploadedFile::fake()->create('cv.pdf', 100, 'application/pdf')]))
            ->assertUnprocessable()->assertJsonValidationErrors(['foto' => 'JPG, PNG o WebP']);
        $this->registrar($editor, $this->conCuenta(['foto' => UploadedFile::fake()->image('chica.jpg', 120, 120)]))
            ->assertUnprocessable()->assertJsonValidationErrors(['foto' => '300 × 300']);
        $this->registrar($editor, $this->conCuenta(['foto' => UploadedFile::fake()->image('enorme.jpg', 400, 400)->size(5000)]))
            ->assertUnprocessable()->assertJsonValidationErrors(['foto' => '4 MB']);

        $this->assertSame(0, Graduado::count());
        $this->assertSame($usuarios, User::count());
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_si_la_validacion_falla_no_queda_nada(): void
    {
        $this->graduado(['ci' => '8945123', 'correo' => null]);
        $usuarios = User::count();

        $this->registrar($this->cuenta(), $this->conCuenta(['foto' => $this->foto()]))
            ->assertUnprocessable()->assertJsonValidationErrors('ci');

        $this->assertSame([], Storage::disk('public')->allFiles());
        $this->assertSame($usuarios + 1, User::count(), 'Solo el editor que hizo el pedido');
        $this->assertFalse(User::where('email', 'ana.paz@ejemplo.com')->exists());
    }

    public function test_si_falla_la_base_no_quedan_la_foto_ni_la_cuenta(): void
    {
        $editor = $this->cuenta();
        Graduado::creating(fn () => throw new RuntimeException('Falla simulada de la base'));

        $this->registrar($editor, $this->conCuenta(['foto' => $this->foto()]))->assertServerError();

        $this->assertSame([], Storage::disk('public')->allFiles());
        $this->assertSame(0, $this->cuentasDeGraduado());
        $this->assertSame(0, Graduado::count());
    }

    public function test_la_bitacora_registra_el_alta_sin_la_contrasena(): void
    {
        $id = $this->registrar($this->cuenta(), $this->conCuenta(['foto' => $this->foto()]))->assertCreated()->json('data.id');

        $detalle = DB::table('bitacora')->where('accion', 'crear')->where('recurso', "Graduado #{$id}")->value('detalle');
        $this->assertStringContainsString('con foto', $detalle);
        $this->assertStringContainsString('con cuenta para ingresar (ana.paz@ejemplo.com)', $detalle);

        foreach (DB::table('bitacora')->get(['detalle', 'cambios']) as $registro) {
            $this->assertStringNotContainsString(self::CLAVE, (string) $registro->detalle);
            $this->assertStringNotContainsString(self::CLAVE, (string) $registro->cambios);
        }
    }

    public function test_crear_con_cuenta_exige_graduados_crear(): void
    {
        $usuarios = User::count();
        $this->post('/api/gestion/graduados', $this->conCuenta(['foto' => $this->foto()]), ['Accept' => 'application/json'])->assertUnauthorized();
        $this->registrar($this->cuenta(Rol::EDITOR_COMUNICACION), $this->conCuenta(['foto' => $this->foto()]))->assertForbidden();
        $this->registrar($this->cuenta(Rol::USUARIO), $this->conCuenta(['foto' => $this->foto()]))->assertForbidden();

        $this->assertSame([], Storage::disk('public')->allFiles());
        $this->assertSame($usuarios + 2, User::count(), 'Solo las dos cuentas que hicieron el pedido');
        $this->assertFalse(User::where('email', 'ana.paz@ejemplo.com')->exists());
        $this->assertSame(0, Graduado::count());
    }

    public function test_la_carrera_crea_la_cuenta_de_un_graduado_que_no_tiene(): void
    {
        $graduado = $this->graduado(['correo' => null]);

        $this->editar($this->cuenta(), $graduado, $this->conCuenta(['correo' => 'Ana.Paz@Gmail.com']))
            ->assertOk()
            ->assertJsonPath('data.cuenta', ['correo' => 'ana.paz@gmail.com', 'activa' => true, 'de_graduado' => true])
            ->assertJsonPath('data.correo', 'ana.paz@gmail.com');

        $graduado->refresh();
        $cuenta = User::where('email', 'ana.paz@gmail.com')->firstOrFail();
        $this->assertSame($cuenta->id, $graduado->cuenta_id);
        $this->assertTrue($cuenta->activo);
        $this->assertSame(Rol::USUARIO, $cuenta->rol->slug);
        $this->assertTrue(Hash::check(self::CLAVE, $cuenta->password));

        $registro = DB::table('bitacora')->where('accion', 'editar')->where('recurso', "Graduado #{$graduado->id}")->first();
        $this->assertStringContainsString('cuenta creada (ana.paz@gmail.com)', $registro->detalle);
        $this->assertArrayHasKey('cuenta_id', json_decode($registro->cambios, true));
    }

    public function test_no_crea_una_segunda_cuenta(): void
    {
        $graduado = $this->graduado(['cuenta_id' => $this->cuenta(Rol::USUARIO)->id]);
        $editor = $this->cuenta();
        $usuarios = User::count();

        $this->editar($editor, $graduado, $this->conCuenta(['correo' => 'otra@ejemplo.com']))
            ->assertUnprocessable()->assertJsonPath('errors.crear_cuenta.0', 'Este graduado ya tiene una cuenta para ingresar.');

        $this->assertSame($usuarios, User::count());
    }

    public function test_asigna_una_contrasena_nueva_desde_la_edicion(): void
    {
        $cuenta = $this->cuenta(Rol::USUARIO);
        $graduado = $this->graduado(['cuenta_id' => $cuenta->id]);

        $this->editar($this->cuenta(), $graduado, $this->datos([
            'cambiar_clave' => '1', 'password' => 'Nueva2026x', 'password_confirmation' => 'Nueva2026x',
        ]))->assertOk();

        $this->assertTrue(Hash::check('Nueva2026x', $cuenta->fresh()->password));
        $this->assertDatabaseHas('bitacora', ['accion' => 'cambiar_clave', 'detalle' => $cuenta->email]);
        $this->assertStringContainsString('contraseña nueva', DB::table('bitacora')->where('accion', 'editar')->where('recurso', "Graduado #{$graduado->id}")->value('detalle'));
        foreach (DB::table('bitacora')->get(['detalle', 'cambios']) as $registro) {
            $this->assertStringNotContainsString('Nueva2026x', (string) $registro->detalle);
            $this->assertStringNotContainsString('Nueva2026x', (string) $registro->cambios);
        }
    }

    public function test_no_cambia_la_contrasena_de_una_cuenta_del_personal_ni_de_una_solicitud(): void
    {
        $editor = $this->cuenta();
        $nueva = ['cambiar_clave' => '1', 'password' => 'Nueva2026x', 'password_confirmation' => 'Nueva2026x'];

        $director = $this->cuenta(Rol::DIRECTOR);
        $claveDirector = $director->password;
        $conDirector = $this->graduado(['cuenta_id' => $director->id]);
        $this->editar($editor, $conDirector, $this->datos($nueva))
            ->assertUnprocessable()->assertJsonPath('errors.password.0', 'Este graduado no tiene una cuenta de graduado para ingresar al portal.');
        $this->assertSame($claveDirector, $director->fresh()->password);

        $solicitante = $this->cuenta(Rol::USUARIO, ['activo' => false]);
        $claveSolicitante = $solicitante->password;
        $solicitud = $this->graduado(['ci' => '7654321', 'cuenta_id' => $solicitante->id, 'solicitud_pendiente' => true]);
        $this->editar($editor, $solicitud, $this->datos(['ci' => '7654321', ...$nueva]))
            ->assertUnprocessable()->assertJsonPath('errors.password.0', 'Aprueba primero su solicitud de cuenta.');
        $this->assertSame($claveSolicitante, $solicitante->fresh()->password);
    }

    public function test_editar_con_foto_reemplaza_la_anterior_y_quitar_foto_la_borra(): void
    {
        $editor = $this->cuenta();
        $id = $this->registrar($editor, $this->datos(['foto' => $this->foto('primera.jpg')]))->assertCreated()->json('data.id');
        $graduado = Graduado::findOrFail($id);
        $primera = $graduado->foto;

        $this->editar($editor, $graduado, $this->datos(['foto' => $this->foto('segunda.png')]))->assertOk();
        $segunda = $graduado->fresh()->foto;
        $this->assertNotSame($primera, $segunda);
        Storage::disk('public')->assertMissing($primera);
        Storage::disk('public')->assertExists($segunda);

        $this->editar($editor, $graduado, $this->datos(['quitar_foto' => '1']))->assertOk()->assertJsonPath('data.foto', null);
        $this->assertNull($graduado->fresh()->foto);
        Storage::disk('public')->assertMissing($segunda);
    }

    public function test_editar_sin_toggles_no_toca_la_contrasena_ni_la_foto(): void
    {
        $editor = $this->cuenta();
        $cuenta = $this->cuenta(Rol::USUARIO);
        $clave = $cuenta->password;
        $id = $this->registrar($editor, $this->datos(['foto' => $this->foto()]))->assertCreated()->json('data.id');
        $graduado = Graduado::findOrFail($id);
        $graduado->update(['cuenta_id' => $cuenta->id]);
        $foto = $graduado->foto;

        $this->actingAs($editor)->putJson("/api/gestion/graduados/{$id}", $this->datos([
            'telefono' => '79999999', 'password' => 'Nueva2026x', 'password_confirmation' => 'Nueva2026x',
        ]))->assertOk()->assertJsonPath('data.telefono', '79999999');

        $this->assertSame($clave, $cuenta->fresh()->password);
        $this->assertSame($foto, $graduado->fresh()->foto);
        Storage::disk('public')->assertExists($foto);
    }

    /**
     * El contrato con React: lo que arma aFormData (frontend graduados/api/graduados.ts). Los 8 datos van siempre como
     * texto ('' = vacío), crear_cuenta siempre, cambiar_clave y quitar_foto solo al editar, y la contraseña solo con un
     * interruptor encendido. La respuesta ya no trae created_at/updated_at.
     */
    public function test_el_envio_del_panel_tal_como_lo_arma_el_formulario(): void
    {
        $editor = $this->cuenta();
        $vacios = ['correo' => '', 'telefono' => '', 'titulo_tema' => ''];

        $id = $this->registrar($editor, $this->datos([...$vacios, 'foto' => $this->foto(), 'crear_cuenta' => '0']))
            ->assertCreated()
            ->assertJsonPath('data.correo', null)->assertJsonPath('data.telefono', null)->assertJsonPath('data.titulo_tema', null)
            ->assertJsonPath('data.cuenta', null)->assertJsonPath('data.cuenta_pendiente', false)
            ->assertJsonMissingPath('data.created_at')->assertJsonMissingPath('data.updated_at')
            ->json('data.id');
        $graduado = Graduado::findOrFail($id);
        $foto = $graduado->foto;

        // Guardar sin tocar la foto ni la cuenta: los interruptores en '0' y sin contraseña
        $sinCambios = ['crear_cuenta' => '0', 'cambiar_clave' => '0', 'quitar_foto' => '0'];
        $this->editar($editor, $graduado, $this->datos([...$vacios, 'telefono' => '70000000', ...$sinCambios]))
            ->assertOk()->assertJsonPath('data.telefono', '70000000')->assertJsonPath('data.foto', fn ($url) => $url !== null);
        $this->assertSame($foto, $graduado->fresh()->foto);
        Storage::disk('public')->assertExists($foto);

        // Desde Editar, la cuenta que no tenía, con el correo escrito en ese momento
        $this->editar($editor, $graduado, $this->datos([
            ...$sinCambios, 'correo' => 'ana.paz@ejemplo.com', 'crear_cuenta' => '1',
            'password' => self::CLAVE, 'password_confirmation' => self::CLAVE,
        ]))->assertOk()->assertJsonPath('data.cuenta', ['correo' => 'ana.paz@ejemplo.com', 'activa' => true, 'de_graduado' => true]);
        $this->assertSame(1, $this->cuentasDeGraduado());
    }

    /**
     * El formulario del panel va como multipart y el navegador manda ahí cada salto de línea como \r\n. El límite de
     * 500 cuenta como en el formulario (con \n) y el tema se guarda igual que desde Mis datos.
     */
    public function test_los_saltos_de_linea_del_tema_cuentan_como_en_el_formulario(): void
    {
        $tema = implode("\r\n", [str_repeat('a', 200), str_repeat('b', 100), str_repeat('c', 100), str_repeat('d', 97)]);
        $this->assertSame(503, mb_strlen($tema));

        $id = $this->registrar($this->cuenta(), $this->datos(['titulo_tema' => $tema, 'foto' => $this->foto()]))
            ->assertCreated()->json('data.id');

        $guardado = Graduado::findOrFail($id)->titulo_tema;
        $this->assertSame(500, mb_strlen($guardado));
        $this->assertStringNotContainsString("\r", $guardado);
    }
}
