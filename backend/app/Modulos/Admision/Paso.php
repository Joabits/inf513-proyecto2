<?php

namespace App\Modulos\Admision;

use App\Compartido\Modelos\PerteneceAContenidoUnico;
use Illuminate\Database\Eloquent\Model;

/** Un paso para inscribirse, con su enlace oficial opcional (preinscripción, pago, cita...). */
class Paso extends Model
{
    use PerteneceAContenidoUnico;

    public const CONTENIDO = ['admision_id', Admision::class];

    protected $table = 'admision_pasos';

    protected $fillable = ['titulo', 'descripcion', 'enlace', 'orden'];
}
