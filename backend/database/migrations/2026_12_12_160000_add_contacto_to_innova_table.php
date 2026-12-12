<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Datos de contacto propios de la Empresa Junior INNOVA (no son los de la Carrera, que están en Configuración). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('innova', function (Blueprint $table) {
            $table->string('ubicacion', 160)->nullable()->after('correo');
            $table->string('whatsapp', 15)->nullable()->after('ubicacion'); // solo números, con el código de país
            $table->string('facebook', 300)->nullable()->after('whatsapp');
            $table->string('instagram', 300)->nullable()->after('facebook');
            $table->string('tiktok', 300)->nullable()->after('instagram');
        });
    }

    public function down(): void
    {
        Schema::table('innova', function (Blueprint $table) {
            $table->dropColumn(['ubicacion', 'whatsapp', 'facebook', 'instagram', 'tiktok']);
        });
    }
};
