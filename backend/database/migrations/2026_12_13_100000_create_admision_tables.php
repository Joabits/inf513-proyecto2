<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Admisión de nuevos estudiantes (modalidades PSA, CUP y admisiones especiales). La convocatoria cambia cada semestre.
 *
 * 1. admision: los datos de la convocatoria vigente (una sola fila, como las demás secciones): presentación, nombre,
 *    fechas de inscripción, costo, lugar de pago, informes, enlace oficial y la nota bajo los requisitos, con quién la
 *    editó por última vez (user_id -> users).
 * 2. admision_materias: las materias del examen.
 * 3. admision_pasos: los pasos para inscribirse, cada uno con su enlace oficial opcional.
 * 4. admision_requisitos: los documentos que se presentan.
 * 5. admision_modalidades: PSA, CUP, admisiones especiales...
 * 6. admision_afiches: las imágenes de la convocatoria que sube el personal (disco public).
 * Las listas cuelgan de admision, se borran con ella y se muestran por «orden».
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admision', function (Blueprint $table) {
            $table->id();
            $table->text('presentacion')->nullable();
            $table->string('convocatoria', 150)->nullable();
            $table->date('inscripcion_desde')->nullable();
            $table->date('inscripcion_hasta')->nullable();
            $table->string('costo', 100)->nullable();
            $table->string('lugar_pago', 300)->nullable();
            $table->string('informes', 60)->nullable();
            $table->string('enlace_convocatoria', 300)->nullable();
            $table->string('nota', 600)->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('admision_materias', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admision_id')->constrained('admision')->cascadeOnDelete();
            $table->string('nombre', 80);
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });

        Schema::create('admision_pasos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admision_id')->constrained('admision')->cascadeOnDelete();
            $table->string('titulo', 120);
            $table->string('descripcion', 400)->nullable();
            $table->string('enlace', 300)->nullable();
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });

        Schema::create('admision_requisitos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admision_id')->constrained('admision')->cascadeOnDelete();
            $table->string('nombre', 200);
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });

        Schema::create('admision_modalidades', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admision_id')->constrained('admision')->cascadeOnDelete();
            $table->string('nombre', 120);
            $table->string('descripcion', 600);
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });

        Schema::create('admision_afiches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admision_id')->constrained('admision')->cascadeOnDelete();
            $table->string('imagen');
            $table->string('descripcion', 200);
            $table->unsignedSmallInteger('orden')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admision_afiches');
        Schema::dropIfExists('admision_modalidades');
        Schema::dropIfExists('admision_requisitos');
        Schema::dropIfExists('admision_pasos');
        Schema::dropIfExists('admision_materias');
        Schema::dropIfExists('admision');
    }
};
