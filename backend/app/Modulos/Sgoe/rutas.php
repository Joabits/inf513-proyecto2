<?php

use App\Modulos\Sgoe\SgoeController;
use Illuminate\Support\Facades\Route;

// Sistema de Gestión para Organizaciones Educativas (SGOE): página pública y su edición (Editor Institucional)
Route::get('/sgoe', [SgoeController::class, 'mostrar']);

Route::middleware(['auth:sanctum', 'permiso:institucional.editar'])->prefix('gestion/sgoe')->group(function () {
    Route::get('/categorias', [SgoeController::class, 'categorias']);
    Route::put('/contenido', [SgoeController::class, 'actualizarContenido']);
    Route::put('/compromisos', [SgoeController::class, 'guardarCompromisos']);
    Route::put('/procesos', [SgoeController::class, 'guardarProcesos']);
    // Foto del encabezado de la página: subirla o volver a la predeterminada
    Route::post('/foto', [SgoeController::class, 'subirFoto']);
    Route::delete('/foto', [SgoeController::class, 'quitarFoto']);
});
