import type { RouteObject } from 'react-router'
import { RutaProtegida } from '@/compartido/sesion/RutaProtegida'
import { GestionPracticas } from './paginas/GestionPracticas'
import { GestionVinculacion } from './paginas/GestionVinculacion'
import { ListaVinculacion } from './paginas/ListaVinculacion'
import { Practicas } from './paginas/Practicas'

export const rutasVinculacion: RouteObject[] = [
  {
    path: 'vinculacion',
    element: <ListaVinculacion />,
  },
  {
    path: 'practicas',
    element: <Practicas />,
  },
]

export const rutasGestionVinculacion: RouteObject[] = [
  {
    path: 'gestion/vinculacion',
    element: (
      <RutaProtegida permiso="vinculacion.ver">
        <GestionVinculacion />
      </RutaProtegida>
    ),
  },
  {
    path: 'gestion/practicas',
    element: (
      <RutaProtegida permiso="vinculacion.ver">
        <GestionPracticas />
      </RutaProtegida>
    ),
  },
]
