<?php

namespace App\Modulos\Graduados;

use App\Models\User;
use Illuminate\Database\Eloquent\Model as EloquentModel;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** Programa ALUMNI CAE: presentación y sus dos líneas de trabajo. Una sola fila, como las demás secciones. */
class ProgramaAlumni extends EloquentModel
{
    protected $table = 'alumni_programa';

    protected $fillable = ['presentacion', 'linea_seguimiento', 'linea_asociacion'];

    public function servicios(): HasMany
    {
        return $this->hasMany(ServicioAlumni::class, 'programa_id')->orderBy('orden');
    }

    /** Quién lo editó por última vez. */
    public function autor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
