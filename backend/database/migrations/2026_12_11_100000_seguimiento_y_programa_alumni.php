<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Programa ALUMNI CAE (pedido de la Carrera, apartado 9 «Graduados – Alumni»).
 *
 * 1. Seguimiento a titulados: el propio graduado, en «Mis datos de graduado», registra su situación laboral, dónde
 *    trabaja, su formación posterior y en qué temas necesita actualizarse. Solo se guarda si acepta participar
 *    (consentimiento_seguimiento); seguimiento_actualizado_en dice cuándo respondió por última vez, participe o no,
 *    para volver a preguntarle al año.
 *    Nada de esto se publica: el panel muestra totales y la exportación los lleva para el personal autorizado.
 * 2. alumni_programa: la presentación del programa y sus dos líneas de trabajo (una sola fila, como las demás
 *    secciones), con quién la editó por última vez (user_id -> users).
 * 3. alumni_servicios: los servicios y oportunidades del programa; cuelgan de alumni_programa y se borran con él.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('graduados', function (Blueprint $table) {
            $table->boolean('consentimiento_seguimiento')->default(false);
            $table->string('situacion_laboral', 20)->nullable();
            $table->string('empresa', 150)->nullable();
            $table->string('cargo', 150)->nullable();
            $table->string('sector', 20)->nullable();
            $table->string('area_desempeno', 30)->nullable();
            $table->string('ciudad', 120)->nullable();
            $table->text('formacion_continua')->nullable();
            $table->json('temas_actualizacion')->nullable();
            $table->boolean('interes_asociacion')->default(false);
            $table->timestamp('seguimiento_actualizado_en')->nullable();
        });

        Schema::create('alumni_programa', function (Blueprint $table) {
            $table->id();
            $table->text('presentacion');
            $table->text('linea_seguimiento');
            $table->text('linea_asociacion');
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('alumni_servicios', function (Blueprint $table) {
            $table->id();
            $table->foreignId('programa_id')->constrained('alumni_programa')->cascadeOnDelete();
            $table->string('titulo', 80);
            $table->string('descripcion', 300);
            $table->string('enlace', 255)->nullable();
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('alumni_servicios');
        Schema::dropIfExists('alumni_programa');

        Schema::table('graduados', function (Blueprint $table) {
            $table->dropColumn([
                'consentimiento_seguimiento', 'situacion_laboral', 'empresa', 'cargo', 'sector', 'area_desempeno',
                'ciudad', 'formacion_continua', 'temas_actualizacion', 'interes_asociacion', 'seguimiento_actualizado_en',
            ]);
        });
    }
};
