import { NavLink, useLocation } from 'react-router-dom'
import { logout, getUser } from '../api/auth'
import Icono from './Icono'
import './Navbar.css'

// Un link del nav representa una *sección*, no una URL. `also` lista los
// prefijos que siguen siendo la misma sección aunque cambie la ruta: sin esto,
// "Panel" se apagaba al pasar a la sub-tab Partidos del panel de admin, e
// "Inicio" se apagaba al abrir un partido — en ambos casos la barra decía que
// no estabas en ningún lado estando adentro.
const LINKS = {
  // Sin "Mis/Mi": en una nav personal todo lo listado ya es tuyo, y el prefijo
  // costaba ~30px por link. Con cinco links en un teléfono eso era una fila entera.
  cliente: [
    {
      to: '/cliente',
      label: 'Inicio',
      icon: 'inicio',
      end: true,
      also: ['/cliente/partidos', '/partidos/'],
    },
    { to: '/cliente/compras', label: 'Compras', icon: 'compras' },
    { to: '/cliente/entradas', label: 'Entradas', icon: 'entradas' },
    { to: '/cliente/transferencias', label: 'Transferencias', icon: 'transferencias' },
    { to: '/cliente/perfil', label: 'Perfil', icon: 'perfil' },
  ],
  admin: [
    { to: '/admin/estadios', label: 'Panel', icon: 'panel', also: ['/admin/partidos'] },
    { to: '/admin/estadisticas', label: 'Estadísticas', icon: 'estadisticas' },
  ],
  funcionario: [{ to: '/funcionario', label: 'Validar entradas', icon: 'validar' }],
}

export default function Navbar() {
  const user = getUser()
  const { pathname } = useLocation()
  const links = LINKS[user?.rol] ?? []
  const inicio = links[0]?.to ?? '/login'

  // Antes esta misma arrow estaba repetida en los 7 NavLink; ahora además tiene
  // que mirar `also`, así que con más razón vive en un solo lugar.
  const linkClass = (also) => ({ isActive }) =>
    isActive || also?.some((p) => pathname.startsWith(p))
      ? 'nav-link active-link'
      : 'nav-link'

  return (
    <div className="header">
      <NavLink to={inicio} className="header-logo-link">
        <img
          src="/fifa-logo2.png"
          alt="CopaMundial — Copa Mundial FIFA 2026"
          className="header-logo"
          width="700"
          height="700"
        />
      </NavLink>

      <nav className="navbar" aria-label="Principal">
        <div className="nav-links">
          {links.map(({ to, label, icon, end, also }) => (
            <NavLink key={to} to={to} end={end} className={linkClass(also)}>
              <Icono name={icon} />
              {/* En teléfono el texto queda sr-only, no display:none: el ícono
                  solo se ve, pero el link se sigue anunciando por su nombre. */}
              <span className="nav-label">{label}</span>
            </NavLink>
          ))}
        </div>

        {/* Qué versión sirve este nodo. Con dos despliegues contra la misma base,
            es lo único que distingue a simple vista en cuál estás parado. */}
        <span className="nav-version" title="Versión desplegada">
          v{import.meta.env.VITE_APP_VERSION ?? 'dev'}
        </span>

        <button
          className="btn-secundario btn-chico nav-salir"
          onClick={logout}
          title="Cerrar sesión"
        >
          <Icono name="salir" />
          <span className="nav-label">Cerrar sesión</span>
        </button>
      </nav>
    </div>
  )
}
