import { Outlet, useLocation } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute'
import AppShell from './AppShell'
import ErrorBoundary from './ErrorBoundary'

export default function Workspace() {
  const { pathname } = useLocation()
  return (
    <ProtectedRoute>
      <AppShell>
        <ErrorBoundary resetKey={pathname}>
          <Outlet />
        </ErrorBoundary>
      </AppShell>
    </ProtectedRoute>
  )
}