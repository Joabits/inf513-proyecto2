import type { RouteObject } from 'react-router'
import { RutaProtegida } from '@/compartido/sesion/RutaProtegida'
import { EditarPlan } from './paginas/EditarPlan'
import { GestionMalla } from './paginas/GestionMalla'
import { MallaCurricular } from './paginas/MallaCurricular'

export const rutasMallaCurricular: RouteObject[] = [{ path: 'malla-curricular', element: <MallaCurricular /> }]

/** CU-16 Gestionar información académica: la malla la edita quien edita la información académica. */
export const rutasGestionMalla: RouteObject[] = [
  {
    path: 'gestion/malla-curricular',
    element: (
      <RutaProtegida permiso="informacion_academica.ver">
        <GestionMalla />
      </RutaProtegida>
    ),
  },
  {
    path: 'gestion/malla-curricular/:id',
    element: (
      <RutaProtegida permiso="informacion_academica.ver">
        <EditarPlan />
      </RutaProtegida>
    ),
  },
]
