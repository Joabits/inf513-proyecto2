<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Foto del encabezado de la página del SGOE, que sube la Carrera; sin ella se muestra la predeterminada. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sgoe', function (Blueprint $table) {
            $table->string('foto')->nullable()->after('estructura_documental');
            $table->string('foto_descripcion', 150)->nullable()->after('foto');
        });
    }

    public function down(): void
    {
        Schema::table('sgoe', function (Blueprint $table) {
            $table->dropColumn(['foto', 'foto_descripcion']);
        });
    }
};
