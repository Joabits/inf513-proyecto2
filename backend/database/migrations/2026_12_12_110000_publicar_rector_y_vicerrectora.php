<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/*
 * El Rector y la Vicerrectora se cargaron ocultos en el directorio de autoridades. La Carrera pidió
 * mostrarlos con su foto, junto al Decano y el Vicedecano. Solo cambia su visibilidad: si después se
 * ocultan desde el panel, esta migración no vuelve a correr.
 */
return new class extends Migration
{
    private const CARGOS = ['Rector U.A.G.R.M.', 'Vicerrectora U.A.G.R.M.'];

    public function up(): void
    {
        DB::table('personal_carrera')->where('grupo', 'autoridad')->whereIn('cargo', self::CARGOS)->update(['visible' => true]);
    }

    public function down(): void
    {
        DB::table('personal_carrera')->where('grupo', 'autoridad')->whereIn('cargo', self::CARGOS)->update(['visible' => false]);
    }
};
