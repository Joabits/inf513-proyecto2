<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use Database\Seeders\PermisoSeeder;
use Database\Seeders\RolSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** «Mi perfil»: cada cuenta cambia su nombre, su correo, su foto y su contraseña. */
class PerfilTest extends TestCase
{
    use RefreshDatabase;

    private const CLAVE = 'ClaveActual2026';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolSeeder::class, PermisoSeeder::class]);
    }

    private function cuenta(string $rol = Rol::USUARIO, array $datos = []): User
    {
        return User::factory()->create([
            'name' => 'Ana Pérez',
            'email' => 'ana@uagrm.edu.bo',
            'password' => self::CLAVE,
            'rol_id' => Rol::where('slug', $rol)->value('id'),
            ...$datos,
        ]);
    }

    private function clave(string $actual, string $nueva, ?string $repetida = null): array
    {
        return ['clave_actual' => $actual, 'password' => $nueva, 'password_confirmation' => $repetida ?? $nueva];
    }

    public function test_sin_sesion_no_se_puede_editar_el_perfil(): void
    {
        $this->putJson('/api/perfil', ['nombre' => 'Ana', 'email' => 'ana@uagrm.edu.bo'])->assertUnauthorized();
        $this->putJson('/api/perfil/clave', $this->clave(self::CLAVE, 'NuevaClave2026'))->assertUnauthorized();
        $this->post('/api/perfil/foto', ['foto' => UploadedFile::fake()->image('a.jpg', 400, 400)], ['Accept' => 'application/json'])->assertUnauthorized();
        $this->deleteJson('/api/perfil/foto')->assertUnauthorized();
    }

    public function test_cualquier_rol_cambia_su_nombre_sin_escribir_la_contrasena(): void
    {
        $cuenta = $this->cuenta(Rol::USUARIO);

        $this->actingAs($cuenta)
            ->putJson('/api/perfil', ['nombre' => '  Ana   María Pérez ', 'email' => 'ana@uagrm.edu.bo'])
            ->assertOk()
            ->assertJsonPath('data.nombre', 'Ana María Pérez');

        $this->assertSame('Ana María Pérez', $cuenta->fresh()->name);
        $this->assertDatabaseHas('bitacora', ['tipo' => 'accion', 'accion' => 'editar_perfil', 'user_id' => $cuenta->id]);
    }

    public function test_cambiar_el_correo_exige_la_contrasena_actual(): void
    {
        $cuenta = $this->cuenta();
        $datos = ['nombre' => 'Ana Pérez', 'email' => 'Nueva@UAGRM.edu.bo'];

        $this->actingAs($cuenta)->putJson('/api/perfil', $datos)->assertUnprocessable()->assertJsonValidationErrors('clave_actual');

        $this->actingAs($cuenta)
            ->putJson('/api/perfil', [...$datos, 'clave_actual' => 'otraClave1'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.clave_actual.0', 'La contraseña es incorrecta.');

        $this->actingAs($cuenta)
            ->putJson('/api/perfil', [...$datos, 'clave_actual' => self::CLAVE])
            ->assertOk()
            ->assertJsonPath('data.email', 'nueva@uagrm.edu.bo');
    }

    public function test_no_puede_usar_el_correo_de_otra_cuenta(): void
    {
        $this->cuenta(datos: ['email' => 'otra@uagrm.edu.bo']);
        $cuenta = $this->cuenta(datos: ['email' => 'ana2@uagrm.edu.bo']);

        $this->actingAs($cuenta)
            ->putJson('/api/perfil', ['nombre' => 'Ana Pérez', 'email' => 'otra@uagrm.edu.bo', 'clave_actual' => self::CLAVE])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    public function test_cambia_su_contrasena_escribiendo_la_actual(): void
    {
        $cuenta = $this->cuenta(Rol::EDITOR_COMUNICACION);
        $nueva = 'NuevaClave2026';

        $this->actingAs($cuenta)->putJson('/api/perfil/clave', $this->clave('equivocada1', $nueva))
            ->assertUnprocessable()->assertJsonValidationErrors('clave_actual');
        $this->actingAs($cuenta)->putJson('/api/perfil/clave', $this->clave(self::CLAVE, '12345678'))
            ->assertUnprocessable()->assertJsonValidationErrors('password');
        $this->actingAs($cuenta)->putJson('/api/perfil/clave', $this->clave(self::CLAVE, $nueva, 'OtraClave2026'))
            ->assertUnprocessable()->assertJsonValidationErrors('password');
        $this->actingAs($cuenta)->putJson('/api/perfil/clave', $this->clave(self::CLAVE, self::CLAVE))
            ->assertUnprocessable()->assertJsonValidationErrors('password');

        $this->actingAs($cuenta)->putJson('/api/perfil/clave', $this->clave(self::CLAVE, $nueva))->assertNoContent();

        $this->assertTrue(Hash::check($nueva, $cuenta->fresh()->password));
        $this->assertDatabaseHas('bitacora', ['accion' => 'cambiar_clave', 'user_id' => $cuenta->id, 'detalle' => 'Desde su perfil']);
    }

    public function test_desde_el_perfil_no_se_puede_cambiar_el_rol(): void
    {
        $cuenta = $this->cuenta(Rol::USUARIO);

        $this->actingAs($cuenta)
            ->putJson('/api/perfil', ['nombre' => 'Ana Pérez', 'email' => 'ana@uagrm.edu.bo', 'rol_id' => Rol::where('slug', Rol::DIRECTOR)->value('id')])
            ->assertOk();

        $this->assertSame(Rol::USUARIO, $cuenta->fresh()->rol->slug);
    }

    private function subirFoto(User $cuenta, UploadedFile $foto)
    {
        return $this->actingAs($cuenta)->post('/api/perfil/foto', ['foto' => $foto], ['Accept' => 'application/json']);
    }

    public function test_cada_rol_sube_su_foto_y_se_ve_en_la_sesion(): void
    {
        Storage::fake('public');

        foreach ([Rol::DIRECTOR, Rol::EDITOR_INSTITUCIONAL, Rol::EDITOR_COMUNICACION, Rol::USUARIO] as $i => $rol) {
            $cuenta = $this->cuenta($rol, ['email' => "cuenta{$i}@uagrm.edu.bo"]);

            $url = $this->subirFoto($cuenta, UploadedFile::fake()->image('yo.jpg', 400, 400))->assertOk()->json('data.foto');

            $ruta = $cuenta->fresh()->foto;
            $this->assertNotNull($ruta, $rol);
            Storage::disk('public')->assertExists($ruta);
            $this->assertSame(Storage::disk('public')->url($ruta), $url);
            $this->actingAs($cuenta)->getJson('/api/sesion')->assertJsonPath('usuario.foto', $url);
            $this->assertDatabaseHas('bitacora', ['accion' => 'editar_perfil', 'user_id' => $cuenta->id, 'detalle' => 'Foto de perfil']);
        }
    }

    public function test_cambiar_la_foto_borra_la_anterior_y_quitarla_vuelve_a_las_iniciales(): void
    {
        Storage::fake('public');
        $cuenta = $this->cuenta(Rol::DIRECTOR);

        $this->subirFoto($cuenta, UploadedFile::fake()->image('primera.jpg', 400, 400))->assertOk();
        $primera = $cuenta->fresh()->foto;
        $this->subirFoto($cuenta, UploadedFile::fake()->image('segunda.png', 500, 500))->assertOk();
        $segunda = $cuenta->fresh()->foto;

        Storage::disk('public')->assertMissing($primera);
        Storage::disk('public')->assertExists($segunda);

        $this->actingAs($cuenta)->deleteJson('/api/perfil/foto')->assertOk()->assertJsonPath('data.foto', null);
        Storage::disk('public')->assertMissing($segunda);
        $this->assertNull($cuenta->fresh()->foto);
        $this->actingAs($cuenta)->getJson('/api/sesion')->assertJsonPath('usuario.foto', null);
        $this->assertDatabaseHas('bitacora', ['accion' => 'editar_perfil', 'user_id' => $cuenta->id, 'detalle' => 'Foto de perfil quitada']);
    }

    public function test_rechaza_fotos_chicas_o_que_no_son_imagenes(): void
    {
        Storage::fake('public');
        $cuenta = $this->cuenta(Rol::EDITOR_COMUNICACION);

        $this->subirFoto($cuenta, UploadedFile::fake()->image('chica.jpg', 200, 200))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['foto' => 'al menos 300 × 300']);
        $this->subirFoto($cuenta, UploadedFile::fake()->create('cv.pdf', 100, 'application/pdf'))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('foto');

        $this->assertNull($cuenta->fresh()->foto);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_al_eliminar_la_cuenta_se_borra_su_foto(): void
    {
        Storage::fake('public');
        $cuenta = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $this->subirFoto($cuenta, UploadedFile::fake()->image('yo.jpg', 400, 400))->assertOk();
        $ruta = $cuenta->fresh()->foto;

        // Como en el panel: la elimina un Director (nadie puede eliminar su propia cuenta). Borrarla con la misma
        // sesión que subió la foto fallaba en PostgreSQL: la bitácora quedaba a nombre de la cuenta que se borraba.
        $director = $this->cuenta(Rol::DIRECTOR, ['email' => 'director@uagrm.edu.bo']);
        $this->actingAs($director)->deleteJson("/api/gestion/usuarios/{$cuenta->id}")->assertSuccessful();

        $this->assertNull($cuenta->fresh());
        Storage::disk('public')->assertMissing($ruta);
    }
}
