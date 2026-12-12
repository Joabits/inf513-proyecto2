<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use App\Modulos\Documentos\Categoria;
use App\Modulos\Documentos\Documento;
use App\Modulos\Sgoe\Proceso;
use App\Modulos\Sgoe\Sgoe;
use Database\Seeders\DocumentoCategoriaSeeder;
use Database\Seeders\PermisoSeeder;
use Database\Seeders\RolSeeder;
use Database\Seeders\SgoeSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** Sistema de Gestión para Organizaciones Educativas (SGOE): la página pública y su edición. */
class SgoeTest extends TestCase
{
    use RefreshDatabase;

    private const TEXTOS = [
        'presentacion' => 'La Carrera implementa un sistema de gestión basado en la norma NB/ISO 21001:2025.',
        'politica' => 'La Carrera orienta su gestión educativa hacia la excelencia académica.',
        'acreditacion' => '',
        'estructura_documental' => 'Manual del sistema, fichas de proceso y procedimientos.',
        'categoria_documentos_id' => '',
    ];

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolSeeder::class, PermisoSeeder::class, DocumentoCategoriaSeeder::class, SgoeSeeder::class]);
    }

    private function cuenta(string $rol): User
    {
        return User::factory()->create(['rol_id' => Rol::where('slug', $rol)->value('id')]);
    }

    private function documento(string $titulo, Categoria $categoria, bool $publicado = true): Documento
    {
        return Documento::create([
            'titulo' => $titulo, 'categoria_id' => $categoria->id, 'archivo' => 'documentos/x.pdf', 'nombre_original' => 'x.pdf',
            'tipo' => 'pdf', 'mime' => 'application/pdf', 'tamano' => 1024, 'publicado' => $publicado,
        ]);
    }

    private function mapa(): array
    {
        return [
            'estrategico' => [['nombre' => 'Planificación estratégica']],
            'misional' => [['nombre' => 'Programación académica'], ['nombre' => 'Investigación', 'paralelo' => true]],
            'soporte' => [['nombre' => 'Servicios generales']],
        ];
    }

    public function test_el_visitante_ve_la_politica_y_el_mapa_de_procesos_de_la_carrera(): void
    {
        $this->getJson('/api/sgoe')
            ->assertOk()
            ->assertJsonPath('contenido.presentacion', fn ($t) => str_contains($t, 'NB/ISO 21001:2025'))
            ->assertJsonPath('contenido.categoria_documentos.nombre', SgoeSeeder::CATEGORIA)
            ->assertJsonCount(8, 'compromisos')
            ->assertJsonPath('compromisos.0.titulo', 'Formación profesional')
            ->assertJsonCount(4, 'procesos.estrategico')
            ->assertJsonCount(8, 'procesos.misional')
            ->assertJsonCount(4, 'procesos.soporte')
            ->assertJsonPath('procesos.misional.3.nombre', 'Graduación')
            ->assertJsonPath('procesos.misional.3.paralelo', false)
            ->assertJsonPath('procesos.misional.7.nombre', 'Seguimiento a graduados')
            ->assertJsonPath('procesos.misional.7.paralelo', true);
    }

    public function test_el_seeder_no_borra_lo_que_edito_el_personal(): void
    {
        Sgoe::first()->update(['presentacion' => 'Texto editado por la Carrera.']);
        Proceso::where('nombre', 'Graduación')->update(['nombre' => 'Titulación']);

        $this->seed(SgoeSeeder::class);

        $this->assertSame('Texto editado por la Carrera.', Sgoe::first()->presentacion);
        $this->assertSame(16, Proceso::count());
        $this->assertDatabaseHas('sgoe_procesos', ['nombre' => 'Titulación']);
        $this->assertSame(1, Categoria::where('nombre', SgoeSeeder::CATEGORIA)->count());
    }

    public function test_muestra_solo_los_documentos_publicados_de_su_categoria(): void
    {
        $sgoe = Categoria::where('nombre', SgoeSeeder::CATEGORIA)->first();
        $this->documento('Manual del SGOE', $sgoe);
        $this->documento('Ficha de proceso: Graduación', $sgoe);
        $this->documento('Borrador de procedimiento', $sgoe, publicado: false);
        $this->documento('Reglamento de becas', Categoria::where('nombre', 'Reglamentos')->first());

        $titulos = collect($this->getJson('/api/sgoe')->json('documentos'))->pluck('titulo')->all();

        $this->assertSame(['Ficha de proceso: Graduación', 'Manual del SGOE'], $titulos);
    }

    public function test_editar_los_textos_exige_el_permiso_institucional_y_queda_en_la_bitacora(): void
    {
        $this->putJson('/api/gestion/sgoe/contenido', self::TEXTOS)->assertUnauthorized();
        $this->actingAs($this->cuenta(Rol::EDITOR_COMUNICACION))->putJson('/api/gestion/sgoe/contenido', self::TEXTOS)->assertForbidden();

        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $this->actingAs($editor)->putJson('/api/gestion/sgoe/contenido', self::TEXTOS)
            ->assertOk()
            ->assertJsonPath('contenido.politica', self::TEXTOS['politica'])
            ->assertJsonPath('contenido.acreditacion', null)
            ->assertJsonPath('contenido.categoria_documentos', null)
            ->assertJsonPath('documentos', []);

        $this->assertDatabaseHas('sgoe', ['user_id' => $editor->id]);
        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'accion' => 'editar', 'recurso' => 'SGOE: textos']);

        $this->actingAs($editor)->putJson('/api/gestion/sgoe/contenido', [...self::TEXTOS, 'presentacion' => 'Corto', 'categoria_documentos_id' => 9999])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['presentacion', 'categoria_documentos_id']);
    }

    public function test_los_compromisos_se_guardan_en_orden_y_sin_titulos_repetidos(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $compromisos = [
            ['titulo' => 'Mejora continua', 'descripcion' => 'Revisión anual del sistema.'],
            ['titulo' => 'Formación profesional', 'descripcion' => 'Rediseño curricular.'],
        ];

        $this->actingAs($editor)->putJson('/api/gestion/sgoe/compromisos', ['compromisos' => $compromisos])
            ->assertOk()
            ->assertJsonCount(2, 'compromisos')
            ->assertJsonPath('compromisos.0.titulo', 'Mejora continua');
        $this->assertDatabaseHas('bitacora', ['recurso' => 'SGOE: compromisos de la política']);

        $this->actingAs($editor)->putJson('/api/gestion/sgoe/compromisos', ['compromisos' => [...$compromisos, ['titulo' => 'mejora continua', 'descripcion' => 'Otra.']]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['compromisos.2.titulo' => 'Ya hay otro compromiso con ese título.']);
    }

    public function test_el_mapa_se_guarda_por_nivel_y_solo_los_misionales_son_paralelos(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $mapa = $this->mapa();
        $mapa['soporte'][0]['paralelo'] = true;

        $this->actingAs($editor)->putJson('/api/gestion/sgoe/procesos', $mapa)
            ->assertOk()
            ->assertJsonCount(1, 'procesos.estrategico')
            ->assertJsonPath('procesos.misional.1.nombre', 'Investigación')
            ->assertJsonPath('procesos.misional.1.paralelo', true)
            ->assertJsonPath('procesos.soporte.0.paralelo', false);
        $this->assertDatabaseHas('bitacora', ['recurso' => 'SGOE: mapa de procesos']);

        $repetido = $this->mapa();
        $repetido['misional'][] = ['nombre' => 'PROGRAMACIÓN ACADÉMICA'];
        $this->actingAs($editor)->putJson('/api/gestion/sgoe/procesos', $repetido)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['misional.2.nombre']);

        $sinNivel = $this->mapa();
        unset($sinNivel['soporte']);
        $this->actingAs($editor)->putJson('/api/gestion/sgoe/procesos', $sinNivel)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['soporte']);
    }

    public function test_el_buscador_encuentra_el_sgoe_por_sus_siglas_y_sus_procesos(): void
    {
        $grupos = collect($this->getJson('/api/buscar?q=iso+21001')->assertOk()->json('grupos'));
        $this->assertSame('/sgoe', $grupos->firstWhere('tipo', 'sgoe')['resultados'][0]['ruta']);

        $procesos = collect($this->getJson('/api/buscar?q=talento+humano')->json('grupos'))->firstWhere('tipo', 'proceso_sgoe');
        $this->assertSame('Gestión del talento humano', $procesos['resultados'][0]['titulo']);
        $this->assertStringContainsString('Proceso de soporte', $procesos['resultados'][0]['meta']);
    }

    public function test_las_categorias_para_el_panel_exigen_el_permiso(): void
    {
        $this->actingAs($this->cuenta(Rol::EDITOR_COMUNICACION))->getJson('/api/gestion/sgoe/categorias')->assertForbidden();
        $this->actingAs($this->cuenta(Rol::EDITOR_INSTITUCIONAL))->getJson('/api/gestion/sgoe/categorias')
            ->assertOk()
            ->assertJsonFragment(['nombre' => SgoeSeeder::CATEGORIA]);
    }

    private function subirFoto(User $quien, UploadedFile $foto, string $descripcion = 'Docentes de la Carrera en la auditoría interna')
    {
        return $this->actingAs($quien)->post('/api/gestion/sgoe/foto', ['foto' => $foto, 'foto_descripcion' => $descripcion], ['Accept' => 'application/json']);
    }

    public function test_la_carrera_pone_la_foto_del_encabezado_y_puede_volver_a_la_predeterminada(): void
    {
        Storage::fake('public');
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $this->getJson('/api/sgoe')->assertJsonPath('contenido.foto', null);

        $this->subirFoto($editor, UploadedFile::fake()->image('auditoria.jpg', 1200, 750))->assertOk()
            ->assertJsonPath('contenido.foto_descripcion', 'Docentes de la Carrera en la auditoría interna');
        $primera = Sgoe::first()->foto;
        Storage::disk('public')->assertExists($primera);
        $this->getJson('/api/sgoe')->assertJsonPath('contenido.foto', Storage::disk('public')->url($primera));

        $this->subirFoto($editor, UploadedFile::fake()->image('otra.png', 1000, 600))->assertOk();
        Storage::disk('public')->assertMissing($primera);
        $segunda = Sgoe::first()->foto;

        $this->actingAs($editor)->deleteJson('/api/gestion/sgoe/foto')->assertOk()->assertJsonPath('contenido.foto', null)->assertJsonPath('contenido.foto_descripcion', null);
        Storage::disk('public')->assertMissing($segunda);
        $this->assertDatabaseHas('bitacora', ['recurso' => 'SGOE: foto del encabezado', 'detalle' => 'Vuelve a la foto predeterminada']);
    }

    public function test_la_foto_del_encabezado_es_grande_y_lleva_descripcion(): void
    {
        Storage::fake('public');
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);

        $this->subirFoto($editor, UploadedFile::fake()->image('chica.jpg', 800, 500))->assertJsonValidationErrors(['foto' => '960 × 600']);
        $this->subirFoto($editor, UploadedFile::fake()->create('plan.pdf', 50, 'application/pdf'))->assertJsonValidationErrors('foto');
        $this->subirFoto($editor, UploadedFile::fake()->image('ok.jpg', 1200, 750), '  ')->assertJsonValidationErrors('foto_descripcion');
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_solo_quien_edita_lo_institucional_cambia_la_foto(): void
    {
        Storage::fake('public');

        $this->subirFoto($this->cuenta(Rol::EDITOR_COMUNICACION), UploadedFile::fake()->image('a.jpg', 1200, 750))->assertForbidden();
        $this->actingAs($this->cuenta(Rol::EDITOR_COMUNICACION))->deleteJson('/api/gestion/sgoe/foto')->assertForbidden();
    }

    public function test_sin_los_textos_guardados_no_se_sube_la_foto(): void
    {
        Storage::fake('public');
        Sgoe::query()->delete();

        $this->subirFoto($this->cuenta(Rol::EDITOR_INSTITUCIONAL), UploadedFile::fake()->image('a.jpg', 1200, 750))
            ->assertJsonValidationErrors(['foto' => 'Primero guarde los textos']);
        $this->assertSame([], Storage::disk('public')->allFiles());
    }
}
