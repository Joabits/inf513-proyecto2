<?php

namespace App\Modulos\Graduados;

use App\Models\Rol;
use App\Models\User;
use App\Modulos\Usuarios\UsuariosService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Collection as Coleccion;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

class Service
{
    private const CARPETA_FOTOS = 'graduados';

    /** Los mismos campos que filtra el buscador de la pantalla (frontend: graduados/paginas/GestionGraduados.tsx). */
    private const CAMPOS_BUSQUEDA = ['nombre_completo', 'ci', 'modalidad', 'titulo_tema'];

    /** Las cuentas de graduados son cuentas como las demás: cambiar su clave o borrarlas pasa por Usuarios. */
    public function __construct(private UsuariosService $usuarios) {}

    /**
     * Graduados ordenados por nombre. Con $buscar, solo los que lo contienen en nombre, CI, modalidad o tema, sin
     * distinguir mayúsculas ni tildes: la misma búsqueda que hace el panel, para que la exportación lleve lo que se ve.
     */
    public function listar(?string $buscar = null): Collection
    {
        $graduados = Model::with(['autor', 'cuenta.rol'])->orderBy('nombre_completo')->get();

        $buscado = self::normalizar((string) $buscar);
        if ($buscado === '') {
            return $graduados;
        }

        return $graduados->filter(fn (Model $g) => collect(self::CAMPOS_BUSQUEDA)
            ->contains(fn ($campo) => str_contains(self::normalizar((string) $g->{$campo}), $buscado)))->values();
    }

    private static function normalizar(string $texto): string
    {
        return Str::lower(Str::ascii(trim($texto)));
    }

    /**
     * Directorio público: sin las solicitudes de cuenta por aprobar (sus datos todavía no se validaron) ni los graduados
     * con la cuenta desactivada (Model::scopePublicables). Sin el autor: el directorio no lo muestra.
     */
    public function listarPublicos(): Collection
    {
        return Model::publicables()->orderBy('nombre_completo')->get();
    }

    /**
     * CU-10: el graduado solicita su cuenta desde el portal. Se crean juntas su cuenta de rol Graduado, inactiva hasta
     * que la Carrera la apruebe, y su registro de graduado, con los datos que escribió.
     */
    public function solicitarCuenta(array $datos): Model
    {
        return DB::transaction(function () use ($datos) {
            $cuenta = new User([
                'name' => $datos['nombre_completo'],
                'email' => $datos['correo'],
                'password' => $datos['password'],
                'rol_id' => Rol::where('slug', Rol::USUARIO)->value('id'),
                'activo' => false,
            ]);

            // Quien crea la cuenta es el propio graduado: el trigger de auditoría lo registra como autor. Sin esto
            // tomaría la sesión que tenga abierta ese navegador (alguien del personal) o a nadie. Solo dura la transacción.
            if (DB::getDriverName() === 'pgsql') {
                $cuenta->id = (int) DB::scalar("SELECT nextval(pg_get_serial_sequence('users', 'id'))");
                DB::select("SELECT set_config('app.usuario_id', ?, true)", [(string) $cuenta->id]);
            }

            $cuenta->save();

            return Model::create([
                ...Arr::only($datos, Request::CAMPOS),
                'cuenta_id' => $cuenta->id,
                'user_id' => $cuenta->id,
                'solicitud_pendiente' => true,
            ])->setRelation('cuenta', $cuenta);
        });
    }

    /**
     * CU-18: la Carrera revisó los datos de la solicitud: el registro se publica y la cuenta se activa, desde ahora el
     * graduado puede ingresar. Solo se activa una cuenta de graduado; si el Director ya la borró, igual se aprueba.
     */
    public function aprobarCuenta(int $id): Model
    {
        $graduado = Model::with('cuenta.rol')->findOrFail($id);
        self::exigirSolicitud($graduado, 'Este graduado ya no tiene una cuenta por aprobar.');

        DB::transaction(function () use ($graduado) {
            $graduado->update(['solicitud_pendiente' => false]);
            $cuenta = self::cuentaDeGraduado($graduado);
            if ($cuenta && ! $cuenta->activo) {
                $cuenta->update(['activo' => true]);
            }
        });

        return $graduado;
    }

    /**
     * CU-18: la solicitud no corresponde a un graduado de la Carrera: se borran el registro y su cuenta de graduado
     * (con sus sesiones), esté activa o no: esa cuenta existe solo por la solicitud, y si quedara suelta volvería a
     * cargar en Mis datos los datos rechazados, esta vez sin revisión. Una cuenta del personal enlazada se conserva.
     *
     * @return array{0: Model, 1: ?User} el registro borrado y la cuenta borrada (null si no tenía o si se conservó)
     */
    public function rechazarSolicitud(int $id, User $autor): array
    {
        $graduado = Model::with('cuenta.rol')->findOrFail($id);
        self::exigirSolicitud($graduado, 'Este graduado ya no tiene una solicitud de cuenta pendiente.');

        $cuenta = self::cuentaDeGraduado($graduado);
        DB::transaction(function () use ($graduado, $cuenta, $autor) {
            $graduado->delete();
            if ($cuenta) {
                $this->usuarios->eliminar($cuenta, $autor);
            }
        });

        return [$graduado, $cuenta];
    }

    /**
     * Aprobar y rechazar solo valen para una solicitud que espera aprobación (otra persona pudo resolverla antes). Es
     * un 422 con el error en «cuenta»: la fila del panel muestra el motivo (mensajeDeError lee errors).
     */
    private static function exigirSolicitud(Model $graduado, string $mensaje): void
    {
        if (! $graduado->solicitud_pendiente) {
            throw ValidationException::withMessages(['cuenta' => $mensaje]);
        }
    }

    /** La cuenta enlazada si es de graduado (rol Graduado); null si no tiene o si es de alguien del personal. */
    private static function cuentaDeGraduado(Model $graduado): ?User
    {
        return $graduado->cuenta?->rol?->slug === Rol::USUARIO ? $graduado->cuenta : null;
    }

    /** CU-10: el registro del propio graduado (por su cuenta), o null si todavía no cargó sus datos. */
    public function deCuenta(User $cuenta): ?Model
    {
        return Model::where('cuenta_id', $cuenta->id)->first();
    }

    /**
     * CU-10: el graduado crea o actualiza su propio registro. Queda como cargado por él mismo.
     * Con sus respuestas al seguimiento a titulados, si las envió (Seguimiento::preparar).
     */
    public function guardarDeCuenta(User $cuenta, array $datos): Model
    {
        $datos = Seguimiento::preparar($datos);
        $graduado = $this->deCuenta($cuenta);
        if ($graduado) {
            $graduado->update($datos);

            return $graduado;
        }

        return Model::create([...$datos, 'cuenta_id' => $cuenta->id, 'user_id' => $cuenta->id]);
    }

    /**
     * Foto para el Directorio de Graduados: reemplaza la anterior, que se borra del disco solo después de guardar.
     * Si guardar falla, se borra el archivo nuevo: no quedan fotos sueltas.
     */
    public function cambiarFoto(Model $graduado, UploadedFile $foto): Model
    {
        $anterior = $graduado->foto;
        $ruta = $this->guardarFoto($foto);

        try {
            $graduado->update(['foto' => $ruta]);
        } catch (Throwable $e) {
            Storage::disk('public')->delete($ruta);
            throw $e;
        }

        if ($anterior) {
            Storage::disk('public')->delete($anterior);
        }

        return $graduado;
    }

    public function quitarFoto(Model $graduado): Model
    {
        $anterior = $graduado->foto;
        if ($anterior) {
            $graduado->update(['foto' => null]);
            Storage::disk('public')->delete($anterior);
        }

        return $graduado;
    }

    private function guardarFoto(UploadedFile $foto): string
    {
        $ruta = $foto->store(self::CARPETA_FOTOS, 'public');
        if ($ruta === false) {
            throw new RuntimeException('No se pudo guardar la fotografía del graduado.');
        }

        return $ruta;
    }

    /**
     * Seguimiento a titulados: totales para el panel, nunca datos de una persona. Cuentan solo los graduados que
     * aceptaron participar; «al día» son los que respondieron en el último año.
     */
    public function indicadores(): array
    {
        $graduados = Model::publicables()->get();
        $participan = $graduados->filter(fn (Model $g) => $g->consentimiento_seguimiento);
        $trabajan = $participan->filter(fn (Model $g) => in_array($g->situacion_laboral, Seguimiento::TRABAJA, true));

        return [
            'graduados' => $graduados->count(),
            'con_cuenta' => $graduados->filter(fn (Model $g) => $g->cuenta_id !== null)->count(),
            'participan' => $participan->count(),
            'al_dia' => $participan->filter(fn (Model $g) => $g->seguimientoVigente())->count(),
            'trabajan' => $trabajan->count(),
            'interes_asociacion' => $participan->filter(fn (Model $g) => $g->interes_asociacion)->count(),
            'situacion' => self::contar($participan->pluck('situacion_laboral'), Seguimiento::SITUACIONES),
            'sector' => self::contar($trabajan->pluck('sector'), Seguimiento::SECTORES),
            'area' => self::contar($trabajan->pluck('area_desempeno'), Seguimiento::AREAS),
            'temas' => self::contar($participan->pluck('temas_actualizacion')->flatten(), Seguimiento::TEMAS),
        ];
    }

    /** [{nombre, total}] de mayor a menor, solo las opciones que alguien eligió. */
    private static function contar(Coleccion $valores, array $opciones): array
    {
        return $valores->filter()->countBy()
            ->map(fn (int $total, string $clave) => ['nombre' => Seguimiento::nombre($opciones, $clave), 'total' => $total])
            ->sortByDesc('total')->values()->all();
    }

    /**
     * CU-18: la Carrera registra un graduado, con su foto y su cuenta para ingresar si las dio ($clave null = sin cuenta).
     * La foto se guarda primero, fuera de la transacción; la cuenta y el registro se crean juntos. Si algo falla, no
     * queda ni la cuenta ni el archivo. La cuenta la crea el personal con datos ya verificados: nace activa, nunca
     * como una solicitud por aprobar. El trigger de auditoría la registra a nombre de quien hace la petición.
     */
    public function crear(array $datos, ?UploadedFile $foto, ?string $clave, User $autor): Model
    {
        $ruta = $foto ? $this->guardarFoto($foto) : null;

        try {
            return DB::transaction(function () use ($datos, $ruta, $clave, $autor) {
                $cuenta = $clave !== null ? $this->crearCuenta($datos['nombre_completo'], $datos['correo'], $clave) : null;

                return Model::create([
                    ...Arr::only($datos, Request::CAMPOS),
                    'foto' => $ruta,
                    'cuenta_id' => $cuenta?->id,
                    'user_id' => $autor->id,
                    'solicitud_pendiente' => false,
                ])->setRelation('cuenta', $cuenta);
            });
        } catch (Throwable $e) {
            if ($ruta) {
                Storage::disk('public')->delete($ruta);
            }
            throw $e;
        }
    }

    /**
     * CU-18: la Carrera edita el registro y, en el mismo envío, puede cambiar o quitar la foto, crear la cuenta que
     * no tenía ($claveCuentaNueva, con el correo del registro) o asignar una contraseña nueva a la que tiene
     * ($claveNueva: se cierran sus sesiones y queda en la bitácora sin la contraseña). La foto anterior se borra solo
     * después de guardar; si algo falla, se borra la nueva.
     */
    public function actualizar(
        Model $graduado,
        array $datos,
        User $autor,
        ?UploadedFile $foto = null,
        bool $quitarFoto = false,
        ?string $claveCuentaNueva = null,
        ?string $claveNueva = null,
    ): Model {
        $anterior = $graduado->foto;
        $ruta = $foto ? $this->guardarFoto($foto) : null;
        $cambiaFoto = $foto !== null || $quitarFoto;

        try {
            DB::transaction(function () use ($graduado, $datos, $autor, $ruta, $cambiaFoto, $claveCuentaNueva, $claveNueva) {
                $graduado->update([...Arr::only($datos, Request::CAMPOS), ...($cambiaFoto ? ['foto' => $ruta] : [])]);

                if ($claveCuentaNueva !== null) {
                    $cuenta = $this->crearCuenta($graduado->nombre_completo, $graduado->correo, $claveCuentaNueva);
                    $graduado->update(['cuenta_id' => $cuenta->id]);
                    $graduado->setRelation('cuenta', $cuenta);
                }

                if ($claveNueva !== null) {
                    $this->usuarios->cambiarClave($graduado->cuenta, $claveNueva, $autor);
                }
            });
        } catch (Throwable $e) {
            if ($ruta) {
                Storage::disk('public')->delete($ruta);
            }
            throw $e;
        }

        if ($cambiaFoto && $anterior && $anterior !== $graduado->foto) {
            Storage::disk('public')->delete($anterior);
        }

        return $graduado;
    }

    /**
     * Borra el registro y, si tiene una cuenta de graduado, también la cuenta (con sus sesiones abiertas): así no queda
     * una cuenta suelta que vuelva a cargar datos sin revisión, y su correo queda libre. Una cuenta del personal
     * enlazada no se borra, solo se desvincula. Devuelve la cuenta borrada, si hubo.
     */
    public function eliminar(Model $graduado, User $autor): ?User
    {
        $graduado->loadMissing('cuenta.rol');
        $cuenta = self::cuentaDeGraduado($graduado);

        DB::transaction(function () use ($graduado, $cuenta, $autor) {
            $graduado->delete();
            if ($cuenta) {
                $this->usuarios->eliminar($cuenta, $autor);
            }
        });

        return $cuenta;
    }

    /** Cuenta de graduado creada por el personal: rol Graduado (fijado aquí, nunca leído de la petición) y activa. */
    private function crearCuenta(string $nombre, string $correo, string $clave): User
    {
        return User::create([
            'name' => $nombre,
            'email' => $correo,
            'password' => $clave, // el modelo la guarda cifrada
            'rol_id' => Rol::where('slug', Rol::USUARIO)->valueOrFail('id'),
            'activo' => true,
        ]);
    }
}
