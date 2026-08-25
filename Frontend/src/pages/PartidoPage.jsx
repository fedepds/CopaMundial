import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { fetchPartido } from '../api/partidos'
import { comprarEntradas } from '../api/entradas'
import Navbar from '../components/Navbar'
import './PartidoPage.css'

const MAX_ENTRADAS = 5

export default function PartidoPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [partido, setPartido] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Purchase flow states
  const [quantities, setQuantities] = useState({}) // { [sectorId]: cantidad }
  const [step, setStep] = useState('select') // 'select' | 'confirmation'
  const [processing, setProcessing] = useState(false)
  const [purchaseError, setPurchaseError] = useState('')
  const [confirmationData, setConfirmationData] = useState(null)

  useEffect(() => {
    fetchPartido(id)
      .then(data => {
        // Normalizar los nombres de propiedades de los sectores
        if (data.sectores) {
          data.sectores = data.sectores.map(s => ({
            // Usar camelCase, pero aceptar snake_case del backend
            idSector: s.idSector || s.id_sector || s.id,
            nombre: s.nombre,
            precio: s.precio,
            entradasDisponibles: s.entradasDisponibles || s.entradas_disponibles || s.disponibles || 0
          }))
        }
        setPartido(data)
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [id])

  const totalSeleccionadas = Object.values(quantities).reduce((a, b) => a + b, 0)

  function changeQuantity(sector, delta) {
    setQuantities(prev => {
      const current = prev[sector.idSector] || 0
      let next = current + delta
      if (next < 0) next = 0
      if (next > sector.entradasDisponibles) next = sector.entradasDisponibles
      // No superar el máximo total de entradas por compra
      const otras = totalSeleccionadas - current
      if (otras + next > MAX_ENTRADAS) next = MAX_ENTRADAS - otras

      const updated = { ...prev }
      if (next === 0) delete updated[sector.idSector]
      else updated[sector.idSector] = next
      return updated
    })
  }

  async function handlePurchase() {
    // Repetir cada sector según su cantidad: { 1: 2, 2: 1 } -> [1, 1, 2]
    const sectoresIds = Object.entries(quantities)
      .flatMap(([sectorId, cantidad]) => Array(cantidad).fill(Number(sectorId)))

    if (sectoresIds.length === 0) {
      setPurchaseError('Selecciona al menos una entrada')
      return
    }

    setProcessing(true)
    setPurchaseError('')

    try {
      const data = await comprarEntradas(parseInt(id), sectoresIds)
      setConfirmationData(data)
      setStep('confirmation')
    } catch (err) {
      setPurchaseError(err.message)
    } finally {
      setProcessing(false)
    }
  }

  function handleNewPurchase() {
    setStep('select')
    setQuantities({})
    setPurchaseError('')
    setConfirmationData(null)
  }

  if (loading) return <p>Cargando...</p>
  if (error && step === 'select') return <p className="error">{error}</p>
  if (!partido) return null

  return (
    <>
      <Navbar />

      <div className="partido-page">
        <button className="back-btn" onClick={() => navigate('/cliente/partidos')}>← Volver</button>

        <div className="match-header">
          <div className="match-teams">
            <span>{partido.local}</span>
            <span className="vs">vs</span>
            <span>{partido.visitante}</span>
          </div>
          <div className="match-meta">
            <span>{partido.estadio}, {partido.ciudad}</span>
            <span>{new Date(partido.fecha_hora).toLocaleString('es-UY')}</span>
          </div>
        </div>

        {step === 'select' && (
          <div className="purchase-step">
            <h2>Sectores disponibles</h2>
            <p className="info-message">
              Podés comprar hasta {MAX_ENTRADAS} entradas por compra, combinando sectores.
            </p>
            <div className="sectors-grid">
              {partido.sectores.map((s) => {
                const cantidad = quantities[s.idSector] || 0
                const agotado = s.entradasDisponibles === 0
                const limiteAlcanzado = totalSeleccionadas >= MAX_ENTRADAS
                return (
                  <div
                    className={`sector-card ${cantidad > 0 ? 'selected' : ''} ${agotado ? 'unavailable' : ''}`}
                    key={s.idSector}
                  >
                    <strong>{s.nombre}</strong>
                    <p>Precio: ${s.precio}</p>
                    <p>Disponibles: {s.entradasDisponibles}</p>
                    {agotado ? (
                      <p className="unavailable-label">Agotado</p>
                    ) : (
                      <div className="quantity-selector">
                        <button
                          type="button"
                          onClick={() => changeQuantity(s, -1)}
                          disabled={cantidad === 0}
                        >−</button>
                        <span className="quantity-value">{cantidad}</span>
                        <button
                          type="button"
                          onClick={() => changeQuantity(s, 1)}
                          disabled={cantidad >= s.entradasDisponibles || limiteAlcanzado}
                        >+</button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {purchaseError && <p className="error">{purchaseError}</p>}

            <div className="action-buttons">
              <button
                onClick={handlePurchase}
                disabled={totalSeleccionadas === 0 || processing}
                className="primary"
              >
                {processing
                  ? 'Procesando...'
                  : `Comprar ${totalSeleccionadas} entrada${totalSeleccionadas !== 1 ? 's' : ''}`}
              </button>
            </div>
          </div>
        )}

        {step === 'confirmation' && confirmationData && (
          <div className="purchase-step">
            <div className="confirmation-success">
              <div className="confirmation-icon">✓</div>
              <h2>Compra realizada</h2>
              <p>{confirmationData.mensaje}</p>
            </div>

            <div className="summary-card">
              <div className="summary-row">
                <span>Compra:</span>
                <strong>#{confirmationData.idCompra}</strong>
              </div>
              <div className="summary-row">
                <span>Entradas ({confirmationData.entradas.length}):</span>
                <strong>{confirmationData.entradas.join(', ')}</strong>
              </div>
              <div className="summary-row">
                <span>Subtotal:</span>
                <span>${confirmationData.subtotal.toFixed(2)}</span>
              </div>
              <div className="summary-row">
                <span>Comisión ({(confirmationData.tasaComision * 100).toFixed(0)}%):</span>
                <span>${(confirmationData.montoTotal - confirmationData.subtotal).toFixed(2)}</span>
              </div>
              <div className="summary-row total">
                <span>Total pagado:</span>
                <strong>${confirmationData.montoTotal.toFixed(2)}</strong>
              </div>
            </div>

            <div className="action-buttons">
              <button onClick={() => navigate('/cliente')} className="primary">
                Ir al panel del cliente
              </button>
              <button onClick={handleNewPurchase} className="secondary">
                Comprar más entradas
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
