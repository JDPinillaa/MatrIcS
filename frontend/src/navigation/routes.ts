import type { UserRole } from '../api/types'

export const ROUTES = {
  login: '/login',
  lane: '/carril',
  cashier: '/caja',
  administration: '/administracion',
  queries: '/consultas',
  barrierDemo: '/dev/barrera',
} as const

export type NavItem = {
  to: string
  label: string
  shortLabel: string
  description: string
  allowedRoles: readonly UserRole[]
}

/** Main menu of the operational app (login lives outside the shell). */
export const MAIN_NAV: readonly NavItem[] = [
  {
    to: ROUTES.lane,
    label: 'Carril de entrada/salida',
    shortLabel: 'Carril',
    description: 'Control de ingreso, validación manual y salida de vehículos.',
    allowedRoles: ['OPERADOR'],
  },
  {
    to: ROUTES.cashier,
    label: 'Caja de pagos',
    shortLabel: 'Caja',
    description: 'Cobros pendientes y registro de pagos.',
    allowedRoles: ['OPERADOR'],
  },
  {
    to: ROUTES.administration,
    label: 'Administración de tarifas y cupos',
    shortLabel: 'Administración',
    description: 'Configuración de tarifas, franjas horarias y cupos por sede.',
    allowedRoles: ['ADMINISTRADOR'],
  },
  {
    to: ROUTES.queries,
    label: 'Consultas',
    shortLabel: 'Consultas',
    description: 'Historial de accesos y cobros generados.',
    allowedRoles: ['OPERADOR', 'ADMINISTRADOR'],
  },
]

export function defaultRouteForRole(role: UserRole): string {
  return role === 'ADMINISTRADOR' ? ROUTES.administration : ROUTES.lane
}

export function canRoleAccessPath(role: UserRole, path: string): boolean {
  const pathname = path.split('?')[0]
  const navMatch = MAIN_NAV.find((item) => item.to === pathname)
  if (!navMatch) {
    return pathname !== '/'
  }
  return navMatch.allowedRoles.includes(role)
}
