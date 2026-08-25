import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchPartidos } from '../api/partidos'
import Navbar from '../components/Navbar'

export default function PartidosPage() {
    const [partidos, setPartidos] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const navigate = useNavigate()

    useEffect(() => {
        fetchPartidos()
        .then(data => setPartidos(data))
        .catch(err => setError(err.message))
        .finally(() => setLoading(false))
    }, [])

    return (
        <>
            <Navbar />
        <div className="page">
        <h1>Próximos partidos</h1>

        {loading && <p>Cargando partidos...</p>}
        {error && <p className="error">{error}</p>}

        {!loading && partidos.length === 0 && (
            <p>No hay partidos disponibles.</p>
        )}

        {partidos.map(p => (
            <div
            className="card"
            key={p.idPartido}
            onClick={() => navigate(`/partidos/${p.idPartido}`)}
            style={{ cursor: 'pointer' }}
            >
            <strong>
                {p.nombre_equipo_local} vs {p.nombre_equipo_visitante}
            </strong>
            <p>Estadio: {p.nombre_estadio}</p>
            <p>Fecha: {new Date(p.fecha_hora).toLocaleString('es-UY')}</p>
            </div>
        ))}
        </div>
        </>
    )
}