import { getUser } from '../api/auth'
import { useEffect, useState } from 'react'
import {
    fetchTransferencias,
    fetchTransferenciasPendientes,
    aceptarTransferencia,
    rechazarTransferencia,
    cancelarTransferencia,
} from '../api/entradas'
import Navbar from '../components/Navbar'

function getEstadoClass(estado) {
    if (estado === 'Pendiente') return 'estado-pendiente'
    if (estado === 'Aceptada') return 'estado-confirmada'
    if (estado === 'Rechazada') return 'estado-rechazada'
    if (estado === 'Cancelada') return 'estado-cancelada'
    return ''
}

export default function MisTransferencias() {
    const user = getUser()
    const [transferencias, setTransferencias] = useState([])
    const [pendientes, setPendientes] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    async function cargarDatos() {
        const [transferenciasData, pendientesData] = await Promise.all([
        fetchTransferencias(),
        fetchTransferenciasPendientes(),
        ])

        setTransferencias(transferenciasData)
        setPendientes(pendientesData)
    }

    useEffect(() => {
    async function cargarInicial() {
        try {
        await cargarDatos()
        } catch (err) {
        setError(err.message)
        } finally {
        setLoading(false)
        }
    }

    cargarInicial()
    }, [])

    async function handleAceptar(id) {
        setError('')
        try {
        await aceptarTransferencia(id)
        await cargarDatos()
        } catch (err) {
        setError(err.message)
        }
    }

    async function handleRechazar(id) {
        setError('')
        try {
        await rechazarTransferencia(id)
        await cargarDatos()
        } catch (err) {
        setError(err.message)
        }
    }

    async function handleCancelar(id) {
        setError('')
        try {
            await cancelarTransferencia(id)
            await cargarDatos()
        } catch (err) {
            setError(err.message)
        }
    }

    return (
        <>
            <Navbar />
            <div className="page">
            <h1>Mis transferencias</h1>

            {loading && <p>Cargando...</p>}
            {error && <p className="error">{error}</p>}

            <h2>Transferencias recibidas pendientes</h2>

            {!loading && pendientes.length === 0 && (
                <p>No tenés transferencias pendientes.</p>
            )}

            {pendientes.map(t => (
                <div className="card estado-pendiente" key={t.id}>
                <strong>{t.equipo_local} vs {t.equipo_visitante}</strong>
                <p>Estadio: {t.estadio}</p>
                <p>Sector: {t.sector}</p>
                <p>Partido: {new Date(t.fecha_hora).toLocaleString('es-UY')}</p>
                <p>De: {t.mailClienteRealiza}</p>
                <p>Solicitada: {new Date(t.fecha).toLocaleString('es-UY')}</p>

                <div className="card-actions">
                    <button className="accept-btn" onClick={() => handleAceptar(t.id)}>
                    Aceptar
                    </button>

                    <button className="reject-btn" onClick={() => handleRechazar(t.id)}>
                    Rechazar
                    </button>
                </div>
                </div>
            ))}

            <h2>Historial de transferencias</h2>

            {!loading && transferencias.length === 0 && (
                <p>No tenés transferencias registradas.</p>
            )}

            {transferencias.map(t => (
                <div className={`card ${getEstadoClass(t.estado)}`} key={t.id}>
                    <strong>Entrada #{t.idEntrada}</strong>

                    <p>De: {t.mailClienteRealiza}</p>
                    <p>Para: {t.mailClienteRecibe}</p>

                    <p>
                        Estado:{' '}
                        <span className={getEstadoClass(t.estado)}>
                            {t.estado}
                        </span>
                    </p>

                    {t.fecha && (
                        <p>Fecha: {new Date(t.fecha).toLocaleString('es-UY')}</p>
                    )}

                    {t.estado === 'Pendiente' && 
                    t.mailClienteRealiza == user?.mail && (
                    <button
                        className="cancel-btn"
                        onClick={() => handleCancelar(t.id)}
                    >
                        Cancelar transferencia
                    </button>
                    )}                
                </div>
            ))}
            </div>
        </>
    )
}