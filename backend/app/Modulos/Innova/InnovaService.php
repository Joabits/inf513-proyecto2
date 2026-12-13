<?php

namespace App\Modulos\Innova;

use App\Compartido\Servicios\Bitacora;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Página de la Empresa Junior INNOVA (CU-22). */
class InnovaService
{
    public function __construct(private Bitacora $bitacora) {}

    public function informacion(): array
    {
        return [
            'contenido' => Innova::first(),
            'servicios' => ServicioInnova::orderBy('orden')->get(),
            'etapas' => EtapaInnova::orderBy('orden')->get(),
            'areas' => AreaInnova::orderBy('orden')->get(),
            'proyectos' => ProyectoInnova::orderBy('orden')->get(),
        ];
    }

    public function actualizarContenido(array $datos, User $usuario): void
    {
        $innova = Innova::first() ?? new Innova;
        $antes = $innova->exists ? $innova->recibe_solicitudes : null;

        // Un campo que el personal deja vacío se guarda vacío (''), no null: así InnovaSeeder sabe que fue a propósito
        // y no vuelve a cargar el texto de la Carrera (null = nunca se guardó desde el panel).
        $innova->fill(array_map(fn ($valor) => $valor ?? '', $datos));
        $innova->user_id = $usuario->id;
        $innova->save();

        $detalle = $antes !== null && $antes !== $innova->recibe_solicitudes
            ? ($innova->recibe_solicitudes ? 'Abrió la recepción de solicitudes' : 'Cerró la recepción de solicitudes')
            : null;

        $cambios = Arr::except(Bitacora::diferencias($innova) ?? [], ['user_id']);
        $this->bitacora->accion($usuario, 'editar', 'Empresa Junior INNOVA: presentación', $detalle, $cambios ?: null);
    }

    /** La lista se edita completa: su posición es el orden en que se muestra. */
    public function guardarServicios(array $servicios, User $usuario): void
    {
        $antes = ServicioInnova::orderBy('orden')->pluck('nombre')->all();

        DB::transaction(function () use ($servicios) {
            ServicioInnova::query()->delete();

            foreach (array_values($servicios) as $orden => $servicio) {
                ServicioInnova::create([...$servicio, 'orden' => $orden]);
            }
        });

        $cambios = Bitacora::compararLista('servicios', $antes, array_column($servicios, 'nombre'));
        $this->bitacora->accion($usuario, 'editar', 'Empresa Junior INNOVA: servicios', null, $cambios ?: null);
    }

    /** «Cómo contratar»: el texto y las etapas se guardan juntos. */
    public function guardarContratacion(array $datos, User $usuario): void
    {
        $cambios = $this->guardarSeccion('contratacion', $datos['contratacion'] ?? null, EtapaInnova::class, 'etapas', $datos['etapas'], $usuario);
        $this->bitacora->accion($usuario, 'editar', 'Empresa Junior INNOVA: cómo contratar', null, $cambios);
    }

    /** «Postúlate a INNOVA»: el texto y las áreas se guardan juntos. */
    public function guardarPostulacion(array $datos, User $usuario): void
    {
        $cambios = $this->guardarSeccion('postulacion', $datos['postulacion'] ?? null, AreaInnova::class, 'areas', $datos['areas'], $usuario);
        $this->bitacora->accion($usuario, 'editar', 'Empresa Junior INNOVA: postulación de estudiantes', null, $cambios);
    }

    public function guardarProyectos(array $datos, User $usuario): void
    {
        $cambios = $this->guardarSeccion('interaccion_social', $datos['interaccion_social'] ?? null, ProyectoInnova::class, 'proyectos', $datos['proyectos'], $usuario);
        $this->bitacora->accion($usuario, 'editar', 'Empresa Junior INNOVA: proyectos', count($datos['proyectos']).' proyecto(s)', $cambios);
    }

    /**
     * Guarda el texto de una sección y reemplaza su lista completa: la posición es el orden en que se muestra.
     * Las listas cuelgan de la presentación, así que primero tiene que existir. Devuelve qué cambió, para la bitácora.
     *
     * Un texto vacío se guarda como '' (no null): así InnovaSeeder sabe que el personal vació la sección a propósito
     * y no vuelve a cargarla.
     *
     * @param  class-string<Model>  $modelo
     */
    private function guardarSeccion(string $columna, ?string $texto, string $modelo, string $nombreLista, array $lista, User $usuario): ?array
    {
        $innova = Innova::first() ?? throw ValidationException::withMessages([
            $columna => 'Primero guarde la presentación de INNOVA y después esta sección.',
        ]);

        $nombre = $modelo === ProyectoInnova::class ? 'titulo' : 'nombre';
        $listaAntes = $modelo::orderBy('orden')->pluck($nombre)->all();

        DB::transaction(function () use ($innova, $columna, $texto, $modelo, $lista, $usuario) {
            $innova->{$columna} = $texto ?? '';
            $innova->user_id = $usuario->id;
            $innova->save();

            $modelo::query()->delete();
            foreach (array_values($lista) as $orden => $fila) {
                $modelo::create([...$fila, 'orden' => $orden]);
            }
        });

        $cambios = [
            ...(Bitacora::diferencias($innova) ?? []),
            ...Bitacora::compararLista($nombreLista, $listaAntes, array_column($lista, $nombre)),
        ];
        unset($cambios['user_id']);

        return $cambios ?: null;
    }
}
