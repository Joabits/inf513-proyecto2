<?php

namespace App\Modulos\Admision;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

/** Un afiche de una convocatoria, subido al disco public. La descripción es su texto alternativo. */
class Afiche extends Model
{
    /** Afiches por convocatoria */
    public const MAXIMO = 8;

    protected $table = 'admision_afiches';

    protected $fillable = ['imagen', 'descripcion', 'orden'];

    public function convocatoria(): BelongsTo
    {
        return $this->belongsTo(Convocatoria::class, 'convocatoria_id');
    }

    public function url(): string
    {
        return Storage::disk('public')->url($this->imagen);
    }
}
