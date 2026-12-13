<?php

use App\Modulos\Admision\AdmisionController;
use Illuminate\Support\Facades\Route;

// Admisión de nuevos estudiantes: página pública y su edición (permiso de Información académica, como la malla)
Route::get('/admision', [AdmisionController::class, 'mostrar']);

Route::middleware(['auth:sanctum', 'permiso:informacion_academica.editar'])->prefix('gestion/admision')->group(function () {
    Route::put('/convocatoria', [AdmisionController::class, 'guardarConvocatoria']);
    Route::put('/inscripcion', [AdmisionController::class, 'guardarInscripcion']);
    Route::put('/modalidades', [AdmisionController::class, 'guardarModalidades']);
    // Afiches de la convocatoria: subir (multipart), ordenar, cambiar la descripción y eliminar
    Route::post('/afiches', [AdmisionController::class, 'subirAfiche']);
    Route::put('/afiches/orden', [AdmisionController::class, 'ordenarAfiches']);
    Route::patch('/afiches/{afiche}', [AdmisionController::class, 'editarAfiche'])->whereNumber('afiche');
    Route::delete('/afiches/{afiche}', [AdmisionController::class, 'eliminarAfiche'])->whereNumber('afiche');
});
