import type { RouteObject } from 'react-router'
import { RutaProtegida } from '@/compartido/sesion/RutaProtegida'
import { Admision } from './paginas/Admision'
import { GestionAdmision } from './paginas/GestionAdmision'

export const rutasAdmision: RouteObject[] = [{ path: 'admision', element: <Admision /> }]

/** Lo edita quien edita la información académica (como la malla curricular): no tiene permisos propios. */
export const rutasGestionAdmision: RouteObject[] = [
  {
    path: 'gestion/admision',
    element: (
      <RutaProtegida permiso="informacion_academica.ver">
        <GestionAdmision />
      </RutaProtegida>
    ),
  },
]
