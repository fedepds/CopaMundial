import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import AuthCallback from './pages/AuthCallback'
import CompletarPerfil from './pages/CompletarPerfil'
import AdminPage from './pages/AdminPage'
import ClientePage from './pages/ClientePage'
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
      <Route path="/admin" element={<Navigate to="/admin/estadios" replace />} />
      <Route path="/admin/estadios" element={
        <ProtectedRoute role="admin"><AdminPage section="estadios" /></ProtectedRoute>
      } />
      <Route path="/admin/partidos" element={
        <ProtectedRoute role="admin"><AdminPage section="partidos" /></ProtectedRoute>
      } />
      <Route path="/cliente" element={
        <ProtectedRoute role="cliente"><PartidosPage /></ProtectedRoute>
      } />
      <Route
        path="/cliente/entradas" element={
          <ProtectedRoute role="cliente"><MisEntradas /></ProtectedRoute>
      } />
      <Route
        path="/cliente/compras" element={
          <ProtectedRoute role="cliente"><MisCompras /></ProtectedRoute>
      } />
      <Route
        path="/cliente/transferencias" element={
          <ProtectedRoute role="cliente"><MisTransferencias /></ProtectedRoute>
      } />
      <Route
        path="/cliente/perfil" element={
          <ProtectedRoute role="cliente"><Perfil /></ProtectedRoute>
      } />
      <Route
        path="/cliente/partidos" element={
          <ProtectedRoute role="cliente"><PartidosPage /></ProtectedRoute>
      }/>      
      <Route path="/partidos/:id" element={
        <ProtectedRoute role="cliente"><PartidoPage /></ProtectedRoute>
      } />
      <Route path="/funcionario" element={
        <ProtectedRoute role="funcionario"><FuncionarioPage /></ProtectedRoute>
      } />
      <Route
        path="/admin/estadisticas" element={
          <ProtectedRoute role="admin"><AdminEstadisticas /></ProtectedRoute>
      } />      
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
