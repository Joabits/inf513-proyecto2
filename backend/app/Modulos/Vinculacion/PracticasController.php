<?php

namespace App\Modulos\Vinculacion;

use App\Compartido\Servicios\Bitacora;
use App\Http\Controllers\Controller as BaseController;
use App\Modulos\Documentos\Categoria;
use App\Modulos\Documentos\Documento;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

/** Pasantías y prácticas empresariales: la página pública y su edición en el panel. */
class PracticasController extends BaseController
{
    public function __construct(private Bitacora $bitacora) {}

    /** Público: textos, modalidades, requisitos y los documentos publicados de su categoría (cartas modelo...). */
    public function mostrar(): array
    {
        $practicas = Practicas::with('categoriaDocumentos')->first();

        return [
            'contenido' => $practicas ? [
                ...$practicas->only(['presentacion', 'proceso']),
                'categoria_documentos' => $practicas->categoriaDocumentos?->only(['id', 'nombre']),
            ] : null,
            'modalidades' => ModalidadPractica::orderBy('orden')->get()->map(fn (ModalidadPractica $m) => $m->only(['id', 'nombre', 'descripcion']))->all(),
            'requisitos' => RequisitoPractica::orderBy('orden')->get()->map(fn (RequisitoPractica $r) => $r->only(['id', 'nombre']))->all(),
            'documentos' => $practicas?->categoria_documentos_id === null ? [] : Documento::where('publicado', true)
                ->where('categoria_id', $practicas->categoria_documentos_id)
                ->orderBy('titulo')->get()
                ->map(fn (Documento $d) => $d->only(['id', 'titulo', 'descripcion', 'tipo', 'tamano']))->all(),
        ];
    }

    /** Panel: categorías de Documentos para elegir dónde están las cartas modelo. */
    public function categorias(): array
    {
        return ['data' => Categoria::orderBy('nombre')->get(['id', 'nombre'])];
    }

    /** La página se guarda completa; en cada lista, la posición es el orden en que se muestra. */
    public function actualizar(PracticasRequest $request): array
    {
        $datos = $request->validated();
        $modalidadesAntes = ModalidadPractica::orderBy('orden')->pluck('nombre')->all();
        $requisitosAntes = RequisitoPractica::orderBy('orden')->pluck('nombre')->all();

        $practicas = DB::transaction(function () use ($datos, $request) {
            $practicas = Practicas::first() ?? new Practicas;
            $practicas->fill([
                'presentacion' => $datos['presentacion'],
                'proceso' => $datos['proceso'] ?? null,
                'categoria_documentos_id' => $datos['categoria_documentos_id'] ?? null,
            ]);
            $practicas->user_id = $request->user()->id;
            $practicas->save();

            ModalidadPractica::query()->delete();
            foreach (array_values($datos['modalidades']) as $orden => $modalidad) {
                ModalidadPractica::create([...$modalidad, 'orden' => $orden]);
            }

            RequisitoPractica::query()->delete();
            foreach (array_values($datos['requisitos']) as $orden => $requisito) {
                RequisitoPractica::create([...$requisito, 'orden' => $orden]);
            }

            return $practicas;
        });

        $cambios = [
            ...Arr::except(Bitacora::diferencias($practicas) ?? [], ['user_id']),
            ...Bitacora::compararLista('modalidades', $modalidadesAntes, array_column($datos['modalidades'], 'nombre')),
            ...Bitacora::compararLista('requisitos', $requisitosAntes, array_column($datos['requisitos'], 'nombre')),
        ];
        $this->bitacora->accion($request->user(), 'editar', 'Prácticas empresariales', null, $cambios ?: null);

        return $this->mostrar();
    }
}
