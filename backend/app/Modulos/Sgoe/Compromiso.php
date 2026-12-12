<?php

namespace App\Modulos\Sgoe;

use App\Compartido\Modelos\PerteneceAContenidoUnico;
use Illuminate\Database\Eloquent\Model;

/** Un compromiso de la Política de Gestión Organizacional (formación profesional, mejora continua...). */
class Compromiso extends Model
{
    use PerteneceAContenidoUnico;

    public const CONTENIDO = ['sgoe_id', Sgoe::class];

    protected $table = 'sgoe_compromisos';

    protected $fillable = ['titulo', 'descripcion', 'orden'];
}
