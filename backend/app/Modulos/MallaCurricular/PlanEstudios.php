<?php

namespace App\Modulos\MallaCurricular;

use App\Modulos\InformacionAcademica\Model as InformacionAcademica;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Un plan de estudios con su malla. Puede haber varios: el vigente (uno solo, el que se muestra primero), los
 * anteriores (siguen publicados para quienes los cursan) y los borradores (la Carrera los prepara en el panel).
 * Es parte de la información académica, que muestra el vigente en su página; al crearlo se enlaza solo a esa fila
 * si ya existe (si no, la enlaza la información académica cuando se guarda por primera vez).
 */
class PlanEstudios extends Model
{
    public const BORRADOR = 'borrador';

    public const VIGENTE = 'vigente';

    public const ANTERIOR = 'anterior';

    public const ESTADOS = [self::BORRADOR, self::VIGENTE, self::ANTERIOR];

    /** Los que ve el visitante. */
    public const PUBLICADOS = [self::VIGENTE, self::ANTERIOR];

    protected $table = 'malla_plan';

    protected $fillable = ['codigo', 'estado', 'descripcion', 'nivel', 'sistema', 'semestres', 'titulaciones', 'nota_graduacion'];

    protected function casts(): array
    {
        return ['semestres' => 'integer'];
    }

    protected static function booted(): void
    {
        static::creating(function (PlanEstudios $plan) {
            $plan->informacion_academica_id ??= InformacionAcademica::query()->orderBy('id')->value('id');
        });
    }

    public function informacionAcademica(): BelongsTo
    {
        return $this->belongsTo(InformacionAcademica::class, 'informacion_academica_id');
    }

    /** Materias del plan, por semestre. */
    public function materias(): HasMany
    {
        return $this->hasMany(Materia::class, 'plan_id')->orderBy('semestre')->orderBy('orden');
    }

    public function scopePublicados(Builder $consulta): Builder
    {
        return $consulta->whereIn('estado', self::PUBLICADOS);
    }

    public function publicado(): bool
    {
        return in_array($this->estado, self::PUBLICADOS, true);
    }
}
