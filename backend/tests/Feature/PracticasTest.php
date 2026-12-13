<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use App\Modulos\Documentos\Categoria;
use App\Modulos\Documentos\Documento;
use App\Modulos\Vinculacion\ModalidadPractica;
use App\Modulos\Vinculacion\Practicas;
use App\Modulos\Vinculacion\RequisitoPractica;
use Database\Seeders\DocumentoCategoriaSeeder;
use Database\Seeders\PermisoSeeder;
use Database\Seeders\PracticasSeeder;
use Database\Seeders\RolSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** Pasantías y prácticas empresariales: la página pública y su edición en el panel. */
class PracticasTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolSeeder::class, PermisoSeeder::class, DocumentoCategoriaSeeder::class, PracticasSeeder::class]);
    }

    private function cuenta(string $rol): User
    {
        return User::factory()->create(['rol_id' => Rol::where('slug', $rol)->value('id')]);
    }

    private function documento(string $titulo, Categoria $categoria, bool $publicado = true): Documento
    {
        return Documento::create([
            'titulo' => $titulo, 'categoria_id' => $categoria->id, 'archivo' => 'documentos/x.docx', 'nombre_original' => 'x.docx',
            'tipo' => 'docx', 'mime' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'tamano' => 2048,
            'publicado' => $publicado,
        ]);
    }

    private function datos(array $cambios = []): array
    {
        return [
            'presentacion' => 'La Carrera promueve la inserción de sus estudiantes en el entorno empresarial.',
            'proceso' => '',
            'categoria_documentos_id' => null,
            'modalidades' => [
                ['nombre' => 'Asistidas', 'descripcion' => 'Como requisito de la materia ADM450.'],
                ['nombre' => 'Voluntarias', 'descripcion' => 'A partir del quinto semestre.'],
            ],
            'requisitos' => [['nombre' => 'Hoja de vida.'], ['nombre' => 'Histórico académico.']],
            ...$cambios,
        ];
    }

    public function test_el_visitante_ve_lo_que_entrego_la_carrera(): void
    {
        $this->getJson('/api/practicas')
            ->assertOk()
            ->assertJsonPath('contenido.presentacion', fn ($t) => str_contains($t, 'contextos organizacionales reales'))
            ->assertJsonPath('contenido.proceso', fn ($t) => str_contains($t, 'hasta la culminación de la pasantía'))
            ->assertJsonPath('contenido.categoria_documentos.nombre', PracticasSeeder::CATEGORIA)
            ->assertJsonCount(2, 'modalidades')
            ->assertJsonPath('modalidades.0.nombre', 'Voluntarias')
            ->assertJsonPath('modalidades.1.descripcion', fn ($t) => str_contains($t, 'ADM450'))
            ->assertJsonCount(5, 'requisitos')
            ->assertJsonPath('requisitos.0.nombre', fn ($t) => str_starts_with($t, 'Carta de solicitud de práctica'))
            ->assertJsonPath('requisitos.4.nombre', 'Hoja de vida.')
            ->assertJsonPath('documentos', []);
    }

    public function test_el_seeder_no_borra_lo_que_edito_el_personal(): void
    {
        Practicas::first()->update(['presentacion' => 'Texto editado por la Carrera.']);
        RequisitoPractica::where('nombre', 'Hoja de vida.')->update(['nombre' => 'Currículum vitae.']);

        $this->seed(PracticasSeeder::class);

        $this->assertSame('Texto editado por la Carrera.', Practicas::first()->presentacion);
        $this->assertSame(5, RequisitoPractica::count());
        $this->assertDatabaseHas('practicas_requisitos', ['nombre' => 'Currículum vitae.']);
        $this->assertSame(1, Categoria::where('nombre', PracticasSeeder::CATEGORIA)->count());
    }

    public function test_muestra_solo_las_cartas_modelo_publicadas_de_su_categoria(): void
    {
        $practicas = Categoria::where('nombre', PracticasSeeder::CATEGORIA)->first();
        $this->documento('Carta modelo de solicitud de práctica', $practicas);
        $this->documento('Carta de compromiso de prácticas', $practicas);
        $this->documento('Borrador de carta', $practicas, publicado: false);
        $this->documento('Reglamento de becas', Categoria::where('nombre', 'Reglamentos')->first());

        $titulos = collect($this->getJson('/api/practicas')->json('documentos'))->pluck('titulo')->all();

        $this->assertSame(['Carta de compromiso de prácticas', 'Carta modelo de solicitud de práctica'], $titulos);
    }

    public function test_el_editor_guarda_la_pagina_en_orden_y_queda_en_la_bitacora(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);

        $this->actingAs($editor)->putJson('/api/gestion/practicas', $this->datos())
            ->assertOk()
            ->assertJsonPath('contenido.proceso', null)
            ->assertJsonPath('contenido.categoria_documentos', null)
            ->assertJsonPath('modalidades.0.nombre', 'Asistidas')
            ->assertJsonCount(2, 'requisitos')
            ->assertJsonPath('requisitos.1.nombre', 'Histórico académico.');

        $this->assertDatabaseHas('practicas', ['user_id' => $editor->id]);
        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'accion' => 'editar', 'recurso' => 'Prácticas empresariales']);
        // La bitácora dice qué cambió, incluidas las listas
        $cambios = json_decode(DB::table('bitacora')->where('recurso', 'Prácticas empresariales')->value('cambios'), true);
        $this->assertNull($cambios['proceso']['despues']);
        $this->assertStringStartsWith('Asistidas', $cambios['modalidades']['despues']);
        $this->assertArrayHasKey('requisitos', $cambios);
        $this->assertArrayNotHasKey('user_id', $cambios);
    }

    public function test_el_seeder_no_vuelve_a_cargar_una_lista_que_el_personal_vacio(): void
    {
        ModalidadPractica::query()->delete();
        RequisitoPractica::query()->delete();

        $this->seed(PracticasSeeder::class);

        $this->assertSame(0, ModalidadPractica::count());
        $this->assertSame(0, RequisitoPractica::count());
    }

    public function test_el_seeder_usa_la_categoria_que_ya_existe_aunque_no_tenga_tilde(): void
    {
        // Instalación en la que el personal ya había creado la categoría a mano, sin tilde
        Practicas::query()->delete();
        ModalidadPractica::query()->delete();
        RequisitoPractica::query()->delete();
        Categoria::where('nombre', PracticasSeeder::CATEGORIA)->delete();
        $propia = Categoria::create(['nombre' => 'Practicas empresariales']);

        $this->seed(PracticasSeeder::class);

        $this->assertSame($propia->id, Practicas::sole()->categoria_documentos_id);
        $this->assertSame(1, Categoria::where('clave', Categoria::clave(PracticasSeeder::CATEGORIA))->count());
    }

    public function test_se_validan_los_datos_de_la_pagina(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);

        $this->actingAs($editor)->putJson('/api/gestion/practicas', $this->datos([
            'presentacion' => '',
            'categoria_documentos_id' => 9999,
            'modalidades' => [['nombre' => 'Voluntarias', 'descripcion' => 'x'], ['nombre' => 'VOLUNTARIAS', 'descripcion' => '']],
            'requisitos' => [['nombre' => 'Hoja de vida.'], ['nombre' => 'hoja de vida.']],
        ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'presentacion',
                'categoria_documentos_id',
                'modalidades.1.nombre' => 'Ya hay otra modalidad con ese nombre.',
                'modalidades.1.descripcion',
                'requisitos.1.nombre' => 'Ese requisito ya está en la lista.',
            ]);

        // Nada se guardó a medias
        $this->assertSame(5, RequisitoPractica::count());
    }

    public function test_editar_exige_el_permiso_de_vinculacion(): void
    {
        $this->putJson('/api/gestion/practicas', $this->datos())->assertUnauthorized();
        $this->getJson('/api/gestion/practicas/categorias')->assertUnauthorized();

        $comunicacion = $this->cuenta(Rol::EDITOR_COMUNICACION);
        $this->actingAs($comunicacion)->putJson('/api/gestion/practicas', $this->datos())->assertForbidden();
        $this->actingAs($comunicacion)->getJson('/api/gestion/practicas/categorias')->assertForbidden();

        $this->actingAs($this->cuenta(Rol::EDITOR_INSTITUCIONAL))->getJson('/api/gestion/practicas/categorias')
            ->assertOk()
            ->assertJsonFragment(['nombre' => PracticasSeeder::CATEGORIA]);
    }

    public function test_el_buscador_encuentra_la_pagina_y_sus_requisitos(): void
    {
        $grupos = collect($this->getJson('/api/buscar?q=pasantia')->assertOk()->json('grupos'));
        $this->assertSame('/practicas', $grupos->firstWhere('tipo', 'practicas')['resultados'][0]['ruta']);

        $requisitos = collect($this->getJson('/api/buscar?q=hoja+de+vida')->json('grupos'))->firstWhere('tipo', 'requisito_practica');
        $this->assertSame('Hoja de vida.', $requisitos['resultados'][0]['titulo']);
        $this->assertSame('/practicas#requisitos', $requisitos['resultados'][0]['ruta']);
    }
}
