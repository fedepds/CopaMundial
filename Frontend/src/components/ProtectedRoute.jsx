import { Navigate } from 'react-router-dom'
import { getUser } from '../api/auth'

export default function ProtectedRoute({ role, children }) {
  const user = getUser()
  if (!user || !localStorage.getItem('token')) return <Navigate to="/login" replace />
  if (user.rol === 'cliente' && !user.perfilCompleto) return <Navigate to="/completar-perfil" replace />
  if (user.rol !== role) return <Navigate to="/login" replace />
  return children
}
