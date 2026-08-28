import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchPartidos } from '../api/partidos'
import ErrorBanner from '../components/ErrorBanner'
import Bandera from '../components/Bandera'
import { formatearFecha } from '../format'
import Cargando from '../components/Cargando'
import './PartidosPage.css'

// La elección sobrevive al refresh: quien sigue a un equipo entra a ver ese equipo,
// y volver a elegirlo en cada visita era la fricción más tonta de la página.
const FILTRO_EQUIPO = 'filtro:equipo'

export default function PartidosPage() {
  const [partidos, setPartidos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [equipo, setEquipo] = useState(() => localStorage.getItem(FILTRO_EQUIPO) || '')

  const traer = useCallback(() => (
    fetchPartidos()
      .then(data => { setPartidos(data); setError('') })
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

  // Los equipos salen de los partidos ya cargados, no de un endpoint aparte: la lista
  // completa ya está en memoria y filtrarla en el server sería un viaje de ida y vuelta
  // para no traer menos datos de los que ya hay.
  const equipos = useMemo(() => (
    [...new Set(partidos.flatMap(p => [p.nombre_equipo_local, p.nombre_equipo_visitante]))]
      .sort((a, b) => a.localeCompare(b, 'es'))
  ), [partidos])

  const visibles = equipo
    ? partidos.filter(p => p.nombre_equipo_local === equipo || p.nombre_equipo_visitante === equipo)
    : partidos

  function elegirEquipo(valor) {
    setEquipo(valor)
    localStorage.setItem(FILTRO_EQUIPO, valor)
  }

  return (
    <>
      <h1>Próximos partidos</h1>

      {loading && <Cargando texto="Cargando partidos…" />}
      <ErrorBanner mensaje={error} onReintentar={reintentar} reintentando={loading} />

      {!loading && !error && partidos.length > 0 && (
        <div className="filtro-equipo">
          <label htmlFor="filtro-equipo">Filtrar por equipo</label>

          <div className="filtro-equipo-control">
            <select
              id="filtro-equipo"
              value={equipo}
              onChange={(e) => elegirEquipo(e.target.value)}
            >
              <option value="">Todos los equipos</option>
              {equipos.map(nombre => (
                <option key={nombre} value={nombre}>{nombre}</option>
              ))}
            </select>

            {/* El <select> no puede contener una imagen; la bandera del elegido va al lado. */}
            {equipo && <Bandera pais={equipo} />}
          </div>
        </div>
      )}

      {!loading && !error && partidos.length === 0 && (
        <p>No hay partidos disponibles.</p>
      )}

      {!loading && !error && partidos.length > 0 && visibles.length === 0 && (
        <p>No hay próximos partidos de {equipo}.</p>
      )}

      {/* <Link> y no <div onClick>: teclado, Cmd+click y botón del medio. */}
      {visibles.map(p => (
        <Link className="card" key={p.idPartido} to={`/partidos/${p.idPartido}`}>
          <strong className="partido-equipos">
            <span className="partido-equipo">
              <Bandera pais={p.nombre_equipo_local} />
              {p.nombre_equipo_local}
            </span>
            <span className="partido-vs">vs</span>
            <span className="partido-equipo">
              <Bandera pais={p.nombre_equipo_visitante} />
              {p.nombre_equipo_visitante}
            </span>
          </strong>
          <p>Estadio: {p.nombre_estadio}</p>
          <p>Fecha: {formatearFecha(p.fecha_hora)}</p>
        </Link>
      ))}
    </>
  )
}
