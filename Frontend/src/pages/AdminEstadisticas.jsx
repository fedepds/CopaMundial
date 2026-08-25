import { useEffect, useState } from 'react'
import {
  fetchMayoresCompradores,
  fetchEventosMasVendidos,
  fetchRecaudacionEventos,
} from '../api/admin'
import Navbar from '../components/Navbar'

export default function AdminEstadisticas() {
  const [compradores, setCompradores] = useState([])
  const [eventos, setEventos] = useState([])
  const [recaudacion, setRecaudacion] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      fetchMayoresCompradores(),
      fetchEventosMasVendidos(),
      fetchRecaudacionEventos(),
    ])
      .then(([c, e, r]) => {
        setCompradores(c)
        setEventos(e)
        setRecaudacion(r)
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <>
        <Navbar />
    <div className="page">
      <h1>Estadísticas</h1>

      {loading && <p>Cargando...</p>}
      {error && <p className="error">{error}</p>}

      {!loading && !error && (
        <>
          <h2>Mayores compradores</h2>

          {compradores.length === 0 ? (
            <p>No hay compradores para mostrar.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Comprador</th>
                  <th>Email</th>
                  <th>Compras</th>
                </tr>
              </thead>
              <tbody>
                {compradores.map(c => (
                  <tr key={c.mailCliente}>
                    <td>{c.nombre} {c.apellido}</td>
                    <td>{c.mailCliente}</td>
                    <td>{c.cantidadCompras}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h2>Eventos más vendidos</h2>

          {eventos.length === 0 ? (
            <p>No hay eventos con ventas para mostrar.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Partido</th>
                  <th>Fecha</th>
                  <th>Entradas vendidas</th>
                </tr>
              </thead>
              <tbody>
                {eventos.map(e => (
                  <tr key={e.idPartido}>
                    <td>{e.equipoLocal} vs {e.equipoVisitante}</td>
                    <td>{new Date(e.fecha_hora).toLocaleString('es-UY')}</td>
                    <td>{e.entradasVendidas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h2>Recaudación por evento</h2>

          {recaudacion.length === 0 ? (
            <p>No hay recaudación registrada.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Partido</th>
                  <th>Entradas</th>
                  <th>Subtotal</th>
                  <th>Comisión</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {recaudacion.map(r => (
                  <tr key={r.idPartido}>
                    <td>{r.equipoLocal} vs {r.equipoVisitante}</td>
                    <td>{r.entradasVendidas}</td>
                    <td>${Number(r.subtotal).toFixed(2)}</td>
                    <td>${Number(r.comision).toFixed(2)}</td>
                    <td>${Number(r.total).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
    </>
  )
}