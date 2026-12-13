<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Pasantías y prácticas empresariales (apartado 7 «Vinculación y Extensión» de la Carrera):
 *
 * 1. practicas: los textos de la página (una sola fila), con quién la editó por última vez (user_id -> users) y la
 *    categoría de Documentos donde se publican las cartas modelo (categoria_documentos_id -> documento_categorias).
 * 2. practicas_modalidades: voluntaria, asistida (ADM450)...
 * 3. practicas_requisitos: lo que presenta el estudiante (carta de solicitud, histórico académico...).
 * Las dos listas cuelgan de practicas y se borran con ella.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('practicas', function (Blueprint $table) {
            $table->id();
            $table->text('presentacion');
            $table->text('proceso')->nullable();
            $table->foreignId('categoria_documentos_id')->nullable()->constrained('documento_categorias')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('practicas_modalidades', function (Blueprint $table) {
            $table->id();
            $table->foreignId('practicas_id')->constrained('practicas')->cascadeOnDelete();
            $table->string('nombre', 80);
            $table->string('descripcion', 300);
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });

        Schema::create('practicas_requisitos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('practicas_id')->constrained('practicas')->cascadeOnDelete();
            $table->string('nombre', 200);
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('practicas_requisitos');
        Schema::dropIfExists('practicas_modalidades');
        Schema::dropIfExists('practicas');
    }
};
