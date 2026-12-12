<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * La malla curricular pasa a tener varios planes de estudio: la Carrera prepara un plan nuevo sin dejar de mostrar
 * el actual, y cuando el nuevo entra en vigencia el anterior sigue publicado para quienes lo cursan.
 *
 * 1. malla_plan.estado: borrador (solo en el panel), vigente (el que se muestra primero; uno solo) o anterior
 *    (publicado, para consulta). El plan que ya existía queda vigente.
 * 2. malla_plan.descripcion: a quién se aplica el plan («para quienes ingresan desde la gestión I-2027»).
 * 3. El código del plan no se repite, y la sigla de una materia ya no es única en toda la tabla sino dentro de su
 *    plan: el plan nuevo puede volver a usar ADM-100.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('malla_plan', function (Blueprint $table) {
            $table->string('estado', 10)->default('borrador')->after('codigo');
            $table->string('descripcion', 300)->nullable()->after('estado');
        });

        $primero = DB::table('malla_plan')->orderBy('id')->value('id');
        if ($primero !== null) {
            DB::table('malla_plan')->where('id', $primero)->update(['estado' => 'vigente']);
            DB::table('malla_plan')->where('id', '<>', $primero)->update(['estado' => 'anterior']);
        }

        Schema::table('malla_plan', function (Blueprint $table) {
            $table->unique('codigo');
        });

        Schema::table('malla_materias', function (Blueprint $table) {
            $table->dropUnique(['sigla']);
            $table->unique(['plan_id', 'sigla']);
        });
    }

    public function down(): void
    {
        Schema::table('malla_materias', function (Blueprint $table) {
            $table->dropUnique(['plan_id', 'sigla']);
            $table->unique('sigla');
        });

        Schema::table('malla_plan', function (Blueprint $table) {
            $table->dropUnique(['codigo']);
            $table->dropColumn(['estado', 'descripcion']);
        });
    }
};
