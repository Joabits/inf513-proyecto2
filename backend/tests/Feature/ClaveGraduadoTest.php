<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use App\Modulos\Graduados\Model as Graduado;
use Database\Seeders\PermisoSeeder;
use Database\Seeders\RolSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/** Si un graduado olvidó su contraseña, quien gestiona los graduados le asigna una nueva. */
class ClaveGraduadoTest extends TestCase
{
    use RefreshDatabase;

    private const NUEVA = ['password' => 'Nueva2026x', 'password_confirmation' => 'Nueva2026x'];

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolSeeder::class, PermisoSeeder::class]);
    }

    private function cuenta(string $rol): User
    {
        return User::factory()->create(['rol_id' => Rol::where('slug', $rol)->value('id')]);
    }

    private function graduado(?User $cuenta, bool $pendiente = false): Graduado
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);

        return Graduado::create([
            'nombre_completo' => 'Rosa Vaca', 'ci' => (string) fake()->unique()->numberBetween(1000000, 9999999), 'gestion_ingreso' => 'I-2017', 'gestion_egreso' => 'II-2022',
            'modalidad' => 'Proyecto de Grado', 'cuenta_id' => $cuenta?->id, 'user_id' => $editor->id, 'solicitud_pendiente' => $pendiente,
        ]);
    }

    private function cambiar(User $quien, Graduado $graduado, array $datos = self::NUEVA)
    {
        return $this->actingAs($quien)->putJson("/api/gestion/graduados/{$graduado->id}/clave", $datos);
    }

    public function test_la_carrera_asigna_una_contrasena_nueva_al_graduado(): void
    {
        $cuenta = $this->cuenta(Rol::USUARIO);
        $graduado = $this->graduado($cuenta);

        $this->cambiar($this->cuenta(Rol::EDITOR_INSTITUCIONAL), $graduado)->assertNoContent();

        $this->assertTrue(Hash::check('Nueva2026x', $cuenta->fresh()->password));
        $this->assertDatabaseHas('bitacora', ['accion' => 'cambiar_clave', 'detalle' => $cuenta->email]);
        $this->assertDatabaseMissing('bitacora', ['detalle' => 'Nueva2026x']);
    }

    public function test_solo_quien_gestiona_graduados_puede_hacerlo(): void
    {
        $graduado = $this->graduado($this->cuenta(Rol::USUARIO));

        $this->putJson("/api/gestion/graduados/{$graduado->id}/clave", self::NUEVA)->assertUnauthorized();
        $this->cambiar($this->cuenta(Rol::EDITOR_COMUNICACION), $graduado)->assertForbidden();
        $this->cambiar($this->cuenta(Rol::USUARIO), $graduado)->assertForbidden();
    }

    public function test_no_sirve_para_cuentas_del_personal_ni_para_graduados_sin_cuenta(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $director = $this->cuenta(Rol::DIRECTOR);
        $claveDirector = $director->password;

        $this->cambiar($editor, $this->graduado($director))->assertUnprocessable()->assertJsonValidationErrors(['password' => 'no tiene una cuenta de graduado']);
        $this->cambiar($editor, $this->graduado(null))->assertUnprocessable()->assertJsonValidationErrors(['password' => 'Créela desde Editar']);

        $this->assertSame($claveDirector, $director->fresh()->password);
    }

    public function test_la_contrasena_cumple_las_mismas_reglas_que_en_usuarios(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $graduado = $this->graduado($this->cuenta(Rol::USUARIO));

        $this->cambiar($editor, $graduado, ['password' => 'corta1', 'password_confirmation' => 'corta1'])->assertJsonValidationErrors('password');
        $this->cambiar($editor, $graduado, ['password' => 'Nueva2026x', 'password_confirmation' => 'Otra2026x'])->assertJsonValidationErrors('password');
    }

    public function test_no_asigna_contrasena_a_una_solicitud_pendiente(): void
    {
        $cuenta = $this->cuenta(Rol::USUARIO);
        $cuenta->update(['activo' => false]);
        $clave = $cuenta->password;

        $this->cambiar($this->cuenta(Rol::EDITOR_INSTITUCIONAL), $this->graduado($cuenta, pendiente: true))
            ->assertUnprocessable()->assertJsonValidationErrors(['password' => 'Apruebe primero su solicitud de cuenta.']);

        $this->assertSame($clave, $cuenta->fresh()->password);
    }
}
