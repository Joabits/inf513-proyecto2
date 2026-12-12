<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
 * Foto del graduado para el Directorio de Graduados. La sube el propio graduado desde «Mis datos de graduado»
 * (es opcional); se guarda la ruta relativa del disco público.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('graduados', function (Blueprint $table) {
            $table->string('foto')->nullable()->after('titulo_tema');
        });
    }

    public function down(): void
    {
        Schema::table('graduados', function (Blueprint $table) {
            $table->dropColumn('foto');
        });
    }
};
