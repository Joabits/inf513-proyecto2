<?php

namespace App\Modulos\Innova;

use App\Compartido\Modelos\PerteneceAContenidoUnico;
use Illuminate\Database\Eloquent\Model;

/** Un proyecto de INNOVA con una empresa u organización, culminado o en curso. */
class ProyectoInnova extends Model
{
    use PerteneceAContenidoUnico;

    public const CONTENIDO = ['innova_id', Innova::class];

    public const ESTADOS = ['en_curso' => 'En curso', 'culminado' => 'Culminado'];

    protected $table = 'innova_proyectos';

    protected $fillable = ['titulo', 'organizacion', 'descripcion', 'estado', 'gestion', 'orden'];

    protected function casts(): array
    {
        return ['gestion' => 'integer'];
    }
}
