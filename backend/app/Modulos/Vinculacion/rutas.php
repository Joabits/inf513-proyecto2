<?php

use App\Modulos\Vinculacion\ContenidoController;
use App\Modulos\Vinculacion\Controller as VinculacionController;
use Illuminate\Support\Facades\Route;

// Texto de introducción de la página «Convenios y vinculación»: público, y su edición en el panel
Route::get('/vinculacion/contenido', [ContenidoController::class, 'mostrar']);
Route::put('/vinculacion/contenido', [ContenidoController::class, 'actualizar'])->middleware(['auth:sanctum', 'permiso:vinculacion.editar']);

Route::get('/vinculaciones', [VinculacionController::class, 'index']);
Route::get('/vinculaciones/{id}', [VinculacionController::class, 'show']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/vinculaciones', [VinculacionController::class, 'store'])->middleware('permiso:vinculacion.crear');
    Route::post('/vinculaciones/{id}', [VinculacionController::class, 'update'])->middleware('permiso:vinculacion.editar');
    Route::put('/vinculaciones/{id}', [VinculacionController::class, 'update'])->middleware('permiso:vinculacion.editar');
    Route::delete('/vinculaciones/{id}', [VinculacionController::class, 'destroy'])->middleware('permiso:vinculacion.eliminar');
});
