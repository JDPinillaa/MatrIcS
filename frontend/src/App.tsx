import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { RequireRole } from './auth/require-role'
import { RequireSession } from './auth/require-session'
import { useSession } from './auth/use-session'
import { ErrorBoundary } from './components/feedback/ErrorBoundary'
import { ToastProvider } from './components/feedback/ToastProvider'
import { AppLayout } from './components/layout/AppLayout'
import { defaultRouteForRole, ROUTES } from './navigation/routes'
import { AdministrationPage } from './routes/AdministrationPage'
import { BarrierDemoPage } from './routes/BarrierDemoPage'
import { CashierPage } from './routes/CashierPage'
import { LanePage } from './routes/LanePage'
import { LoginPage } from './routes/LoginPage'
import { NotFoundPage } from './routes/NotFoundPage'
import { QueriesPage } from './routes/QueriesPage'

function RoleHomeRedirect() {
  const session = useSession()
  const target = session ? defaultRouteForRole(session.user.rol) : ROUTES.login
  return <Navigate to={target} replace />
}

/**
 * Application shell.
 *
 * `ErrorBoundary` is outermost so a crash in any provider still renders
 * something usable instead of a blank page (DoD requirement).
 */
export function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path={ROUTES.login} element={<LoginPage />} />

            <Route element={<RequireSession />}>
              <Route element={<AppLayout />}>
                <Route index element={<RoleHomeRedirect />} />
                <Route element={<RequireRole allowed={['OPERADOR']} />}>
                  <Route path={ROUTES.lane} element={<LanePage />} />
                  <Route path={ROUTES.cashier} element={<CashierPage />} />
                </Route>
                <Route element={<RequireRole allowed={['ADMINISTRADOR']} />}>
                  <Route path={ROUTES.administration} element={<AdministrationPage />} />
                </Route>
                <Route element={<RequireRole allowed={['OPERADOR', 'ADMINISTRADOR']} />}>
                  <Route path={ROUTES.queries} element={<QueriesPage />} />
                </Route>
                {import.meta.env.DEV ? (
                  <Route path={ROUTES.barrierDemo} element={<BarrierDemoPage />} />
                ) : null}
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </ErrorBoundary>
  )
}
