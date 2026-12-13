<?php

namespace App\Modulos\Admision;

use App\Compartido\Modelos\PerteneceAContenidoUnico;
use Illuminate\Database\Eloquent\Model;

/** Una modalidad de ingreso (PSA, CUP, admisiones especiales...). */
class Modalidad extends Model
{
    use PerteneceAContenidoUnico;

    public const CONTENIDO = ['admision_id', Admision::class];

    protected $table = 'admision_modalidades';

    protected $fillable = ['nombre', 'descripcion', 'orden'];
}
