<?php

use App\Modulos\Admision\AdmisionController;
use App\Modulos\Admision\Convocatoria;
use Illuminate\Support\Facades\Route;

// Admisión de nuevos estudiantes: página pública (solo las convocatorias publicadas) y su edición
// (permiso de Información académica, como la malla)
Route::get('/admision', [AdmisionController::class, 'mostrar']);

Route::middleware('auth:sanctum')->prefix('gestion/admision')->group(function () {
    // El panel trae siempre las dos convocatorias, publicadas o no
    Route::get('/', [AdmisionController::class, 'panel'])->middleware('permiso:informacion_academica.ver');

    Route::middleware('permiso:informacion_academica.editar')->group(function () {
        // Cada convocatoria (cup | psa; otra modalidad no existe): sus datos y materias, y sus afiches
        Route::prefix('convocatorias/{modalidad}')
            ->where(['modalidad' => implode('|', array_keys(Convocatoria::MODALIDADES))])
            ->group(function () {
                Route::put('/', [AdmisionController::class, 'guardarConvocatoria']);
                Route::post('/afiches', [AdmisionController::class, 'subirAfiche']);
                Route::put('/afiches/orden', [AdmisionController::class, 'ordenarAfiches']);
            });

        // La página, una sola para las dos convocatorias
        Route::put('/inscripcion', [AdmisionController::class, 'guardarInscripcion']);
        Route::put('/presentacion-modalidades', [AdmisionController::class, 'guardarPresentacionModalidades']);

        // Un afiche, de la convocatoria que sea: cambiar la descripción y eliminar
        Route::patch('/afiches/{afiche}', [AdmisionController::class, 'editarAfiche'])->whereNumber('afiche');
        Route::delete('/afiches/{afiche}', [AdmisionController::class, 'eliminarAfiche'])->whereNumber('afiche');
    });
});
