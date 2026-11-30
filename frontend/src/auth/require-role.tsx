import { Link, Outlet } from 'react-router'
import type { UserRole } from '../api/types'
import { Card } from '../components/ui/Card'
import { defaultRouteForRole } from '../navigation/routes'
import { useSession } from './use-session'

type RequireRoleProps = {
  allowed: readonly UserRole[]
}

/**
 * Guardia de autorización por rol en el cliente (HU-01).
 * Impide que un usuario acceda a pantallas fuera de su perfil y muestra un
 * rechazo controlado (403) con regreso directo a su módulo principal.
 */
export function RequireRole({ allowed }: RequireRoleProps) {
  const session = useSession()

  if (!session) {
    return null
  }

  if (!allowed.includes(session.user.rol)) {
    const homeRoute = defaultRouteForRole(session.user.rol)

    return (
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-6 py-8">
        <Card role="alert" className="flex flex-col gap-4 p-6">
          <p className="text-xs font-semibold tracking-[0.6px] text-feedback-alert uppercase">
            Acceso denegado · 403
          </p>
          <h1 className="text-xl leading-7 font-semibold text-ink">
            No tienes permisos para acceder a este módulo
          </h1>
          <p className="text-sm leading-5 text-ink-muted">
            Tu sesión activa tiene rol <strong>{session.user.rol}</strong>, que
            no está autorizado para operar esta vista.
          </p>
          <div>
            <Link
              to={homeRoute}
              className="inline-flex min-h-10 items-center justify-center rounded-control bg-ink px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-ink/90"
            >
              Ir a mi panel principal
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  return <Outlet />
}
