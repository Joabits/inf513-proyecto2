<?php

namespace App\Modulos\Vinculacion;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model as Eloquent;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

/**
 * Una oferta de práctica o pasantía de una empresa. Se ve en la página de prácticas si está publicada y hasta su
 * fecha de cierre, inclusive; después queda en el panel como vencida. El cierre se guarda y se lee como texto
 * AAAA-MM-DD (sin cast): así la bitácora compara bien antes y después. La imagen (logo o foto, opcional) es una ruta en
 * el disco public y la pone el controlador, no el formulario.
 */
class OfertaPractica extends Eloquent
{
    protected $table = 'practicas_ofertas';

    protected $fillable = [
        'empresa', 'cargo', 'descripcion', 'modalidad', 'semestre_minimo', 'cierre', 'enlace', 'contacto', 'publicada',
    ];

    /** El mismo valor por defecto de la tabla, para que una oferta recién creada ya lo traiga. */
    protected $attributes = ['publicada' => false];

    protected function casts(): array
    {
        return ['publicada' => 'boolean', 'semestre_minimo' => 'integer'];
    }

    /** Las que ve el visitante: publicadas y con el cierre hoy o más adelante, la que cierra primero arriba. */
    public function scopeVigentes(Builder $consulta): Builder
    {
        return $consulta->where('publicada', true)
            ->where('cierre', '>=', today()->toDateString())
            ->orderBy('cierre')
            ->orderBy('id');
    }

    /** Ya pasó su fecha de cierre: no se ve en la página aunque esté publicada. */
    public function vencida(): bool
    {
        return $this->cierre < today()->toDateString();
    }

    /** Dirección del logo o la foto de la oferta, o null si no tiene. */
    public function urlImagen(): ?string
    {
        return $this->imagen ? Storage::disk('public')->url($this->imagen) : null;
    }

    /** «Practicante de marketing en Empresa X», para la bitácora y las confirmaciones. */
    public function titulo(): string
    {
        return "{$this->cargo} en {$this->empresa}";
    }

    /** Quién la editó por última vez. */
    public function autor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
