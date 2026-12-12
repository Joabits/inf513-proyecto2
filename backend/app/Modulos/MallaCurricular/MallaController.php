<?php

namespace App\Modulos\MallaCurricular;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class MallaController extends Controller
{
    public function __construct(private MallaService $servicio) {}

    /** Público: el plan vigente, u otro plan publicado con ?plan=<código>. */
    public function mostrar(Request $request)
    {
        $codigo = $request->query('plan');

        return $this->servicio->publica(is_string($codigo) && $codigo !== '' ? $codigo : null);
    }
}
