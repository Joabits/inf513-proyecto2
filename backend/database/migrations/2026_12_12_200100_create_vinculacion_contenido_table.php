<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Texto de introducción de la página «Convenios y vinculación» (apartado 7 de la Carrera). Una sola fila, como el
 * contenido de las demás secciones, con quién la editó por última vez (user_id -> users).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vinculacion_contenido', function (Blueprint $table) {
            $table->id();
            $table->text('presentacion');
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vinculacion_contenido');
    }
};
