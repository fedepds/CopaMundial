import { useCallback, useEffect, useState } from 'react'
import {
  fetchMayoresCompradores,
  fetchEventosMasVendidos,
  fetchRecaudacionEventos,
} from '../api/admin'
import ErrorBanner from '../components/ErrorBanner'
import { formatearFecha, plata } from '../format'
import Cargando from '../components/Cargando'
import TablaScroll from '../components/TablaScroll'

export default function AdminEstadisticas() {
  const [compradores, setCompradores] = useState([])
  const [eventos, setEventos] = useState([])
  const [recaudacion, setRecaudacion] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const traer = useCallback(() => (
    Promise.all([
      fetchMayoresCompradores(),
      fetchEventosMasVendidos(),
      fetchRecaudacionEventos(),
    ])
      .then(([c, e, r]) => {
        setCompradores(c)
        setEventos(e)
        setRecaudacion(r)
        setError('')
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  ), [])

  useEffect(() => { traer() }, [traer])

  // El estado "cargando" se toca sólo acá: dentro del effect, un setState
  // sincrónico dispara renders en cascada (react-hooks/set-state-in-effect).
  function reintentar() {
    setLoading(true)
    setError('')
    traer()
  }

  return (
    <>
      <h1>Estadísticas</h1>

      {loading && <Cargando />}
      <ErrorBanner mensaje={error} onReintentar={reintentar} reintentando={loading} />

      {!loading && !error && (
        <>
          <TablaScroll
            id="tabla-compradores"
            titulo="Mayores compradores"
            vacio="No hay compradores para mostrar."
            columnas={['Comprador', 'Email', 'Compras']}
            filas={compradores}
          >
            {c => (
              <tr key={c.mailCliente}>
                <td>{c.nombre} {c.apellido}</td>
                <td>{c.mailCliente}</td>
                <td>{c.cantidadCompras}</td>
              </tr>
            )}
          </TablaScroll>

          <TablaScroll
            id="tabla-eventos"
            titulo="Eventos más vendidos"
            vacio="No hay eventos con ventas para mostrar."
            columnas={['Partido', 'Fecha', 'Entradas vendidas']}
            filas={eventos}
          >
            {e => (
              <tr key={e.idPartido}>
                <td>{e.equipoLocal} vs {e.equipoVisitante}</td>
                <td>{formatearFecha(e.fecha_hora)}</td>
                <td>{e.entradasVendidas}</td>
              </tr>
            )}
          </TablaScroll>

          <TablaScroll
            id="tabla-recaudacion"
            titulo="Recaudación por evento"
            vacio="No hay recaudación registrada."
            columnas={['Partido', 'Entradas', 'Subtotal', 'Comisión', 'Total']}
            filas={recaudacion}
          >
            {r => (
              <tr key={r.idPartido}>
                <td>{r.equipoLocal} vs {r.equipoVisitante}</td>
                <td>{r.entradasVendidas}</td>
                <td>{plata(r.subtotal)}</td>
                <td>{plata(r.comision)}</td>
                <td>{plata(r.total)}</td>
              </tr>
            )}
          </TablaScroll>
        </>
      )}

    </>
  )
}
