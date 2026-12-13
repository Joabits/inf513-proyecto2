<?php

namespace App\Modulos\Admision;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Convocatoria vigente de la admisión de nuevos estudiantes: una sola fila.
 * Las fechas se guardan y se leen como texto AAAA-MM-DD (sin cast): así la bitácora compara bien antes y después.
 */
class Admision extends Model
{
    protected $table = 'admision';

    protected $fillable = [
        'presentacion', 'convocatoria', 'inscripcion_desde', 'inscripcion_hasta', 'costo', 'lugar_pago', 'informes',
        'enlace_convocatoria', 'nota',
    ];

    /** La fila de la convocatoria; si todavía no existe, se crea vacía para colgar de ella las listas. */
    public static function actual(): self
    {
        return self::query()->orderBy('id')->first() ?? self::create();
    }

    public function modalidades(): HasMany
    {
        return $this->hasMany(Modalidad::class, 'admision_id')->orderBy('orden');
    }

    public function requisitos(): HasMany
    {
        return $this->hasMany(Requisito::class, 'admision_id')->orderBy('orden');
    }

    /** Quién la editó por última vez. */
    public function autor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
