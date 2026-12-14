<?php

use App\Modulos\Vinculacion\ContenidoController;
use App\Modulos\Vinculacion\Controller as VinculacionController;
use App\Modulos\Vinculacion\OfertaPracticaController;
use App\Modulos\Vinculacion\PracticasController;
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
    Route::patch('/vinculaciones/{id}/publicacion', [VinculacionController::class, 'cambiarPublicacion'])->whereNumber('id')->middleware('permiso:vinculacion.editar');
    Route::delete('/vinculaciones/{id}', [VinculacionController::class, 'destroy'])->middleware('permiso:vinculacion.eliminar');
});

// Pasantías y prácticas empresariales: página pública y su edición (Editor Institucional)
Route::get('/practicas', [PracticasController::class, 'mostrar']);

Route::middleware('auth:sanctum')->prefix('gestion/practicas')->group(function () {
    Route::middleware('permiso:vinculacion.editar')->group(function () {
        Route::get('/categorias', [PracticasController::class, 'categorias']);
        Route::put('/', [PracticasController::class, 'actualizar']);
        // Foto del encabezado de la página: subirla o volver a la predeterminada
        Route::post('/foto', [PracticasController::class, 'subirFoto']);
        Route::delete('/foto', [PracticasController::class, 'quitarFoto']);
    });

    // Ofertas de práctica de las empresas: el panel las ve todas, también los borradores y las vencidas
    Route::get('/ofertas', [OfertaPracticaController::class, 'listar'])->middleware('permiso:vinculacion.ver');
    Route::post('/ofertas', [OfertaPracticaController::class, 'crear'])->middleware('permiso:vinculacion.crear');
    Route::put('/ofertas/{oferta}', [OfertaPracticaController::class, 'actualizar'])->whereNumber('oferta')->middleware('permiso:vinculacion.editar');
    Route::delete('/ofertas/{oferta}', [OfertaPracticaController::class, 'eliminar'])->whereNumber('oferta')->middleware('permiso:vinculacion.eliminar');
});
