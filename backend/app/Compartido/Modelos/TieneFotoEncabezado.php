<?php

namespace App\Compartido\Modelos;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

/**
 * Para el contenido de una página que lleva la foto del encabezado que sube la Carrera (SGOE, prácticas).
 * La tabla tiene las columnas foto (ruta en el disco public) y foto_descripcion; sin foto propia, la página muestra
 * la predeterminada del portal (FOTOS_ENCABEZADO).
 */
trait TieneFotoEncabezado
{
    /** Dirección de la foto que subió la Carrera, o null (se muestra la predeterminada). */
    public function urlFoto(): ?string
    {
        return $this->foto ? Storage::disk('public')->url($this->foto) : null;
    }

    /** Reemplaza la foto y guarda la fila. La anterior se borra del disco recién cuando la nueva ya quedó guardada. */
    public function ponerFoto(UploadedFile $archivo, string $descripcion, string $carpeta): void
    {
        $anterior = $this->foto;
        $this->foto = $archivo->store($carpeta, 'public');
        $this->foto_descripcion = $descripcion;
        $this->save();
        if ($anterior) {
            Storage::disk('public')->delete($anterior);
        }
    }

    /** Vuelve a la foto predeterminada. Devuelve false si no había una propia (no cambia nada). */
    public function quitarFoto(): bool
    {
        if (! $this->foto) {
            return false;
        }

        Storage::disk('public')->delete($this->foto);
        $this->foto = null;
        $this->foto_descripcion = null;
        $this->save();

        return true;
    }
}
