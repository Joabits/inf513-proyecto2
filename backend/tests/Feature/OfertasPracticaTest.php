<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use App\Modulos\Vinculacion\OfertaPractica;
use Database\Seeders\DocumentoCategoriaSeeder;
use Database\Seeders\PermisoSeeder;
use Database\Seeders\PracticasSeeder;
use Database\Seeders\RolSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** Ofertas de práctica de las empresas: el panel las publica y la página de prácticas las muestra hasta su cierre. */
class OfertasPracticaTest extends TestCase
{
    use RefreshDatabase;

    private const RUTA = '/api/gestion/practicas/ofertas';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolSeeder::class, PermisoSeeder::class, DocumentoCategoriaSeeder::class, PracticasSeeder::class]);
        $this->travelTo('2027-03-10 09:00:00');
        Storage::fake('public');
    }

    private function cuenta(string $rol): User
    {
        return User::factory()->create(['rol_id' => Rol::where('slug', $rol)->value('id')]);
    }

    private function datos(array $cambios = []): array
    {
        return [
            'empresa' => 'Distribuidora Andina S.R.L.',
            'cargo' => 'Practicante de marketing',
            'descripcion' => 'Apoyo en la planificación de campañas y en el análisis de ventas.',
            'modalidad' => 'Voluntarias',
            'semestre_minimo' => 5,
            'cierre' => '2027-03-20',
            'enlace' => 'https://empleos.example.com/practicas/marketing',
            'contacto' => '',
            'publicada' => true,
            ...$cambios,
        ];
    }

    private function oferta(array $cambios = []): OfertaPractica
    {
        // forceCreate: la imagen la pone el controlador, no está entre los campos del formulario
        return OfertaPractica::forceCreate([...$this->datos(['contacto' => null]), ...$cambios]);
    }

    public function test_la_carrera_publica_una_oferta_y_se_ve_hasta_su_cierre(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $this->getJson('/api/practicas')->assertOk()->assertJsonPath('ofertas', []);

        $this->actingAs($editor)->postJson(self::RUTA, $this->datos())
            ->assertCreated()
            ->assertJsonPath('data.0.empresa', 'Distribuidora Andina S.R.L.')
            ->assertJsonPath('data.0.contacto', null)
            ->assertJsonPath('data.0.publicada', true)
            ->assertJsonPath('data.0.vencida', false)
            ->assertJsonPath('data.0.autor', $editor->name);

        $oferta = OfertaPractica::sole();
        $this->assertSame($editor->id, $oferta->user_id);
        $this->assertDatabaseHas('bitacora', [
            'user_id' => $editor->id, 'accion' => 'crear',
            'recurso' => "Prácticas empresariales: oferta #{$oferta->id}", 'detalle' => 'Practicante de marketing en Distribuidora Andina S.R.L.',
        ]);

        // El visitante ve lo que necesita para postular, pero no quién la cargó ni si está publicada
        $this->getJson('/api/practicas')
            ->assertJsonCount(1, 'ofertas')
            ->assertJsonPath('ofertas.0.cargo', 'Practicante de marketing')
            ->assertJsonPath('ofertas.0.semestre_minimo', 5)
            ->assertJsonPath('ofertas.0.cierre', '2027-03-20')
            ->assertJsonPath('ofertas.0.enlace', 'https://empleos.example.com/practicas/marketing')
            ->assertJsonMissingPath('ofertas.0.autor')
            ->assertJsonMissingPath('ofertas.0.publicada');

        // El día del cierre todavía se puede postular; al día siguiente la oferta deja de verse sola
        $this->travelTo('2027-03-20 23:30:00');
        $this->getJson('/api/practicas')->assertJsonCount(1, 'ofertas');
        $this->travelTo('2027-03-21 00:05:00');
        $this->getJson('/api/practicas')->assertJsonPath('ofertas', []);
        $this->actingAs($editor)->getJson(self::RUTA)->assertOk()->assertJsonPath('data.0.vencida', true);
    }

    public function test_un_borrador_solo_se_ve_en_el_panel(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);

        $this->actingAs($editor)->postJson(self::RUTA, $this->datos(['publicada' => false]))->assertCreated();

        $this->getJson('/api/practicas')->assertJsonPath('ofertas', []);
        $this->actingAs($editor)->getJson(self::RUTA)->assertJsonCount(1, 'data')->assertJsonPath('data.0.publicada', false);
    }

    public function test_el_visitante_ve_primero_la_que_cierra_antes_y_el_panel_deja_las_vencidas_al_final(): void
    {
        $tarde = $this->oferta(['cargo' => 'Cierra tarde', 'cierre' => '2027-04-30']);
        $pronto = $this->oferta(['cargo' => 'Cierra pronto', 'cierre' => '2027-03-12']);
        $borrador = $this->oferta(['cargo' => 'Borrador', 'cierre' => '2027-03-15', 'publicada' => false]);
        $vieja = $this->oferta(['cargo' => 'Vencida hace mucho', 'cierre' => '2027-01-31']);
        $reciente = $this->oferta(['cargo' => 'Vencida ayer', 'cierre' => '2027-03-09']);

        $publicas = collect($this->getJson('/api/practicas')->json('ofertas'));
        $this->assertSame([$pronto->id, $tarde->id], $publicas->pluck('id')->all());

        $panel = collect($this->actingAs($this->cuenta(Rol::DIRECTOR))->getJson(self::RUTA)->assertOk()->json('data'));
        $this->assertSame([$pronto->id, $borrador->id, $tarde->id, $reciente->id, $vieja->id], $panel->pluck('id')->all());
    }

    public function test_editar_una_oferta_deja_en_la_bitacora_lo_que_cambio(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $oferta = $this->oferta(['publicada' => false]);

        $this->actingAs($editor)->putJson(self::RUTA."/{$oferta->id}", $this->datos(['cargo' => 'Practicante de ventas', 'publicada' => true]))
            ->assertOk()
            ->assertJsonPath('data.0.cargo', 'Practicante de ventas')
            ->assertJsonPath('data.0.publicada', true);

        $registro = DB::table('bitacora')->where('accion', 'editar')->sole();
        $this->assertSame("Prácticas empresariales: oferta #{$oferta->id}", $registro->recurso);
        $this->assertSame('Practicante de ventas en Distribuidora Andina S.R.L.', $registro->detalle);
        $cambios = json_decode($registro->cambios, true);
        $this->assertSame(['antes' => 'Practicante de marketing', 'despues' => 'Practicante de ventas'], $cambios['cargo']);
        // SQLite guarda el «antes» como 0; PostgreSQL, como false
        $this->assertFalse((bool) $cambios['publicada']['antes']);
        $this->assertTrue($cambios['publicada']['despues']);
        $this->assertArrayNotHasKey('user_id', $cambios);
        $this->assertArrayNotHasKey('cierre', $cambios);
    }

    public function test_eliminar_una_oferta_la_quita_de_la_pagina_y_queda_en_la_bitacora(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $oferta = $this->oferta();

        $this->actingAs($editor)->deleteJson(self::RUTA."/{$oferta->id}")->assertOk()->assertJsonPath('data', []);

        $this->assertDatabaseMissing('practicas_ofertas', ['id' => $oferta->id]);
        $this->getJson('/api/practicas')->assertJsonPath('ofertas', []);
        $this->assertDatabaseHas('bitacora', [
            'accion' => 'eliminar', 'recurso' => "Prácticas empresariales: oferta #{$oferta->id}",
            'detalle' => 'Practicante de marketing en Distribuidora Andina S.R.L.',
        ]);
        $this->actingAs($editor)->deleteJson(self::RUTA."/{$oferta->id}")->assertNotFound();
    }

    public function test_se_validan_los_datos_de_la_oferta(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);

        $this->actingAs($editor)->postJson(self::RUTA, $this->datos([
            'empresa' => '   ',
            'cargo' => str_repeat('a', 121),
            'descripcion' => '',
            'modalidad' => 'Inventada',
            'semestre_minimo' => 11,
            'enlace' => 'http://inseguro.example.com',
            'cierre' => '20/03/2027',
        ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'empresa' => 'Escribe el nombre de la empresa.',
                'cargo' => 'Usa como máximo 120 caracteres.',
                'descripcion',
                'modalidad' => 'Elige una de las modalidades de la lista.',
                'semestre_minimo' => 'Elige un semestre del 1 al 10.',
                'enlace' => 'https://',
                'cierre' => 'Elige una fecha válida.',
            ]);

        // Toda oferta dice cómo postular
        $this->actingAs($editor)->postJson(self::RUTA, $this->datos(['enlace' => '', 'contacto' => ' ']))
            ->assertJsonValidationErrors(['enlace' => 'Di cómo postular']);

        // Publicada y ya cerrada no la vería nadie; como borrador sí se puede guardar
        $this->actingAs($editor)->postJson(self::RUTA, $this->datos(['cierre' => '2027-03-09']))
            ->assertJsonValidationErrors(['cierre' => 'Esa fecha ya pasó']);
        $this->assertSame(0, OfertaPractica::count());

        $this->actingAs($editor)->postJson(self::RUTA, $this->datos(['cierre' => '2027-03-09', 'publicada' => false]))->assertCreated();
        $this->actingAs($editor)->postJson(self::RUTA, $this->datos(['cierre' => '2027-03-10']))->assertCreated();
    }

    public function test_los_textos_se_guardan_sin_espacios_de_mas_y_lo_opcional_vacio_queda_nulo(): void
    {
        $this->actingAs($this->cuenta(Rol::EDITOR_INSTITUCIONAL))->postJson(self::RUTA, $this->datos([
            'empresa' => "  Banco   Ganadero \n",
            'descripcion' => "  Primera línea.\r\n\r\n\r\n\r\nSegunda   línea.  ",
            'modalidad' => '',
            'semestre_minimo' => '',
            'enlace' => '',
            'contacto' => '  practicas@example.com ',
        ]))->assertCreated();

        $oferta = OfertaPractica::sole();
        $this->assertSame('Banco Ganadero', $oferta->empresa);
        $this->assertSame("Primera línea.\n\nSegunda línea.", $oferta->descripcion);
        $this->assertNull($oferta->modalidad);
        $this->assertNull($oferta->semestre_minimo);
        $this->assertNull($oferta->enlace);
        $this->assertSame('practicas@example.com', $oferta->contacto);
    }

    /** Con imagen, el formulario llega como multipart; al editar, por POST con _method=PUT. */
    private function enviarConImagen(User $editor, string $ruta, array $datos, bool $editar = false)
    {
        return $this->actingAs($editor)->post($ruta, [...$this->datos(), ...($editar ? ['_method' => 'PUT'] : []), ...$datos], ['Accept' => 'application/json']);
    }

    public function test_una_oferta_lleva_un_logo_o_una_foto_opcional_que_ve_el_visitante(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);

        $this->enviarConImagen($editor, self::RUTA, ['imagen' => UploadedFile::fake()->image('logo.png', 600, 300)])->assertCreated();

        $oferta = OfertaPractica::sole();
        $this->assertStringStartsWith('practicas/ofertas/', $oferta->imagen);
        Storage::disk('public')->assertExists($oferta->imagen);
        $url = Storage::disk('public')->url($oferta->imagen);
        $this->getJson('/api/practicas')->assertJsonPath('ofertas.0.imagen', $url);
        $this->actingAs($editor)->getJson(self::RUTA)->assertJsonPath('data.0.imagen', $url);

        // Sin imagen también se puede publicar
        $this->actingAs($editor)->postJson(self::RUTA, $this->datos(['cargo' => 'Practicante de ventas']))->assertCreated();
        $this->assertNull(OfertaPractica::where('cargo', 'Practicante de ventas')->value('imagen'));
    }

    public function test_cambiar_o_quitar_la_imagen_borra_la_anterior_y_queda_en_la_bitacora(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $oferta = $this->oferta(['imagen' => UploadedFile::fake()->image('vieja.jpg', 600, 400)->store('practicas/ofertas', 'public')]);
        $vieja = $oferta->imagen;
        $ruta = self::RUTA."/{$oferta->id}";

        // Editar sin tocar la imagen la deja como estaba. El sí o no llega como «0» y se guarda como falso
        $this->enviarConImagen($editor, $ruta, ['cargo' => 'Practicante de ventas', 'publicada' => '0'], editar: true)->assertOk();
        $this->assertSame($vieja, $oferta->fresh()->imagen);
        $this->assertFalse($oferta->fresh()->publicada);

        $this->enviarConImagen($editor, $ruta, ['imagen' => UploadedFile::fake()->image('nueva.webp', 800, 400)], editar: true)->assertOk();
        $nueva = $oferta->fresh()->imagen;
        $this->assertNotSame($vieja, $nueva);
        Storage::disk('public')->assertMissing($vieja);
        Storage::disk('public')->assertExists($nueva);

        $this->enviarConImagen($editor, $ruta, ['quitar_imagen' => '1'], editar: true)->assertOk()->assertJsonPath('data.0.imagen', null);
        $this->assertNull($oferta->fresh()->imagen);
        Storage::disk('public')->assertMissing($nueva);

        // La bitácora dice qué pasó con la imagen, sin la ruta del archivo
        $cambios = DB::table('bitacora')->where('accion', 'editar')->orderBy('id')->pluck('cambios')->map(fn ($c) => json_decode($c, true))->all();
        $this->assertArrayNotHasKey('imagen', $cambios[0]);
        $this->assertFalse($cambios[0]['publicada']['despues']);
        $this->assertSame(['antes' => 'imagen anterior', 'despues' => 'imagen nueva'], $cambios[1]['imagen']);
        $this->assertSame(['antes' => 'imagen anterior', 'despues' => 'sin imagen'], $cambios[2]['imagen']);
    }

    public function test_eliminar_una_oferta_borra_su_imagen(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);
        $oferta = $this->oferta(['imagen' => UploadedFile::fake()->image('logo.png', 600, 300)->store('practicas/ofertas', 'public')]);

        $this->actingAs($editor)->deleteJson(self::RUTA."/{$oferta->id}")->assertOk();

        Storage::disk('public')->assertMissing($oferta->imagen);
    }

    public function test_la_imagen_debe_ser_jpg_png_o_webp_liviana_y_no_muy_chica(): void
    {
        $editor = $this->cuenta(Rol::EDITOR_INSTITUCIONAL);

        $this->enviarConImagen($editor, self::RUTA, ['imagen' => UploadedFile::fake()->create('logo.pdf', 100, 'application/pdf')])
            ->assertUnprocessable()->assertJsonValidationErrors(['imagen' => 'Usa una imagen JPG, PNG o WebP.']);
        $this->enviarConImagen($editor, self::RUTA, ['imagen' => UploadedFile::fake()->image('chica.png', 200, 200)])
            ->assertUnprocessable()->assertJsonValidationErrors(['imagen' => 'La imagen debe medir al menos 300 × 150 píxeles.']);
        $this->enviarConImagen($editor, self::RUTA, ['imagen' => UploadedFile::fake()->image('pesada.jpg', 600, 300)->size(5000)])
            ->assertUnprocessable()->assertJsonValidationErrors(['imagen' => 'La imagen no debe pesar más de 4 MB.']);

        $this->assertSame(0, OfertaPractica::count());
        $this->assertSame([], Storage::disk('public')->allFiles());
    }

    public function test_las_ofertas_exigen_los_permisos_de_vinculacion(): void
    {
        $oferta = $this->oferta();
        $ruta = self::RUTA."/{$oferta->id}";

        $this->getJson(self::RUTA)->assertUnauthorized();
        $this->postJson(self::RUTA, $this->datos())->assertUnauthorized();

        $comunicacion = $this->cuenta(Rol::EDITOR_COMUNICACION);
        $this->actingAs($comunicacion)->getJson(self::RUTA)->assertForbidden();
        $this->actingAs($comunicacion)->postJson(self::RUTA, $this->datos())->assertForbidden();
        $this->actingAs($comunicacion)->putJson($ruta, $this->datos())->assertForbidden();
        $this->actingAs($comunicacion)->deleteJson($ruta)->assertForbidden();

        // Con solo ver, el panel muestra las ofertas pero no deja cambiarlas
        $lector = Rol::create(['slug' => 'lector_vinculacion', 'nombre' => 'Lector de vinculación', 'descripcion' => 'Solo ve vinculación.']);
        $lector->permisos()->attach(DB::table('permisos')->where('slug', 'vinculacion.ver')->value('id'));
        $soloVer = $this->cuenta('lector_vinculacion');
        $this->actingAs($soloVer)->getJson(self::RUTA)->assertOk()->assertJsonCount(1, 'data');
        $this->actingAs($soloVer)->postJson(self::RUTA, $this->datos())->assertForbidden();
        $this->actingAs($soloVer)->putJson($ruta, $this->datos())->assertForbidden();
        $this->actingAs($soloVer)->deleteJson($ruta)->assertForbidden();

        $this->assertSame(1, OfertaPractica::count());
        $this->assertSame('Practicante de marketing', $oferta->fresh()->cargo);
    }
}
