<?php

namespace App\Modulos\Graduados;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model as EloquentModel;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class Model extends EloquentModel
{
    use HasFactory;

    protected $table = 'graduados';

    protected $fillable = [
        'nombre_completo',
        'ci',
        'correo',
        'telefono',
        'gestion_ingreso',
        'gestion_egreso',
        'modalidad',
        'titulo_tema',
        // La sube el propio graduado (Service::cambiarFoto): no llega con el resto de sus datos
        'foto',
        'user_id',
        'cuenta_id',
        // Seguimiento a titulados: lo llena el propio graduado (Seguimiento::preparar)
        'consentimiento_seguimiento',
        'situacion_laboral',
        'empresa',
        'cargo',
        'sector',
        'area_desempeno',
        'ciudad',
        'formacion_continua',
        'temas_actualizacion',
        'interes_asociacion',
        'seguimiento_actualizado_en',
    ];

    protected function casts(): array
    {
        return [
            'consentimiento_seguimiento' => 'boolean',
            'temas_actualizacion' => 'array',
            'interes_asociacion' => 'boolean',
            'seguimiento_actualizado_en' => 'datetime',
        ];
    }

    /** Al borrar el registro (por el panel o al rechazar la solicitud) se borra también su foto. */
    protected static function booted(): void
    {
        static::deleted(function (self $graduado) {
            if ($graduado->foto) {
                Storage::disk('public')->delete($graduado->foto);
            }
        });
    }

    /** Dirección pública de la foto, o null si no subió una. */
    public function urlFoto(): ?string
    {
        return $this->foto ? Storage::disk('public')->url($this->foto) : null;
    }

    public function autor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /** CU-10: la cuenta del propio graduado (rol Usuario), si tiene. */
    public function cuenta(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cuenta_id');
    }

    /** Participa en el seguimiento a titulados y respondió hace menos de un año. */
    public function seguimientoVigente(): bool
    {
        return $this->consentimiento_seguimiento && ! $this->seguimientoPendiente();
    }

    /** Nunca respondió el seguimiento, o lo respondió hace más de un año: hay que pedirle que lo actualice. */
    public function seguimientoPendiente(): bool
    {
        return $this->seguimiento_actualizado_en === null
            || $this->seguimiento_actualizado_en->lt(now()->subMonths(Seguimiento::MESES_VIGENCIA));
    }

    /** Solicitó su cuenta desde el portal y la Carrera todavía no la aprobó (o la cuenta está desactivada). */
    public function cuentaPendiente(): bool
    {
        return $this->cuenta !== null && ! $this->cuenta->activo;
    }
}
