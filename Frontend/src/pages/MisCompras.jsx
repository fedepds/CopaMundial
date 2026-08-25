import { useEffect, useState } from 'react'
import { fetchCompras } from '../api/entradas'
import Navbar from '../components/Navbar'

function getEstadoClass(estado) {
    if (estado === 'Pendiente') return 'estado-pendiente'
    if (estado === 'Confirmada') return 'estado-confirmada'
    if (estado === 'Cancelada') return 'estado-cancelada'
    return ''
}

export default function MisCompras() {
    const [compras, setCompras] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        fetchCompras()
        .then(data => setCompras(data))
        .catch(err => setError(err.message))
        .finally(() => setLoading(false))
    }, [])

    return (
        <>
            <Navbar />
        <div className="page">
        <h1>Mis compras</h1>

        {loading && <p>Cargando...</p>}

        {error && (
            <p className="error">{error}</p>
        )}

        {!loading && compras.length === 0 && (
            <p>No tenés compras registradas.</p>
        )}

        {compras.map(compra => (
            <div
            className={`card ${getEstadoClass(compra.estado)}`}
            key={compra.idCompra}
            >
            <strong>Compra #{compra.idCompra}</strong>

            <p>Fecha: {compra.fecha}</p>

            <p>
                Estado:{' '}
                <span className={getEstadoClass(compra.estado)}>
                {compra.estado}
                </span>
            </p>

            <p>Cantidad de entradas: {compra.cantidadEntradas}</p>

            <p>Total: ${compra.montoTotal}</p>
            </div>
        ))}
        </div>
        </>
    )
}