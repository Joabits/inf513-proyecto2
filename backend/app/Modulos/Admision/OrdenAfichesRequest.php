<?php

namespace App\Modulos\Admision;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * El nuevo orden de los afiches de una convocatoria (la de la modalidad de la ruta): exactamente sus ids actuales,
 * cada uno una vez. Cualquier diferencia va en «ids».
 */
class OrdenAfichesRequest extends FormRequest
{
    private const LISTA_CAMBIO = 'La lista cambió. Recarga la página.';

    public function rules(): array
    {
        return ['ids' => ['present', 'array']];
    }

    public function messages(): array
    {
        return ['ids.present' => self::LISTA_CAMBIO, 'ids.array' => self::LISTA_CAMBIO];
    }

    /** Si alguien agregó o eliminó un afiche mientras tanto, o se repite un id, ya no coinciden. */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $ids = array_values($this->input('ids'));
                $enteros = array_filter($ids, fn ($id) => filter_var($id, FILTER_VALIDATE_INT) !== false);
                $enviados = array_map('intval', $enteros);
                $actuales = Afiche::whereIn('convocatoria_id', Convocatoria::where('modalidad', $this->route('modalidad'))->select('id'))
                    ->pluck('id')->all();
                sort($enviados);
                sort($actuales);

                if (count($enteros) !== count($ids) || $enviados !== $actuales) {
                    $validator->errors()->add('ids', self::LISTA_CAMBIO);
                }
            },
        ];
    }
}
