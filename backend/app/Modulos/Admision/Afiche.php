<?php

namespace App\Modulos\Admision;

use App\Compartido\Modelos\PerteneceAContenidoUnico;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

/** Un afiche de la convocatoria, subido al disco public. La descripción es su texto alternativo. */
class Afiche extends Model
{
    use PerteneceAContenidoUnico;

    public const CONTENIDO = ['admision_id', Admision::class];

    public const MAXIMO = 8;

    protected $table = 'admision_afiches';

    protected $fillable = ['imagen', 'descripcion', 'orden'];

    public function url(): string
    {
        return Storage::disk('public')->url($this->imagen);
    }
}
