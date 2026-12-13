<?php

namespace App\Modulos\Admision;

use App\Compartido\Modelos\PerteneceAContenidoUnico;
use Illuminate\Database\Eloquent\Model;

/** Un documento que presenta el postulante al inscribirse. */
class Requisito extends Model
{
    use PerteneceAContenidoUnico;

    public const CONTENIDO = ['admision_id', Admision::class];

    protected $table = 'admision_requisitos';

    protected $fillable = ['nombre', 'orden'];
}
