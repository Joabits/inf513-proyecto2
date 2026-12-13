<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use App\Modulos\Admision\Admision;
use App\Modulos\Admision\Afiche;
use App\Modulos\Admision\Requisito;
use Database\Seeders\AdmisionSeeder;
use Database\Seeders\MenuSeeder;
use Database\Seeders\PermisoSeeder;
use Database\Seeders\RolSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/** Admisión de nuevos estudiantes: la página pública y su edición en el panel. */
class AdmisionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolSeeder::class, PermisoSeeder::class, AdmisionSeeder::class]);
    }

    private function cuenta(string $rol): User
    {
        return User::factory()->create(['rol_id' => Rol::where('slug', $rol)->value('id')]);
    }

    private function editor(): User
    {
        return $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
    }

    private function convocatoria(array $cambios = []): array
    {
        return [
            'presentacion' => 'La Carrera recibe a sus nuevos estudiantes por convocatoria.',
            'convocatoria' => 'Prueba de Suficiencia Académica (PSA) II-2027',
            'inscripcion_desde' => '2027-06-01',
            'inscripcion_hasta' => '2027-06-30',
            'costo' => '350 Bs',
            'lugar_pago' => '',
            'informes' => '',
            'enlace_convocatoria' => 'https://admision.uagrm.edu.bo/convocatoria/1000',
            'materias' => [['nombre' => 'Matemáticas'], ['nombre' => 'Lenguaje']],
            ...$cambios,
        ];
    }

    private function inscripcion(array $cambios = []): array
    {
        return [
            'nota' => 'Trae tus documentos en un folder azul.',
            'pasos' => [
                ['titulo' => 'Paga la matrícula', 'descripcion' => 'En la Caja Facultativa.', 'enlace' => ''],
                ['titulo' => 'Regístrate', 'descripcion' => '', 'enlace' => 'https://admision.uagrm.edu.bo/convocatoria/1000'],
            ],
            'requisitos' => [['nombre' => 'Cédula de identidad (copia simple).'], ['nombre' => 'Título de bachiller (copia simple).']],
            ...$cambios,
        ];
    }

    private function cambiosEnBitacora(string $recurso): ?array
    {
        $cambios = DB::table('bitacora')->where('recurso', $recurso)->orderByDesc('id')->value('cambios');

        return $cambios === null ? null : json_decode($cambios, true);
    }

    private function subirAfiche(User $quien, ?UploadedFile $imagen = null, string $descripcion = 'Afiche del CUP I-2027 con las fechas de inscripción'): TestResponse
    {
        return $this->actingAs($quien)->post('/api/gestion/admision/afiches', [
            'imagen' => $imagen ?? UploadedFile::fake()->image('afiche.jpg', 800, 1100),
            'descripcion' => $descripcion,
        ], ['Accept' => 'application/json']);
    }

    // ---------- Página pública ----------

    public function test_el_visitante_ve_la_convocatoria_vigente(): void
    {
        $this->getJson('/api/admision')
            ->assertOk()
            ->assertJsonPath('contenido.convocatoria', 'Curso Preuniversitario (CUP) I-2027')
            ->assertJsonPath('contenido.inscripcion_desde', '2026-12-10')
            ->assertJsonPath('contenido.inscripcion_hasta', '2027-01-08')
            ->assertJsonPath('contenido.costo', '700 Bs')
            ->assertJsonPath('contenido.informes', '73378271')
            ->assertJsonPath('contenido.enlace_convocatoria', 'https://admision.uagrm.edu.bo/convocatoria/982')
            ->assertJsonPath('contenido.nota', fn ($t) => str_contains($t, 'folder amarillo'))
            ->assertJsonPath('materias.*.nombre', ['Historia', 'Lenguaje', 'Matemáticas', 'Psicología'])
            ->assertJsonCount(5, 'pasos')
            ->assertJsonPath('pasos.0.titulo', 'Regístrate en la preinscripción')
            ->assertJsonPath('pasos.1.enlace', 'https://forms.gle/WU89vnBA1LPN6wMt5')
            ->assertJsonPath('pasos.4.titulo', 'Finaliza tu inscripción')
            ->assertJsonCount(5, 'requisitos')
            ->assertJsonPath('requisitos.4.nombre', 'Recibo del pago de la matrícula del CUP.')
            ->assertJsonPath('modalidades.*.nombre', ['Prueba de Suficiencia Académica (PSA)', 'Curso Preuniversitario (CUP)', 'Admisiones especiales'])
            ->assertJsonPath('afiches', [])
            ->assertJsonStructure([
                'contenido' => ['presentacion', 'convocatoria', 'inscripcion_desde', 'inscripcion_hasta', 'costo', 'lugar_pago', 'informes', 'enlace_convocatoria', 'nota'],
                'materias' => [['id', 'nombre']],
                'pasos' => [['id', 'titulo', 'descripcion', 'enlace']],
                'requisitos' => [['id', 'nombre']],
                'modalidades' => [['id', 'nombre', 'descripcion']],
            ]);
    }

    public function test_sin_contenido_la_pagina_responde_vacia(): void
    {
        Admision::query()->delete();

        $this->getJson('/api/admision')
            ->assertOk()
            ->assertExactJson(['contenido' => null, 'materias' => [], 'pasos' => [], 'requisitos' => [], 'modalidades' => [], 'afiches' => []]);
    }

    public function test_el_seeder_no_pisa_lo_que_edito_el_personal(): void
    {
        Admision::first()->update(['convocatoria' => 'Convocatoria editada por la Carrera']);
        Requisito::where('nombre', 'Formulario de preinscripción impreso.')->delete();

        $this->seed(AdmisionSeeder::class);

        $this->assertSame(1, Admision::count());
        $this->assertSame('Convocatoria editada por la Carrera', Admision::first()->convocatoria);
        $this->assertSame(4, Requisito::count());
    }

    public function test_el_buscador_encuentra_la_pagina_por_la_convocatoria_los_requisitos_y_las_modalidades(): void
    {
        $resultado = fn (string $q) => collect($this->getJson('/api/buscar?q='.urlencode($q))->assertOk()->json('grupos'))
            ->firstWhere('tipo', 'admision')['resultados'][0] ?? null;

        $convocatoria = $resultado('preuniversitario');
        $this->assertSame('Admisión', $convocatoria['titulo']);
        $this->assertSame('/admision', $convocatoria['ruta']);
        $this->assertSame('Curso Preuniversitario (CUP) I-2027', $convocatoria['meta']);

        $this->assertSame('Cédula de identidad (copia simple).', $resultado('cedula de identidad')['resumen']);
        $this->assertStringContainsString('deportistas destacados', $resultado('deportistas')['resumen']);
        $this->assertNotNull($resultado('admision'));
        $this->assertNull($resultado('zoologia'));
    }

    public function test_el_menu_tiene_la_admision_en_la_oferta_academica_y_en_el_panel(): void
    {
        $this->seed(MenuSeeder::class);

        $oferta = collect($this->getJson('/api/menu')->json('publico'))->firstWhere('titulo', 'Oferta académica');
        $this->assertSame(['titulo' => 'Admisión', 'ruta' => '/admision'], collect($oferta['hijos'][0])->only(['titulo', 'ruta'])->all());

        $contenido = collect($this->actingAs($this->editor())->getJson('/api/menu')->json('gestion'))->firstWhere('titulo', 'Contenido institucional');
        $titulos = collect($contenido['hijos'])->pluck('titulo')->all();
        $this->assertSame(array_search('Información académica', $titulos) + 1, array_search('Admisión', $titulos));
        $this->assertContains('/gestion/admision', collect($contenido['hijos'])->pluck('ruta')->all());
    }

    // ---------- Permisos ----------

    public function test_el_panel_exige_sesion_y_el_permiso_de_informacion_academica(): void
    {
        Storage::fake('public');
        $afiche = Afiche::create(['imagen' => 'admision/x.jpg', 'descripcion' => 'Afiche', 'orden' => 0]);
        $rutas = [
            ['put', '/api/gestion/admision/convocatoria'],
            ['put', '/api/gestion/admision/inscripcion'],
            ['put', '/api/gestion/admision/modalidades'],
            ['post', '/api/gestion/admision/afiches'],
            ['put', '/api/gestion/admision/afiches/orden'],
            ['patch', "/api/gestion/admision/afiches/{$afiche->id}"],
            ['delete', "/api/gestion/admision/afiches/{$afiche->id}"],
        ];

        foreach ($rutas as [$metodo, $ruta]) {
            $this->json($metodo, $ruta)->assertUnauthorized();
        }

        foreach ([Rol::EDITOR_COMUNICACION, Rol::USUARIO] as $rol) {
            $sinPermiso = $this->cuenta($rol);
            foreach ($rutas as [$metodo, $ruta]) {
                $this->actingAs($sinPermiso)->json($metodo, $ruta)->assertForbidden();
            }
            $this->app['auth']->forgetGuards();
        }

        $this->assertDatabaseHas('admision_afiches', ['id' => $afiche->id]);
        $this->actingAs($this->cuenta(Rol::DIRECTOR))->putJson('/api/gestion/admision/modalidades', ['modalidades' => []])->assertOk();
    }

    // ---------- Convocatoria ----------

    public function test_el_editor_guarda_la_convocatoria_y_queda_en_la_bitacora(): void
    {
        $editor = $this->editor();

        $this->actingAs($editor)->putJson('/api/gestion/admision/convocatoria', $this->convocatoria())
            ->assertOk()
            ->assertJsonPath('contenido.convocatoria', 'Prueba de Suficiencia Académica (PSA) II-2027')
            ->assertJsonPath('contenido.inscripcion_hasta', '2027-06-30')
            ->assertJsonPath('contenido.lugar_pago', null)
            ->assertJsonPath('contenido.informes', null)
            ->assertJsonPath('contenido.nota', fn ($t) => str_contains($t, 'folder amarillo'))
            ->assertJsonPath('materias.*.nombre', ['Matemáticas', 'Lenguaje'])
            ->assertJsonCount(5, 'pasos');

        $this->assertDatabaseHas('admision', ['user_id' => $editor->id, 'costo' => '350 Bs', 'lugar_pago' => null]);
        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'accion' => 'editar', 'recurso' => 'Admisión: convocatoria']);

        $cambios = $this->cambiosEnBitacora('Admisión: convocatoria');
        $this->assertSame(['antes' => 'Curso Preuniversitario (CUP) I-2027', 'despues' => 'Prueba de Suficiencia Académica (PSA) II-2027'], $cambios['convocatoria']);
        $this->assertSame(['antes' => '2026-12-10', 'despues' => '2027-06-01'], $cambios['inscripcion_desde']);
        $this->assertSame('Matemáticas · Lenguaje', $cambios['materias']['despues']);
        $this->assertArrayNotHasKey('user_id', $cambios);
        $this->assertArrayNotHasKey('nota', $cambios);

        // Guardar lo mismo otra vez no inventa cambios
        $this->actingAs($editor)->putJson('/api/gestion/admision/convocatoria', $this->convocatoria())->assertOk();
        $this->assertNull($this->cambiosEnBitacora('Admisión: convocatoria'));
    }

    public function test_la_convocatoria_crea_la_fila_si_no_existe(): void
    {
        Admision::query()->delete();

        $this->actingAs($this->editor())->putJson('/api/gestion/admision/convocatoria', ['convocatoria' => 'CUP I-2028', 'materias' => []])
            ->assertOk()
            ->assertJsonPath('contenido.convocatoria', 'CUP I-2028')
            ->assertJsonPath('contenido.presentacion', null)
            ->assertJsonPath('materias', []);

        $this->assertSame(1, Admision::count());
    }

    public function test_la_convocatoria_revisa_fechas_enlaces_repetidos_y_maximos(): void
    {
        $editor = $this->editor();
        $guardar = fn (array $cambios) => $this->actingAs($editor)->putJson('/api/gestion/admision/convocatoria', $this->convocatoria($cambios));

        $guardar(['inscripcion_desde' => '2027-06-30', 'inscripcion_hasta' => '2027-06-01'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['inscripcion_hasta' => 'La fecha de cierre no puede ser anterior a la de inicio.']);
        $guardar(['inscripcion_desde' => null, 'inscripcion_hasta' => '2027-06-01'])->assertOk();
        $guardar(['inscripcion_desde' => '30/06/2027'])->assertJsonValidationErrors(['inscripcion_desde' => 'Elige una fecha válida.']);

        $guardar(['enlace_convocatoria' => 'http://admision.uagrm.edu.bo/convocatoria/1000'])
            ->assertJsonValidationErrors(['enlace_convocatoria' => 'https://']);
        $guardar(['enlace_convocatoria' => 'no es un enlace'])->assertJsonValidationErrors('enlace_convocatoria');

        $guardar(['materias' => [['nombre' => 'Matemáticas'], ['nombre' => 'MATEMÁTICAS']]])
            ->assertJsonValidationErrors(['materias.1.nombre' => 'Esa materia ya está en la lista.']);
        $guardar(['materias' => array_map(fn ($i) => ['nombre' => "Materia $i"], range(1, 13))])
            ->assertJsonValidationErrors(['materias' => 'como máximo 12 materias']);
        $guardar(['materias' => [['nombre' => '']]])->assertJsonValidationErrors(['materias.0.nombre' => 'Escribe el nombre de la materia.']);

        $guardar(['presentacion' => str_repeat('a', 1501), 'convocatoria' => str_repeat('b', 151)])
            ->assertJsonValidationErrors([
                'presentacion' => 'Usa como máximo 1500 caracteres.',
                'convocatoria' => 'Usa como máximo 150 caracteres.',
            ]);

        $this->assertSame('2027-06-01', Admision::first()->inscripcion_hasta);
    }

    // ---------- Pasos y requisitos ----------

    public function test_los_pasos_y_requisitos_se_guardan_en_orden_y_quedan_en_la_bitacora(): void
    {
        $editor = $this->editor();

        $this->actingAs($editor)->putJson('/api/gestion/admision/inscripcion', $this->inscripcion())
            ->assertOk()
            ->assertJsonPath('contenido.nota', 'Trae tus documentos en un folder azul.')
            ->assertJsonPath('pasos.*.titulo', ['Paga la matrícula', 'Regístrate'])
            ->assertJsonPath('pasos.0.enlace', null)
            ->assertJsonPath('pasos.1.descripcion', null)
            ->assertJsonPath('pasos.1.enlace', 'https://admision.uagrm.edu.bo/convocatoria/1000')
            ->assertJsonPath('requisitos.*.nombre', ['Cédula de identidad (copia simple).', 'Título de bachiller (copia simple).'])
            ->assertJsonPath('contenido.convocatoria', 'Curso Preuniversitario (CUP) I-2027');

        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'accion' => 'editar', 'recurso' => 'Admisión: pasos y requisitos']);
        $cambios = $this->cambiosEnBitacora('Admisión: pasos y requisitos');
        $this->assertSame('Trae tus documentos en un folder azul.', $cambios['nota']['despues']);
        $this->assertSame('Paga la matrícula · Regístrate', $cambios['pasos']['despues']);
        $this->assertStringStartsWith('Libreta de notas', $cambios['requisitos']['antes']);
        $this->assertArrayNotHasKey('user_id', $cambios);
    }

    public function test_los_pasos_y_requisitos_revisan_enlaces_repetidos_y_maximos(): void
    {
        $editor = $this->editor();
        $guardar = fn (array $cambios) => $this->actingAs($editor)->putJson('/api/gestion/admision/inscripcion', $this->inscripcion($cambios));

        $guardar(['pasos' => [['titulo' => 'Regístrate', 'enlace' => 'http://admision.uagrm.edu.bo']]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['pasos.0.enlace' => 'https://']);
        $guardar(['pasos' => [['titulo' => '', 'descripcion' => 'Sin título']]])
            ->assertJsonValidationErrors(['pasos.0.titulo' => 'Escribe el título del paso.']);
        $guardar(['pasos' => array_map(fn ($i) => ['titulo' => "Paso $i"], range(1, 11))])
            ->assertJsonValidationErrors(['pasos' => 'como máximo 10 pasos']);

        $guardar(['requisitos' => [['nombre' => 'Cédula de identidad.'], ['nombre' => 'cédula de identidad.']]])
            ->assertJsonValidationErrors(['requisitos.1.nombre' => 'Ese requisito ya está en la lista.']);
        $guardar(['requisitos' => array_map(fn ($i) => ['nombre' => "Requisito $i"], range(1, 16))])
            ->assertJsonValidationErrors(['requisitos' => 'como máximo 15 requisitos']);

        $guardar(['nota' => str_repeat('a', 601)])->assertJsonValidationErrors(['nota' => 'Usa como máximo 600 caracteres.']);

        $this->assertSame(5, Requisito::count());
    }

    // ---------- Modalidades ----------

    public function test_las_modalidades_se_guardan_en_orden_y_quedan_en_la_bitacora(): void
    {
        $editor = $this->editor();
        $modalidades = [
            ['nombre' => 'Curso Preuniversitario (CUP)', 'descripcion' => 'Un curso de 192 horas.'],
            ['nombre' => 'Prueba de Suficiencia Académica (PSA)', 'descripcion' => 'Una evaluación.'],
        ];

        $this->actingAs($editor)->putJson('/api/gestion/admision/modalidades', ['modalidades' => $modalidades])
            ->assertOk()
            ->assertJsonPath('modalidades.*.nombre', ['Curso Preuniversitario (CUP)', 'Prueba de Suficiencia Académica (PSA)'])
            ->assertJsonPath('modalidades.0.descripcion', 'Un curso de 192 horas.');

        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'accion' => 'editar', 'recurso' => 'Admisión: modalidades']);
        $this->assertSame('Curso Preuniversitario (CUP) · Prueba de Suficiencia Académica (PSA)', $this->cambiosEnBitacora('Admisión: modalidades')['modalidades']['despues']);

        $this->actingAs($editor)->putJson('/api/gestion/admision/modalidades', ['modalidades' => array_fill(0, 7, $modalidades[0])])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['modalidades' => 'como máximo 6 modalidades']);
        $this->actingAs($editor)->putJson('/api/gestion/admision/modalidades', ['modalidades' => [['nombre' => 'PSA', 'descripcion' => '']]])
            ->assertJsonValidationErrors(['modalidades.0.descripcion' => 'Escribe en qué consiste la modalidad.']);
        $this->actingAs($editor)->putJson('/api/gestion/admision/modalidades', [])->assertJsonValidationErrors('modalidades');
    }

    // ---------- Afiches ----------

    public function test_el_editor_sube_ordena_describe_y_elimina_afiches(): void
    {
        Storage::fake('public');
        $editor = $this->editor();

        $this->subirAfiche($editor)->assertOk()->assertJsonCount(1, 'afiches');
        $respuesta = $this->subirAfiche($editor, UploadedFile::fake()->image('requisitos.png', 1080, 1350), 'Requisitos de inscripción al CUP')
            ->assertOk()
            ->assertJsonPath('afiches.1.descripcion', 'Requisitos de inscripción al CUP');
        [$primero, $segundo] = Afiche::orderBy('orden')->get();
        Storage::disk('public')->assertExists([$primero->imagen, $segundo->imagen]);
        $this->assertStringStartsWith('admision/', $segundo->imagen);
        $respuesta->assertJsonPath('afiches.1.url', Storage::disk('public')->url($segundo->imagen));
        $this->assertDatabaseHas('bitacora', ['accion' => 'crear', 'recurso' => 'Admisión: afiches', 'detalle' => 'Requisitos de inscripción al CUP']);

        // Reordenar con exactamente los ids actuales
        $this->actingAs($editor)->putJson('/api/gestion/admision/afiches/orden', ['ids' => [$segundo->id, $primero->id]])
            ->assertOk()
            ->assertJsonPath('afiches.*.id', [$segundo->id, $primero->id]);
        $this->assertDatabaseHas('bitacora', ['accion' => 'editar', 'recurso' => 'Admisión: afiches', 'detalle' => 'Orden de los afiches']);

        // Cambiar la descripción
        $this->actingAs($editor)->patchJson("/api/gestion/admision/afiches/{$primero->id}", ['descripcion' => 'Fechas del CUP I-2027'])
            ->assertOk()
            ->assertJsonPath('afiches.1.descripcion', 'Fechas del CUP I-2027');
        $this->assertDatabaseHas('bitacora', ['accion' => 'editar', 'recurso' => 'Admisión: afiches', 'detalle' => 'Fechas del CUP I-2027']);
        $this->assertSame('Fechas del CUP I-2027', $this->cambiosEnBitacora('Admisión: afiches')['descripcion']['despues']);
        $this->actingAs($editor)->patchJson("/api/gestion/admision/afiches/{$primero->id}", ['descripcion' => ''])
            ->assertJsonValidationErrors(['descripcion' => 'Describe en pocas palabras qué muestra el afiche.']);

        // Eliminar borra también la imagen
        $this->actingAs($editor)->deleteJson("/api/gestion/admision/afiches/{$segundo->id}")
            ->assertOk()
            ->assertJsonPath('afiches.*.id', [$primero->id]);
        Storage::disk('public')->assertMissing($segundo->imagen);
        Storage::disk('public')->assertExists($primero->imagen);
        $this->assertDatabaseHas('bitacora', ['accion' => 'eliminar', 'recurso' => 'Admisión: afiches', 'detalle' => 'Requisitos de inscripción al CUP']);

        $this->actingAs($editor)->deleteJson("/api/gestion/admision/afiches/{$segundo->id}")->assertNotFound();
    }

    public function test_el_orden_de_los_afiches_exige_exactamente_los_ids_actuales(): void
    {
        Storage::fake('public');
        $editor = $this->editor();
        $this->subirAfiche($editor)->assertOk();
        $this->subirAfiche($editor)->assertOk();
        [$a, $b] = Afiche::orderBy('orden')->pluck('id')->all();

        foreach ([[], [$a], [$a, $b, 999], [$a, $a], [$a, $b, $a], [$b, 999], ['x', $b]] as $ids) {
            $this->actingAs($editor)->putJson('/api/gestion/admision/afiches/orden', ['ids' => $ids])
                ->assertUnprocessable()
                ->assertJsonValidationErrors(['ids' => 'La lista cambió. Recarga la página.']);
        }
        $this->actingAs($editor)->putJson('/api/gestion/admision/afiches/orden', [])->assertJsonValidationErrors('ids');

        $this->assertSame([$a, $b], Afiche::orderBy('orden')->pluck('id')->all());
    }

    public function test_el_afiche_es_una_imagen_ancha_y_lleva_descripcion(): void
    {
        Storage::fake('public');
        $editor = $this->editor();

        $this->subirAfiche($editor, UploadedFile::fake()->image('chico.jpg', 300, 500))
            ->assertJsonValidationErrors(['imagen' => 'al menos 400 píxeles de ancho']);
        $this->subirAfiche($editor, UploadedFile::fake()->create('afiche.pdf', 50, 'application/pdf'))
            ->assertJsonValidationErrors(['imagen' => 'JPG, PNG o WebP']);
        $this->subirAfiche($editor, UploadedFile::fake()->image('pesado.jpg', 800, 1100)->size(6000))
            ->assertJsonValidationErrors(['imagen' => 'más de 5 MB']);
        $this->subirAfiche($editor, null, '  ')->assertJsonValidationErrors('descripcion');
        $this->subirAfiche($editor, null, str_repeat('a', 201))->assertJsonValidationErrors(['descripcion' => 'Usa como máximo 200 caracteres.']);

        $this->assertSame([], Storage::disk('public')->allFiles());
        $this->assertSame(0, Afiche::count());
    }

    public function test_se_suben_como_maximo_ocho_afiches(): void
    {
        Storage::fake('public');
        $editor = $this->editor();

        foreach (range(1, Afiche::MAXIMO) as $i) {
            $this->subirAfiche($editor, null, "Afiche $i")->assertOk();
        }

        $this->subirAfiche($editor, null, 'Afiche 9')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['imagen' => 'como máximo 8 afiches']);
        $this->assertSame(8, Afiche::count());
        $this->assertCount(8, Storage::disk('public')->allFiles());
        $this->getJson('/api/admision')->assertJsonPath('afiches.7.descripcion', 'Afiche 8');
    }

    public function test_sin_contenido_el_primer_afiche_crea_la_fila(): void
    {
        Storage::fake('public');
        Admision::query()->delete();

        $this->subirAfiche($this->editor())->assertOk()->assertJsonCount(1, 'afiches');
        $this->assertSame(1, Admision::count());
    }
}
