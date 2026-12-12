<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use App\Modulos\MallaCurricular\Materia;
use App\Modulos\MallaCurricular\PlanEstudios;
use Database\Seeders\MallaCurricularSeeder;
use Database\Seeders\PermisoSeeder;
use Database\Seeders\RolSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Malla curricular editable desde el panel, con varios planes de estudio (borrador, vigente y anterior). */
class MallaCurricularGestionTest extends TestCase
{
    use RefreshDatabase;

    private User $editor;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolSeeder::class, PermisoSeeder::class, MallaCurricularSeeder::class]);
        $this->editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
    }

    private function cuenta(string $rol): User
    {
        return User::factory()->create(['rol_id' => Rol::where('slug', $rol)->value('id')]);
    }

    private function vigente(): PlanEstudios
    {
        return PlanEstudios::where('codigo', '101-4')->first();
    }

    private function materia(PlanEstudios $plan, string $sigla): Materia
    {
        return $plan->materias()->where('sigla', $sigla)->firstOrFail();
    }

    /** Plan nuevo copiado del 101-4, en borrador. */
    private function copia(string $codigo = '101-5'): PlanEstudios
    {
        $id = $this->actingAs($this->editor)
            ->postJson('/api/gestion/malla/planes', ['codigo' => $codigo, 'copiar_de' => $this->vigente()->id])
            ->assertOk()
            ->json('data.id');

        return PlanEstudios::find($id);
    }

    private function datosMateria(array $cambios = []): array
    {
        return [
            'sigla' => 'adm 105', 'nombre' => 'Emprendimiento', 'semestre' => 2,
            'horas_teoricas' => 2, 'horas_practicas' => 2, 'creditos' => '', 'optativa' => false, 'prerrequisitos' => [],
            ...$cambios,
        ];
    }

    public function test_solo_el_editor_de_informacion_academica_administra_los_planes(): void
    {
        auth()->forgetGuards();
        $this->getJson('/api/gestion/malla/planes')->assertUnauthorized();
        $this->actingAs($this->cuenta(Rol::EDITOR_COMUNICACION))->getJson('/api/gestion/malla/planes')->assertForbidden();

        $this->actingAs($this->editor)->getJson('/api/gestion/malla/planes')
            ->assertOk()
            ->assertJsonPath('data.0.codigo', '101-4')
            ->assertJsonPath('data.0.estado', 'vigente')
            ->assertJsonPath('data.0.total_materias', 47);
    }

    public function test_el_plan_nuevo_copia_la_malla_y_queda_en_borrador_sin_publicarse(): void
    {
        $nuevo = $this->copia();

        $this->assertSame('borrador', $nuevo->estado);
        $this->assertSame(51, $nuevo->materias()->count());
        // Los requisitos de la copia son materias de la copia, no del plan original
        $requisitos = $this->materia($nuevo, 'ECO-150')->prerrequisitos;
        $this->assertEqualsCanonicalizing(['ECO-100', 'MAT-100'], $requisitos->pluck('sigla')->all());
        $this->assertTrue($requisitos->every(fn (Materia $m) => $m->plan_id === $nuevo->id));
        $this->assertDatabaseHas('bitacora', ['accion' => 'crear', 'recurso' => 'Malla curricular', 'detalle' => 'Plan 101-5 (copia del plan 101-4)']);

        // El visitante no ve el borrador
        $this->getJson('/api/malla-curricular')->assertJsonPath('plan.codigo', '101-4')->assertJsonCount(1, 'planes');
        $this->getJson('/api/malla-curricular?plan=101-5')->assertNotFound();

        $this->actingAs($this->editor)->postJson('/api/gestion/malla/planes', ['codigo' => '101-5'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['codigo' => 'Ya hay un plan con ese código.']);
    }

    public function test_al_publicar_el_plan_nuevo_como_vigente_el_anterior_sigue_publicado(): void
    {
        $nuevo = $this->copia();

        $this->actingAs($this->editor)->patchJson("/api/gestion/malla/planes/{$nuevo->id}/estado", ['estado' => 'vigente'])->assertOk();

        $this->assertSame('anterior', $this->vigente()->estado);
        $this->getJson('/api/malla-curricular')
            ->assertJsonPath('plan.codigo', '101-5')
            ->assertJsonPath('planes.0.codigo', '101-5')
            ->assertJsonPath('planes.1.codigo', '101-4')
            ->assertJsonPath('planes.1.estado', 'anterior');
        $this->getJson('/api/malla-curricular?plan=101-4')->assertOk()->assertJsonPath('plan.estado', 'anterior')->assertJsonCount(10, 'semestres');
        $this->assertDatabaseHas('bitacora', ['detalle' => 'Plan 101-5: publicado como vigente']);
    }

    public function test_el_plan_vigente_no_se_oculta_ni_se_elimina_y_uno_vacio_no_se_publica_como_vigente(): void
    {
        $vigente = $this->vigente();
        $this->actingAs($this->editor)->patchJson("/api/gestion/malla/planes/{$vigente->id}/estado", ['estado' => 'borrador'])
            ->assertUnprocessable()->assertJsonValidationErrors('estado');
        $this->actingAs($this->editor)->deleteJson("/api/gestion/malla/planes/{$vigente->id}")
            ->assertUnprocessable()->assertJsonValidationErrors('estado');

        $vacio = $this->actingAs($this->editor)->postJson('/api/gestion/malla/planes', ['codigo' => '2027'])->assertOk()->json('data');
        $this->assertSame([], $vacio['materias']);
        $this->actingAs($this->editor)->patchJson("/api/gestion/malla/planes/{$vacio['id']}/estado", ['estado' => 'vigente'])
            ->assertUnprocessable()->assertJsonValidationErrors(['estado' => 'Agregue las materias']);

        $this->actingAs($this->editor)->deleteJson("/api/gestion/malla/planes/{$vacio['id']}")->assertNoContent();
        $this->assertDatabaseMissing('malla_plan', ['codigo' => '2027']);
    }

    public function test_se_agrega_una_materia_con_sus_requisitos_y_se_ve_en_la_malla(): void
    {
        $plan = $this->vigente();
        $requisito = $this->materia($plan, 'ADM-100');

        $this->actingAs($this->editor)
            ->postJson("/api/gestion/malla/planes/{$plan->id}/materias", $this->datosMateria(['prerrequisitos' => [$requisito->id]]))
            ->assertOk()
            ->assertJsonPath('data.total_materias', 48);

        $nueva = $this->materia($plan, 'ADM105');
        $this->assertNull($nueva->creditos);
        $this->assertSame(5, $nueva->orden, 'va al final de su semestre');

        $segundo = collect($this->getJson('/api/malla-curricular')->json('semestres.1.materias'))->firstWhere('sigla', 'ADM105');
        $this->assertSame(['ADM-100'], $segundo['prerrequisitos']);
        $this->assertDatabaseHas('bitacora', ['accion' => 'crear', 'detalle' => 'Plan 101-4: ADM105 Emprendimiento']);
    }

    public function test_la_sigla_no_se_repite_en_el_plan_pero_si_en_otro_plan(): void
    {
        $plan = $this->vigente();
        $this->actingAs($this->editor)->postJson("/api/gestion/malla/planes/{$plan->id}/materias", $this->datosMateria(['sigla' => 'ADM-100']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['sigla' => 'Ya hay una materia con esa sigla en este plan.']);

        $vacio = PlanEstudios::find($this->actingAs($this->editor)->postJson('/api/gestion/malla/planes', ['codigo' => '2027'])->json('data.id'));
        $this->actingAs($this->editor)->postJson("/api/gestion/malla/planes/{$vacio->id}/materias", $this->datosMateria(['sigla' => 'ADM-100', 'semestre' => 1]))
            ->assertOk();
    }

    public function test_los_requisitos_son_del_mismo_plan_y_de_semestres_anteriores(): void
    {
        $plan = $this->vigente();
        $otro = $this->copia();
        $url = "/api/gestion/malla/planes/{$plan->id}/materias";

        $this->actingAs($this->editor)->postJson($url, $this->datosMateria(['prerrequisitos' => [$this->materia($plan, 'ADM-150')->id]]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['prerrequisitos' => 'ADM-150 no lo es']);

        $this->actingAs($this->editor)->postJson($url, $this->datosMateria(['prerrequisitos' => [$this->materia($otro, 'ADM-100')->id]]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('prerrequisitos.0');

        $this->actingAs($this->editor)->postJson($url, $this->datosMateria(['semestre' => 11]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['semestre' => 'El plan tiene 10 semestres']);
    }

    public function test_una_materia_no_pasa_a_un_semestre_donde_quedaria_despues_de_lo_que_habilita(): void
    {
        $plan = $this->vigente();
        $adm100 = $this->materia($plan, 'ADM-100');
        $url = "/api/gestion/malla/planes/{$plan->id}/materias/{$adm100->id}";

        $this->actingAs($this->editor)->putJson($url, $this->datosMateria(['sigla' => 'ADM-100', 'nombre' => 'Administración I', 'semestre' => 2]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['semestre' => 'ADM-150 la pide como requisito']);

        $this->actingAs($this->editor)->putJson($url, $this->datosMateria(['sigla' => 'ADM-100', 'nombre' => 'Fundamentos de Administración', 'semestre' => 1]))
            ->assertOk();
        $this->assertSame('Fundamentos de Administración', $adm100->fresh()->nombre);
        $this->assertDatabaseHas('bitacora', ['accion' => 'editar', 'detalle' => 'Plan 101-4: ADM-100 Fundamentos de Administración']);
    }

    public function test_las_materias_se_ordenan_y_al_eliminar_una_se_quita_como_requisito(): void
    {
        $plan = $this->vigente();
        $cpa100 = $this->materia($plan, 'CPA-100');

        $this->actingAs($this->editor)->patchJson("/api/gestion/malla/planes/{$plan->id}/materias/{$cpa100->id}/mover", ['direccion' => 'arriba'])->assertOk();
        $primero = collect($this->getJson('/api/malla-curricular')->json('semestres.0.materias'))->pluck('sigla')->take(2)->all();
        $this->assertSame(['CPA-100', 'ADM-100'], $primero);

        $this->actingAs($this->editor)->deleteJson("/api/gestion/malla/planes/{$plan->id}/materias/{$cpa100->id}")->assertOk();
        $this->assertSame([], $this->materia($plan, 'CPA-150')->prerrequisitos->pluck('sigla')->all());

        // Una materia de otro plan no se toca desde este
        $otro = $this->copia();
        $this->actingAs($this->editor)->deleteJson("/api/gestion/malla/planes/{$plan->id}/materias/{$this->materia($otro, 'ADM-100')->id}")->assertNotFound();
    }

    public function test_el_plan_no_se_acorta_si_quedan_materias_en_los_semestres_que_se_quitan(): void
    {
        $plan = $this->vigente();
        $datos = ['codigo' => '101-4', 'descripcion' => 'Para quienes ingresaron hasta 2026.', 'nivel' => 'Licenciatura', 'sistema' => 'Semestralizado', 'semestres' => 9];

        $this->actingAs($this->editor)->putJson("/api/gestion/malla/planes/{$plan->id}", $datos)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['semestres' => 'Hay materias en el semestre 10']);

        $this->actingAs($this->editor)->putJson("/api/gestion/malla/planes/{$plan->id}", [...$datos, 'semestres' => 10, 'titulaciones' => "  Técnico Medio \n\n Técnico Superior "])
            ->assertOk()
            ->assertJsonPath('data.descripcion', 'Para quienes ingresaron hasta 2026.')
            ->assertJsonPath('data.titulaciones', "Técnico Medio\nTécnico Superior");
    }

    public function test_el_buscador_solo_encuentra_materias_de_planes_publicados(): void
    {
        $nuevo = $this->copia();
        $this->materia($nuevo, 'ADM-100')->update(['nombre' => 'Gerencia Estratégica Digital']);

        $grupo = collect($this->getJson('/api/buscar?q=gerencia+estrategica+digital')->json('grupos'))->firstWhere('tipo', 'materia');
        $this->assertNull($grupo);

        $this->actingAs($this->editor)->patchJson("/api/gestion/malla/planes/{$this->vigente()->id}/estado", ['estado' => 'vigente']);
        $this->actingAs($this->editor)->patchJson("/api/gestion/malla/planes/{$nuevo->id}/estado", ['estado' => 'anterior'])->assertOk();

        $resultado = collect($this->getJson('/api/buscar?q=gerencia+estrategica+digital')->json('grupos'))->firstWhere('tipo', 'materia')['resultados'][0];
        $this->assertSame('/malla-curricular?plan=101-5', $resultado['ruta']);
        $this->assertStringContainsString('plan 101-5 (anterior)', $resultado['meta']);
    }
}
