<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * CU-10 y CU-18: la solicitud de cuenta que espera aprobación queda marcada en el registro del graduado. Antes se
 * deducía de que la cuenta estuviera inactiva, y una cuenta que el Director desactivaba en Usuarios aparecía como
 * solicitud: se podía «aprobar» (reactivarla) o «rechazar» (borrar al graduado). Las cuentas que crea el personal
 * desde el panel nacen activas y sin esta marca.
 *
 * Los registros que ya existen se marcan con la regla que se usaba al iniciar sesión: una cuenta de graduado inactiva
 * que nunca ingresó es una solicitud; si alguna vez ingresó, fue desactivada. Tampoco es una solicitud la que ya se
 * aprobó aunque el graduado no haya llegado a ingresar y el Director la haya desactivado después: lo dice la bitácora
 * («aprobar» en Graduados, o la activación de la cuenta, que el trigger registra como «activar_usuario»).
 *
 * Antes de migrar en producción conviene contar, con una consulta de solo lectura, cuántos registros se marcarán.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('graduados', function (Blueprint $table) {
            $table->boolean('solicitud_pendiente')->default(false)->after('cuenta_id');
        });

        $rolGraduado = DB::table('roles')->where('slug', 'usuario')->value('id');
        if ($rolGraduado === null) {
            return;
        }

        // La concatenación con || sirve igual en PostgreSQL y en SQLite (las pruebas)
        $cuentasSinAprobar = DB::table('users')
            ->select('users.id')
            ->where('users.rol_id', $rolGraduado)
            ->where('users.activo', false)
            ->whereNotExists(fn (Builder $ingresos) => $ingresos->select(DB::raw(1))
                ->from('bitacora')
                ->whereColumn('bitacora.user_id', 'users.id')
                ->where('bitacora.tipo', 'ingreso_ok'))
            ->whereNotExists(fn (Builder $activaciones) => $activaciones->select(DB::raw(1))
                ->from('bitacora')
                ->where('bitacora.accion', 'activar_usuario')
                ->whereRaw("bitacora.recurso = ('Usuario #' || users.id)"));

        DB::table('graduados')
            ->whereIn('cuenta_id', $cuentasSinAprobar)
            ->whereNotExists(fn (Builder $aprobaciones) => $aprobaciones->select(DB::raw(1))
                ->from('bitacora')
                ->where('bitacora.tipo', 'accion')
                ->where('bitacora.accion', 'aprobar')
                ->whereRaw("bitacora.recurso = ('Graduado #' || graduados.id)"))
            ->update(['solicitud_pendiente' => true]);
    }

    public function down(): void
    {
        Schema::table('graduados', function (Blueprint $table) {
            $table->dropColumn('solicitud_pendiente');
        });
    }
};
