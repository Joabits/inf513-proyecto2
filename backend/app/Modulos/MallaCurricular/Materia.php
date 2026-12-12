<?php

namespace App\Modulos\MallaCurricular;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/** Materia de un plan de estudios. La sigla no se repite dentro del plan. */
class Materia extends Model
{
    protected $table = 'malla_materias';

    protected $fillable = ['sigla', 'nombre', 'semestre', 'horas_teoricas', 'horas_practicas', 'creditos', 'optativa', 'orden'];

    protected function casts(): array
    {
        return [
            'semestre' => 'integer',
            'horas_teoricas' => 'integer',
            'horas_practicas' => 'integer',
            'creditos' => 'integer',
            'optativa' => 'boolean',
            'orden' => 'integer',
        ];
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(PlanEstudios::class, 'plan_id');
    }

    /** Materias que hay que aprobar antes de cursar esta. */
    public function prerrequisitos(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'malla_prerrequisitos', 'materia_id', 'prerrequisito_id');
    }

    /** Materias que la piden como prerrequisito. */
    public function habilita(): BelongsToMany
    {
        return $this->belongsToMany(self::class, 'malla_prerrequisitos', 'prerrequisito_id', 'materia_id');
    }
}
