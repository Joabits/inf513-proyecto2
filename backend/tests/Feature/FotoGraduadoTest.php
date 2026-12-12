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
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Tests\TestCase;

/** El graduado sube su foto para el Directorio de Graduados; la Carrera puede quitar una que no corresponde. */
class FotoGraduadoTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolSeeder::class, PermisoSeeder::class]);
        Storage::fake('public');
    }

    private function cuenta(string $rol = Rol::USUARIO): User
    {
        return User::factory()->create(['rol_id' => Rol::where('slug', $rol)->value('id')]);
    }

    /** Un graduado con cuenta que ya guardó sus datos. */
    private function graduadoConCuenta(): array
    {
        $cuenta = $this->cuenta();
        $graduado = Graduado::create([
            'nombre_completo' => 'Rosa Vaca', 'ci' => '4455667', 'gestion_ingreso' => 'I-2017', 'gestion_egreso' => 'II-2022',
            'modalidad' => 'Proyecto de Grado', 'cuenta_id' => $cuenta->id, 'user_id' => $cuenta->id,
        ]);

        return [$cuenta, $graduado];
    }

    private function subir(User $cuenta, UploadedFile $foto)
    {
        return $this->actingAs($cuenta)->post('/api/mi-cuenta/graduado/foto', ['foto' => $foto], ['Accept' => 'application/json']);
    }

    public function test_el_graduado_sube_su_foto_y_se_ve_en_el_directorio(): void
    {
        [$cuenta, $graduado] = $this->graduadoConCuenta();

        $this->subir($cuenta, UploadedFile::fake()->image('yo.jpg', 400, 400))->assertOk()->assertJsonPath('data.id', $graduado->id);

        $ruta = $graduado->fresh()->foto;
        Storage::disk('public')->assertExists($ruta);
        $this->assertStringStartsWith('graduados/', $ruta);
        $this->getJson('/api/graduados')->assertJsonPath('data.0.foto', Storage::disk('public')->url($ruta));
        $this->assertDatabaseHas('bitacora', ['detalle' => 'Mis datos de graduado: foto']);
    }

    public function test_cambiar_la_foto_borra_la_anterior_y_quitarla_la_saca_del_directorio(): void
    {
        [$cuenta, $graduado] = $this->graduadoConCuenta();
        $this->subir($cuenta, UploadedFile::fake()->image('primera.jpg', 400, 400));
        $primera = $graduado->fresh()->foto;

        $this->subir($cuenta, UploadedFile::fake()->image('segunda.png', 500, 500))->assertOk();
        Storage::disk('public')->assertMissing($primera);
        $segunda = $graduado->fresh()->foto;

        $this->actingAs($cuenta)->deleteJson('/api/mi-cuenta/graduado/foto')->assertOk()->assertJsonPath('data.foto', null);
        Storage::disk('public')->assertMissing($segunda);
        $this->getJson('/api/graduados')->assertJsonPath('data.0.foto', null);
    }

    public function test_la_foto_tiene_que_ser_una_imagen_de_tamano_razonable(): void
    {
        [$cuenta] = $this->graduadoConCuenta();

        $this->subir($cuenta, UploadedFile::fake()->create('cv.pdf', 100, 'application/pdf'))
            ->assertUnprocessable()->assertJsonValidationErrors(['foto' => 'JPG, PNG o WebP']);
        $this->subir($cuenta, UploadedFile::fake()->image('chica.jpg', 120, 120))
            ->assertUnprocessable()->assertJsonValidationErrors(['foto' => '300 × 300']);
        $this->subir($cuenta, UploadedFile::fake()->image('enorme.jpg', 400, 400)->size(5000))
            ->assertUnprocessable()->assertJsonValidationErrors(['foto' => '4 MB']);
    }

    public function test_sin_datos_guardados_no_se_sube_la_foto(): void
    {
        $this->subir($this->cuenta(), UploadedFile::fake()->image('yo.jpg', 400, 400))
            ->assertUnprocessable()->assertJsonValidationErrors(['foto' => 'Guarde primero sus datos']);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_solo_el_graduado_sube_su_foto(): void
    {
        $foto = UploadedFile::fake()->image('yo.jpg', 400, 400);
        $this->post('/api/mi-cuenta/graduado/foto', ['foto' => $foto], ['Accept' => 'application/json'])->assertUnauthorized();
        $this->subir($this->cuenta(Rol::EDITOR_COMUNICACION), $foto)->assertForbidden();
    }

    public function test_la_carrera_quita_una_foto_que_no_corresponde(): void
    {
        [$cuenta, $graduado] = $this->graduadoConCuenta();
        $this->subir($cuenta, UploadedFile::fake()->image('yo.jpg', 400, 400));
        $ruta = $graduado->fresh()->foto;

        $this->actingAs($this->cuenta(Rol::EDITOR_COMUNICACION))->deleteJson("/api/gestion/graduados/{$graduado->id}/foto")->assertForbidden();

        $this->actingAs($this->cuenta(Rol::EDITOR_INSTITUCIONAL))->deleteJson("/api/gestion/graduados/{$graduado->id}/foto")
            ->assertOk()->assertJsonPath('data.foto', null);
        Storage::disk('public')->assertMissing($ruta);
        $this->assertDatabaseHas('bitacora', ['detalle' => 'Foto de Rosa Vaca quitada del directorio']);
    }

    public function test_la_carrera_sube_la_foto_de_un_graduado(): void
    {
        [, $graduado] = $this->graduadoConCuenta();
        $foto = UploadedFile::fake()->image('carnet.jpg', 400, 500);

        $this->actingAs($this->cuenta(Rol::EDITOR_COMUNICACION))->post("/api/gestion/graduados/{$graduado->id}/foto", ['foto' => $foto], ['Accept' => 'application/json'])
            ->assertForbidden();

        $this->actingAs($this->cuenta(Rol::EDITOR_INSTITUCIONAL))->post("/api/gestion/graduados/{$graduado->id}/foto", ['foto' => $foto], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('data.foto', Storage::disk('public')->url($graduado->fresh()->foto));
        Storage::disk('public')->assertExists($graduado->fresh()->foto);
        $this->assertDatabaseHas('bitacora', ['detalle' => 'Foto de Rosa Vaca para el directorio']);
    }

    public function test_al_eliminar_el_graduado_se_borra_su_foto(): void
    {
        [$cuenta, $graduado] = $this->graduadoConCuenta();
        $this->subir($cuenta, UploadedFile::fake()->image('yo.jpg', 400, 400));
        $ruta = $graduado->fresh()->foto;

        $this->actingAs($this->cuenta(Rol::DIRECTOR))->deleteJson("/api/gestion/graduados/{$graduado->id}")->assertOk();

        Storage::disk('public')->assertMissing($ruta);
    }

    public function test_si_el_borrado_se_revierte_la_foto_se_conserva(): void
    {
        [$cuenta, $graduado] = $this->graduadoConCuenta();
        $this->subir($cuenta, UploadedFile::fake()->image('yo.jpg', 400, 400));
        $ruta = $graduado->fresh()->foto;

        try {
            DB::transaction(function () use ($graduado) {
                $graduado->fresh()->delete();
                throw new RuntimeException('Falla después de borrar');
            });
        } catch (RuntimeException) {
            // el registro vuelve con la reversión
        }

        $this->assertModelExists($graduado);
        Storage::disk('public')->assertExists($ruta);
    }

    public function test_la_carrera_tambien_cambia_la_foto_al_editar_el_graduado(): void
    {
        [$cuenta, $graduado] = $this->graduadoConCuenta();
        $this->subir($cuenta, UploadedFile::fake()->image('yo.jpg', 400, 400));
        $anterior = $graduado->fresh()->foto;

        $this->actingAs($this->cuenta(Rol::EDITOR_INSTITUCIONAL))->post("/api/gestion/graduados/{$graduado->id}", [
            '_method' => 'PUT', 'nombre_completo' => 'Rosa Vaca', 'ci' => '4455667', 'gestion_ingreso' => 'I-2017',
            'gestion_egreso' => 'II-2022', 'modalidad' => 'Proyecto de Grado', 'foto' => UploadedFile::fake()->image('carnet.jpg', 400, 500),
        ], ['Accept' => 'application/json'])->assertOk();

        Storage::disk('public')->assertMissing($anterior);
        Storage::disk('public')->assertExists($graduado->fresh()->foto);
        $this->getJson('/api/graduados')->assertJsonPath('data.0.foto', Storage::disk('public')->url($graduado->fresh()->foto));
    }
}
