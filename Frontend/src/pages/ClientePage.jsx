import { getUser } from '../api/auth'
import Navbar from '../components/Navbar'

export default function ClientePage() {
  const user = getUser()

  return (
    <>
      <Navbar />

      <div className="page">
        <h1>Panel del Cliente</h1>
        <p>Bienvenido, {user?.nombre}</p>

        <div className="card">
          <strong>Inicio</strong>
          <p>
            Desde la barra superior podés acceder a tus compras, entradas,
            transferencias y próximos partidos disponibles.
          </p>
        </div>
      </div>
    </>
  )
}