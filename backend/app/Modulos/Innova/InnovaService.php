<?php

namespace App\Modulos\Innova;

use App\Compartido\Servicios\Bitacora;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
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

        $innova->fill($datos);
        $innova->user_id = $usuario->id;
        $innova->save();

        $detalle = $antes !== null && $antes !== $innova->recibe_solicitudes
            ? ($innova->recibe_solicitudes ? 'Abrió la recepción de solicitudes' : 'Cerró la recepción de solicitudes')
            : null;

        $this->bitacora->accion($usuario, 'editar', 'Empresa Junior INNOVA: presentación', $detalle);
    }

    /** La lista se edita completa: su posición es el orden en que se muestra. */
    public function guardarServicios(array $servicios, User $usuario): void
    {
        DB::transaction(function () use ($servicios) {
            ServicioInnova::query()->delete();

            foreach (array_values($servicios) as $orden => $servicio) {
                ServicioInnova::create([...$servicio, 'orden' => $orden]);
            }
        });

        $this->bitacora->accion($usuario, 'editar', 'Empresa Junior INNOVA: servicios');
    }

    /** «Cómo contratar»: el texto y las etapas se guardan juntos. */
    public function guardarContratacion(array $datos, User $usuario): void
    {
        $this->guardarSeccion('contratacion', $datos['contratacion'] ?? null, EtapaInnova::class, $datos['etapas'], $usuario);
        $this->bitacora->accion($usuario, 'editar', 'Empresa Junior INNOVA: cómo contratar');
    }

    /** «Postulá a INNOVA»: el texto y las áreas se guardan juntos. */
    public function guardarPostulacion(array $datos, User $usuario): void
    {
        $this->guardarSeccion('postulacion', $datos['postulacion'] ?? null, AreaInnova::class, $datos['areas'], $usuario);
        $this->bitacora->accion($usuario, 'editar', 'Empresa Junior INNOVA: postulación de estudiantes');
    }

    public function guardarProyectos(array $datos, User $usuario): void
    {
        $this->guardarSeccion('interaccion_social', $datos['interaccion_social'] ?? null, ProyectoInnova::class, $datos['proyectos'], $usuario);
        $this->bitacora->accion($usuario, 'editar', 'Empresa Junior INNOVA: proyectos', count($datos['proyectos']).' proyecto(s)');
    }

    /**
     * Guarda el texto de una sección y reemplaza su lista completa: la posición es el orden en que se muestra.
     * Las listas cuelgan de la presentación, así que primero tiene que existir.
     *
     * @param  class-string<Model>  $modelo
     */
    private function guardarSeccion(string $columna, ?string $texto, string $modelo, array $lista, User $usuario): void
    {
        $innova = Innova::first() ?? throw ValidationException::withMessages([
            $columna => 'Primero guarde la presentación de INNOVA y después esta sección.',
        ]);

        DB::transaction(function () use ($innova, $columna, $texto, $modelo, $lista, $usuario) {
            $innova->{$columna} = $texto;
            $innova->user_id = $usuario->id;
            $innova->save();

            $modelo::query()->delete();
            foreach (array_values($lista) as $orden => $fila) {
                $modelo::create([...$fila, 'orden' => $orden]);
            }
        });
    }
}
