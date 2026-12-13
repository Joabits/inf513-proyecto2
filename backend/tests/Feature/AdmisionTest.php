<?php

namespace Tests\Feature;

use App\Models\Permiso;
use App\Models\Rol;
use App\Models\User;
use App\Modulos\Admision\Admision;
use App\Modulos\Admision\Afiche;
use App\Modulos\Admision\Convocatoria;
use App\Modulos\Admision\MateriaExamen;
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

/** Admisión de nuevos estudiantes: la página pública, sus dos convocatorias (CUP y PSA) y su edición en el panel. */
class AdmisionTest extends TestCase
{
    use RefreshDatabase;

    private const PANEL = '/api/gestion/admision';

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

    private function cup(): Convocatoria
    {
        return Convocatoria::where('modalidad', 'cup')->firstOrFail();
    }

    private function psa(): Convocatoria
    {
        return Convocatoria::where('modalidad', 'psa')->firstOrFail();
    }

    private function convocatoria(array $cambios = []): array
    {
        return [
            'nombre' => 'Prueba de Suficiencia Académica (PSA) II-2027',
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

    private function guardar(User $quien, string $modalidad, array $cambios = []): TestResponse
    {
        return $this->actingAs($quien)->putJson(self::PANEL."/convocatorias/{$modalidad}", $this->convocatoria($cambios));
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

    private function subirAfiche(User $quien, string $modalidad = 'cup', ?UploadedFile $imagen = null, string $descripcion = 'Afiche del CUP I-2027 con las fechas de inscripción'): TestResponse
    {
        return $this->actingAs($quien)->post(self::PANEL."/convocatorias/{$modalidad}/afiches", [
            'imagen' => $imagen ?? UploadedFile::fake()->image('afiche.jpg', 800, 1100),
            'descripcion' => $descripcion,
        ], ['Accept' => 'application/json']);
    }

    /** Publica el PSA con sus fechas, directo en la base. */
    private function publicarPsa(array $cambios = []): void
    {
        $this->psa()->update(['inscripcion_desde' => '2027-02-20', 'inscripcion_hasta' => '2027-03-12', 'publicada' => true, ...$cambios]);
    }

    // ---------- Página pública ----------

    public function test_el_visitante_ve_la_pagina_y_solo_la_convocatoria_publicada(): void
    {
        $this->getJson('/api/admision')
            ->assertOk()
            ->assertJsonPath('contenido', fn (array $c) => array_keys($c) === ['presentacion', 'nota'])
            ->assertJsonPath('contenido.nota', fn ($t) => str_contains($t, 'folder amarillo'))
            ->assertJsonCount(1, 'convocatorias')
            ->assertJsonPath('convocatorias.0.modalidad', 'cup')
            ->assertJsonPath('convocatorias.0.nombre', 'Curso Preuniversitario (CUP) I-2027')
            ->assertJsonPath('convocatorias.0.inscripcion_desde', '2026-12-10')
            ->assertJsonPath('convocatorias.0.inscripcion_hasta', '2027-01-08')
            ->assertJsonPath('convocatorias.0.costo', '700 Bs')
            ->assertJsonPath('convocatorias.0.informes', '73378271')
            ->assertJsonPath('convocatorias.0.enlace_convocatoria', 'https://admision.uagrm.edu.bo/convocatoria/982')
            ->assertJsonPath('convocatorias.0.publicada', true)
            ->assertJsonPath('convocatorias.0.en_portada', true)
            ->assertJsonPath('convocatorias.0.materias.*.nombre', ['Historia', 'Lenguaje', 'Matemáticas', 'Psicología'])
            ->assertJsonPath('convocatorias.0.afiches', [])
            ->assertJsonCount(5, 'pasos')
            ->assertJsonPath('pasos.0.titulo', 'Regístrate en la preinscripción')
            ->assertJsonPath('pasos.1.enlace', 'https://forms.gle/WU89vnBA1LPN6wMt5')
            ->assertJsonPath('pasos.4.titulo', 'Finaliza tu inscripción')
            ->assertJsonCount(5, 'requisitos')
            ->assertJsonPath('requisitos.4.nombre', 'Recibo del pago de la matrícula (valorado).')
            ->assertJsonPath('modalidades.*.nombre', ['Prueba de Suficiencia Académica (PSA)', 'Curso Preuniversitario (CUP)', 'Admisiones especiales'])
            ->assertJsonStructure([
                'contenido' => ['presentacion', 'nota'],
                'convocatorias' => [[
                    'id', 'modalidad', 'nombre', 'inscripcion_desde', 'inscripcion_hasta', 'costo', 'lugar_pago', 'informes',
                    'enlace_convocatoria', 'publicada', 'en_portada', 'materias' => [['id', 'nombre']], 'afiches',
                ]],
                'pasos' => [['id', 'titulo', 'descripcion', 'enlace']],
                'requisitos' => [['id', 'nombre']],
                'modalidades' => [['id', 'nombre', 'descripcion']],
            ])
            ->assertJsonMissingPath('materias')
            ->assertJsonMissingPath('afiches');

        // Publicado el PSA, salen las dos en orden: CUP y PSA
        $this->publicarPsa();
        $this->getJson('/api/admision')->assertJsonPath('convocatorias.*.modalidad', ['cup', 'psa']);

        // Despublicado el CUP, queda solo el PSA
        $this->cup()->update(['publicada' => false]);
        $this->getJson('/api/admision')
            ->assertJsonPath('convocatorias.*.modalidad', ['psa'])
            ->assertJsonPath('convocatorias.0.nombre', 'Prueba de Suficiencia Académica (PSA) I-2027');
    }

    public function test_sin_contenido_la_pagina_responde_vacia(): void
    {
        Admision::query()->delete();
        Convocatoria::query()->delete();

        $this->getJson('/api/admision')
            ->assertOk()
            ->assertExactJson(['contenido' => null, 'convocatorias' => [], 'pasos' => [], 'requisitos' => [], 'modalidades' => []]);

        // Y la portada no muestra avisos de admisión
        $this->getJson('/api/inicio')->assertOk()->assertJsonPath('secciones.admision', []);
    }

    public function test_el_seeder_crea_el_psa_como_borrador(): void
    {
        $this->assertSame(['cup', 'psa'], Convocatoria::ordenar(Convocatoria::all())->pluck('modalidad')->all());
        $this->assertTrue($this->cup()->publicada);

        $psa = $this->psa();
        $this->assertFalse($psa->publicada);
        $this->assertTrue($psa->en_portada);
        $this->assertSame('Prueba de Suficiencia Académica (PSA) I-2027', $psa->nombre);
        $this->assertNull($psa->inscripcion_desde);
        $this->assertNull($psa->inscripcion_hasta);
        $this->assertNull($psa->costo);
        $this->assertNull($psa->enlace_convocatoria);
        $this->assertSame('Caja Facultativa de la FCEE', $psa->lugar_pago);
        $this->assertSame('73378271', $psa->informes);
        $this->assertSame(['Historia', 'Lenguaje', 'Matemáticas', 'Psicología'], $psa->materias->pluck('nombre')->all());
        $this->assertSame(8, MateriaExamen::count());
    }

    public function test_el_seeder_no_pisa_lo_que_edito_el_personal(): void
    {
        $this->cup()->update(['nombre' => 'Convocatoria editada por la Carrera']);
        $this->psa()->update(['nombre' => 'PSA editado', 'publicada' => true, 'inscripcion_hasta' => '2027-03-12']);
        $this->psa()->materias()->delete();
        Requisito::where('nombre', 'Formulario de preinscripción impreso.')->delete();

        $this->seed(AdmisionSeeder::class);

        $this->assertSame(1, Admision::count());
        $this->assertSame(2, Convocatoria::count());
        $this->assertSame('Convocatoria editada por la Carrera', $this->cup()->nombre);
        $this->assertSame('PSA editado', $this->psa()->nombre);
        $this->assertTrue($this->psa()->publicada);
        $this->assertSame(0, $this->psa()->materias()->count());
        $this->assertSame(4, Requisito::count());

        // Si falta una convocatoria, la siembra sin tocar la otra
        $this->psa()->delete();
        $this->seed(AdmisionSeeder::class);
        $this->assertFalse($this->psa()->publicada);
        $this->assertSame('Convocatoria editada por la Carrera', $this->cup()->nombre);
    }

    public function test_el_buscador_encuentra_la_pagina_por_las_convocatorias_publicadas_los_requisitos_y_las_modalidades(): void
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

        // El nombre de una convocatoria publicada se encuentra; el de un borrador, no
        $this->cup()->update(['nombre' => 'CUP de invierno Omega']);
        $this->psa()->update(['nombre' => 'PSA extraordinaria Zeta']);
        $this->assertSame('CUP de invierno Omega', $resultado('omega')['resumen']);
        $this->assertNull($resultado('zeta'));

        $this->publicarPsa();
        $this->assertSame('PSA extraordinaria Zeta', $resultado('zeta')['resumen']);
        $this->assertSame('CUP de invierno Omega', $resultado('zeta')['meta']);

        // Sin el CUP publicado, la meta es el PSA; sin ninguna, no hay meta
        $this->cup()->update(['publicada' => false]);
        $this->assertNull($resultado('omega'));
        $this->assertSame('PSA extraordinaria Zeta', $resultado('admision')['meta']);
        $this->psa()->update(['publicada' => false]);
        $this->assertNull($resultado('admision')['meta']);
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
        $afiche = $this->cup()->afiches()->create(['imagen' => 'admision/x.jpg', 'descripcion' => 'Afiche', 'orden' => 0]);
        $rutas = [
            ['get', self::PANEL],
            ['put', self::PANEL.'/convocatorias/cup'],
            ['put', self::PANEL.'/convocatorias/psa'],
            ['put', self::PANEL.'/inscripcion'],
            ['put', self::PANEL.'/presentacion-modalidades'],
            ['post', self::PANEL.'/convocatorias/cup/afiches'],
            ['put', self::PANEL.'/convocatorias/psa/afiches/orden'],
            ['patch', self::PANEL."/afiches/{$afiche->id}"],
            ['delete', self::PANEL."/afiches/{$afiche->id}"],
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
        $director = $this->cuenta(Rol::DIRECTOR);
        $this->actingAs($director)->getJson(self::PANEL)->assertOk();
        $this->actingAs($director)->putJson(self::PANEL.'/presentacion-modalidades', ['modalidades' => []])->assertOk();
    }

    public function test_con_permiso_de_solo_ver_se_lee_el_panel_pero_no_se_edita(): void
    {
        $rol = Rol::create(['slug' => 'solo_ver', 'nombre' => 'Solo ver', 'descripcion' => 'Prueba']);
        $rol->permisos()->sync(Permiso::where('slug', 'informacion_academica.ver')->pluck('id'));
        $lector = User::factory()->create(['rol_id' => $rol->id]);

        $this->actingAs($lector)->getJson(self::PANEL)->assertOk()->assertJsonPath('convocatorias.*.modalidad', ['cup', 'psa']);
        $this->guardar($lector, 'psa')->assertForbidden();
        $this->actingAs($lector)->putJson(self::PANEL.'/inscripcion', $this->inscripcion())->assertForbidden();
        $this->assertSame('Prueba de Suficiencia Académica (PSA) I-2027', $this->psa()->nombre);
    }

    // ---------- Panel ----------

    public function test_el_panel_trae_las_dos_convocatorias_publicadas_o_no(): void
    {
        $this->actingAs($this->editor())->getJson(self::PANEL)
            ->assertOk()
            ->assertJsonPath('convocatorias.*.modalidad', ['cup', 'psa'])
            ->assertJsonPath('convocatorias.*.publicada', [true, false])
            ->assertJsonPath('convocatorias.1.nombre', 'Prueba de Suficiencia Académica (PSA) I-2027')
            ->assertJsonPath('convocatorias.1.materias.*.nombre', ['Historia', 'Lenguaje', 'Matemáticas', 'Psicología'])
            ->assertJsonPath('contenido.nota', fn ($t) => str_contains($t, 'folder amarillo'))
            ->assertJsonCount(5, 'pasos')
            ->assertJsonCount(3, 'modalidades');
    }

    public function test_el_panel_crea_las_convocatorias_que_faltan(): void
    {
        Convocatoria::query()->delete();

        $this->actingAs($this->editor())->getJson(self::PANEL)
            ->assertOk()
            ->assertJsonPath('convocatorias.*.modalidad', ['cup', 'psa'])
            ->assertJsonPath('convocatorias.0.nombre', null)
            ->assertJsonPath('convocatorias.*.publicada', [false, false])
            ->assertJsonPath('convocatorias.*.en_portada', [true, true])
            ->assertJsonPath('convocatorias.*.materias', [[], []])
            ->assertJsonPath('convocatorias.*.afiches', [[], []]);
        $this->assertSame(2, Convocatoria::count());

        // Volver a leerlo no crea más
        $this->actingAs($this->editor())->getJson(self::PANEL)->assertOk();
        $this->assertSame(2, Convocatoria::count());
        $this->getJson('/api/admision')->assertJsonPath('convocatorias', []);
    }

    // ---------- Convocatorias ----------

    public function test_el_editor_guarda_cada_convocatoria_y_queda_en_la_bitacora(): void
    {
        $editor = $this->editor();

        $this->guardar($editor, 'cup', ['nombre' => 'Curso Preuniversitario (CUP) II-2027'])
            ->assertOk()
            ->assertJsonPath('convocatorias.*.modalidad', ['cup', 'psa'])
            ->assertJsonPath('convocatorias.0.nombre', 'Curso Preuniversitario (CUP) II-2027')
            ->assertJsonPath('convocatorias.0.inscripcion_hasta', '2027-06-30')
            ->assertJsonPath('convocatorias.0.lugar_pago', null)
            ->assertJsonPath('convocatorias.0.informes', null)
            ->assertJsonPath('convocatorias.0.publicada', true)
            ->assertJsonPath('convocatorias.0.materias.*.nombre', ['Matemáticas', 'Lenguaje'])
            ->assertJsonPath('convocatorias.1.materias.*.nombre', ['Historia', 'Lenguaje', 'Matemáticas', 'Psicología'])
            ->assertJsonPath('contenido.nota', fn ($t) => str_contains($t, 'folder amarillo'))
            ->assertJsonCount(5, 'pasos');

        $this->assertDatabaseHas('admision_convocatorias', ['modalidad' => 'cup', 'user_id' => $editor->id, 'costo' => '350 Bs', 'lugar_pago' => null]);
        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'accion' => 'editar', 'recurso' => 'Admisión: convocatoria del CUP']);

        $cambios = $this->cambiosEnBitacora('Admisión: convocatoria del CUP');
        $this->assertSame(['antes' => 'Curso Preuniversitario (CUP) I-2027', 'despues' => 'Curso Preuniversitario (CUP) II-2027'], $cambios['nombre']);
        $this->assertSame(['antes' => '2026-12-10', 'despues' => '2027-06-01'], $cambios['inscripcion_desde']);
        $this->assertSame('Matemáticas · Lenguaje', $cambios['materias']['despues']);
        foreach (['user_id', 'publicada', 'en_portada', 'modalidad'] as $campo) {
            $this->assertArrayNotHasKey($campo, $cambios);
        }

        // Guardar lo mismo otra vez no inventa cambios
        $this->guardar($editor, 'cup', ['nombre' => 'Curso Preuniversitario (CUP) II-2027'])->assertOk();
        $this->assertNull($this->cambiosEnBitacora('Admisión: convocatoria del CUP'));

        // El PSA se guarda aparte, con su propia bitácora, sin tocar el CUP
        $this->guardar($editor, 'psa', ['materias' => [['nombre' => 'Matemáticas']]])
            ->assertOk()
            ->assertJsonPath('convocatorias.1.nombre', 'Prueba de Suficiencia Académica (PSA) II-2027')
            ->assertJsonPath('convocatorias.1.costo', '350 Bs')
            ->assertJsonPath('convocatorias.1.publicada', false)
            ->assertJsonPath('convocatorias.1.materias.*.nombre', ['Matemáticas'])
            ->assertJsonPath('convocatorias.0.nombre', 'Curso Preuniversitario (CUP) II-2027')
            ->assertJsonPath('convocatorias.0.materias.*.nombre', ['Matemáticas', 'Lenguaje']);

        $cambios = $this->cambiosEnBitacora('Admisión: convocatoria del PSA');
        $this->assertSame(['antes' => 'Prueba de Suficiencia Académica (PSA) I-2027', 'despues' => 'Prueba de Suficiencia Académica (PSA) II-2027'], $cambios['nombre']);
        $this->assertSame(['antes' => 'Historia · Lenguaje · Matemáticas · Psicología', 'despues' => 'Matemáticas'], $cambios['materias']);
        $this->assertSame(3, MateriaExamen::count());

        // Sin publicar no sale en la página pública
        $this->getJson('/api/admision')->assertJsonPath('convocatorias.*.modalidad', ['cup']);
    }

    public function test_la_convocatoria_se_crea_si_no_existe(): void
    {
        Convocatoria::query()->delete();

        $this->actingAs($this->editor())->putJson(self::PANEL.'/convocatorias/psa', ['nombre' => 'PSA I-2028', 'materias' => []])
            ->assertOk()
            ->assertJsonPath('convocatorias.1.nombre', 'PSA I-2028')
            ->assertJsonPath('convocatorias.1.publicada', false)
            ->assertJsonPath('convocatorias.1.en_portada', true)
            ->assertJsonPath('convocatorias.0.nombre', null);

        $this->assertSame(2, Convocatoria::count());
        // Una convocatoria recién creada no inventa cambios en los interruptores
        $this->assertSame(['nombre'], array_keys($this->cambiosEnBitacora('Admisión: convocatoria del PSA')));
    }

    public function test_una_modalidad_que_no_existe_responde_404(): void
    {
        Storage::fake('public');
        $editor = $this->editor();

        foreach (['otra', 'CUP', 'cup1'] as $modalidad) {
            $this->guardar($editor, $modalidad)->assertNotFound();
            $this->subirAfiche($editor, $modalidad)->assertNotFound();
            $this->actingAs($editor)->putJson(self::PANEL."/convocatorias/{$modalidad}/afiches/orden", ['ids' => []])->assertNotFound();
        }

        // Las rutas de antes ya no existen
        $this->actingAs($editor)->putJson(self::PANEL.'/convocatoria', $this->convocatoria())->assertNotFound();
        $this->actingAs($editor)->putJson(self::PANEL.'/modalidades', ['modalidades' => []])->assertNotFound();

        $this->assertSame(2, Convocatoria::count());
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_publicar_exige_el_nombre_y_la_fecha_de_cierre(): void
    {
        $editor = $this->editor();

        // El PSA es un borrador: se guarda sin nombre ni fechas
        $this->guardar($editor, 'psa', ['nombre' => '  ', 'inscripcion_desde' => null, 'inscripcion_hasta' => null])->assertOk();

        $this->guardar($editor, 'psa', ['nombre' => '', 'publicada' => true])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nombre' => 'Para publicar la convocatoria, escribe su nombre.'])
            ->assertJsonMissingValidationErrors('inscripcion_hasta');
        $this->guardar($editor, 'psa', ['inscripcion_desde' => null, 'inscripcion_hasta' => null, 'publicada' => true])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['inscripcion_hasta' => 'Para publicar la convocatoria, elige la fecha de cierre.'])
            ->assertJsonMissingValidationErrors('nombre');
        $this->guardar($editor, 'psa', ['nombre' => null, 'inscripcion_hasta' => '', 'publicada' => '1'])
            ->assertJsonValidationErrors(['nombre', 'inscripcion_hasta']);
        $this->assertFalse($this->psa()->publicada);

        $this->guardar($editor, 'psa', ['publicada' => true])->assertOk()->assertJsonPath('convocatorias.1.publicada', true);
        $this->getJson('/api/admision')->assertJsonPath('convocatorias.*.modalidad', ['cup', 'psa']);
        $this->assertSame(['antes' => false, 'despues' => true], $this->cambiosEnBitacora('Admisión: convocatoria del PSA')['publicada']);

        // Si ya está publicada y el formulario no manda el interruptor, sigue publicada: también exige los dos datos
        $this->guardar($editor, 'cup', ['nombre' => null])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['nombre' => 'Para publicar la convocatoria, escribe su nombre.']);

        // Despublicada, ya no hacen falta
        $this->guardar($editor, 'cup', ['nombre' => null, 'inscripcion_hasta' => null, 'publicada' => false])->assertOk();
        $this->getJson('/api/admision')->assertJsonPath('convocatorias.*.modalidad', ['psa']);
        $this->assertNull($this->cup()->nombre);
    }

    public function test_los_interruptores_no_inventan_cambios_en_la_bitacora(): void
    {
        $editor = $this->editor();
        $aviso = fn () => $this->getJson('/api/inicio')->assertOk()->json('secciones.admision');
        $guardar = fn (array $cambios = []) => $this->guardar($editor, 'cup', $cambios);
        $recurso = 'Admisión: convocatoria del CUP';
        $this->travelTo('2027-06-10 10:00:00');

        // Si el formulario no los manda, se conservan
        $guardar()->assertOk()->assertJsonPath('convocatorias.0.publicada', true)->assertJsonPath('convocatorias.0.en_portada', true);
        $this->assertCount(1, $aviso());
        $this->assertArrayNotHasKey('publicada', $this->cambiosEnBitacora($recurso));
        $this->assertArrayNotHasKey('en_portada', $this->cambiosEnBitacora($recurso));

        // Mandar el mismo valor, como true o como 1, no es un cambio
        $guardar(['publicada' => true, 'en_portada' => true])->assertOk();
        $this->assertNull($this->cambiosEnBitacora($recurso));
        $guardar(['publicada' => 1, 'en_portada' => '1'])->assertOk();
        $this->assertNull($this->cambiosEnBitacora($recurso));

        $guardar(['en_portada' => false])->assertOk()->assertJsonPath('convocatorias.0.en_portada', false);
        $this->assertSame([], $aviso());
        $this->assertSame(['en_portada' => ['antes' => true, 'despues' => false]], $this->cambiosEnBitacora($recurso));

        // Guardar igual no inventa cambios, y omitirlo no lo vuelve a encender
        $guardar(['en_portada' => 0])->assertOk();
        $this->assertNull($this->cambiosEnBitacora($recurso));
        $guardar()->assertOk()->assertJsonPath('convocatorias.0.en_portada', false);
        $this->assertNull($this->cambiosEnBitacora($recurso));
        $this->assertSame([], $aviso());

        $guardar(['en_portada' => true])->assertOk();
        $this->assertSame('abierta', $aviso()[0]['estado']);
        $this->assertSame(['en_portada' => ['antes' => false, 'despues' => true]], $this->cambiosEnBitacora($recurso));

        $guardar(['publicada' => false])->assertOk()->assertJsonPath('convocatorias.0.publicada', false);
        $this->assertSame(['publicada' => ['antes' => true, 'despues' => false]], $this->cambiosEnBitacora($recurso));
        $this->assertSame([], $aviso());

        $guardar(['en_portada' => 'quizás', 'publicada' => 'tal vez'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['en_portada', 'publicada' => 'Indica si la convocatoria está publicada.']);
    }

    public function test_la_convocatoria_revisa_fechas_enlaces_repetidos_y_maximos(): void
    {
        $editor = $this->editor();
        $guardar = fn (array $cambios) => $this->guardar($editor, 'psa', $cambios);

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
        $this->actingAs($editor)->putJson(self::PANEL.'/convocatorias/psa', ['nombre' => 'PSA'])
            ->assertJsonValidationErrors(['materias' => 'Envía la lista de materias, aunque esté vacía.']);

        $guardar(['nombre' => str_repeat('b', 151), 'costo' => str_repeat('c', 101)])
            ->assertJsonValidationErrors([
                'nombre' => 'Usa como máximo 150 caracteres.',
                'costo' => 'Usa como máximo 100 caracteres.',
            ]);

        $this->assertSame('2027-06-01', $this->psa()->inscripcion_hasta);
    }

    // ---------- Pasos y requisitos ----------

    public function test_los_pasos_y_requisitos_se_guardan_en_orden_y_quedan_en_la_bitacora(): void
    {
        $editor = $this->editor();

        $this->actingAs($editor)->putJson(self::PANEL.'/inscripcion', $this->inscripcion())
            ->assertOk()
            ->assertJsonPath('contenido.nota', 'Trae tus documentos en un folder azul.')
            ->assertJsonPath('pasos.*.titulo', ['Paga la matrícula', 'Regístrate'])
            ->assertJsonPath('pasos.0.enlace', null)
            ->assertJsonPath('pasos.1.descripcion', null)
            ->assertJsonPath('pasos.1.enlace', 'https://admision.uagrm.edu.bo/convocatoria/1000')
            ->assertJsonPath('requisitos.*.nombre', ['Cédula de identidad (copia simple).', 'Título de bachiller (copia simple).'])
            ->assertJsonPath('convocatorias.*.modalidad', ['cup', 'psa']);

        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'accion' => 'editar', 'recurso' => 'Admisión: pasos y requisitos']);
        $cambios = $this->cambiosEnBitacora('Admisión: pasos y requisitos');
        $this->assertSame('Trae tus documentos en un folder azul.', $cambios['nota']['despues']);
        $this->assertSame('Paga la matrícula · Regístrate', $cambios['pasos']['despues']);
        $this->assertStringStartsWith('Libreta de notas', $cambios['requisitos']['antes']);
        $this->assertArrayNotHasKey('user_id', $cambios);
        $this->assertArrayNotHasKey('presentacion', $cambios);
    }

    public function test_los_pasos_y_requisitos_revisan_enlaces_repetidos_y_maximos(): void
    {
        $editor = $this->editor();
        $guardar = fn (array $cambios) => $this->actingAs($editor)->putJson(self::PANEL.'/inscripcion', $this->inscripcion($cambios));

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

    // ---------- Presentación y modalidades ----------

    public function test_la_presentacion_y_las_modalidades_se_guardan_y_quedan_en_la_bitacora(): void
    {
        $editor = $this->editor();
        $modalidades = [
            ['nombre' => 'Curso Preuniversitario (CUP)', 'descripcion' => 'Un curso de 192 horas.'],
            ['nombre' => 'Prueba de Suficiencia Académica (PSA)', 'descripcion' => 'Una evaluación.'],
        ];
        $guardar = fn (array $datos) => $this->actingAs($editor)->putJson(self::PANEL.'/presentacion-modalidades', $datos);

        $guardar(['presentacion' => "  La Carrera recibe a sus nuevos estudiantes.\r\n\r\n\r\n\r\nPor convocatoria.  ", 'modalidades' => $modalidades])
            ->assertOk()
            ->assertJsonPath('contenido.presentacion', "La Carrera recibe a sus nuevos estudiantes.\n\nPor convocatoria.")
            ->assertJsonPath('contenido.nota', fn ($t) => str_contains($t, 'folder amarillo'))
            ->assertJsonPath('modalidades.*.nombre', ['Curso Preuniversitario (CUP)', 'Prueba de Suficiencia Académica (PSA)'])
            ->assertJsonPath('modalidades.0.descripcion', 'Un curso de 192 horas.')
            ->assertJsonPath('convocatorias.*.modalidad', ['cup', 'psa']);

        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'accion' => 'editar', 'recurso' => 'Admisión: presentación y modalidades']);
        $cambios = $this->cambiosEnBitacora('Admisión: presentación y modalidades');
        $this->assertSame("La Carrera recibe a sus nuevos estudiantes.\n\nPor convocatoria.", $cambios['presentacion']['despues']);
        $this->assertSame('Curso Preuniversitario (CUP) · Prueba de Suficiencia Académica (PSA)', $cambios['modalidades']['despues']);
        $this->assertArrayNotHasKey('user_id', $cambios);
        $this->assertArrayNotHasKey('nota', $cambios);

        // Sin la presentación en el formulario, se conserva; vacía queda en null
        $guardar(['modalidades' => $modalidades])->assertOk()->assertJsonPath('contenido.presentacion', fn ($t) => str_starts_with($t, 'La Carrera recibe'));
        $this->assertNull($this->cambiosEnBitacora('Admisión: presentación y modalidades'));
        $guardar(['presentacion' => '   ', 'modalidades' => $modalidades])->assertOk()->assertJsonPath('contenido.presentacion', null);

        $guardar(['presentacion' => str_repeat('a', 1501), 'modalidades' => array_fill(0, 7, $modalidades[0])])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'presentacion' => 'Usa como máximo 1500 caracteres.',
                'modalidades' => 'como máximo 6 modalidades',
            ]);
        $guardar(['modalidades' => [['nombre' => 'PSA', 'descripcion' => '']]])
            ->assertJsonValidationErrors(['modalidades.0.descripcion' => 'Escribe en qué consiste la modalidad.']);
        $guardar([])->assertJsonValidationErrors('modalidades');
    }

    public function test_la_presentacion_crea_la_fila_si_no_existe(): void
    {
        Admision::query()->delete();

        $this->actingAs($this->editor())->putJson(self::PANEL.'/presentacion-modalidades', ['presentacion' => 'Bienvenida.', 'modalidades' => []])
            ->assertOk()
            ->assertJsonPath('contenido', ['presentacion' => 'Bienvenida.', 'nota' => null])
            ->assertJsonPath('modalidades', []);

        $this->assertSame(1, Admision::count());
    }

    // ---------- Afiches ----------

    public function test_el_editor_sube_ordena_describe_y_elimina_afiches(): void
    {
        Storage::fake('public');
        $editor = $this->editor();
        $recurso = 'Admisión: afiches del CUP';

        $this->subirAfiche($editor)->assertOk()->assertJsonCount(1, 'convocatorias.0.afiches');
        $respuesta = $this->subirAfiche($editor, 'cup', UploadedFile::fake()->image('requisitos.png', 1080, 1350), 'Requisitos de inscripción al CUP')
            ->assertOk()
            ->assertJsonPath('convocatorias.0.afiches.1.descripcion', 'Requisitos de inscripción al CUP')
            ->assertJsonPath('convocatorias.1.afiches', []);
        [$primero, $segundo] = $this->cup()->afiches;
        Storage::disk('public')->assertExists([$primero->imagen, $segundo->imagen]);
        $this->assertStringStartsWith('admision/', $segundo->imagen);
        $respuesta->assertJsonPath('convocatorias.0.afiches.1.url', Storage::disk('public')->url($segundo->imagen));
        $this->assertDatabaseHas('bitacora', ['accion' => 'crear', 'recurso' => $recurso, 'detalle' => 'Requisitos de inscripción al CUP']);
        $this->getJson('/api/admision')->assertJsonPath('convocatorias.0.afiches.*.id', [$primero->id, $segundo->id]);

        // Reordenar con exactamente los ids de esa convocatoria
        $this->actingAs($editor)->putJson(self::PANEL.'/convocatorias/cup/afiches/orden', ['ids' => [$segundo->id, $primero->id]])
            ->assertOk()
            ->assertJsonPath('convocatorias.0.afiches.*.id', [$segundo->id, $primero->id]);
        $this->assertDatabaseHas('bitacora', ['accion' => 'editar', 'recurso' => $recurso, 'detalle' => 'Orden de los afiches']);

        // Cambiar la descripción
        $this->actingAs($editor)->patchJson(self::PANEL."/afiches/{$primero->id}", ['descripcion' => 'Fechas del CUP I-2027'])
            ->assertOk()
            ->assertJsonPath('convocatorias.0.afiches.1.descripcion', 'Fechas del CUP I-2027');
        $this->assertDatabaseHas('bitacora', ['accion' => 'editar', 'recurso' => $recurso, 'detalle' => 'Fechas del CUP I-2027']);
        $this->assertSame('Fechas del CUP I-2027', $this->cambiosEnBitacora($recurso)['descripcion']['despues']);
        $this->actingAs($editor)->patchJson(self::PANEL."/afiches/{$primero->id}", ['descripcion' => ''])
            ->assertJsonValidationErrors(['descripcion' => 'Describe en pocas palabras qué muestra el afiche.']);

        // Eliminar borra también la imagen
        $this->actingAs($editor)->deleteJson(self::PANEL."/afiches/{$segundo->id}")
            ->assertOk()
            ->assertJsonPath('convocatorias.0.afiches.*.id', [$primero->id]);
        Storage::disk('public')->assertMissing($segundo->imagen);
        Storage::disk('public')->assertExists($primero->imagen);
        $this->assertDatabaseHas('bitacora', ['accion' => 'eliminar', 'recurso' => $recurso, 'detalle' => 'Requisitos de inscripción al CUP']);

        $this->actingAs($editor)->deleteJson(self::PANEL."/afiches/{$segundo->id}")->assertNotFound();
    }

    public function test_cada_convocatoria_tiene_sus_afiches(): void
    {
        Storage::fake('public');
        $editor = $this->editor();

        $this->subirAfiche($editor, 'cup', null, 'Afiche del CUP')->assertOk();
        $this->subirAfiche($editor, 'psa', null, 'Afiche del PSA')
            ->assertOk()
            ->assertJsonPath('convocatorias.0.afiches.*.descripcion', ['Afiche del CUP'])
            ->assertJsonPath('convocatorias.1.afiches.*.descripcion', ['Afiche del PSA'])
            ->assertJsonPath('convocatorias.1.afiches.0.url', fn ($url) => str_contains($url, '/admision/'));
        $this->assertDatabaseHas('bitacora', ['accion' => 'crear', 'recurso' => 'Admisión: afiches del PSA', 'detalle' => 'Afiche del PSA']);

        // El PSA no está publicado: su afiche no se ve en la página pública
        $this->getJson('/api/admision')->assertJsonPath('convocatorias.*.modalidad', ['cup']);

        $afichePsa = $this->psa()->afiches()->first();
        $this->actingAs($editor)->patchJson(self::PANEL."/afiches/{$afichePsa->id}", ['descripcion' => 'Fechas del PSA'])->assertOk();
        $this->assertDatabaseHas('bitacora', ['accion' => 'editar', 'recurso' => 'Admisión: afiches del PSA', 'detalle' => 'Fechas del PSA']);
        $this->actingAs($editor)->deleteJson(self::PANEL."/afiches/{$afichePsa->id}")
            ->assertOk()
            ->assertJsonPath('convocatorias.1.afiches', [])
            ->assertJsonCount(1, 'convocatorias.0.afiches');
        $this->assertDatabaseHas('bitacora', ['accion' => 'eliminar', 'recurso' => 'Admisión: afiches del PSA', 'detalle' => 'Fechas del PSA']);

        // Eliminar una convocatoria borra sus afiches de la base
        $this->cup()->delete();
        $this->assertSame(0, Afiche::count());
    }

    public function test_el_orden_de_los_afiches_exige_exactamente_los_ids_de_esa_convocatoria(): void
    {
        Storage::fake('public');
        $editor = $this->editor();
        $this->subirAfiche($editor)->assertOk();
        $this->subirAfiche($editor)->assertOk();
        $this->subirAfiche($editor, 'psa')->assertOk();
        [$a, $b] = $this->cup()->afiches()->pluck('id')->all();
        $p = $this->psa()->afiches()->value('id');

        foreach ([[], [$a], [$a, $b, 999], [$a, $a], [$a, $b, $a], [$b, 999], ['x', $b], [$a, $b, $p], [$a, $p]] as $ids) {
            $this->actingAs($editor)->putJson(self::PANEL.'/convocatorias/cup/afiches/orden', ['ids' => $ids])
                ->assertUnprocessable()
                ->assertJsonValidationErrors(['ids' => 'La lista cambió. Recarga la página.']);
        }
        $this->actingAs($editor)->putJson(self::PANEL.'/convocatorias/cup/afiches/orden', [])->assertJsonValidationErrors('ids');
        $this->actingAs($editor)->putJson(self::PANEL.'/convocatorias/psa/afiches/orden', ['ids' => [$b, $a]])
            ->assertJsonValidationErrors(['ids' => 'La lista cambió. Recarga la página.']);

        $this->assertSame([$a, $b], $this->cup()->afiches()->pluck('id')->all());

        $this->actingAs($editor)->putJson(self::PANEL.'/convocatorias/psa/afiches/orden', ['ids' => [$p]])->assertOk();
        $this->assertDatabaseHas('bitacora', ['accion' => 'editar', 'recurso' => 'Admisión: afiches del PSA', 'detalle' => 'Orden de los afiches']);
    }

    public function test_el_afiche_es_una_imagen_ancha_y_lleva_descripcion(): void
    {
        Storage::fake('public');
        $editor = $this->editor();

        $this->subirAfiche($editor, 'cup', UploadedFile::fake()->image('chico.jpg', 300, 500))
            ->assertJsonValidationErrors(['imagen' => 'al menos 400 píxeles de ancho']);
        $this->subirAfiche($editor, 'cup', UploadedFile::fake()->create('afiche.pdf', 50, 'application/pdf'))
            ->assertJsonValidationErrors(['imagen' => 'JPG, PNG o WebP']);
        $this->subirAfiche($editor, 'psa', UploadedFile::fake()->image('pesado.jpg', 800, 1100)->size(6000))
            ->assertJsonValidationErrors(['imagen' => 'más de 5 MB']);
        $this->subirAfiche($editor, 'cup', null, '  ')->assertJsonValidationErrors('descripcion');
        $this->subirAfiche($editor, 'psa', null, str_repeat('a', 201))->assertJsonValidationErrors(['descripcion' => 'Usa como máximo 200 caracteres.']);

        $this->assertSame([], Storage::disk('public')->allFiles());
        $this->assertSame(0, Afiche::count());
    }

    public function test_se_suben_como_maximo_ocho_afiches_por_convocatoria(): void
    {
        Storage::fake('public');
        $editor = $this->editor();

        foreach (range(1, Afiche::MAXIMO) as $i) {
            $this->subirAfiche($editor, 'cup', null, "Afiche $i")->assertOk();
        }

        $this->subirAfiche($editor, 'cup', null, 'Afiche 9')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['imagen' => 'Puedes subir como máximo 8 afiches por convocatoria. Elimina uno antes de agregar otro.']);
        $this->assertSame(8, Afiche::count());
        $this->assertCount(8, Storage::disk('public')->allFiles());
        $this->getJson('/api/admision')->assertJsonPath('convocatorias.0.afiches.7.descripcion', 'Afiche 8');

        // El límite es de cada convocatoria: el PSA todavía acepta los suyos
        $this->subirAfiche($editor, 'psa', null, 'Afiche del PSA')->assertOk()->assertJsonCount(1, 'convocatorias.1.afiches');
        $this->assertSame(9, Afiche::count());
    }

    public function test_sin_convocatorias_el_primer_afiche_crea_la_suya(): void
    {
        Storage::fake('public');
        Admision::query()->delete();
        Convocatoria::query()->delete();

        $this->subirAfiche($this->editor(), 'psa')
            ->assertOk()
            ->assertJsonCount(1, 'convocatorias.1.afiches')
            ->assertJsonPath('convocatorias.0.afiches', []);
        $this->assertSame(1, $this->psa()->afiches()->count());
    }

    // ---------- Portada ----------

    public function test_la_portada_avisa_de_la_convocatoria_solo_mientras_esta_abierta_o_por_abrirse(): void
    {
        $aviso = fn () => $this->getJson('/api/inicio')->assertOk()->json('secciones.admision');

        // Sin fechas no hay aviso: la portada no puede saber si la convocatoria sigue en pie
        $this->cup()->update(['inscripcion_desde' => null, 'inscripcion_hasta' => null]);
        $this->assertSame([], $aviso());

        $this->cup()->update(['inscripcion_desde' => '2026-12-10', 'inscripcion_hasta' => '2027-01-08']);

        $this->travelTo('2026-12-01 10:00:00');
        $this->assertSame([[
            'modalidad' => 'cup',
            'convocatoria' => 'Curso Preuniversitario (CUP) I-2027',
            'estado' => 'proxima',
            'desde' => '2026-12-10',
            'hasta' => '2027-01-08',
            'ruta' => '/admision',
        ]], $aviso());

        // El primer y el último día cuentan como abiertos
        $this->travelTo('2026-12-10 08:00:00');
        $this->assertSame('abierta', $aviso()[0]['estado']);
        $this->travelTo('2027-01-08 23:30:00');
        $this->assertSame('abierta', $aviso()[0]['estado']);

        // Al día siguiente del cierre, el aviso se va solo
        $this->travelTo('2027-01-09 00:30:00');
        $this->assertSame([], $aviso());

        // Con solo la fecha de cierre, está abierta hasta ese día
        $this->cup()->update(['inscripcion_desde' => null, 'inscripcion_hasta' => '2027-02-01']);
        $this->assertSame('abierta', $aviso()[0]['estado']);
    }

    public function test_la_portada_muestra_cero_uno_o_dos_avisos_primero_los_abiertos(): void
    {
        $aviso = fn () => collect($this->getJson('/api/inicio')->assertOk()->json('secciones.admision'))
            ->map(fn (array $a) => "{$a['modalidad']}:{$a['estado']}")->all();

        // El PSA es un borrador: aunque tenga fechas, no avisa
        $this->psa()->update(['inscripcion_desde' => '2027-02-20', 'inscripcion_hasta' => '2027-03-12']);
        $this->travelTo('2026-12-01 10:00:00');
        $this->assertSame(['cup:proxima'], $aviso());

        // Publicado, las dos por abrirse van por fecha de inicio
        $this->publicarPsa();
        $this->assertSame(['cup:proxima', 'psa:proxima'], $aviso());
        $this->psa()->update(['inscripcion_desde' => '2026-12-05']);
        $this->assertSame(['psa:proxima', 'cup:proxima'], $aviso());

        // La abierta va antes que la próxima, aunque sea de otra modalidad
        $this->travelTo('2026-12-07 10:00:00');
        $this->assertSame(['psa:abierta', 'cup:proxima'], $aviso());
        $this->travelTo('2026-12-15 10:00:00');
        $this->assertSame(['cup:abierta', 'psa:abierta'], $aviso());

        // Cerrado el CUP, queda el PSA; cerradas las dos, ninguna
        $this->psa()->update(['inscripcion_desde' => '2027-02-20']);
        $this->travelTo('2027-01-20 10:00:00');
        $this->assertSame(['psa:proxima'], $aviso());
        $this->travelTo('2027-02-25 10:00:00');
        $this->assertSame(['psa:abierta'], $aviso());
        $this->travelTo('2027-03-13 10:00:00');
        $this->assertSame([], $aviso());
    }

    public function test_la_convocatoria_despublicada_o_sin_aviso_no_sale_en_la_portada(): void
    {
        $aviso = fn () => $this->getJson('/api/inicio')->assertOk()->json('secciones.admision');
        $this->travelTo('2026-12-15 10:00:00');
        $this->assertCount(1, $aviso());

        $this->cup()->update(['publicada' => false]);
        $this->assertSame([], $aviso());

        $this->cup()->update(['publicada' => true, 'en_portada' => false]);
        $this->assertSame([], $aviso());

        $this->cup()->update(['en_portada' => true]);
        $this->assertSame('Curso Preuniversitario (CUP) I-2027', $aviso()[0]['convocatoria']);
    }
}
