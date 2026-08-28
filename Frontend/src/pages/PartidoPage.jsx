import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { fetchPartido } from '../api/partidos'
import { comprarEntradas } from '../api/entradas'
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorBanner from '../components/ErrorBanner'
import { formatearFecha, plata, desglosar, COMISION_RATE } from '../format'
import './PartidoPage.css'
import Cargando from '../components/Cargando'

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
  const [confirmandoCompra, setConfirmandoCompra] = useState(false)

  const traer = useCallback(() => (
    fetchPartido(id)
      .then(data => {
        // Siempre array: si el backend no manda `sectores`, el .map() de abajo
        // reventaba el render y dejaba la pantalla en blanco.
        data.sectores = (data.sectores || []).map(s => ({
          // Usar camelCase, pero aceptar snake_case del backend
          idSector: s.idSector || s.id_sector || s.id,
          nombre: s.nombre,
          precio: s.precio,
          entradasDisponibles: s.entradasDisponibles || s.entradas_disponibles || s.disponibles || 0
        }))
        setPartido(data)
        setError('')
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  ), [id])

  useEffect(() => { traer() }, [traer])

  // El estado "cargando" se toca sólo acá: dentro del effect, un setState
  // sincrónico dispara renders en cascada (react-hooks/set-state-in-effect).
  function reintentar() {
    setLoading(true)
    setError('')
    traer()
  }

  const totalSeleccionadas = Object.values(quantities).reduce((a, b) => a + b, 0)

  const totalAPagar = partido?.sectores?.reduce(
    (acc, s) => acc + (quantities[s.idSector] || 0) * Number(s.precio || 0),
    0
  ) ?? 0

  // Lo que se va a cobrar de verdad, calculado antes de abrir el diálogo.
  const desglose = desglosar(totalAPagar)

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
      setPurchaseError('Seleccioná al menos una entrada antes de comprar.')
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

  if (loading) return <Cargando />
  if (error && step === 'select') return <ErrorBanner mensaje={error} onReintentar={reintentar} />
  if (!partido) return null

  return (
    <div className="partido-page">
      <button className="btn-secundario btn-chico" onClick={() => navigate(-1)}>← Volver</button>

      <div className="match-header">
        <h1 className="match-teams">
          <span>{partido.local}</span>
          <span className="vs">vs</span>
          <span>{partido.visitante}</span>
        </h1>
        <div className="match-meta">
          <span>{partido.estadio}, {partido.ciudad}</span>
          <span>{formatearFecha(partido.fecha_hora)}</span>
        </div>
      </div>

      {step === 'select' && (
        <div className="purchase-step">
          <h2>Sectores disponibles</h2>
          <p className="info-message">
            Podés comprar hasta {MAX_ENTRADAS} entradas por compra, combinando sectores.
          </p>
          {partido.sectores.length === 0 && (
            <p>Todavía no hay sectores a la venta para este partido.</p>
          )}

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
                  <p>Precio: {plata(s.precio)}</p>
                  <p>Disponibles: {s.entradasDisponibles}</p>
                  {agotado ? (
                    <p className="unavailable-label">Agotado</p>
                  ) : (
                    <div className="quantity-selector">
                      <button
                        type="button"
                        className="btn-icono"
                        aria-label={`Quitar una entrada de ${s.nombre}`}
                        onClick={() => changeQuantity(s, -1)}
                        disabled={cantidad === 0}
                      >−</button>
                      <span className="quantity-value">{cantidad}</span>
                      <button
                        type="button"
                        className="btn-icono"
                        aria-label={`Agregar una entrada de ${s.nombre}`}
                        onClick={() => changeQuantity(s, 1)}
                        disabled={cantidad >= s.entradasDisponibles || limiteAlcanzado}
                      >+</button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {purchaseError && <p className="error" role="alert">{purchaseError}</p>}

          {/* En mobile esto se pega abajo: con 10 sectores en una columna, el
              total y el botón se iban de pantalla justo mientras se elige. */}
          <div className="compra-barra">
            {/* El total se anuncia solo cuando cambia, en vez de cada tecla. */}
            <p className="seleccion-total" aria-live="polite">
              {totalSeleccionadas === 0
                ? 'No seleccionaste entradas todavía.'
                : `${totalSeleccionadas} ${totalSeleccionadas === 1 ? 'entrada' : 'entradas'} · ${plata(desglose.total)} con la comisión del ${(COMISION_RATE * 100).toFixed(0)}%`}
            </p>

            <div className="action-buttons">
              <button
                onClick={() => setConfirmandoCompra(true)}
                disabled={totalSeleccionadas === 0 || processing}
                className="btn-grande"
              >
                {processing
                  ? 'Procesando…'
                  : `Comprar ${totalSeleccionadas} entrada${totalSeleccionadas !== 1 ? 's' : ''}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'confirmation' && confirmationData && (
        <div className="purchase-step">
          {/* Sin el círculo verde con el ✓: es el glifo de éxito de cualquier
              formulario y acá lo que importa son las entradas que salieron.
              El partido ya lo dice la franja de arriba, no hace falta repetirlo. */}
          <div className="confirmation-success">
            <h2>Compra realizada</h2>
            <p>Ya están en Mis entradas, listas para mostrar en la puerta.</p>
          </div>

          {/* Las entradas emitidas como objetos, no como "41, 42" en una fila
              de resumen: el mismo vocabulario oscuro de la franja del partido. */}
          <ul className="entradas-emitidas">
            {confirmationData.entradas.map(idEntrada => (
              <li className="entrada-stub" key={idEntrada}>
                <span className="entrada-stub-label">Entrada</span>
                <strong>#{idEntrada}</strong>
              </li>
            ))}
          </ul>

          <div className="summary-card">
            <div className="summary-row">
              <span>Compra</span>
              <strong>#{confirmationData.idCompra}</strong>
            </div>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{plata(confirmationData.subtotal)}</span>
            </div>
            <div className="summary-row">
              {/* Sin el ?? el recibo decía "Comisión (NaN%)" si el backend no mandaba la tasa. */}
              <span>Comisión ({((confirmationData.tasaComision ?? COMISION_RATE) * 100).toFixed(0)}%)</span>
              <span>{plata(confirmationData.montoTotal - confirmationData.subtotal)}</span>
            </div>
            <div className="summary-row total">
              <span>Total pagado</span>
              <strong>{plata(confirmationData.montoTotal)}</strong>
            </div>
          </div>

          <div className="action-buttons">
            <button onClick={() => navigate('/cliente/entradas')} className="btn-grande">
              Ver mis entradas
            </button>
            <button onClick={handleNewPurchase} className="btn-secundario btn-grande">
              Comprar más entradas
            </button>
          </div>
        </div>
      )}

      {/* La compra cobra de verdad: no se dispara con un solo clic, y el monto
          exacto se nombra acá y no en el recibo, cuando ya no se puede volver. */}
      {confirmandoCompra && (
        <ConfirmDialog
          titulo="Confirmar compra"
          mensaje={
            <>
              <p>
                {totalSeleccionadas} {totalSeleccionadas === 1 ? 'entrada' : 'entradas'} para{' '}
                {partido.local} vs {partido.visitante}.
              </p>

              <div className="summary-card">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>{plata(desglose.subtotal)}</span>
                </div>
                <div className="summary-row">
                  <span>Comisión ({(COMISION_RATE * 100).toFixed(0)}%)</span>
                  <span>{plata(desglose.comision)}</span>
                </div>
                <div className="summary-row total">
                  <span>Total a pagar</span>
                  <strong>{plata(desglose.total)}</strong>
                </div>
              </div>

              <p className="dialog-nota">Se cobra al confirmar.</p>
            </>
          }
          confirmar={`Pagar ${plata(desglose.total)}`}
          onResolve={(ok) => {
            setConfirmandoCompra(false)
            if (ok) handlePurchase()
          }}
        />
      )}
    </div>
  )
}
