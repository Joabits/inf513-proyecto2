<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Empresa Junior INNOVA, con lo que pidió la Carrera en el apartado 7 «Vinculación y Extensión»:
 *
 * 1. innova: tres textos nuevos de la página: cómo contratar (para empresas), cómo postularse (para estudiantes)
 *    y la presentación de los proyectos con empresas e interacción social.
 * 2. innova_etapas: las etapas para contratar a INNOVA (contacto inicial, propuesta, acuerdo, ejecución).
 * 3. innova_areas: las áreas a las que se postulan los estudiantes (Recursos Humanos, Marketing...).
 * 4. innova_proyectos: los proyectos culminados y en curso.
 * Las tres listas cuelgan de innova (innova_id -> innova), como innova_servicios, y se borran con ella.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('innova', function (Blueprint $table) {
            $table->text('contratacion')->nullable();
            $table->text('postulacion')->nullable();
            $table->text('interaccion_social')->nullable();
        });

        Schema::create('innova_etapas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('innova_id')->constrained('innova')->cascadeOnDelete();
            $table->string('nombre', 160);
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });

        Schema::create('innova_areas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('innova_id')->constrained('innova')->cascadeOnDelete();
            $table->string('nombre', 80);
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });

        Schema::create('innova_proyectos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('innova_id')->constrained('innova')->cascadeOnDelete();
            $table->string('titulo', 160);
            $table->string('organizacion', 160)->nullable();
            $table->string('descripcion', 400)->nullable();
            $table->string('estado', 12); // en_curso o culminado
            $table->unsignedSmallInteger('gestion')->nullable(); // año en que se hizo o empezó
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('innova_proyectos');
        Schema::dropIfExists('innova_areas');
        Schema::dropIfExists('innova_etapas');

        Schema::table('innova', function (Blueprint $table) {
            $table->dropColumn(['contratacion', 'postulacion', 'interaccion_social']);
        });
    }
};
