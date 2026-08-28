import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import AuthCallback from './pages/AuthCallback'
import CompletarPerfil from './pages/CompletarPerfil'
import AdminPage from './pages/AdminPage'
import PartidoPage from './pages/PartidoPage'
import FuncionarioPage from './pages/FuncionarioPage'
import MisEntradas from './pages/MisEntradas'
import MisCompras from './pages/MisCompras'
import MisTransferencias from './pages/MisTransferencias'
import PartidosPage from './pages/PartidosPage'
import AdminEstadisticas from './pages/AdminEstadisticas'
import Perfil from './pages/Perfil'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/auth-callback" element={<AuthCallback />} />
      <Route path="/completar-perfil" element={<CompletarPerfil />} />
      <Route path="/signup" element={<Navigate to="/login" replace />} />

      {/* Todo lo autenticado comparte Navbar, skip link y <main>. */}
      <Route element={<Layout />}>
        <Route element={<ProtectedRoute role="cliente" />}>
          <Route path="/cliente" element={<PartidosPage />} />
          <Route path="/cliente/partidos" element={<PartidosPage />} />
          <Route path="/cliente/entradas" element={<MisEntradas />} />
          <Route path="/cliente/compras" element={<MisCompras />} />
          <Route path="/cliente/transferencias" element={<MisTransferencias />} />
          <Route path="/cliente/perfil" element={<Perfil />} />
          <Route path="/partidos/:id" element={<PartidoPage />} />
        </Route>

        <Route element={<ProtectedRoute role="admin" />}>
          <Route path="/admin" element={<Navigate to="/admin/estadios" replace />} />
          <Route path="/admin/estadios" element={<AdminPage section="estadios" />} />
          <Route path="/admin/partidos" element={<AdminPage section="partidos" />} />
          <Route path="/admin/estadisticas" element={<AdminEstadisticas />} />
        </Route>

        <Route element={<ProtectedRoute role="funcionario" />}>
          <Route path="/funcionario" element={<FuncionarioPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
