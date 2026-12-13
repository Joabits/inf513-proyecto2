<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use App\Modulos\Noticias\Model as Noticia;
use Database\Seeders\PermisoSeeder;
use Database\Seeders\RolSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class NoticiasTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolSeeder::class, PermisoSeeder::class]);
        Storage::fake('public');
    }

    private function editor(string $rol = Rol::EDITOR_COMUNICACION): User
    {
        return User::factory()->create([
            'rol_id' => Rol::where('slug', $rol)->value('id'),
        ]);
    }

    private function crearNoticia(array $atributos = []): Noticia
    {
        $usuario = User::factory()->create();

        return Noticia::create([
            'titulo' => 'Título de prueba',
            'resumen' => 'Resumen breve de la noticia para pruebas.',
            'contenido' => 'Contenido extenso y detallado de la noticia para fines de testing.',
            'imagen' => null,
            'publicada' => true,
            'publicada_en' => now(),
            'user_id' => $usuario->id,
            ...$atributos,
        ]);
    }

    public function test_visitante_ve_noticias_publicadas(): void
    {
        $noticia = $this->crearNoticia([
            'titulo' => 'Noticia Pública UAGRM',
            'publicada' => true,
        ]);

        $response = $this->getJson('/api/noticias');

        $response->assertOk()
            ->assertJsonFragment([
                'id' => $noticia->id,
                'titulo' => 'Noticia Pública UAGRM',
            ]);
        // Lo público no lleva datos internos: ni el estado ni la cuenta que la cargó
        $this->assertArrayNotHasKey('publicada', $response->json('data.0'));
        $this->assertArrayNotHasKey('autor', $response->json('data.0'));
    }

    public function test_visitante_no_ve_borradores(): void
    {
        $borrador = $this->crearNoticia([
            'titulo' => 'Noticia en Borrador',
            'publicada' => false,
            'publicada_en' => null,
        ]);

        $response = $this->getJson('/api/noticias');

        $response->assertOk()
            ->assertJsonMissing([
                'id' => $borrador->id,
                'titulo' => 'Noticia en Borrador',
            ]);
    }

    public function test_sin_sesion_no_puede_crear_401(): void
    {
        $response = $this->postJson('/api/noticias', [
            'titulo' => 'Noticia no autorizada',
            'resumen' => 'Resumen sin auth',
            'contenido' => 'Contenido sin auth',
            'publicada' => true,
        ]);

        $response->assertUnauthorized();
    }

    public function test_editor_crea_noticia_201(): void
    {
        $editor = $this->editor();
        $imagen = UploadedFile::fake()->image('portada.jpg', 600, 400);

        $response = $this->actingAs($editor)
            ->post('/api/noticias', [
                'titulo' => 'Nueva Noticia de Tecnología',
                'resumen' => 'La carrera inaugura nuevos laboratorios de computación.',
                'contenido' => 'Texto detallado sobre la inauguración y equipamiento tecnológico de vanguardia.',
                'publicada' => '1',
                'imagen' => $imagen,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.titulo', 'Nueva Noticia de Tecnología')
            ->assertJsonPath('data.publicada', true);

        $this->assertDatabaseHas('noticias', [
            'titulo' => 'Nueva Noticia de Tecnología',
            'user_id' => $editor->id,
            'publicada' => true,
        ]);

        $noticia = Noticia::where('titulo', 'Nueva Noticia de Tecnología')->first();
        $this->assertNotNull($noticia->imagen);
        Storage::disk('public')->assertExists($noticia->imagen);
    }

    public function test_editor_edita_noticia(): void
    {
        $editor = $this->editor();
        $noticia = $this->crearNoticia([
            'titulo' => 'Título Original',
            'user_id' => $editor->id,
        ]);

        $response = $this->actingAs($editor)
            ->post("/api/noticias/{$noticia->id}", [
                'titulo' => 'Título Modificado por el Editor',
                'resumen' => 'Resumen actualizado.',
                'contenido' => 'Contenido modificado correctamente.',
                'publicada' => '0',
            ]);

        $response->assertOk()
            ->assertJsonPath('data.titulo', 'Título Modificado por el Editor')
            ->assertJsonPath('data.publicada', false);

        $this->assertDatabaseHas('noticias', [
            'id' => $noticia->id,
            'titulo' => 'Título Modificado por el Editor',
            'publicada' => false,
        ]);
    }

    public function test_editor_elimina_noticia(): void
    {
        $editor = $this->editor();
        $noticia = $this->crearNoticia([
            'user_id' => $editor->id,
        ]);

        $response = $this->actingAs($editor)
            ->deleteJson("/api/noticias/{$noticia->id}");

        $response->assertOk()
            ->assertJsonPath('mensaje', 'Noticia eliminada correctamente');

        $this->assertDatabaseMissing('noticias', [
            'id' => $noticia->id,
        ]);
    }

    public function test_ver_detalle_noticia_publica(): void
    {
        $noticia = $this->crearNoticia([
            'titulo' => 'Detalle de Noticia',
        ]);

        $response = $this->getJson("/api/noticias/{$noticia->id}");

        $response->assertOk()
            ->assertJsonPath('data.id', $noticia->id)
            ->assertJsonPath('data.titulo', 'Detalle de Noticia');
    }

    public function test_valida_campos_obligatorios_en_espanol(): void
    {
        $editor = $this->editor();

        $response = $this->actingAs($editor)
            ->postJson('/api/noticias', [
                'titulo' => '',
                'resumen' => '',
                'contenido' => '',
            ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['titulo', 'resumen', 'contenido'])
            ->assertJsonPath('errors.titulo.0', 'El título es obligatorio.')
            ->assertJsonPath('errors.resumen.0', 'El resumen es obligatorio.')
            ->assertJsonPath('errors.contenido.0', 'El contenido es obligatorio.');
    }

    // ---------- Publicar u ocultar con un clic desde la lista ----------

    public function test_un_borrador_se_publica_despues_y_se_vuelve_a_ocultar(): void
    {
        $editor = $this->editor();
        $noticia = $this->crearNoticia(['titulo' => 'Borrador de la semana', 'publicada' => false, 'publicada_en' => null]);

        $this->actingAs($editor)
            ->patchJson("/api/noticias/{$noticia->id}/publicacion", ['publicada' => true])
            ->assertOk()
            ->assertJsonPath('data.publicada', true);

        $publicadaEn = $noticia->fresh()->publicada_en;
        $this->assertNotNull($publicadaEn);
        $this->getJson('/api/noticias')->assertJsonFragment(['titulo' => 'Borrador de la semana']);
        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'accion' => 'publicar', 'recurso' => "Noticia #{$noticia->id}"]);

        // Ocultarla la saca del portal, pero conserva la fecha en que se publicó
        $this->patchJson("/api/noticias/{$noticia->id}/publicacion", ['publicada' => false])
            ->assertOk()
            ->assertJsonPath('data.publicada', false);

        $this->assertEquals($publicadaEn, $noticia->fresh()->publicada_en);
        $this->getJson('/api/noticias')->assertJsonMissing(['titulo' => 'Borrador de la semana']);
        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'accion' => 'ocultar', 'recurso' => "Noticia #{$noticia->id}"]);
    }

    public function test_publicar_una_noticia_exige_permiso_y_un_valor(): void
    {
        $noticia = $this->crearNoticia(['publicada' => false, 'publicada_en' => null]);
        $ruta = "/api/noticias/{$noticia->id}/publicacion";

        $this->patchJson($ruta, ['publicada' => true])->assertUnauthorized();
        $this->actingAs($this->editor(Rol::EDITOR_INSTITUCIONAL))->patchJson($ruta, ['publicada' => true])->assertForbidden();
        $this->actingAs($this->editor())->patchJson($ruta, [])->assertUnprocessable()->assertJsonValidationErrors('publicada');
        $this->assertFalse($noticia->fresh()->publicada);
    }
}
