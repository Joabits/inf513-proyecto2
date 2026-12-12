<?php

namespace App\Modulos\Innova;

use App\Http\Controllers\Controller;

class InnovaController extends Controller
{
    public function __construct(private InnovaService $servicio) {}

    /** Público: página «Empresa Junior INNOVA». */
    public function mostrar()
    {
        ['contenido' => $contenido, 'servicios' => $servicios, 'etapas' => $etapas, 'areas' => $areas, 'proyectos' => $proyectos] = $this->servicio->informacion();

        return [
            'contenido' => $contenido ? [
                'presentacion' => $contenido->presentacion,
                'mision' => $contenido->mision,
                'vision' => $contenido->vision,
                'correo' => $contenido->correo,
                'ubicacion' => $contenido->ubicacion,
                'whatsapp' => $contenido->whatsapp,
                'facebook' => $contenido->facebook,
                'instagram' => $contenido->instagram,
                'tiktok' => $contenido->tiktok,
                'recibe_solicitudes' => $contenido->recibe_solicitudes,
                'contratacion' => $contenido->contratacion,
                'postulacion' => $contenido->postulacion,
                'interaccion_social' => $contenido->interaccion_social,
            ] : null,
            'servicios' => $servicios->map(fn (ServicioInnova $s) => [
                'id' => $s->id,
                'nombre' => $s->nombre,
                'descripcion' => $s->descripcion,
            ])->all(),
            'etapas' => $etapas->map(fn (EtapaInnova $e) => $e->only(['id', 'nombre']))->all(),
            'areas' => $areas->map(fn (AreaInnova $a) => $a->only(['id', 'nombre']))->all(),
            'proyectos' => $proyectos->map(fn (ProyectoInnova $p) => $p->only(['id', 'titulo', 'organizacion', 'descripcion', 'estado', 'gestion']))->all(),
        ];
    }

    public function actualizarContenido(ActualizarInnovaRequest $request)
    {
        $this->servicio->actualizarContenido($request->validated(), $request->user());

        return $this->mostrar();
    }

    public function guardarServicios(GuardarServiciosRequest $request)
    {
        $this->servicio->guardarServicios($request->validated('servicios'), $request->user());

        return $this->mostrar();
    }

    public function guardarContratacion(ContratacionRequest $request)
    {
        $this->servicio->guardarContratacion($request->validated(), $request->user());

        return $this->mostrar();
    }

    public function guardarPostulacion(PostulacionRequest $request)
    {
        $this->servicio->guardarPostulacion($request->validated(), $request->user());

        return $this->mostrar();
    }

    public function guardarProyectos(ProyectosRequest $request)
    {
        $this->servicio->guardarProyectos($request->validated(), $request->user());

        return $this->mostrar();
    }
}
