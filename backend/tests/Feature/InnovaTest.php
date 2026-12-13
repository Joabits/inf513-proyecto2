<?php

namespace Tests\Feature;

use App\Models\Rol;
use App\Models\User;
use App\Modulos\Innova\AreaInnova;
use App\Modulos\Innova\EtapaInnova;
use App\Modulos\Innova\Innova;
use App\Modulos\Innova\ProyectoInnova;
use App\Modulos\Innova\ServicioInnova;
use App\Modulos\Innova\SolicitudInnova;
use Database\Seeders\InnovaSeeder;
use Database\Seeders\PermisoSeeder;
use Database\Seeders\RolSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class InnovaTest extends TestCase
{
    use RefreshDatabase;

    private const DIAGNOSTICO = 'Diagnóstico Organizacional y Propuestas de Mejora';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolSeeder::class, PermisoSeeder::class, InnovaSeeder::class]);
    }

    private function cuenta(string $rol = Rol::EDITOR_INSTITUCIONAL): User
    {
        return User::factory()->create(['rol_id' => Rol::where('slug', $rol)->value('id')]);
    }

    private function solicitud(array $cambios = []): array
    {
        return [
            'nombre' => 'Carlos Méndez',
            'organizacion' => '  Panadería El Trigal  ',
            'correo' => 'Carlos.Mendez@Gmail.com',
            'telefono' => '',
            'servicio_id' => ServicioInnova::where('nombre', self::DIAGNOSTICO)->value('id'),
            'descripcion' => 'Queremos ordenar los procesos de la panadería antes de abrir una segunda sucursal.',
            ...$cambios,
        ];
    }

    // ---------- CU-22 Gestionar Empresa Junior INNOVA ----------

    public function test_la_pagina_publica_muestra_la_presentacion_y_los_servicios(): void
    {
        $this->getJson('/api/innova')
            ->assertOk()
            ->assertJsonPath('contenido.recibe_solicitudes', true)
            ->assertJsonCount(4, 'servicios')
            ->assertJsonPath('servicios.0.nombre', self::DIAGNOSTICO);
    }

    public function test_editar_la_pagina_exige_permiso(): void
    {
        $datos = ['presentacion' => str_repeat('Texto de INNOVA. ', 3), 'recibe_solicitudes' => true];

        $this->putJson('/api/innova/contenido', $datos)->assertUnauthorized();
        $this->actingAs($this->cuenta(Rol::EDITOR_COMUNICACION))->putJson('/api/innova/contenido', $datos)->assertForbidden();
    }

    public function test_el_editor_cierra_la_recepcion_de_solicitudes_y_queda_en_la_bitacora(): void
    {
        $editor = $this->cuenta();

        $this->actingAs($editor)
            ->putJson('/api/innova/contenido', [
                'presentacion' => 'INNOVA es la Empresa Junior de la Carrera de Administración de Empresas.',
                'mision' => '',
                'vision' => null,
                'correo' => 'innova@uagrm.edu.bo',
                'recibe_solicitudes' => false,
            ])
            ->assertOk()
            ->assertJsonPath('contenido.recibe_solicitudes', false)
            // Vaciado a propósito: se guarda '' (null es «nunca se guardó», y el seeder lo volvería a cargar)
            ->assertJsonPath('contenido.mision', '');

        $this->assertDatabaseHas('innova', ['user_id' => $editor->id]);
        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'recurso' => 'Empresa Junior INNOVA: presentación', 'detalle' => 'Cerró la recepción de solicitudes']);

        // Con la recepción cerrada, la solicitud se rechaza con un mensaje claro
        $this->postJson('/api/innova/solicitudes', $this->solicitud())
            ->assertUnprocessable()
            ->assertJsonPath('errors.descripcion.0', 'INNOVA no está recibiendo solicitudes por ahora. Vuelve a intentarlo más adelante.');
    }

    public function test_guarda_los_servicios_y_no_admite_nombres_repetidos(): void
    {
        $editor = $this->cuenta();

        $this->actingAs($editor)
            ->putJson('/api/innova/servicios', ['servicios' => [
                ['nombre' => 'Marketing digital', 'descripcion' => 'Redes sociales y presencia en internet.'],
                ['nombre' => 'Plan de negocios', 'descripcion' => 'Plan para emprendimientos.'],
            ]])
            ->assertOk()
            ->assertJsonCount(2, 'servicios')
            ->assertJsonPath('servicios.0.nombre', 'Marketing digital');

        $this->actingAs($editor)
            ->putJson('/api/innova/servicios', ['servicios' => [
                ['nombre' => 'Plan de negocios', 'descripcion' => 'Uno.'],
                ['nombre' => 'PLAN DE NEGOCIOS', 'descripcion' => 'Otro.'],
            ]])
            ->assertUnprocessable()
            ->assertJsonPath('errors', fn ($e) => $e['servicios.1.nombre'] === ['Ya hay otro servicio con ese nombre.']);
    }

    public function test_el_editor_guarda_el_contacto_de_innova_y_se_limpian_los_enlaces(): void
    {
        $this->actingAs($this->cuenta())
            ->putJson('/api/innova/contenido', [
                'presentacion' => 'INNOVA es la Empresa Junior de la Carrera de Administración de Empresas.',
                'recibe_solicitudes' => true,
                'ubicacion' => '  Módulo 255 (Planta Baja),   FCEE  ',
                'whatsapp' => '755 18 122',
                'facebook' => 'https://www.facebook.com/share/1AGvSwS8jj/',
                'instagram' => 'https://www.instagram.com/innova.fcee?igsh=abc123',
                'tiktok' => 'https://www.tiktok.com/@innova.fcee?_r=1&_t=xyz',
            ])
            ->assertOk()
            ->assertJsonPath('contenido.ubicacion', 'Módulo 255 (Planta Baja), FCEE')
            ->assertJsonPath('contenido.whatsapp', '59175518122')
            ->assertJsonPath('contenido.facebook', 'https://www.facebook.com/share/1AGvSwS8jj/')
            ->assertJsonPath('contenido.instagram', 'https://www.instagram.com/innova.fcee')
            ->assertJsonPath('contenido.tiktok', 'https://www.tiktok.com/@innova.fcee');

        $this->getJson('/api/innova')->assertJsonPath('contenido.whatsapp', '59175518122');
    }

    public function test_el_contacto_de_innova_rechaza_numeros_y_enlaces_que_no_corresponden(): void
    {
        $this->actingAs($this->cuenta())
            ->putJson('/api/innova/contenido', [
                'presentacion' => 'INNOVA es la Empresa Junior de la Carrera de Administración de Empresas.',
                'recibe_solicitudes' => true,
                'whatsapp' => '3357778',
                'facebook' => 'https://www.instagram.com/innova.fcee',
                'instagram' => 'http://instagram.com/innova.fcee',
                'tiktok' => 'https://tiktok.com.ejemplo.net/@innova',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['whatsapp', 'facebook', 'instagram', 'tiktok'])
            ->assertJsonPath('errors.facebook.0', 'El enlace no es de Facebook.')
            ->assertJsonPath('errors.tiktok.0', 'El enlace no es de TikTok.');

        // Vaciar un campo lo quita de la página
        $this->putJson('/api/innova/contenido', [
            'presentacion' => 'INNOVA es la Empresa Junior de la Carrera de Administración de Empresas.',
            'recibe_solicitudes' => true,
            'whatsapp' => '',
            'tiktok' => '   ',
        ])->assertOk()->assertJsonPath('contenido.whatsapp', '')->assertJsonPath('contenido.tiktok', '');
    }

    // ---------- Contenido de la Carrera (apartado 7) ----------

    public function test_la_pagina_trae_el_contenido_que_entrego_la_carrera(): void
    {
        $this->getJson('/api/innova')
            ->assertOk()
            ->assertJsonPath('contenido.presentacion', fn (string $t) => str_starts_with($t, 'INNOVA – Diagnóstico & Propuestas es la Empresa Junior'))
            ->assertJsonPath('contenido.whatsapp', '59175518122')
            ->assertJsonPath('contenido.instagram', 'https://www.instagram.com/innova.fcee')
            ->assertJsonPath('servicios.3.nombre', 'Paquete Integral')
            ->assertJsonCount(4, 'etapas')
            ->assertJsonPath('etapas.0.nombre', 'Contacto inicial y reunión exploratoria.')
            ->assertJsonPath('areas', fn (array $areas) => array_column($areas, 'nombre') === ['Recursos Humanos', 'Marketing', 'Finanzas', 'Producción y Operaciones'])
            ->assertJsonCount(0, 'proyectos');
    }

    public function test_el_seeder_reemplaza_el_ejemplo_intacto_pero_no_lo_que_edito_el_personal(): void
    {
        // Instalación anterior: la presentación y los servicios de ejemplo, sin contacto ni secciones nuevas
        Innova::query()->update(['presentacion' => 'INNOVA es la Empresa Junior de la Carrera de Administración de Empresas: un equipo de estudiantes que, con la guía de docentes de la Carrera, brinda asesoría a emprendedores, pequeñas empresas y organizaciones de Santa Cruz.', 'whatsapp' => null, 'correo' => null, 'ubicacion' => null, 'facebook' => null, 'instagram' => null, 'tiktok' => null, 'contratacion' => null]);
        ServicioInnova::query()->delete();
        EtapaInnova::query()->delete();
        foreach (['Plan de negocios', 'Estudio de mercado', 'Diagnóstico organizacional', 'Capacitación empresarial'] as $orden => $nombre) {
            ServicioInnova::create(['nombre' => $nombre, 'descripcion' => 'Ejemplo.', 'orden' => $orden]);
        }

        $this->seed(InnovaSeeder::class);

        $innova = Innova::sole();
        $this->assertStringStartsWith('INNOVA – Diagnóstico & Propuestas', $innova->presentacion);
        $this->assertSame('recursoshumanos.innova.adm@gmail.com', $innova->correo);
        $this->assertSame(self::DIAGNOSTICO, ServicioInnova::orderBy('orden')->value('nombre'));
        $this->assertSame(4, EtapaInnova::count());

        // Lo que el personal cambia ya no se toca, aunque se vuelva a ejecutar
        $innova->update(['presentacion' => 'Texto escrito por el personal de la Carrera.', 'tiktok' => null]);
        ServicioInnova::orderByDesc('orden')->first()->delete();
        $this->seed(InnovaSeeder::class);

        $this->assertSame('Texto escrito por el personal de la Carrera.', $innova->fresh()->presentacion);
        $this->assertNull($innova->fresh()->tiktok);
        $this->assertSame(3, ServicioInnova::count());
    }

    public function test_el_seeder_no_vuelve_a_cargar_una_seccion_que_el_personal_vacio(): void
    {
        $this->seed(InnovaSeeder::class);
        $editor = $this->cuenta();

        // El personal oculta «Cómo contratar» y la postulación: sin texto ni lista
        $this->actingAs($editor)->putJson('/api/innova/contratacion', ['contratacion' => '', 'etapas' => []])->assertOk();
        $this->actingAs($editor)->putJson('/api/innova/postulacion', ['postulacion' => '', 'areas' => []])->assertOk();

        $this->seed(InnovaSeeder::class);

        $innova = Innova::sole();
        $this->assertSame('', $innova->contratacion);
        $this->assertSame('', $innova->postulacion);
        $this->assertSame(0, EtapaInnova::count());
        $this->assertSame(0, AreaInnova::count());
    }

    public function test_el_editor_guarda_como_contratar_y_las_areas_en_orden(): void
    {
        $editor = $this->cuenta();

        $this->actingAs($editor)
            ->putJson('/api/innova/contratacion', [
                'contratacion' => 'Escríbanos por WhatsApp o por correo.',
                'etapas' => [['nombre' => 'Reunión inicial.'], ['nombre' => 'Propuesta.'], ['nombre' => 'Ejecución.']],
            ])
            ->assertOk()
            ->assertJsonPath('contenido.contratacion', 'Escríbanos por WhatsApp o por correo.')
            ->assertJsonCount(3, 'etapas')
            ->assertJsonPath('etapas.2.nombre', 'Ejecución.');

        $this->actingAs($editor)
            ->putJson('/api/innova/postulacion', ['postulacion' => '', 'areas' => [['nombre' => 'Finanzas'], ['nombre' => 'Marketing']]])
            ->assertOk()
            ->assertJsonPath('contenido.postulacion', '')
            ->assertJsonPath('areas.0.nombre', 'Finanzas');

        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'recurso' => 'Empresa Junior INNOVA: cómo contratar']);
        // La bitácora dice qué cambió: el texto y las etapas, en orden (sin la cuenta que editó)
        $cambios = json_decode(DB::table('bitacora')->where('recurso', 'Empresa Junior INNOVA: cómo contratar')->value('cambios'), true);
        $this->assertSame('Escríbanos por WhatsApp o por correo.', $cambios['contratacion']['despues']);
        $this->assertSame('Reunión inicial. · Propuesta. · Ejecución.', $cambios['etapas']['despues']);
        $this->assertArrayNotHasKey('user_id', $cambios);
        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'recurso' => 'Empresa Junior INNOVA: postulación de estudiantes']);

        $this->actingAs($editor)
            ->putJson('/api/innova/postulacion', ['areas' => [['nombre' => 'Finanzas'], ['nombre' => 'FINANZAS']]])
            ->assertUnprocessable()
            ->assertJsonPath('errors', fn ($e) => $e['areas.1.nombre'] === ['Esa área ya está en la lista.']);
        $this->assertSame(2, AreaInnova::count());
    }

    public function test_el_editor_registra_proyectos_y_se_validan(): void
    {
        $editor = $this->cuenta();

        $this->actingAs($editor)
            ->putJson('/api/innova/proyectos', [
                'interaccion_social' => 'Proyectos con PYMES de Santa Cruz.',
                'proyectos' => [
                    ['titulo' => 'Diagnóstico de una distribuidora', 'organizacion' => 'Distribuidora del Este', 'estado' => 'culminado', 'gestion' => 2025],
                    ['titulo' => 'Taller de liderazgo', 'estado' => 'en_curso'],
                ],
            ])
            ->assertOk()
            ->assertJsonCount(2, 'proyectos')
            ->assertJsonPath('proyectos.0.gestion', 2025)
            ->assertJsonPath('proyectos.1.organizacion', null)
            ->assertJsonPath('proyectos.1.estado', 'en_curso');

        $this->assertDatabaseHas('bitacora', ['user_id' => $editor->id, 'recurso' => 'Empresa Junior INNOVA: proyectos', 'detalle' => '2 proyecto(s)']);

        $this->actingAs($editor)
            ->putJson('/api/innova/proyectos', ['proyectos' => [['titulo' => '', 'estado' => 'archivado', 'gestion' => 1990]]])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['proyectos.0.titulo', 'proyectos.0.estado', 'proyectos.0.gestion'])
            ->assertJsonPath('errors', fn ($e) => $e['proyectos.0.estado'] === ['Elige si el proyecto está en curso o culminado.']);
        $this->assertSame(2, ProyectoInnova::count());
    }

    public function test_las_secciones_nuevas_exigen_permiso(): void
    {
        $secciones = ['contratacion' => ['etapas' => []], 'postulacion' => ['areas' => []], 'proyectos' => ['proyectos' => []]];

        foreach ($secciones as $seccion => $datos) {
            $this->putJson("/api/innova/$seccion", $datos)->assertUnauthorized();
        }

        $this->actingAs($this->cuenta(Rol::EDITOR_COMUNICACION));
        foreach ($secciones as $seccion => $datos) {
            $this->putJson("/api/innova/$seccion", $datos)->assertForbidden();
        }
    }

    public function test_los_proyectos_aparecen_en_el_buscador(): void
    {
        ProyectoInnova::create(['titulo' => 'Mystery shopper en una farmacia', 'estado' => 'culminado', 'orden' => 0]);

        $this->getJson('/api/buscar?q=farmacia')
            ->assertOk()
            ->assertJsonPath('grupos', fn (array $grupos) => collect($grupos)->contains(fn ($g) => $g['tipo'] === 'proyecto_innova'));
    }

    // ---------- CU-09 Enviar solicitud a INNOVA ----------

    public function test_un_visitante_envia_una_solicitud(): void
    {
        $this->postJson('/api/innova/solicitudes', $this->solicitud())
            ->assertCreated()
            ->assertJsonPath('mensaje', 'Recibimos tu solicitud. El equipo de INNOVA la revisará y te escribirá a tu correo.');

        $solicitud = SolicitudInnova::sole();
        $this->assertSame('pendiente', $solicitud->estado);
        $this->assertSame(self::DIAGNOSTICO, $solicitud->servicio);
        $this->assertSame('Panadería El Trigal', $solicitud->organizacion);
        $this->assertSame('carlos.mendez@gmail.com', $solicitud->correo);
        $this->assertNull($solicitud->telefono);

        // Si después cambia la lista de servicios, la solicitud conserva lo que se pidió
        ServicioInnova::query()->delete();
        $this->assertSame(self::DIAGNOSTICO, $solicitud->fresh()->servicio);
    }

    public function test_se_puede_pedir_otro_servicio_que_no_esta_en_la_lista(): void
    {
        $this->postJson('/api/innova/solicitudes', $this->solicitud(['servicio_id' => '']))->assertCreated();

        $this->assertNull(SolicitudInnova::sole()->servicio);
    }

    public function test_valida_la_solicitud_con_mensajes_en_espanol(): void
    {
        $this->postJson('/api/innova/solicitudes', $this->solicitud([
            'nombre' => '',
            'correo' => 'sin-arroba',
            'servicio_id' => 999,
            'descripcion' => 'Ayuda',
        ]))
            ->assertUnprocessable()
            ->assertJsonPath('errors.nombre.0', 'Escribe tu nombre.')
            ->assertJsonPath('errors.correo.0', 'Escribe un correo electrónico válido, por ejemplo nombre@gmail.com.')
            ->assertJsonPath('errors.servicio_id.0', 'Ese servicio ya no está disponible. Elige otro de la lista.')
            ->assertJsonPath('errors.descripcion.0', 'Describe un poco más lo que necesitas (al menos 20 caracteres).');
    }

    public function test_descarta_programas_automaticos_y_limita_envios_seguidos(): void
    {
        $this->postJson('/api/innova/solicitudes', $this->solicitud(['sitio_web' => 'spam']))->assertCreated();
        $this->assertDatabaseCount('innova_solicitudes', 0);

        for ($i = 0; $i < 4; $i++) {
            $this->postJson('/api/innova/solicitudes', $this->solicitud())->assertCreated();
        }

        $this->postJson('/api/innova/solicitudes', $this->solicitud())
            ->assertStatus(429)
            ->assertJsonPath('errors.descripcion.0', 'Ya enviaste varias solicitudes seguidas. Espera 10 minutos antes de enviar otra.');
    }

    // ---------- CU-23 Atender solicitudes de INNOVA ----------

    public function test_atender_solicitudes_exige_permiso(): void
    {
        $this->getJson('/api/gestion/innova/solicitudes')->assertUnauthorized();
        $this->actingAs($this->cuenta(Rol::EDITOR_COMUNICACION))->getJson('/api/gestion/innova/solicitudes')->assertForbidden();
    }

    public function test_el_personal_ve_las_solicitudes_y_cambia_su_estado(): void
    {
        $this->postJson('/api/innova/solicitudes', $this->solicitud())->assertCreated();
        $solicitud = SolicitudInnova::sole();
        $editor = $this->cuenta();

        $this->actingAs($editor)
            ->getJson('/api/gestion/innova/solicitudes')
            ->assertOk()
            ->assertJsonPath('data.0.estado', 'pendiente')
            ->assertJsonPath('data.0.servicio', self::DIAGNOSTICO);

        $this->actingAs($editor)
            ->patchJson("/api/gestion/innova/solicitudes/{$solicitud->id}", [
                'estado' => 'aceptada',
                'respuesta' => 'Le escribimos el 12/11 para coordinar una reunión.',
            ])
            ->assertOk()
            ->assertJsonPath('data.estado', 'aceptada')
            ->assertJsonPath('data.atendida_por', $editor->name);

        $this->assertNotNull($solicitud->fresh()->atendida_en);
        $this->assertDatabaseHas('bitacora', [
            'user_id' => $editor->id,
            'accion' => 'atender',
            'recurso' => "SolicitudInnova #{$solicitud->id}",
            'detalle' => 'Pendiente -> Aceptada',
        ]);
    }

    public function test_rechazar_exige_el_motivo(): void
    {
        $this->postJson('/api/innova/solicitudes', $this->solicitud())->assertCreated();
        $solicitud = SolicitudInnova::sole();

        $this->actingAs($this->cuenta())
            ->patchJson("/api/gestion/innova/solicitudes/{$solicitud->id}", ['estado' => 'rechazada', 'respuesta' => ''])
            ->assertUnprocessable()
            ->assertJsonPath('errors.respuesta.0', 'Escribe el motivo del rechazo para poder comunicarlo.');

        $this->actingAs($this->cuenta())
            ->patchJson("/api/gestion/innova/solicitudes/{$solicitud->id}", ['estado' => 'archivada'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.estado.0', 'Elige un estado de la lista.');

        $this->assertSame('pendiente', $solicitud->fresh()->estado);
        $this->assertTrue(Innova::recibeSolicitudes());
    }
}
