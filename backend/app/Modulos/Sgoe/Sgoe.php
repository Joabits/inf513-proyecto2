<?php

namespace App\Modulos\Sgoe;

use App\Compartido\Modelos\TieneFotoEncabezado;
use App\Models\User;
use App\Modulos\Documentos\Categoria;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** Textos de la página del SGOE: una sola fila. */
class Sgoe extends Model
{
    use TieneFotoEncabezado;

    protected $table = 'sgoe';

    protected $fillable = ['presentacion', 'politica', 'acreditacion', 'estructura_documental', 'categoria_documentos_id'];

    public function compromisos(): HasMany
    {
        return $this->hasMany(Compromiso::class, 'sgoe_id')->orderBy('orden');
    }

    public function procesos(): HasMany
    {
        return $this->hasMany(Proceso::class, 'sgoe_id')->orderBy('orden');
    }

    /** Categoría de Documentos donde se publican los documentos del sistema. */
    public function categoriaDocumentos(): BelongsTo
    {
        return $this->belongsTo(Categoria::class, 'categoria_documentos_id');
    }

    /** Quién la editó por última vez. */
    public function autor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
