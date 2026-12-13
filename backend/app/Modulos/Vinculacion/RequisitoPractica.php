<?php

namespace App\Modulos\Vinculacion;

use App\Compartido\Modelos\PerteneceAContenidoUnico;
use Illuminate\Database\Eloquent\Model as Eloquent;

/** Un documento que presenta el estudiante para su práctica. */
class RequisitoPractica extends Eloquent
{
    use PerteneceAContenidoUnico;

    public const CONTENIDO = ['practicas_id', Practicas::class];

    protected $table = 'practicas_requisitos';

    protected $fillable = ['nombre', 'orden'];
}
