<?php

namespace App\Modulos\Admision;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * La página de admisión de nuevos estudiantes: una sola fila con la presentación y la nota bajo los requisitos.
 * De ella cuelgan los pasos, los requisitos y las modalidades; las convocatorias (CUP y PSA) van aparte.
 */
class Admision extends Model
{
    protected $table = 'admision';

    protected $fillable = ['presentacion', 'nota'];

    /** La fila de la página; si todavía no existe, se crea vacía para colgar de ella las listas. */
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
