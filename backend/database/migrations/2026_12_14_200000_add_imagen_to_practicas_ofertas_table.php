<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * El logo de la empresa o una foto del lugar de la práctica, opcional: imagen es su ruta en el disco public.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('practicas_ofertas', function (Blueprint $table) {
            $table->string('imagen', 255)->nullable()->after('contacto');
        });
    }

    public function down(): void
    {
        Schema::table('practicas_ofertas', function (Blueprint $table) {
            $table->dropColumn('imagen');
        });
    }
};
