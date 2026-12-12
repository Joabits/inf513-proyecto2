<?php

namespace App\Modulos\Vinculacion;

use App\Compartido\Modelos\PerteneceAContenidoUnico;
use Illuminate\Database\Eloquent\Model as Eloquent;

/** Una modalidad de práctica (voluntaria, asistida...). */
class ModalidadPractica extends Eloquent
{
    use PerteneceAContenidoUnico;

    public const CONTENIDO = ['practicas_id', Practicas::class];

    protected $table = 'practicas_modalidades';

    protected $fillable = ['nombre', 'descripcion', 'orden'];
}
