<?php

use App\Modulos\MallaCurricular\GestionMallaController;
use App\Modulos\MallaCurricular\MallaController;
use Illuminate\Support\Facades\Route;

// CU-02 Consultar malla curricular (público): el plan vigente, u otro plan publicado con ?plan=<código>
Route::get('/malla-curricular', [MallaController::class, 'mostrar']);

// CU-16 Gestionar información académica: planes de estudio y sus mallas
Route::middleware('auth:sanctum')->prefix('gestion/malla')->scopeBindings()->group(function () {
    Route::middleware('permiso:informacion_academica.ver')->group(function () {
        Route::get('/planes', [GestionMallaController::class, 'planes']);
        Route::get('/planes/{plan}', [GestionMallaController::class, 'detalle']);
    });

    Route::middleware('permiso:informacion_academica.editar')->group(function () {
        Route::post('/planes', [GestionMallaController::class, 'crear']);
        Route::put('/planes/{plan}', [GestionMallaController::class, 'actualizar']);
        Route::patch('/planes/{plan}/estado', [GestionMallaController::class, 'cambiarEstado']);
        Route::delete('/planes/{plan}', [GestionMallaController::class, 'eliminar']);
        Route::post('/planes/{plan}/materias', [GestionMallaController::class, 'crearMateria']);
        Route::put('/planes/{plan}/materias/{materia}', [GestionMallaController::class, 'actualizarMateria']);
        Route::patch('/planes/{plan}/materias/{materia}/mover', [GestionMallaController::class, 'moverMateria']);
        Route::delete('/planes/{plan}/materias/{materia}', [GestionMallaController::class, 'eliminarMateria']);
    });
});
