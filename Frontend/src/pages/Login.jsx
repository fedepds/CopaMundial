import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUser } from '../api/auth'
import './Login.css'

const API = 'http://localhost:8000'

const ERROR_MESSAGES = {
  sesion_invalida: 'La sesión recibida no es válida. Intentá de nuevo.',
}

export default function Login() {
  const navigate = useNavigate()

  // Se deriva de la URL en cada render: no necesita estado ni efecto.
  const error = new URLSearchParams(window.location.search).get('error')
  const errorMsg = error
    ? ERROR_MESSAGES[error] ?? 'Error al iniciar sesión. Intentá de nuevo.'
    : null

  useEffect(() => {
    const user = getUser()
    if (user) navigate('/' + user.rol, { replace: true })
  }, [navigate])

  return (
    <main className="login-page">
      <div className="login-card">
        <img
          src="/fifa-logo2.png"
          alt=""
          className="login-logo"
          width="700"
          height="700"
        />
        <h1>Sistema de Entradas FIFA 2026</h1>

        <p className="subtitle">
          Compra, transferí y gestioná entradas del Mundial FIFA 2026.
        </p>

        {errorMsg && <p className="error" role="alert">{errorMsg}</p>}

        {/* Navegación, no acción: así funcionan Cmd+click y el botón del medio. */}
        <a className="btn-grande" href={`${API}/login`}>
          Ingresar
        </a>
      </div>
    </main>
  )
}
