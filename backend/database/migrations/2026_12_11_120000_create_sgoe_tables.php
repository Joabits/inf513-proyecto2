<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Sistema de Gestión para Organizaciones Educativas (SGOE, NB/ISO 21001:2025), pedido de la Carrera en el apartado 11.
 *
 * 1. sgoe: los textos de la página (una sola fila, como las demás secciones), con quién la editó por última vez
 *    (user_id -> users) y la categoría de Documentos donde se publican el manual, las fichas de proceso y los demás
 *    documentos del sistema (categoria_documentos_id -> documento_categorias).
 * 2. sgoe_compromisos: los compromisos de la Política de Gestión Organizacional.
 * 3. sgoe_procesos: el mapa de procesos, por nivel (estratégico, misional o de soporte). Entre los misionales, los
 *    «paralelos» acompañan la trayectoria del estudiante sin ser un paso de ella.
 * Las dos listas cuelgan de sgoe y se borran con ella.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sgoe', function (Blueprint $table) {
            $table->id();
            $table->text('presentacion');
            $table->text('politica');
            $table->text('acreditacion')->nullable();
            $table->text('estructura_documental')->nullable();
            $table->foreignId('categoria_documentos_id')->nullable()->constrained('documento_categorias')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('sgoe_compromisos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sgoe_id')->constrained('sgoe')->cascadeOnDelete();
            $table->string('titulo', 100);
            $table->string('descripcion', 400);
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });

        Schema::create('sgoe_procesos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sgoe_id')->constrained('sgoe')->cascadeOnDelete();
            $table->string('nivel', 12);
            $table->string('nombre', 80);
            $table->boolean('paralelo')->default(false);
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();

            $table->index(['nivel', 'orden']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sgoe_procesos');
        Schema::dropIfExists('sgoe_compromisos');
        Schema::dropIfExists('sgoe');
    }
};
