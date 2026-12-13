<?php

namespace App\Modulos\Documentos;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Categoria extends Model
{
    protected $table = 'documento_categorias';

    protected $fillable = ['nombre'];

    /** «Reglamentos», «reglamentos» y «REGLAMENTOS» tienen la misma clave. */
    public static function clave(string $nombre): string
    {
        return Str::lower(Str::ascii(Str::squish($nombre)));
    }

    /**
     * La categoría con ese nombre o, si no hay, una nueva. Busca por la clave (no por el nombre exacto): si el personal
     * ya creó «Practicas empresariales», sin tilde, se usa esa en lugar de chocar con la clave única.
     */
    public static function buscarOCrear(string $nombre): self
    {
        return self::where('clave', self::clave($nombre))->first() ?? self::create(['nombre' => $nombre]);
    }

    protected static function booted(): void
    {
        static::saving(function (Categoria $categoria) {
            $categoria->nombre = Str::squish($categoria->nombre);
            $categoria->clave = self::clave($categoria->nombre);
        });
    }
}
