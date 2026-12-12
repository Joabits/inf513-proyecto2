<?php

namespace App\Modulos\Innova;

use App\Compartido\Modelos\PerteneceAContenidoUnico;
use Illuminate\Database\Eloquent\Model;

/** Una etapa para contratar a INNOVA (contacto inicial, propuesta técnico-económica...). */
class EtapaInnova extends Model
{
    use PerteneceAContenidoUnico;

    public const CONTENIDO = ['innova_id', Innova::class];

    protected $table = 'innova_etapas';

    protected $fillable = ['nombre', 'orden'];
}
