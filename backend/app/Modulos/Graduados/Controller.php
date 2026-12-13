<?php

namespace App\Modulos\Graduados;

use App\Compartido\Servicios\Bitacora;
use App\Compartido\Servicios\Csv;
use App\Http\Controllers\Controller as BaseController;
use App\Models\Rol;
use App\Modulos\Usuarios\CambiarClaveRequest;
use App\Modulos\Usuarios\UsuariosService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request as HttpRequest;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class Controller extends BaseController
{
    public function __construct(private Service $servicio, private Bitacora $bitacora) {}

    /** Panel (CU-18). ?buscar= filtra igual que el buscador de la pantalla. */
    public function index(HttpRequest $request): AnonymousResourceCollection
    {
        return Resource::collection($this->servicio->listar($request->query('buscar')));
    }

    /** Directorio público (/alumni): solo datos académicos, sin CI, correo ni teléfono. */
    public function listarPublicos(): AnonymousResourceCollection
    {
        return GraduadoPublicoResource::collection($this->servicio->listarPublicos());
    }

    /**
     * CU-10: un graduado solicita su cuenta desde el portal (sin sesión). La cuenta queda inactiva hasta que la
     * Carrera la apruebe en el panel (CU-18). Si llenó el campo trampa es un programa: se responde igual y no se crea nada.
     */
    public function solicitarCuenta(SolicitudCuentaRequest $request): JsonResponse
    {
        $respuesta = ['mensaje' => 'Recibimos tu solicitud. La Carrera revisará tus datos y activará tu cuenta; después podrás ingresar con tu correo y tu contraseña.'];
        if ($request->esAutomatico()) {
            return response()->json($respuesta, 201);
        }

        $graduado = $this->servicio->solicitarCuenta($request->safe()->except(SolicitudCuentaRequest::TRAMPA));
        $this->bitacora->accion($graduado->cuenta, 'solicitar', "Graduado #{$graduado->id}", $graduado->nombre_completo);

        return response()->json($respuesta, 201);
    }

    /** CU-18: la Carrera aprueba la cuenta que solicitó un graduado (aunque el Director ya haya borrado la cuenta). */
    public function aprobarCuenta(int $id, HttpRequest $request): Resource
    {
        $graduado = $this->servicio->aprobarCuenta($id);
        $correo = $graduado->cuenta?->email;
        $this->bitacora->accion($request->user(), 'aprobar', "Graduado #{$id}", $correo ? "Cuenta de {$correo}" : "{$graduado->nombre_completo} (ya no tiene cuenta)");

        return new Resource($graduado->load(['autor', 'cuenta.rol']));
    }

    /**
     * CU-18: la Carrera rechaza la solicitud: se borran el registro y su cuenta de graduado. La respuesta y la bitácora
     * dicen lo que de verdad se borró: el Director pudo haber borrado ya la cuenta, o la cuenta enlazada es del personal.
     */
    public function rechazarSolicitud(int $id, HttpRequest $request): JsonResponse
    {
        [$graduado, $cuenta] = $this->servicio->rechazarSolicitud($id, $request->user());
        $this->bitacora->accion(
            $request->user(),
            'rechazar',
            "Graduado #{$id}",
            $graduado->nombre_completo.($cuenta ? " y su cuenta ({$cuenta->email})" : ''),
        );

        $mensaje = match (true) {
            $cuenta !== null => 'Solicitud rechazada: se eliminaron el registro y la cuenta.',
            $graduado->cuenta !== null => 'Solicitud rechazada: se eliminó el registro. La cuenta enlazada es del personal y se conserva.',
            default => 'Solicitud rechazada: se eliminó el registro (ya no tenía cuenta).',
        };

        return response()->json(['mensaje' => $mensaje]);
    }

    /**
     * CU-18: exporta a CSV lo que se ve en el panel (con la misma búsqueda). Lleva datos personales: exige el permiso
     * graduados.exportar y queda en la bitácora cuántos registros salieron. Dice el estado de la cuenta de cada uno,
     * para no confundir una solicitud sin revisar con un graduado validado. Ninguna celda se ejecuta como fórmula:
     * nombres y datos del seguimiento los escribe el propio graduado (Csv::fila).
     */
    public function exportarCsv(HttpRequest $request): StreamedResponse
    {
        $buscar = $request->query('buscar');
        $graduados = $this->servicio->listar($buscar);
        $nombreArchivo = 'graduados_'.date('Y-m-d').'.csv';

        $detalle = $graduados->count().' registros'.($buscar ? " con la búsqueda «{$buscar}»" : '');
        $this->bitacora->accion($request->user(), 'exportar', 'Graduados', $detalle);

        return response()->streamDownload(function () use ($graduados) {
            $salida = fopen('php://output', 'w');
            fwrite($salida, "\xEF\xBB\xBF"); // BOM UTF-8 para que Excel reconozca las tildes
            fputcsv($salida, [
                'Nombre', 'CI', 'Correo', 'Teléfono', 'Gestión Ingreso', 'Gestión Egreso', 'Modalidad',
                'Título o tema de graduación', 'Cuenta', 'Correo para ingresar',
                'Participa en el seguimiento', 'Situación laboral', 'Empresa o institución', 'Cargo', 'Sector',
                'Área de desempeño', 'Ciudad', 'Formación continua', 'Temas de actualización',
                'Interés en la Asociación', 'Seguimiento actualizado',
            ]);
            foreach ($graduados as $graduado) {
                fputcsv($salida, Csv::fila([
                    $graduado->nombre_completo,
                    $graduado->ci,
                    $graduado->correo,
                    $graduado->telefono,
                    $graduado->gestion_ingreso,
                    $graduado->gestion_egreso,
                    $graduado->modalidad,
                    $graduado->titulo_tema ?? '',
                    $graduado->estadoCuenta(),
                    $graduado->cuenta?->email ?? '',
                    ...$this->columnasSeguimiento($graduado),
                ]));
            }
            fclose($salida);
        }, $nombreArchivo, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** Las respuestas del seguimiento, con el nombre de cada opción; vacías si el graduado no participa. */
    private function columnasSeguimiento(Model $graduado): array
    {
        if (! $graduado->consentimiento_seguimiento) {
            $respondio = $graduado->seguimiento_actualizado_en;

            return [$respondio ? 'No' : 'Sin responder', ...array_fill(0, 9, ''), $respondio?->format('Y-m-d') ?? ''];
        }

        return [
            'Sí',
            Seguimiento::nombre(Seguimiento::SITUACIONES, $graduado->situacion_laboral),
            $graduado->empresa ?? '',
            $graduado->cargo ?? '',
            Seguimiento::nombre(Seguimiento::SECTORES, $graduado->sector),
            Seguimiento::nombre(Seguimiento::AREAS, $graduado->area_desempeno),
            $graduado->ciudad ?? '',
            $graduado->formacion_continua ?? '',
            collect($graduado->temas_actualizacion ?? [])->map(fn ($t) => Seguimiento::nombre(Seguimiento::TEMAS, $t))->implode('; '),
            $graduado->interes_asociacion ? 'Sí' : 'No',
            $graduado->seguimiento_actualizado_en?->format('Y-m-d') ?? '',
        ];
    }

    /** Seguimiento a titulados: indicadores del panel (solo totales). */
    public function indicadores(): JsonResponse
    {
        return response()->json(['data' => $this->servicio->indicadores()]);
    }

    /**
     * CU-18: la Carrera registra un graduado, con su foto y su cuenta para ingresar si las dio. Al modelo solo pasan
     * los datos académicos; la bitácora dice si llevó foto o cuenta, nunca la contraseña.
     */
    public function store(GuardarGraduadoRequest $request): JsonResponse
    {
        $graduado = $this->servicio->crear(
            $request->safe()->only(Request::CAMPOS),
            $request->file('foto'),
            $request->boolean('crear_cuenta') ? $request->validated('password') : null,
            $request->user(),
        );

        $detalle = $graduado->nombre_completo
            .($graduado->foto ? ' · con foto' : '')
            .($graduado->cuenta ? " · con cuenta para ingresar ({$graduado->cuenta->email})" : '');
        $this->bitacora->accion($request->user(), 'crear', "Graduado #{$graduado->id}", $detalle);

        return (new Resource($graduado->load(['autor', 'cuenta.rol'])))->response()->setStatusCode(201);
    }

    /**
     * CU-18: la Carrera edita el registro, su foto y su cuenta en un solo envío. Llega por POST con _method=PUT cuando
     * trae una foto (PHP no lee archivos en un PUT). Los cambios del registro (foto y cuenta incluidas) quedan en la
     * bitácora; la contraseña nueva solo como «contraseña nueva».
     */
    public function update(GuardarGraduadoRequest $request, int $id): Resource
    {
        $graduado = Model::with('cuenta.rol')->findOrFail($id);
        $antes = $graduado->getAttributes();
        $crearCuenta = $request->boolean('crear_cuenta');
        $cambiarClave = $request->boolean('cambiar_clave');

        $this->servicio->actualizar(
            $graduado,
            $request->safe()->only(Request::CAMPOS),
            $request->user(),
            $request->file('foto'),
            $request->boolean('quitar_foto'),
            $crearCuenta ? $request->validated('password') : null,
            $cambiarClave ? $request->validated('password') : null,
        );

        $detalle = $graduado->nombre_completo
            .($crearCuenta ? " · cuenta creada ({$graduado->cuenta->email})" : '')
            .($cambiarClave ? ' · contraseña nueva' : '');
        $this->bitacora->accion($request->user(), 'editar', "Graduado #{$id}", $detalle, Bitacora::comparar($antes, $graduado));

        return new Resource($graduado->load(['autor', 'cuenta.rol']));
    }

    /**
     * CU-18: elimina el registro y, si tiene una cuenta de graduado, también la cuenta (Service::eliminar). Quien tiene
     * graduados.eliminar puede así borrar una cuenta de rol Graduado aunque no gestione Usuarios, igual que al rechazar.
     */
    public function destroy(int $id, HttpRequest $request): JsonResponse
    {
        $graduado = Model::findOrFail($id);
        $nombre = $graduado->nombre_completo;
        $cuenta = $this->servicio->eliminar($graduado, $request->user());
        $this->bitacora->accion($request->user(), 'eliminar', "Graduado #{$id}", $nombre.($cuenta ? " y su cuenta ({$cuenta->email})" : ''));

        return response()->json(['mensaje' => 'Graduado eliminado correctamente']);
    }

    /** CU-18: la Carrera sube o cambia la foto del graduado para el directorio (reemplaza la anterior). */
    public function subirFoto(int $id, FotoGraduadoRequest $request): Resource
    {
        $graduado = $this->servicio->cambiarFoto(Model::findOrFail($id), $request->file('foto'));
        $this->bitacora->accion($request->user(), 'editar', "Graduado #{$id}", "Foto de {$graduado->nombre_completo} para el directorio");

        return new Resource($graduado->load(['autor', 'cuenta.rol']));
    }

    /** CU-18: la Carrera quita una foto que no corresponde (por ejemplo, que no es del graduado). */
    public function quitarFoto(int $id, HttpRequest $request): Resource
    {
        $graduado = $this->servicio->quitarFoto(Model::findOrFail($id));
        $this->bitacora->accion($request->user(), 'editar', "Graduado #{$id}", "Foto de {$graduado->nombre_completo} quitada del directorio");

        return new Resource($graduado->load(['autor', 'cuenta.rol']));
    }

    /**
     * CU-18: la Carrera asigna una contraseña nueva a la cuenta del graduado (si la olvidó) y se la comunica.
     * Solo cuentas con el rol de graduado ya aprobadas: así quien gestiona graduados no puede cambiar la de alguien
     * del personal. Igual que en Usuarios, sus sesiones abiertas se cierran y la bitácora registra el cambio sin la
     * contraseña. El panel ya lo hace desde Editar (cambiar_clave); esta ruta se mantiene por compatibilidad.
     */
    public function cambiarClave(int $id, CambiarClaveRequest $request, UsuariosService $usuarios): Response
    {
        $graduado = Model::with('cuenta.rol')->findOrFail($id);
        $cuenta = $graduado->cuenta;
        if ($cuenta === null) {
            throw ValidationException::withMessages(['password' => 'Este graduado no tiene cuenta para ingresar. Créala desde Editar.']);
        }
        if ($cuenta->rol?->slug !== Rol::USUARIO) {
            throw ValidationException::withMessages(['password' => 'Este graduado no tiene una cuenta de graduado para ingresar al portal.']);
        }
        if ($graduado->solicitud_pendiente) {
            throw ValidationException::withMessages(['password' => 'Aprueba primero su solicitud de cuenta.']);
        }

        $usuarios->cambiarClave($cuenta, $request->validated('password'), $request->user());

        return response()->noContent();
    }

    /** CU-10: el graduado sube su foto para el Directorio de Graduados. Primero tiene que haber guardado sus datos. */
    public function subirMiFoto(FotoGraduadoRequest $request): MiGraduadoResource
    {
        $graduado = $this->servicio->deCuenta($request->user());
        if (! $graduado) {
            throw ValidationException::withMessages(['foto' => 'Guarda primero tus datos de graduado; después podrás subir tu foto.']);
        }

        $this->servicio->cambiarFoto($graduado, $request->file('foto'));
        $this->bitacora->accion($request->user(), 'editar', "Graduado #{$graduado->id}", 'Mis datos de graduado: foto');

        return new MiGraduadoResource($graduado);
    }

    public function quitarMiFoto(HttpRequest $request): MiGraduadoResource
    {
        $graduado = $this->servicio->deCuenta($request->user());
        abort_unless($graduado, 404);

        $this->servicio->quitarFoto($graduado);
        $this->bitacora->accion($request->user(), 'editar', "Graduado #{$graduado->id}", 'Mis datos de graduado: foto quitada');

        return new MiGraduadoResource($graduado);
    }

    /**
     * CU-10: los datos del propio graduado (rol Graduado), o data: null si todavía no los cargó. Mis datos responde con
     * MiGraduadoResource: sin quién del personal cargó el registro.
     */
    public function miGraduado(HttpRequest $request): JsonResponse
    {
        $graduado = $this->servicio->deCuenta($request->user());

        return response()->json(['data' => $graduado ? new MiGraduadoResource($graduado) : null]);
    }

    /** CU-10: el graduado registra o actualiza sus propios datos. */
    public function guardarMiGraduado(MiGraduadoRequest $request): MiGraduadoResource
    {
        $antes = $this->servicio->deCuenta($request->user())?->getAttributes();
        $graduado = $this->servicio->guardarDeCuenta($request->user(), $request->validated());

        $this->bitacora->accion(
            $request->user(),
            $antes === null ? 'crear' : 'editar',
            "Graduado #{$graduado->id}",
            'Mis datos de graduado',
            $antes === null ? null : Bitacora::comparar($antes, $graduado),
        );

        return new MiGraduadoResource($graduado);
    }
}
