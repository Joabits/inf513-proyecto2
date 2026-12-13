<?php

namespace App\Modulos\Admision;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Una materia del examen de una convocatoria (Matemáticas, Lenguaje...). */
class MateriaExamen extends Model
{
    protected $table = 'admision_materias';

    protected $fillable = ['nombre', 'orden'];

    public function convocatoria(): BelongsTo
    {
        return $this->belongsTo(Convocatoria::class, 'convocatoria_id');
    }
}
