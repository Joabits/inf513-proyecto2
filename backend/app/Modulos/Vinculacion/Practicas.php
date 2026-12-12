<?php

namespace App\Modulos\Vinculacion;

use App\Modulos\Documentos\Categoria;
use Illuminate\Database\Eloquent\Model as Eloquent;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Textos de la página «Prácticas empresariales»: una sola fila. */
class Practicas extends Eloquent
{
    protected $table = 'practicas';

    protected $fillable = ['presentacion', 'proceso', 'categoria_documentos_id'];

    /** Categoría de Documentos donde se publican las cartas modelo y demás documentos de prácticas. */
    public function categoriaDocumentos(): BelongsTo
    {
        return $this->belongsTo(Categoria::class, 'categoria_documentos_id');
    }
}
