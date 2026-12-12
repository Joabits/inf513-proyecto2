<?php

namespace App\Modulos\Graduados;

use App\Compartido\Modelos\PerteneceAContenidoUnico;
use Illuminate\Database\Eloquent\Model as EloquentModel;

/** Un servicio u oportunidad del Programa ALUMNI CAE (cursos, posgrado, vinculación, ofertas laborales...). */
class ServicioAlumni extends EloquentModel
{
    use PerteneceAContenidoUnico;

    public const CONTENIDO = ['programa_id', ProgramaAlumni::class];

    protected $table = 'alumni_servicios';

    protected $fillable = ['titulo', 'descripcion', 'enlace', 'orden'];
}
