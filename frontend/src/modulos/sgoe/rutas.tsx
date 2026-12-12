import type { RouteObject } from 'react-router'
import { RutaProtegida } from '@/compartido/sesion/RutaProtegida'
import { GestionSgoe } from './paginas/GestionSgoe'
import { SistemaGestion } from './paginas/SistemaGestion'

export const rutasSgoe: RouteObject[] = [{ path: 'sgoe', element: <SistemaGestion /> }]

/** Lo edita quien edita la información institucional: no tiene permisos propios. */
export const rutasGestionSgoe: RouteObject[] = [
  {
    path: 'gestion/sgoe',
    element: (
      <RutaProtegida permiso="institucional.ver">
        <GestionSgoe />
      </RutaProtegida>
    ),
  },
]
