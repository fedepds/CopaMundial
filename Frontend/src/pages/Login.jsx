import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUser } from '../api/auth'
import './Login.css'

const API = 'http://localhost:8000'

const ERROR_MESSAGES = {
  sesion_invalida: 'La sesión recibida no es válida. Intentá de nuevo.',
}

export default function Login() {
  const navigate = useNavigate()
  const [errorMsg, setErrorMsg] = useState(null)

  useEffect(() => {
    const user = getUser()
    if (user) navigate('/' + user.rol, { replace: true })

    const params = new URLSearchParams(window.location.search)
    const error = params.get('error')
    if (error) {
      setErrorMsg(ERROR_MESSAGES[error] ?? 'Error al iniciar sesión. Intentá de nuevo.')
    }
  }, [])

  return (
    <div className="login-page">
      <div className="login-card">
        <img
          src="/fifa-logo2.png"
          alt="FIFA World Cup 2026"
          className="login-logo"
        />        
        <h1>Sistema de Entradas FIFA 2026</h1>

        <p className="subtitle">
          Compra, transferí y gestioná entradas del Mundial FIFA 2026.
        </p>

        {errorMsg && <p className="error">{errorMsg}</p>}

        <button
          className="login-button"
          onClick={() => {
            window.location.href = `${API}/login`
          }}
        >
          Ingresar
        </button>
      </div>
    </div>
  )
}