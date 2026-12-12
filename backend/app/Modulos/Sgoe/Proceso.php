<?php

namespace App\Modulos\Sgoe;

use App\Compartido\Modelos\PerteneceAContenidoUnico;
use Illuminate\Database\Eloquent\Model;

/** Un proceso del mapa del SGOE. */
class Proceso extends Model
{
    use PerteneceAContenidoUnico;

    public const CONTENIDO = ['sgoe_id', Sgoe::class];

    /** Los tres niveles del mapa, en el orden en que se muestran. */
    public const NIVELES = ['estrategico', 'misional', 'soporte'];

    protected $table = 'sgoe_procesos';

    protected $fillable = ['nivel', 'nombre', 'paralelo', 'orden'];

    protected function casts(): array
    {
        return ['paralelo' => 'boolean'];
    }
}
