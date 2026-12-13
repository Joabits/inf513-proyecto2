<?php

namespace App\Modulos\Admision;

use App\Compartido\Servicios\Bitacora;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/** Admisión de nuevos estudiantes: la página pública y su edición en el panel. Cada guardado devuelve la página completa. */
class AdmisionController extends Controller
{
    private const CONTENIDO = [
        'presentacion', 'convocatoria', 'inscripcion_desde', 'inscripcion_hasta', 'costo', 'lugar_pago', 'informes',
        'enlace_convocatoria', 'nota',
    ];

    public function __construct(private Bitacora $bitacora) {}

    /** Público: la convocatoria vigente y sus listas, cada una en su orden. */
    public function mostrar(): array
    {
        $admision = Admision::query()->orderBy('id')->first();

        return [
            'contenido' => $admision?->only(self::CONTENIDO),
            'materias' => MateriaExamen::orderBy('orden')->get()->map(fn (MateriaExamen $m) => $m->only(['id', 'nombre']))->all(),
            'pasos' => Paso::orderBy('orden')->get()->map(fn (Paso $p) => $p->only(['id', 'titulo', 'descripcion', 'enlace']))->all(),
            'requisitos' => Requisito::orderBy('orden')->get()->map(fn (Requisito $r) => $r->only(['id', 'nombre']))->all(),
            'modalidades' => Modalidad::orderBy('orden')->get()->map(fn (Modalidad $m) => $m->only(['id', 'nombre', 'descripcion']))->all(),
            'afiches' => Afiche::orderBy('orden')->orderBy('id')->get()
                ->map(fn (Afiche $a) => ['id' => $a->id, 'url' => $a->url(), 'descripcion' => $a->descripcion])->all(),
        ];
    }

    /** Datos de la convocatoria y materias del examen. Crea la fila si todavía no existe. */
    public function guardarConvocatoria(ConvocatoriaRequest $request): array
    {
        $datos = $request->validated();
        $materias = array_map(fn (array $m) => trim($m['nombre']), array_values($datos['materias']));
        $materiasAntes = MateriaExamen::orderBy('orden')->pluck('nombre')->all();

        [$admision, $antes] = DB::transaction(function () use ($datos, $materias, $request) {
            $admision = Admision::actual();
            $antes = $admision->getAttributes();
            $admision->fill(Arr::except($datos, 'materias'));
            $admision->user_id = $request->user()->id;
            $admision->save();

            MateriaExamen::query()->delete();
            foreach ($materias as $orden => $nombre) {
                MateriaExamen::create(compact('nombre', 'orden'));
            }

            return [$admision, $antes];
        });

        $cambios = [
            ...$this->cambiosDelContenido($antes, $admision),
            ...Bitacora::compararLista('materias', $materiasAntes, $materias),
        ];
        $this->bitacora->accion($request->user(), 'editar', 'Admisión: convocatoria', null, $cambios ?: null);

        return $this->mostrar();
    }

    /** La nota bajo los requisitos y las listas de pasos y requisitos: su posición es el orden. */
    public function guardarInscripcion(InscripcionRequest $request): array
    {
        $datos = $request->validated();
        $pasos = array_values($datos['pasos']);
        $requisitos = array_map(fn (array $r) => trim($r['nombre']), array_values($datos['requisitos']));
        $pasosAntes = Paso::orderBy('orden')->pluck('titulo')->all();
        $requisitosAntes = Requisito::orderBy('orden')->pluck('nombre')->all();

        [$admision, $antes] = DB::transaction(function () use ($datos, $pasos, $requisitos, $request) {
            $admision = Admision::actual();
            $antes = $admision->getAttributes();
            if (array_key_exists('nota', $datos)) {
                $admision->nota = $datos['nota'];
            }
            $admision->user_id = $request->user()->id;
            $admision->save();

            Paso::query()->delete();
            foreach ($pasos as $orden => $paso) {
                Paso::create([
                    'titulo' => trim($paso['titulo']),
                    'descripcion' => $paso['descripcion'] ?? null,
                    'enlace' => $paso['enlace'] ?? null,
                    'orden' => $orden,
                ]);
            }

            Requisito::query()->delete();
            foreach ($requisitos as $orden => $nombre) {
                Requisito::create(compact('nombre', 'orden'));
            }

            return [$admision, $antes];
        });

        $cambios = [
            ...$this->cambiosDelContenido($antes, $admision),
            ...Bitacora::compararLista('pasos', $pasosAntes, array_map(fn (array $p) => trim($p['titulo']), $pasos)),
            ...Bitacora::compararLista('requisitos', $requisitosAntes, $requisitos),
        ];
        $this->bitacora->accion($request->user(), 'editar', 'Admisión: pasos y requisitos', null, $cambios ?: null);

        return $this->mostrar();
    }

    /** Las modalidades de ingreso, completas: su posición es el orden. */
    public function guardarModalidades(ModalidadesRequest $request): array
    {
        $modalidades = array_values($request->validated('modalidades'));
        $antes = Modalidad::orderBy('orden')->pluck('nombre')->all();

        DB::transaction(function () use ($modalidades) {
            Admision::actual();
            Modalidad::query()->delete();
            foreach ($modalidades as $orden => $modalidad) {
                Modalidad::create(['nombre' => trim($modalidad['nombre']), 'descripcion' => $modalidad['descripcion'], 'orden' => $orden]);
            }
        });

        $cambios = Bitacora::compararLista('modalidades', $antes, array_map(fn (array $m) => trim($m['nombre']), $modalidades));
        $this->bitacora->accion($request->user(), 'editar', 'Admisión: modalidades', null, $cambios ?: null);

        return $this->mostrar();
    }

    /** Un afiche nuevo va al final de la lista. */
    public function subirAfiche(AficheRequest $request): array
    {
        if (Afiche::count() >= Afiche::MAXIMO) {
            throw ValidationException::withMessages([
                'imagen' => 'Puedes subir como máximo '.Afiche::MAXIMO.' afiches. Elimina uno antes de agregar otro.',
            ]);
        }

        Admision::actual();
        $afiche = Afiche::create([
            'imagen' => $request->file('imagen')->store('admision', 'public'),
            'descripcion' => $request->validated('descripcion'),
            'orden' => (Afiche::max('orden') ?? -1) + 1,
        ]);

        $this->bitacora->accion($request->user(), 'crear', 'Admisión: afiches', $afiche->descripcion);

        return $this->mostrar();
    }

    /** Guarda el orden tal como llega la lista de ids (ya se revisó que sean exactamente los actuales). */
    public function ordenarAfiches(OrdenAfichesRequest $request): array
    {
        $antes = Afiche::orderBy('orden')->orderBy('id')->pluck('descripcion')->all();

        DB::transaction(function () use ($request) {
            foreach (array_values($request->validated('ids')) as $orden => $id) {
                Afiche::whereKey((int) $id)->update(['orden' => $orden]);
            }
        });

        $despues = Afiche::orderBy('orden')->orderBy('id')->pluck('descripcion')->all();
        $cambios = Bitacora::compararLista('orden', $antes, $despues);
        $this->bitacora->accion($request->user(), 'editar', 'Admisión: afiches', 'Orden de los afiches', $cambios ?: null);

        return $this->mostrar();
    }

    public function editarAfiche(DescripcionAficheRequest $request, Afiche $afiche): array
    {
        $antes = $afiche->getAttributes();
        $afiche->update(['descripcion' => $request->validated('descripcion')]);

        $this->bitacora->accion($request->user(), 'editar', 'Admisión: afiches', $afiche->descripcion, Bitacora::comparar($antes, $afiche));

        return $this->mostrar();
    }

    /** Borra también la imagen del disco. */
    public function eliminarAfiche(Request $request, Afiche $afiche): array
    {
        Storage::disk('public')->delete($afiche->imagen);
        $afiche->delete();

        $this->bitacora->accion($request->user(), 'eliminar', 'Admisión: afiches', $afiche->descripcion);

        return $this->mostrar();
    }

    /** Qué cambió en la fila de la convocatoria, sin quién la editó. */
    private function cambiosDelContenido(array $antes, Admision $admision): array
    {
        return Arr::except(Bitacora::comparar($antes, $admision) ?? [], ['user_id']);
    }
}
