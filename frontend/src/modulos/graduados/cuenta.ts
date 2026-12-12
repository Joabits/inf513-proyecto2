import type { Graduado } from './tipos'

/*
 * La cuenta con la que un graduado ingresa al portal, como la ve el panel. «Por aprobar» es una solicitud hecha desde el
 * portal (aunque el Director ya haya borrado la cuenta); una cuenta desactivada no es una solicitud: la reactiva el
 * Director en Usuarios. Un registro antiguo puede estar enlazado a una cuenta del personal: no es la del graduado.
 */

export type EstadoCuenta = 'por_aprobar' | 'activa' | 'desactivada' | 'sin_cuenta' | 'del_personal'

export function estadoCuentaDe(graduado: Graduado): EstadoCuenta {
  if (graduado.cuenta_pendiente) return 'por_aprobar'
  if (!graduado.cuenta) return 'sin_cuenta'
  if (!graduado.cuenta.de_graduado) return 'del_personal'
  return graduado.cuenta.activa ? 'activa' : 'desactivada'
}

/** Tiene una cuenta de graduado (activa o no): se borra con el registro y puede recibir una contraseña nueva. */
export const tieneCuentaDeGraduado = (graduado: Graduado) => Boolean(graduado.cuenta?.de_graduado)

/** Lo que dice la lista sobre la cuenta, siempre como texto (no solo con un color). */
export function textoCuenta(graduado: Graduado): { texto: string; correo?: string } {
  const correo = graduado.cuenta?.correo
  switch (estadoCuentaDe(graduado)) {
    case 'por_aprobar':
      return { texto: 'Cuenta por aprobar', correo }
    case 'sin_cuenta':
      return { texto: 'Sin cuenta para ingresar' }
    case 'del_personal':
      return { texto: 'Sin cuenta de graduado (enlazado a una cuenta del personal)', correo }
    case 'desactivada':
      return { texto: 'Cuenta desactivada (se reactiva en Usuarios)', correo }
    case 'activa':
      return { texto: `Cuenta: ${correo}` }
  }
}

/** Filtro de la lista del panel por el estado de la cuenta. */
export const FILTROS_CUENTA = {
  '': 'Todos',
  por_aprobar: 'Por aprobar',
  con_cuenta: 'Con cuenta',
  sin_cuenta: 'Sin cuenta',
} as const

export type FiltroCuenta = keyof typeof FILTROS_CUENTA

/** «Con cuenta» son los que tienen su cuenta de graduado; un registro enlazado al personal cuenta como «Sin cuenta». */
export function cumpleFiltro(graduado: Graduado, filtro: FiltroCuenta) {
  const estado = estadoCuentaDe(graduado)
  if (filtro === 'con_cuenta') return estado === 'activa' || estado === 'desactivada'
  if (filtro === 'sin_cuenta') return estado === 'sin_cuenta' || estado === 'del_personal'
  return filtro === '' || estado === filtro
}
