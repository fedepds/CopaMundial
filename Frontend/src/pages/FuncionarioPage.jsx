import { useState, useEffect, useRef } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { getUser } from '../api/auth'
import { validarEntrada } from '../api/funcionario'
import './FuncionarioPage.css'

function QrScanner({ onScan, onError }) {
  const onScanRef = useRef(onScan)
  const onErrorRef = useRef(onError)

  // Sin deps: se refrescan después de cada commit, nunca durante el render.
  useEffect(() => {
    onScanRef.current = onScan
    onErrorRef.current = onError
  })

  useEffect(() => {
    const scanner = new Html5Qrcode('qr-reader')
    let started = false
    let scanDone = false
    let cleanupCalled = false

    const safeStop = () => scanner.stop().catch(() => {}).finally(() => { try { scanner.clear() } catch { /* ya estaba limpio */ } })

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
        if (!cleanupCalled) onErrorRef.current(err?.message || 'No se pudo acceder a la cámara. Revisá los permisos del navegador.')
      })

    return () => {
      cleanupCalled = true
      if (started && !scanDone) safeStop()
    }
  }, [])

  return <div id="qr-reader" className="qr-reader" />
}

export default function FuncionarioPage() {
  const user = getUser()

  const [codigo, setCodigo] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [scanning, setScanning] = useState(false)
  const [validando, setValidando] = useState(false)

  async function validar(valor) {
    setMensaje('')
    setError('')

    if (!valor) {
      setError('Ingresá o escaneá un código para validar.')
      return
    }

    setValidando(true)
    try {
      const data = await validarEntrada(valor)
      setMensaje(data.mensaje)
    } catch (err) {
      setError(err.message)
    } finally {
      setValidando(false)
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
      <h1>Panel de funcionario</h1>
      <p>Bienvenido, {user?.nombre}</p>

      <h2>Validar entrada</h2>

      <div className="validar-panel">
        <button onClick={() => { setError(''); setMensaje(''); setScanning(s => !s) }}>
          {scanning ? 'Detener cámara' : 'Escanear con cámara'}
        </button>

        {scanning && <QrScanner onScan={handleScan} onError={handleScanError} />}

        <label htmlFor="codigo">Código de la entrada</label>
        <input
          id="codigo"
          name="codigo"
          type="text"
          autoComplete="off"
          spellCheck={false}
          translate="no"
          placeholder="Pegá el código acá"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
        />

        <button onClick={() => validar(codigo)} disabled={validando}>
          {validando ? 'Validando…' : 'Validar entrada'}
        </button>

        {/* assertive: es el feedback del escaneo, tiene que interrumpir. */}
        <div aria-live="assertive">
          {mensaje && <p className="success resultado">✓ {mensaje}</p>}
          {error && <p className="error resultado">✕ {error}</p>}
        </div>
      </div>
    </>
  )
}
