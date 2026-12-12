<?php

use App\Modulos\Graduados\Controller;
use App\Modulos\Graduados\ProgramaAlumniController;
use Illuminate\Support\Facades\Route;

// Directorio público (/alumni): solo datos académicos
Route::get('/graduados', [Controller::class, 'listarPublicos']);

// Programa ALUMNI CAE: la página pública y su edición (la hace quien gestiona los graduados)
Route::get('/alumni/programa', [ProgramaAlumniController::class, 'mostrar']);
Route::middleware(['auth:sanctum', 'permiso:graduados.editar'])->prefix('gestion/alumni')->group(function () {
    Route::put('/programa', [ProgramaAlumniController::class, 'actualizarContenido']);
    Route::put('/servicios', [ProgramaAlumniController::class, 'guardarServicios']);
});

// CU-10: un graduado solicita su cuenta desde el portal. Público: hasta 5 solicitudes cada 10 minutos por conexión
Route::post('/graduados/solicitudes', [Controller::class, 'solicitarCuenta'])->middleware('throttle:5,10');

// CU-18: la exportación lleva datos personales, por eso tiene su propio permiso
Route::get('/gestion/graduados/exportar', [Controller::class, 'exportarCsv'])->middleware(['auth:sanctum', 'permiso:graduados.exportar']);

// CU-10 y CU-18: el personal registra, consulta, edita y elimina. Registrar y editar llevan también la foto y la
// cuenta para ingresar (GuardarGraduadoRequest). Un {id} que no es un número da 404
Route::middleware('auth:sanctum')->prefix('gestion/graduados')->group(function () {
    Route::get('/', [Controller::class, 'index'])->middleware('permiso:graduados.ver');
    // Programa ALUMNI CAE: indicadores del seguimiento a titulados (solo totales)
    Route::get('/seguimiento', [Controller::class, 'indicadores'])->middleware('permiso:graduados.ver');
    Route::post('/', [Controller::class, 'store'])->middleware('permiso:graduados.crear');
    // Con foto, el formulario llega por POST con _method=PUT: PHP no lee archivos en un PUT
    Route::put('/{id}', [Controller::class, 'update'])->whereNumber('id')->middleware('permiso:graduados.editar');
    // Eliminar el graduado elimina también su cuenta de graduado, si tiene
    Route::delete('/{id}', [Controller::class, 'destroy'])->whereNumber('id')->middleware('permiso:graduados.eliminar');
    // Solicitudes de cuenta de graduados: aprobar activa la cuenta; rechazar borra el registro y la cuenta
    Route::patch('/{id}/cuenta', [Controller::class, 'aprobarCuenta'])->whereNumber('id')->middleware('permiso:graduados.editar');
    Route::delete('/{id}/solicitud', [Controller::class, 'rechazarSolicitud'])->whereNumber('id')->middleware('permiso:graduados.eliminar');
    // La Carrera también sube o quita la foto del directorio (por ejemplo, una que no corresponde)
    Route::post('/{id}/foto', [Controller::class, 'subirFoto'])->whereNumber('id')->middleware('permiso:graduados.editar');
    Route::delete('/{id}/foto', [Controller::class, 'quitarFoto'])->whereNumber('id')->middleware('permiso:graduados.editar');
    // Contraseña nueva para el graduado que la olvidó. El panel ya la asigna desde Editar; se mantiene por compatibilidad
    Route::put('/{id}/clave', [Controller::class, 'cambiarClave'])->whereNumber('id')->middleware('permiso:graduados.editar');
});

// CU-10: el graduado con cuenta (rol Graduado) registra y actualiza sus propios datos
Route::middleware('auth:sanctum')->prefix('mi-cuenta/graduado')->group(function () {
    Route::get('/', [Controller::class, 'miGraduado'])->middleware('permiso:mi_graduado.ver');
    Route::put('/', [Controller::class, 'guardarMiGraduado'])->middleware('permiso:mi_graduado.editar');
    // Su foto para el Directorio de Graduados
    Route::post('/foto', [Controller::class, 'subirMiFoto'])->middleware('permiso:mi_graduado.editar');
    Route::delete('/foto', [Controller::class, 'quitarMiFoto'])->middleware('permiso:mi_graduado.editar');
});
