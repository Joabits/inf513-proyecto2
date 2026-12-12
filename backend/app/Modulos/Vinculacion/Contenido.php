<?php

namespace App\Modulos\Vinculacion;

use Illuminate\Database\Eloquent\Model as Eloquent;

/** Texto de introducción de la página «Convenios y vinculación»: una sola fila. */
class Contenido extends Eloquent
{
    protected $table = 'vinculacion_contenido';

    protected $fillable = ['presentacion'];
}
