<?php

namespace App\Modulos\Admision;

use App\Compartido\Servicios\Bitacora;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/**
 * Admisión de nuevos estudiantes: la página pública y su edición en el panel. La página es una sola; las
 * convocatorias son dos (CUP y PSA), cada una con sus materias y afiches. Cada guardado devuelve el panel completo.
 */
class AdmisionController extends Controller
{
    /** Los interruptores de la convocatoria con su valor por defecto */
    private const INTERRUPTORES = ['publicada' => false, 'en_portada' => true];

    public function __construct(private Bitacora $bitacora) {}

    /** Público: la página y solo las convocatorias publicadas (cup, psa). */
    public function mostrar(): array
    {
        return $this->pagina(Convocatoria::publicadas());
    }

    /** Panel: lo mismo, pero con las dos convocatorias siempre (las crea si faltan), publicadas o no. */
    public function panel(): array
    {
        return $this->pagina(Convocatoria::todas());
    }

    /** Datos de la convocatoria de una modalidad y sus materias. La crea si todavía no existe. */
    public function guardarConvocatoria(ConvocatoriaRequest $request, string $modalidad): array
    {
        $datos = $request->validated();
        foreach (array_keys(self::INTERRUPTORES) as $campo) {
            if (array_key_exists($campo, $datos)) {
                $datos[$campo] = filter_var($datos[$campo], FILTER_VALIDATE_BOOLEAN);
            }
        }
        $materias = array_map(fn (array $m) => trim($m['nombre']), array_values($datos['materias']));

        [$convocatoria, $antes, $materiasAntes] = DB::transaction(function () use ($datos, $materias, $modalidad, $request) {
            $convocatoria = Convocatoria::deModalidad($modalidad);
            $antes = $convocatoria->getAttributes();
            $materiasAntes = $convocatoria->materias()->pluck('nombre')->all();

            $convocatoria->fill(Arr::except($datos, 'materias'));
            $convocatoria->user_id = $request->user()->id;
            $convocatoria->save();

            $convocatoria->materias()->delete();
            foreach ($materias as $orden => $nombre) {
                $convocatoria->materias()->create(compact('nombre', 'orden'));
            }

            return [$convocatoria, $antes, $materiasAntes];
        });

        $cambios = [
            ...$this->cambiosDeLaConvocatoria($antes, $convocatoria),
            ...Bitacora::compararLista('materias', $materiasAntes, $materias),
        ];
        $this->bitacora->accion($request->user(), 'editar', 'Admisión: convocatoria del '.$convocatoria->nombreCorto(), null, $cambios ?: null);

        return $this->panel();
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
            ...$this->cambiosDeLaPagina($antes, $admision),
            ...Bitacora::compararLista('pasos', $pasosAntes, array_map(fn (array $p) => trim($p['titulo']), $pasos)),
            ...Bitacora::compararLista('requisitos', $requisitosAntes, $requisitos),
        ];
        $this->bitacora->accion($request->user(), 'editar', 'Admisión: pasos y requisitos', null, $cambios ?: null);

        return $this->panel();
    }

    /** La presentación de la página y las modalidades de ingreso, completas: su posición es el orden. */
    public function guardarPresentacionModalidades(PresentacionModalidadesRequest $request): array
    {
        $datos = $request->validated();
        $modalidades = array_values($datos['modalidades']);
        $modalidadesAntes = Modalidad::orderBy('orden')->pluck('nombre')->all();

        [$admision, $antes] = DB::transaction(function () use ($datos, $modalidades, $request) {
            $admision = Admision::actual();
            $antes = $admision->getAttributes();
            if (array_key_exists('presentacion', $datos)) {
                $admision->presentacion = $datos['presentacion'];
            }
            $admision->user_id = $request->user()->id;
            $admision->save();

            Modalidad::query()->delete();
            foreach ($modalidades as $orden => $modalidad) {
                Modalidad::create(['nombre' => trim($modalidad['nombre']), 'descripcion' => $modalidad['descripcion'], 'orden' => $orden]);
            }

            return [$admision, $antes];
        });

        $cambios = [
            ...$this->cambiosDeLaPagina($antes, $admision),
            ...Bitacora::compararLista('modalidades', $modalidadesAntes, array_map(fn (array $m) => trim($m['nombre']), $modalidades)),
        ];
        $this->bitacora->accion($request->user(), 'editar', 'Admisión: presentación y modalidades', null, $cambios ?: null);

        return $this->panel();
    }

    /** Un afiche nuevo va al final de la lista de su convocatoria. */
    public function subirAfiche(AficheRequest $request, string $modalidad): array
    {
        $convocatoria = Convocatoria::deModalidad($modalidad);
        if ($convocatoria->afiches()->count() >= Afiche::MAXIMO) {
            throw ValidationException::withMessages([
                'imagen' => 'Puedes subir como máximo '.Afiche::MAXIMO.' afiches por convocatoria. Elimina uno antes de agregar otro.',
            ]);
        }

        $afiche = $convocatoria->afiches()->create([
            'imagen' => $request->file('imagen')->store('admision', 'public'),
            'descripcion' => $request->validated('descripcion'),
            'orden' => ($convocatoria->afiches()->max('orden') ?? -1) + 1,
        ]);

        $this->bitacora->accion($request->user(), 'crear', $this->recursoAfiches($convocatoria), $afiche->descripcion);

        return $this->panel();
    }

    /** Guarda el orden tal como llega la lista de ids (ya se revisó que sean exactamente los de esa convocatoria). */
    public function ordenarAfiches(OrdenAfichesRequest $request, string $modalidad): array
    {
        $convocatoria = Convocatoria::deModalidad($modalidad);
        $antes = $convocatoria->afiches()->pluck('descripcion')->all();

        DB::transaction(function () use ($request, $convocatoria) {
            foreach (array_values($request->validated('ids')) as $orden => $id) {
                $convocatoria->afiches()->whereKey((int) $id)->update(['orden' => $orden]);
            }
        });

        $cambios = Bitacora::compararLista('orden', $antes, $convocatoria->afiches()->pluck('descripcion')->all());
        $this->bitacora->accion($request->user(), 'editar', $this->recursoAfiches($convocatoria), 'Orden de los afiches', $cambios ?: null);

        return $this->panel();
    }

    public function editarAfiche(DescripcionAficheRequest $request, Afiche $afiche): array
    {
        $antes = $afiche->getAttributes();
        $afiche->update(['descripcion' => $request->validated('descripcion')]);

        $this->bitacora->accion($request->user(), 'editar', $this->recursoAfiches($afiche->convocatoria), $afiche->descripcion, Bitacora::comparar($antes, $afiche));

        return $this->panel();
    }

    /** Borra también la imagen del disco. */
    public function eliminarAfiche(Request $request, Afiche $afiche): array
    {
        Storage::disk('public')->delete($afiche->imagen);
        $afiche->delete();

        $this->bitacora->accion($request->user(), 'eliminar', $this->recursoAfiches($afiche->convocatoria), $afiche->descripcion);

        return $this->panel();
    }

    /** La página con las convocatorias dadas y las listas, cada una en su orden. */
    private function pagina(Collection $convocatorias): array
    {
        $admision = Admision::query()->orderBy('id')->first();

        return [
            'contenido' => $admision?->only(['presentacion', 'nota']),
            'convocatorias' => $convocatorias->map(fn (Convocatoria $c) => $this->convocatoria($c))->values()->all(),
            'pasos' => Paso::orderBy('orden')->get()->map(fn (Paso $p) => $p->only(['id', 'titulo', 'descripcion', 'enlace']))->all(),
            'requisitos' => Requisito::orderBy('orden')->get()->map(fn (Requisito $r) => $r->only(['id', 'nombre']))->all(),
            'modalidades' => Modalidad::orderBy('orden')->get()->map(fn (Modalidad $m) => $m->only(['id', 'nombre', 'descripcion']))->all(),
        ];
    }

    private function convocatoria(Convocatoria $c): array
    {
        return [
            ...$c->only(['id', 'modalidad', 'nombre', 'inscripcion_desde', 'inscripcion_hasta', 'costo', 'lugar_pago', 'informes', 'enlace_convocatoria']),
            'publicada' => (bool) $c->publicada,
            'en_portada' => (bool) $c->en_portada,
            'materias' => $c->materias->map(fn (MateriaExamen $m) => $m->only(['id', 'nombre']))->all(),
            'afiches' => $c->afiches->map(fn (Afiche $a) => ['id' => $a->id, 'url' => $a->url(), 'descripcion' => $a->descripcion])->all(),
        ];
    }

    /** «Admisión: afiches del CUP» o «... del PSA» */
    private function recursoAfiches(Convocatoria $convocatoria): string
    {
        return 'Admisión: afiches del '.$convocatoria->nombreCorto();
    }

    /** Qué cambió en la fila de la página, sin quién la editó. */
    private function cambiosDeLaPagina(array $antes, Admision $admision): array
    {
        return Arr::except(Bitacora::comparar($antes, $admision) ?? [], ['user_id']);
    }

    /**
     * Qué cambió en la convocatoria, sin quién la editó. Los interruptores se comparan como sí o no: la base los
     * devuelve como 1 o true según el motor, y una convocatoria recién creada trae los valores por defecto.
     */
    private function cambiosDeLaConvocatoria(array $antes, Convocatoria $convocatoria): array
    {
        $cambios = Arr::except(Bitacora::comparar($antes, $convocatoria) ?? [], ['user_id', ...array_keys(self::INTERRUPTORES)]);

        $ahora = $convocatoria->getAttributes();
        foreach (self::INTERRUPTORES as $campo => $defecto) {
            $antesValor = (bool) ($antes[$campo] ?? $defecto);
            $ahoraValor = (bool) ($ahora[$campo] ?? $defecto);
            if ($antesValor !== $ahoraValor) {
                $cambios[$campo] = ['antes' => $antesValor, 'despues' => $ahoraValor];
            }
        }

        return $cambios;
    }
}
