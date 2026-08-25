import { useEffect, useState, useRef, useCallback } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  fetchEntradas,
  fetchQrEntrada,
  transferirEntrada,
} from '../api/entradas'
import Navbar from '../components/Navbar'
import { emailSchema } from '../validation'
import './MisEntradas.css'

function EntradaQR({ idEntrada }) {
  const [qr, setQr] = useState('')
  const [restante, setRestante] = useState(null)
  const [error, setError] = useState('')
  const [copiado, setCopiado] = useState(false)
  const expiraRef = useRef(0)

  const regenerar = useCallback(async () => {
    try {
      const d = await fetchQrEntrada(idEntrada)
      setQr(d.qr)
      setError('')
      expiraRef.current = Date.now() + d.expiraEn * 1000
      setRestante(d.expiraEn)
    } catch (e) {
      setError(e.message)
    }
  }, [idEntrada])

  useEffect(() => {
    let tick = null

    function start() {
      regenerar()
      tick = setInterval(() => {
        const seg = Math.max(
          0,
          Math.round((expiraRef.current - Date.now()) / 1000)
        )

        setRestante(seg)

        if (seg <= 0) {
          regenerar()
        }
      }, 1000)
    }

    function stop() {
      if (tick) {
        clearInterval(tick)
        tick = null
      }
    }

    function onVisibility() {
      if (document.visibilityState === 'visible') {
        start()
      } else {
        stop()
      }
    }

    if (document.visibilityState === 'visible') {
      start()
    }

    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [regenerar])

  async function copiar() {
    try {
      await navigator.clipboard.writeText(qr)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1500)
    } catch {
      setError('No se pudo copiar el código')
    }
  }

  if (error) return <p className="error">{error}</p>
  if (!qr) return <p className="qr-timer">Generando QR...</p>

  return (
    <div className="qr-box">
      <div
        className="qr-canvas"
        onClick={copiar}
        title="Click para copiar el código"
      >
        <QRCodeSVG value={qr} size={180} />
      </div>

      <p className="qr-timer">Se renueva en <span>{restante ?? '—'}s</span></p>

      <p className="qr-code-text">
        {qr}
      </p>

      <button className="transfer-btn" onClick={copiar}>
        {copiado ? '✓ Copiado' : 'Copiar código'}
      </button>
    </div>
  )
}

export default function MisEntradas() {
  const [entradas, setEntradas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [qrEntradaId, setQrEntradaId] = useState(null)

  const [transferEntradaId, setTransferEntradaId] = useState(null)
  const [mailReceptor, setMailReceptor] = useState('')
  const [transferError, setTransferError] = useState('')
  const [transferMsg, setTransferMsg] = useState('')

  useEffect(() => {
    fetchEntradas()
      .then(data => setEntradas(data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  function openTransfer(idEntrada) {
    setTransferEntradaId(idEntrada)
    setMailReceptor('')
    setTransferError('')
    setTransferMsg('')
  }

  async function handleTransfer() {
    setTransferError('')
    setTransferMsg('')

    const parsed = emailSchema.safeParse(mailReceptor)
    if (!parsed.success) {
      setTransferError(parsed.error.issues[0].message)
      return
    }

    try {
      const data = await transferirEntrada(
        transferEntradaId,
        parsed.data
      )

      setTransferMsg(data.mensaje || 'Solicitud de transferencia enviada')
      setTransferEntradaId(null)
      setMailReceptor('')
    } catch (err) {
      setTransferError(err.message)
    }
  }

  return (
    <>
      <Navbar />

      <div className="page">
        <h1>Mis entradas</h1>

        {loading && <p>Cargando entradas...</p>}
        {error && <p className="error">{error}</p>}

        {transferMsg && <p className="success">{transferMsg}</p>}

        {!loading && entradas.length === 0 && (
          <p>No tenés entradas asignadas.</p>
        )}

        {entradas.map(entrada => {
          const consumida = !!entrada.consumido
          const transferenciaPendiente = !!entrada.transferencia_pendiente

          return (
            <div className={`entrada-card ${consumida ? 'consumida' : ''} ${transferenciaPendiente ? 'transferencia-pendiente' : ''}`} key={entrada.idEntrada}>
              <div className="entrada-header">
                <div className="entrada-match">
                  {entrada.equipo_local} vs {entrada.equipo_visitante}
                </div>
                <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                  {transferenciaPendiente
                    ? <span className="entrada-badge pendiente">Transferencia pendiente</span>
                    : <span className={`entrada-badge ${consumida ? 'consumida' : 'disponible'}`}>
                        {consumida ? 'Consumida' : 'Disponible'}
                      </span>
                  }
                </div>
              </div>

              <div className="entrada-details">
                <div className="entrada-detail-item">
                  <label>Estadio</label>
                  <span>{entrada.estadio}</span>
                </div>
                <div className="entrada-detail-item">
                  <label>Sector</label>
                  <span>{entrada.sector}</span>
                </div>
                <div className="entrada-detail-item">
                  <label>Fecha</label>
                  <span style={{ whiteSpace: 'nowrap' }}>{new Date(entrada.fecha_hora).toLocaleString('es-UY')}</span>
                </div>
              </div>

              {!consumida && (
                <div className="entrada-actions">
                  <button
                    className="btn-qr"
                    disabled={transferenciaPendiente}
                    onClick={() =>
                      setQrEntradaId(
                        qrEntradaId === entrada.idEntrada
                          ? null
                          : entrada.idEntrada
                      )
                    }
                  >
                    {qrEntradaId === entrada.idEntrada
                      ? 'Ocultar QR'
                      : 'Mostrar QR'}
                  </button>

                  {transferEntradaId !== entrada.idEntrada && (
                    <button
                      className="transfer-btn"
                      disabled={transferenciaPendiente}
                      onClick={() => openTransfer(entrada.idEntrada)}
                    >
                      Transferir
                    </button>
                  )}
                </div>
              )}

              {qrEntradaId === entrada.idEntrada && (
                <EntradaQR idEntrada={entrada.idEntrada} />
              )}

              {transferEntradaId === entrada.idEntrada && (
                <div className="transfer-form">
                  <input
                    type="email"
                    placeholder="Email del receptor"
                    value={mailReceptor}
                    onChange={(e) => setMailReceptor(e.target.value)}
                  />

                  {transferError && (
                    <p className="error">{transferError}</p>
                  )}

                  <div className="entrada-actions">
                    <button
                      onClick={handleTransfer}
                      disabled={!mailReceptor.trim()}
                    >
                      Enviar solicitud
                    </button>

                    <button
                      className="cancel-btn"
                      onClick={() => setTransferEntradaId(null)}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}