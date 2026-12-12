<?php

namespace App\Modulos\Graduados;

use App\Models\Rol;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model as EloquentModel;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class Model extends EloquentModel
{
    use HasFactory;

    /**
     * Las modalidades de graduación que se aceptan, en el orden en que se ofrecen. El frontend tiene la misma lista
     * en graduados/modalidades.ts: si cambia aquí, cambia allá.
     */
    public const MODALIDADES = ['Tesis de Grado', 'Proyecto de Grado', 'Examen de Grado', 'Trabajo Dirigido', 'Graduación por Excelencia'];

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
        // La sube el propio graduado desde Mis datos o la Carrera desde el panel (al registrarlo o al editarlo).
        // Ninguna petición la trae entre sus datos: el controlador pasa solo Request::CAMPOS y el archivo aparte
        'foto',
        'user_id',
        'cuenta_id',
        // Lo fija el servidor (Service::solicitarCuenta y aprobarCuenta): ninguna petición tiene una regla para él
        'solicitud_pendiente',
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
            'solicitud_pendiente' => 'boolean',
            'consentimiento_seguimiento' => 'boolean',
            'temas_actualizacion' => 'array',
            'interes_asociacion' => 'boolean',
            'seguimiento_actualizado_en' => 'datetime',
        ];
    }

    /**
     * Al borrar el registro (por el panel o al rechazar la solicitud) se borra también su foto, pero solo cuando la
     * transacción se confirma: si se revierte, el registro vuelve y su foto sigue en el disco.
     */
    protected static function booted(): void
    {
        static::deleted(function (self $graduado) {
            $ruta = $graduado->foto;
            if ($ruta) {
                DB::afterCommit(fn () => Storage::disk('public')->delete($ruta));
            }
        });
    }

    /** Dirección pública de la foto, o null si no tiene. */
    public function urlFoto(): ?string
    {
        return $this->foto ? Storage::disk('public')->url($this->foto) : null;
    }

    public function autor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /** CU-10: la cuenta del propio graduado (rol Graduado), si tiene. */
    public function cuenta(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cuenta_id');
    }

    /**
     * Los que se muestran en el Directorio de Graduados: sin las solicitudes de cuenta que la Carrera todavía no
     * aprobó (sus datos no se validaron) ni los graduados cuya cuenta está desactivada.
     */
    public function scopePublicables(Builder $consulta): Builder
    {
        return $consulta->where('solicitud_pendiente', false)
            ->whereDoesntHave('cuenta', fn (Builder $cuenta) => $cuenta->where('activo', false));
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

    /**
     * Solicitó su cuenta desde el portal y la Carrera todavía no la aprobó. Una cuenta desactivada en Usuarios no es
     * una solicitud: se gestiona allí.
     */
    public function cuentaPendiente(): bool
    {
        return (bool) $this->solicitud_pendiente;
    }

    /**
     * El estado de su cuenta para ingresar, como se lee en la exportación: Sin cuenta, Por aprobar, Activa o Desactivada.
     * Un registro antiguo enlazado a una cuenta del personal dice «Cuenta del personal»: no es la del graduado.
     */
    public function estadoCuenta(): string
    {
        return match (true) {
            $this->cuentaPendiente() => 'Por aprobar',
            $this->cuenta === null => 'Sin cuenta',
            $this->cuenta->rol?->slug !== Rol::USUARIO => 'Cuenta del personal',
            (bool) $this->cuenta->activo => 'Activa',
            default => 'Desactivada',
        };
    }
}
