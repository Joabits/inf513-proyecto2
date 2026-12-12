<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * El rol «Usuario» solo lo tienen los graduados (su único permiso es mi_graduado), pero el nombre confundía en el
 * panel: toda cuenta es un usuario. Se muestra como «Graduado». El identificador interno (slug 'usuario') no cambia.
 */
return new class extends Migration
{
    private const DESCRIPCION_ANTERIOR = 'Visitante registrado (por ejemplo, un graduado).';

    public function up(): void
    {
        DB::table('roles')->where('slug', 'usuario')->update([
            'nombre' => 'Graduado',
            'descripcion' => 'Actualiza sus propios datos y su foto del Directorio de Graduados. No gestiona el portal.',
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        DB::table('roles')->where('slug', 'usuario')->update([
            'nombre' => 'Usuario',
            'descripcion' => self::DESCRIPCION_ANTERIOR,
            'updated_at' => now(),
        ]);
    }
};
