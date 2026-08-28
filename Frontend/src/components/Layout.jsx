import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'
import ErrorBoundary from './ErrorBoundary'

// Layout route: antes cada página importaba y rendeaba <Navbar /> a mano (10 veces),
// y ninguna tenía landmark <main>.
export default function Layout() {
  const { pathname } = useLocation()

  return (
    <>
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <Navbar />
      <main id="contenido">
        {/* El boundary va acá adentro para que un crash deje el navbar en pie:
            el usuario se va a otra sección en vez de quedarse en blanco.
            La key lo remonta al navegar, así el error no se pega a la sesión. */}
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
    </>
  )
}
