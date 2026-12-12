<?php

namespace App\Modulos\Innova;

use App\Compartido\Modelos\PerteneceAContenidoUnico;
use Illuminate\Database\Eloquent\Model;

/** Un área a la que pueden postularse los estudiantes (Recursos Humanos, Marketing...). */
class AreaInnova extends Model
{
    use PerteneceAContenidoUnico;

    public const CONTENIDO = ['innova_id', Innova::class];

    protected $table = 'innova_areas';

    protected $fillable = ['nombre', 'orden'];
}
