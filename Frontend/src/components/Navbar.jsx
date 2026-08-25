import { NavLink } from 'react-router-dom'
import { clearSession, getUser } from '../api/auth'
import './Navbar.css'

export default function Navbar() {
  const user = getUser()

  function logout() {
    clearSession()
    window.location.href = '/login'
  }

  return (
    <div className="header">
        <img
            src="/fifa-logo2.png"
            alt="FIFA World Cup 2026"
            className="header-logo"
        />
        <nav className="navbar">

        <div className="nav-links">

            {user?.rol === 'cliente' && (
            <>
                <NavLink
                to="/cliente"
                end
                className={({ isActive }) =>
                    isActive ? 'nav-link active-link' : 'nav-link'
                }
                >
                Inicio
                </NavLink>

                <NavLink
                to="/cliente/compras"
                className={({ isActive }) =>
                    isActive ? 'nav-link active-link' : 'nav-link'
                }
                >
                Mis compras
                </NavLink>

                <NavLink
                to="/cliente/entradas"
                className={({ isActive }) =>
                    isActive ? 'nav-link active-link' : 'nav-link'
                }
                >
                Mis entradas
                </NavLink>

                <NavLink
                to="/cliente/transferencias"
                className={({ isActive }) =>
                    isActive ? 'nav-link active-link' : 'nav-link'
                }
                >
                Mis transferencias
                </NavLink>

                <NavLink
                to="/cliente/perfil"
                className={({ isActive }) =>
                    isActive ? 'nav-link active-link' : 'nav-link'
                }
                >
                Mi perfil
                </NavLink>

            </>
            )}

            {user?.rol === 'admin' && (
            <>
                <NavLink
                to="/admin/estadios"
                className={({ isActive }) =>
                    isActive ? 'nav-link active-link' : 'nav-link'
                }
                >
                Panel
                </NavLink>

                <NavLink
                to="/admin/estadisticas"
                className={({ isActive }) =>
                    isActive ? 'nav-link active-link' : 'nav-link'
                }
                >
                Estadísticas
                </NavLink>
            </>
            )}

            {user?.rol === 'funcionario' && (
            <NavLink
                to="/funcionario"
                className={({ isActive }) =>
                isActive ? 'nav-link active-link' : 'nav-link'
                }
            >
                Validar entradas
            </NavLink>
            )}

        </div>

        <button className="logout-btn" onClick={logout}>
            Cerrar sesión
        </button>

        </nav>
    </div>
  )
}