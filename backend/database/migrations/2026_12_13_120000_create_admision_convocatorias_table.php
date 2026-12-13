<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Admisión con dos convocatorias fijas, una por modalidad: el CUP (diciembre y enero) y el PSA (febrero a julio).
 * Cada una tiene sus datos, sus materias, sus afiches y se publica por separado; la página (presentación, nota,
 * pasos, requisitos y modalidades) sigue siendo una sola para las dos.
 *
 * 1. admision_convocatorias: modalidad (cup | psa, única), nombre, fechas de inscripción, costo, lugar de pago,
 *    informes, enlace oficial, publicada (se ve en /admision), en_portada (aviso en la página de inicio) y quién la
 *    editó por última vez (user_id -> users).
 * 2. admision_materias y admision_afiches pasan a colgar de su convocatoria (convocatoria_id), ya no de admision.
 * 3. La convocatoria que había en admision pasa a ser la del CUP, publicada y con todas las materias y afiches.
 *    La del PSA no se crea aquí: la siembra AdmisionSeeder como borrador, o la crea el panel al abrirse.
 * 4. admision se queda con la presentación, la nota y quién la editó.
 */
return new class extends Migration
{
    /** Columnas de la convocatoria que salen de admision */
    private const DATOS = ['inscripcion_desde', 'inscripcion_hasta', 'costo', 'lugar_pago', 'informes', 'enlace_convocatoria'];

    private const LISTAS = ['admision_materias', 'admision_afiches'];

    public function up(): void
    {
        Schema::create('admision_convocatorias', function (Blueprint $table) {
            $table->id();
            $table->string('modalidad', 10)->unique();
            $table->string('nombre', 150)->nullable();
            $table->date('inscripcion_desde')->nullable();
            $table->date('inscripcion_hasta')->nullable();
            $table->string('costo', 100)->nullable();
            $table->string('lugar_pago', 300)->nullable();
            $table->string('informes', 60)->nullable();
            $table->string('enlace_convocatoria', 300)->nullable();
            $table->boolean('publicada')->default(false);
            $table->boolean('en_portada')->default(true);
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        foreach (self::LISTAS as $lista) {
            Schema::table($lista, function (Blueprint $table) {
                $table->foreignId('convocatoria_id')->nullable()->constrained('admision_convocatorias')->cascadeOnDelete();
            });
        }

        $admision = DB::table('admision')->orderBy('id')->first();
        if ($admision !== null) {
            $cup = DB::table('admision_convocatorias')->insertGetId([
                'modalidad' => 'cup',
                'nombre' => $admision->convocatoria,
                ...collect(self::DATOS)->mapWithKeys(fn (string $campo) => [$campo => $admision->{$campo}])->all(),
                'publicada' => true,
                'en_portada' => true,
                'user_id' => $admision->user_id,
                'created_at' => $admision->created_at ?? now(),
                'updated_at' => now(),
            ]);

            foreach (self::LISTAS as $lista) {
                DB::table($lista)->update(['convocatoria_id' => $cup]);
            }
        }

        // Todas las materias y afiches ya tienen su convocatoria: la clave pasa a ser obligatoria y deja de ser admision_id
        foreach (self::LISTAS as $lista) {
            Schema::table($lista, function (Blueprint $table) {
                $table->dropConstrainedForeignId('admision_id');
                $table->foreignId('convocatoria_id')->nullable(false)->change();
            });
        }

        Schema::table('admision', function (Blueprint $table) {
            $table->dropColumn(['convocatoria', ...self::DATOS]);
        });
    }

    /** Vuelve a una sola convocatoria en admision: se queda la del CUP; el PSA, sus materias y sus afiches se pierden. */
    public function down(): void
    {
        Schema::table('admision', function (Blueprint $table) {
            $table->string('convocatoria', 150)->nullable();
            $table->date('inscripcion_desde')->nullable();
            $table->date('inscripcion_hasta')->nullable();
            $table->string('costo', 100)->nullable();
            $table->string('lugar_pago', 300)->nullable();
            $table->string('informes', 60)->nullable();
            $table->string('enlace_convocatoria', 300)->nullable();
        });

        $cup = DB::table('admision_convocatorias')->where('modalidad', 'cup')->first();
        $admision = DB::table('admision')->orderBy('id')->value('id');
        if ($cup !== null) {
            $datos = [
                'convocatoria' => $cup->nombre,
                ...collect(self::DATOS)->mapWithKeys(fn (string $campo) => [$campo => $cup->{$campo}])->all(),
            ];
            if ($admision === null) {
                $admision = DB::table('admision')->insertGetId([...$datos, 'created_at' => now(), 'updated_at' => now()]);
            } else {
                DB::table('admision')->where('id', $admision)->update($datos);
            }
        }

        foreach (self::LISTAS as $lista) {
            DB::table($lista)->where('convocatoria_id', '<>', $cup?->id ?? 0)->delete();

            Schema::table($lista, function (Blueprint $table) {
                $table->foreignId('admision_id')->nullable()->constrained('admision')->cascadeOnDelete();
            });
            DB::table($lista)->update(['admision_id' => $admision]);

            Schema::table($lista, function (Blueprint $table) {
                $table->dropConstrainedForeignId('convocatoria_id');
                $table->foreignId('admision_id')->nullable(false)->change();
            });
        }

        Schema::dropIfExists('admision_convocatorias');
    }
};
