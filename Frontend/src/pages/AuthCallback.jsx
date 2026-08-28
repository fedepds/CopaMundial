import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveSession } from '../api/auth'
import './Login.css'
import Cargando from '../components/Cargando'

export default function AuthCallback() {
  const navigate = useNavigate()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const error = params.get('error')
    const token = params.get('token')
    const userB64 = params.get('user')

    if (error) {
      navigate('/login?error=' + encodeURIComponent(error), { replace: true })
      return
    }

    if (token && userB64) {
      try {
        const user = JSON.parse(atob(userB64))
        saveSession(token, user)
        if (user.rol === 'cliente' && !user.perfilCompleto) {
          navigate('/completar-perfil', { replace: true })
        } else {
          navigate('/' + user.rol, { replace: true })
        }
      } catch {
        navigate('/login?error=sesion_invalida', { replace: true })
      }
    } else {
      navigate('/login', { replace: true })
    }
  }, [navigate])

  return (
    <main className="login-page">
      <Cargando texto="Iniciando sesión…" />
    </main>
  )
}
