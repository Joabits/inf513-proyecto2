<?php

namespace App\Modulos\Admision;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;

/**
 * Una convocatoria de admisión: hay dos fijas, una por modalidad (el CUP y el PSA). Cada una tiene sus materias y
 * sus afiches, y se publica por separado (publicada) y con su propio aviso en la página de inicio (en_portada).
 * Las fechas se guardan y se leen como texto AAAA-MM-DD (sin cast): así la bitácora compara bien antes y después.
 */
class Convocatoria extends Model
{
    /** modalidad => nombre corto, en el orden en que se muestran */
    public const MODALIDADES = ['cup' => 'CUP', 'psa' => 'PSA'];

    protected $table = 'admision_convocatorias';

    protected $fillable = [
        'modalidad', 'nombre', 'inscripcion_desde', 'inscripcion_hasta', 'costo', 'lugar_pago', 'informes',
        'enlace_convocatoria', 'publicada', 'en_portada',
    ];

    /** Los mismos valores por defecto de la tabla, para que una convocatoria recién creada ya los traiga. */
    protected $attributes = ['publicada' => false, 'en_portada' => true];

    protected function casts(): array
    {
        return ['publicada' => 'boolean', 'en_portada' => 'boolean'];
    }

    /** La convocatoria de esa modalidad; si todavía no existe, se crea vacía y sin publicar. */
    public static function deModalidad(string $modalidad): self
    {
        return self::firstOrCreate(['modalidad' => $modalidad]);
    }

    /** @return Collection<int, self> Las dos convocatorias (cup, psa), con sus listas; crea la que falte. */
    public static function todas(): Collection
    {
        return collect(array_keys(self::MODALIDADES))
            ->map(fn (string $modalidad) => self::deModalidad($modalidad)->load(['materias', 'afiches']));
    }

    /** @return Collection<int, self> Solo las publicadas, con sus listas, en el orden de las modalidades. */
    public static function publicadas(): Collection
    {
        return self::ordenar(self::query()->where('publicada', true)->with(['materias', 'afiches'])->get());
    }

    /** @param  iterable<self>  $convocatorias */
    public static function ordenar(iterable $convocatorias): Collection
    {
        $orden = array_flip(array_keys(self::MODALIDADES));

        return collect($convocatorias)->sortBy(fn (self $c) => $orden[$c->modalidad] ?? count($orden))->values();
    }

    /** «CUP» o «PSA», para la bitácora */
    public function nombreCorto(): string
    {
        return self::MODALIDADES[$this->modalidad] ?? strtoupper($this->modalidad);
    }

    public function materias(): HasMany
    {
        return $this->hasMany(MateriaExamen::class, 'convocatoria_id')->orderBy('orden')->orderBy('id');
    }

    public function afiches(): HasMany
    {
        return $this->hasMany(Afiche::class, 'convocatoria_id')->orderBy('orden')->orderBy('id');
    }

    /** Quién la editó por última vez. */
    public function autor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
