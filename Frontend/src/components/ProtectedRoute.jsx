import { Navigate, Outlet } from 'react-router-dom'
import { getUser, getToken } from '../api/auth'

// Guardia de UX solamente: la autorización real la hace el backend con el JWT.
export default function ProtectedRoute({ role }) {
  const user = getUser()
  if (!user || !getToken()) return <Navigate to="/login" replace />
  if (user.rol === 'cliente' && !user.perfilCompleto) return <Navigate to="/completar-perfil" replace />
  if (user.rol !== role) return <Navigate to="/login" replace />
  return <Outlet />
}
