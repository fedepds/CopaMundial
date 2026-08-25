import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Html5Qrcode } from 'html5-qrcode'
import { clearSession, getUser } from '../api/auth'
import { validarEntrada } from '../api/funcionario'
import Navbar from '../components/Navbar'

function QrScanner({ onScan, onError }) {
  const onScanRef = useRef(onScan)
  const onErrorRef = useRef(onError)
  onScanRef.current = onScan
  onErrorRef.current = onError

  useEffect(() => {
    const scanner = new Html5Qrcode('qr-reader')
    let started = false
    let scanDone = false
    let cleanupCalled = false

    const safeStop = () => scanner.stop().catch(() => {}).finally(() => { try { scanner.clear() } catch {} })

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: 250 },
        (decodedText) => {
          if (!started || scanDone || cleanupCalled) return
          scanDone = true
          safeStop().finally(() => onScanRef.current(decodedText))
        },
        () => {}
      )
      .then(() => {
        started = true
        if (cleanupCalled) safeStop()
      })
      .catch((err) => {
        if (!cleanupCalled) onErrorRef.current(err?.message || 'No se pudo acceder a la cámara')
      })

    return () => {
      cleanupCalled = true
      if (started && !scanDone) safeStop()
    }
  }, [])

  return <div id="qr-reader" style={{ width: '100%', maxWidth: 320 }} />
}

export default function FuncionarioPage() {
  const navigate = useNavigate()
  const user = getUser()

  const [codigo, setCodigo] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [scanning, setScanning] = useState(false)

  async function validar(valor) {
    setMensaje('')
    setError('')

    if (!valor) {
      setError('Ingresá o escaneá un código')
      return
    }

    try {
      const data = await validarEntrada(valor)
      setMensaje(data.mensaje)
    } catch (err) {
      setError(err.message)
    }
  }

  function handleScan(decodedText) {
    setScanning(false)
    setCodigo(decodedText)
    validar(decodedText)
  }

  function handleScanError(msg) {
    setScanning(false)
    setError(msg)
  }

  return (
    <>
      <Navbar />
    <div>
      <h1>Panel de funcionario</h1>

      <p>Bienvenido, {user?.nombre}</p>

      <h2>Validar entrada</h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '480px', margin: '0 auto' }}>
        <button onClick={() => { setError(''); setMensaje(''); setScanning(s => !s) }}>
          {scanning ? 'Detener cámara' : 'Escanear con cámara'}
        </button>

        {scanning && (
          <div>
            <QrScanner onScan={handleScan} onError={handleScanError} />
          </div>
        )}

        <input
          type="text"
          placeholder="Token"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
        />

        <button onClick={() => validar(codigo)}>
          Validar entrada
        </button>

        {mensaje && (
          <div style={{ background: '#d4edda', color: '#155724', border: '1px solid #b8dfc8', borderRadius: '12px', padding: '20px 24px', fontSize: '20px', fontWeight: '700', textAlign: 'center' }}>
            ✓ {mensaje}
          </div>
        )}

        {error && (
          <div style={{ background: '#fde8e8', color: '#991b1b', border: '1px solid #f5c6c6', borderRadius: '12px', padding: '20px 24px', fontSize: '20px', fontWeight: '700', textAlign: 'center' }}>
            ✕ {error}
          </div>
        )}
      </div>
    </div>
    </>
  )
}
