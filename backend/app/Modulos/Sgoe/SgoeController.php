<?php

namespace App\Modulos\Sgoe;

use App\Compartido\Servicios\Bitacora;
use App\Http\Controllers\Controller;
use App\Modulos\Documentos\Categoria;
use App\Modulos\Documentos\Documento;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/** Sistema de Gestión para Organizaciones Educativas: la página pública y su edición en el panel. */
class SgoeController extends Controller
{
    public function __construct(private Bitacora $bitacora) {}

    /** Público: textos, compromisos de la política, mapa de procesos y documentos publicados del sistema. */
    public function mostrar(): array
    {
        $sgoe = Sgoe::with('categoriaDocumentos')->first();

        return [
            'contenido' => $sgoe ? [
                ...$sgoe->only(['presentacion', 'politica', 'acreditacion', 'estructura_documental', 'foto_descripcion']),
                'foto' => $sgoe->urlFoto(),
                'categoria_documentos' => $sgoe->categoriaDocumentos?->only(['id', 'nombre']),
            ] : null,
            'compromisos' => Compromiso::orderBy('orden')->get()->map(fn (Compromiso $c) => $c->only(['id', 'titulo', 'descripcion']))->all(),
            'procesos' => collect(Proceso::NIVELES)->mapWithKeys(fn (string $nivel) => [
                $nivel => Proceso::where('nivel', $nivel)->orderBy('orden')->get()
                    ->map(fn (Proceso $p) => $p->only(['id', 'nombre', 'paralelo']))->all(),
            ])->all(),
            'documentos' => $sgoe?->categoria_documentos_id === null ? [] : Documento::where('publicado', true)
                ->where('categoria_id', $sgoe->categoria_documentos_id)
                ->orderBy('titulo')->get()
                ->map(fn (Documento $d) => $d->only(['id', 'titulo', 'descripcion', 'tipo', 'tamano']))->all(),
        ];
    }

    /** Panel: categorías de Documentos para elegir dónde están los documentos del sistema. */
    public function categorias(): array
    {
        return ['data' => Categoria::orderBy('nombre')->get(['id', 'nombre'])];
    }

    public function actualizarContenido(SgoeRequest $request): array
    {
        $sgoe = Sgoe::first() ?? new Sgoe;
        $antes = $sgoe->getAttributes();

        $sgoe->fill($request->validated());
        $sgoe->user_id = $request->user()->id;
        $sgoe->save();

        $cambios = $antes === [] ? null : Bitacora::comparar($antes, $sgoe);
        $this->bitacora->accion($request->user(), 'editar', 'SGOE: textos', null, $cambios);

        return $this->mostrar();
    }

    /** Foto del encabezado de la página: reemplaza la anterior. Primero tienen que existir los textos. */
    public function subirFoto(FotoSgoeRequest $request): array
    {
        $sgoe = Sgoe::first();
        if (! $sgoe) {
            throw ValidationException::withMessages(['foto' => 'Primero guarda los textos de la página; después, la foto.']);
        }

        $anterior = $sgoe->foto;
        $sgoe->foto = $request->file('foto')->store('sgoe', 'public');
        $sgoe->foto_descripcion = $request->validated('foto_descripcion');
        $sgoe->user_id = $request->user()->id;
        $sgoe->save();
        if ($anterior) {
            Storage::disk('public')->delete($anterior);
        }

        $this->bitacora->accion($request->user(), 'editar', 'SGOE: foto del encabezado', $sgoe->foto_descripcion);

        return $this->mostrar();
    }

    /** Sin foto propia, la página vuelve a mostrar la predeterminada. */
    public function quitarFoto(Request $request): array
    {
        $sgoe = Sgoe::first();
        if ($sgoe?->foto) {
            Storage::disk('public')->delete($sgoe->foto);
            $sgoe->foto = null;
            $sgoe->foto_descripcion = null;
            $sgoe->user_id = $request->user()->id;
            $sgoe->save();
            $this->bitacora->accion($request->user(), 'editar', 'SGOE: foto del encabezado', 'Vuelve a la foto predeterminada');
        }

        return $this->mostrar();
    }

    /** La lista se guarda completa: su posición es el orden en que se muestra. */
    public function guardarCompromisos(CompromisosRequest $request): array
    {
        DB::transaction(function () use ($request) {
            Compromiso::query()->delete();
            foreach (array_values($request->validated('compromisos')) as $orden => $compromiso) {
                Compromiso::create([...$compromiso, 'orden' => $orden]);
            }
        });

        $this->bitacora->accion($request->user(), 'editar', 'SGOE: compromisos de la política');

        return $this->mostrar();
    }

    /** El mapa se guarda completo: en cada nivel, la posición es el orden. */
    public function guardarProcesos(ProcesosRequest $request): array
    {
        DB::transaction(function () use ($request) {
            Proceso::query()->delete();
            foreach (Proceso::NIVELES as $nivel) {
                foreach (array_values($request->validated($nivel)) as $orden => $proceso) {
                    Proceso::create([
                        'nivel' => $nivel,
                        'nombre' => trim($proceso['nombre']),
                        'paralelo' => $nivel === 'misional' && ($proceso['paralelo'] ?? false),
                        'orden' => $orden,
                    ]);
                }
            }
        });

        $this->bitacora->accion($request->user(), 'editar', 'SGOE: mapa de procesos');

        return $this->mostrar();
    }
}
