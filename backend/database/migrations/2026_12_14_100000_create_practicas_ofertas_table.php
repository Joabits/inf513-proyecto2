<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Ofertas de práctica: las pasantías y prácticas que una empresa ofrece a los estudiantes de la Carrera.
 * La página de prácticas muestra las publicadas hasta su fecha de cierre (cierre); al día siguiente dejan de verse
 * solas y quedan en el panel como vencidas. La modalidad es el nombre de una de practicas_modalidades, guardado como
 * texto: esa lista se guarda completa cada vez y sus filas cambian de id. user_id -> users: quién la editó por última vez.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('practicas_ofertas', function (Blueprint $table) {
            $table->id();
            $table->string('empresa', 120);
            $table->string('cargo', 120);
            $table->string('descripcion', 600);
            $table->string('modalidad', 80)->nullable();
            $table->unsignedTinyInteger('semestre_minimo')->nullable();
            $table->date('cierre');
            $table->string('enlace', 300)->nullable();
            $table->string('contacto', 150)->nullable();
            $table->boolean('publicada')->default(false);
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['publicada', 'cierre']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('practicas_ofertas');
    }
};
