<?php

namespace App\Modulos\Admision;

use App\Compartido\Modelos\PerteneceAContenidoUnico;
use Illuminate\Database\Eloquent\Model;

/** Una materia del examen de admisión (Matemáticas, Lenguaje...). */
class MateriaExamen extends Model
{
    use PerteneceAContenidoUnico;

    public const CONTENIDO = ['admision_id', Admision::class];

    protected $table = 'admision_materias';

    protected $fillable = ['nombre', 'orden'];
}
