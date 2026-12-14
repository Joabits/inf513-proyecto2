<?php

namespace App\Modulos\Vinculacion;

use App\Compartido\Servicios\Bitacora;
use App\Http\Controllers\Controller as BaseController;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;

/**
 * Ofertas de práctica en el panel. Cada cambio devuelve la lista completa, como la ve el panel: primero las vigentes
 * o por publicar (la que cierra antes arriba) y al final las vencidas (la más reciente arriba). Con imagen, el
 * formulario llega como multipart; al editar, por POST con _method=PUT, porque PHP no lee archivos en un PUT.
 */
class OfertaPracticaController extends BaseController
{
    /** Carpeta del disco public donde quedan los logos y las fotos de las ofertas */
    private const CARPETA = 'practicas/ofertas';

    public function __construct(private Bitacora $bitacora) {}

    public function listar(): array
    {
        $ofertas = OfertaPractica::with('autor:id,name')->get();
        [$vencidas, $vigentes] = $ofertas->partition(fn (OfertaPractica $o) => $o->vencida());

        return [
            'data' => [
                ...$vigentes->sortBy([['cierre', 'asc'], ['id', 'asc']])->values()->map(fn (OfertaPractica $o) => self::panel($o)),
                ...$vencidas->sortBy([['cierre', 'desc'], ['id', 'desc']])->values()->map(fn (OfertaPractica $o) => self::panel($o)),
            ],
        ];
    }

    public function crear(OfertaPracticaRequest $request): JsonResponse
    {
        $oferta = new OfertaPractica($request->safe()->except(['imagen', 'quitar_imagen']));
        $oferta->imagen = $request->file('imagen')?->store(self::CARPETA, 'public');
        $oferta->user_id = $request->user()->id;
        $oferta->save();
        $this->bitacora->accion($request->user(), 'crear', self::recurso($oferta), $oferta->titulo());

        return response()->json($this->listar(), 201);
    }

    public function actualizar(OfertaPracticaRequest $request, OfertaPractica $oferta): array
    {
        $oferta->fill($request->safe()->except(['imagen', 'quitar_imagen']));
        $anterior = $oferta->imagen;
        if ($request->hasFile('imagen') || $request->boolean('quitar_imagen')) {
            $oferta->imagen = $request->file('imagen')?->store(self::CARPETA, 'public');
        }
        $oferta->user_id = $request->user()->id;
        $oferta->save();
        // La anterior se borra recién cuando la oferta ya quedó guardada con la nueva
        if ($anterior && $anterior !== $oferta->imagen) {
            Storage::disk('public')->delete($anterior);
        }

        $cambios = Arr::except(Bitacora::diferencias($oferta) ?? [], ['user_id']);
        // La ruta del archivo no le dice nada a quien lee la bitácora
        if (isset($cambios['imagen'])) {
            $cambios['imagen'] = ['antes' => $anterior ? 'imagen anterior' : 'sin imagen', 'despues' => $oferta->imagen ? 'imagen nueva' : 'sin imagen'];
        }
        $this->bitacora->accion($request->user(), 'editar', self::recurso($oferta), $oferta->titulo(), $cambios ?: null);

        return $this->listar();
    }

    public function eliminar(Request $request, OfertaPractica $oferta): array
    {
        $titulo = $oferta->titulo();
        $recurso = self::recurso($oferta);
        $oferta->delete();
        if ($oferta->imagen) {
            Storage::disk('public')->delete($oferta->imagen);
        }
        $this->bitacora->accion($request->user(), 'eliminar', $recurso, $titulo);

        return $this->listar();
    }

    /** Lo que ve el visitante en la página de prácticas. */
    public static function publica(OfertaPractica $oferta): array
    {
        return [
            ...$oferta->only(['id', 'empresa', 'cargo', 'descripcion', 'modalidad', 'semestre_minimo', 'cierre', 'enlace', 'contacto']),
            'imagen' => $oferta->urlImagen(),
        ];
    }

    /** En el panel, además, si está publicada, si ya venció y quién la editó por última vez. */
    private static function panel(OfertaPractica $oferta): array
    {
        return [
            ...self::publica($oferta),
            'publicada' => $oferta->publicada,
            'vencida' => $oferta->vencida(),
            'autor' => $oferta->autor?->name,
            'actualizado_en' => $oferta->updated_at?->toIso8601String(),
        ];
    }

    private static function recurso(OfertaPractica $oferta): string
    {
        return "Prácticas empresariales: oferta #{$oferta->id}";
    }
}
