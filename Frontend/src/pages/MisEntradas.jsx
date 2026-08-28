import { useEffect, useState, useRef, useCallback } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  fetchEntradas,
  fetchQrEntrada,
  transferirEntrada,
} from '../api/entradas'
import { getUser } from '../api/auth'
import Bandera from '../components/Bandera'
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorBanner from '../components/ErrorBanner'
import { emailSchema } from '../validation'
import { formatearFecha } from '../format'
import Cargando from '../components/Cargando'
import './MisEntradas.css'

// El último QR bueno sobrevive al refresh: en la fila de la puerta, con una raya
// de señal, la entrada tiene que seguir en pantalla aunque el pedido falle.
const QR_CACHE = 'qr:'

// Blanco a pantalla completa: no existe API web para subir el brillo, así que
// lo más cerca que se puede estar es llenar la pantalla de blanco y agrandar el
// código. Bajo sol directo, un QR de 180 px en una caja gris no escanea.
// <dialog> nativo otra vez: Escape, foco atrapado y devolución del foco gratis.
function QrAmpliado({ qr, onCerrar }) {
  const ref = useRef(null)

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal()
  }, [])

  return (
    <dialog ref={ref} className="qr-full" onClose={onCerrar}>
      <div className="qr-full-canvas">
        <QRCodeSVG value={qr} size={512} />
      </div>

      <p className="qr-full-nota">
        El código se sigue renovando solo. Subí el brillo del teléfono al máximo.
      </p>

      <form method="dialog">
        <button className="btn-grande">Cerrar</button>
      </form>
    </dialog>
  )
}

function EntradaQR({ idEntrada }) {
  const [qr, setQr] = useState(() => localStorage.getItem(QR_CACHE + idEntrada) || '')
  const [restante, setRestante] = useState(null)
  const [error, setError] = useState('')
  const [copiado, setCopiado] = useState(false)
  const [ampliado, setAmpliado] = useState(false)
  const expiraRef = useRef(0)
  const intentosRef = useRef(0)
  const enVueloRef = useRef(false)

  const regenerar = useCallback(async () => {
    // El tick corre cada segundo: sin este guard, un pedido lento se dispara
    // una vez por segundo mientras el anterior sigue esperando.
    if (enVueloRef.current) return
    enVueloRef.current = true
    try {
      const d = await fetchQrEntrada(idEntrada)
      setQr(d.qr)
      localStorage.setItem(QR_CACHE + idEntrada, d.qr)
      setError('')
      intentosRef.current = 0
      expiraRef.current = Date.now() + d.expiraEn * 1000
      setRestante(d.expiraEn)
    } catch (e) {
      // El QR que ya está en pantalla no se toca: mostrar un cuadro rojo en vez
      // de la entrada es lo peor que puede hacer la app justo en la puerta.
      setError(e.message)
      // Backoff 2s → 4s → 8s reusando el mismo tick. Antes reintentaba cada
      // segundo contra una red caída y no rendeaba nada nunca.
      expiraRef.current = Date.now() + Math.min(2 ** intentosRef.current * 2000, 8000)
      intentosRef.current += 1
    } finally {
      enVueloRef.current = false
    }
  }, [idEntrada])

  useEffect(() => {
    let tick = null

    function stop() {
      if (tick) {
        clearInterval(tick)
        tick = null
      }
    }

    function start() {
      // Safari manda 'visible' dos veces en algunas navegaciones y quedaban
      // dos intervals vivos pegándole al backend por la misma entrada.
      stop()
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

  function reintentar() {
    intentosRef.current = 0
    expiraRef.current = 0
    regenerar()
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(qr)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1500)
    } catch {
      setError('No se pudo copiar el código. Copialo a mano del texto de abajo.')
    }
  }

  // Sin código guardado no hay nada que mostrar, pero sí una salida.
  if (!qr) {
    return error
      ? <ErrorBanner mensaje={error} onReintentar={reintentar} />
      : <p className="qr-timer">Generando QR…</p>
  }

  return (
    <div className="qr-box">
      {error && (
        <ErrorBanner
          mensaje={`${error} Te mostramos el último código que pudimos generar: puede que en la puerta ya no sirva.`}
          onReintentar={reintentar}
        />
      )}

      {/* Sin onClick acá: el botón "Copiar código" hace lo mismo y sí es accesible. */}
      <div className="qr-canvas">
        <QRCodeSVG value={qr} size={180} />
      </div>

      {/* El contador cambia cada segundo: anunciarlo sería ruido, va en off. */}
      {error ? (
        <p className="qr-timer">Código sin actualizar</p>
      ) : (
        <p className="qr-timer" aria-live="off">
          Se renueva en <span>{restante ?? '—'}s</span>
        </p>
      )}

      <p className="qr-code-text" translate="no">{qr}</p>

      <div className="qr-acciones">
        <button className="btn-chico" onClick={() => setAmpliado(true)}>
          Agrandar para la puerta
        </button>

        <button className="btn-chico btn-secundario" onClick={copiar}>
          {copiado ? '✓ Copiado' : 'Copiar código'}
        </button>
      </div>

      {ampliado && <QrAmpliado qr={qr} onCerrar={() => setAmpliado(false)} />}

      {/* Nadie explicaba la rotación: desde la fila, un contador corriendo sobre
          tu entrada se lee como que se está por vencer. */}
      <p className="qr-nota">
        El código cambia solo cada pocos segundos para que una captura de pantalla
        no sirva como entrada. Mostrá esta pantalla en la puerta.
      </p>
    </div>
  )
}

export default function MisEntradas() {
  const user = getUser()
  const [entradas, setEntradas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [qrEntradaId, setQrEntradaId] = useState(null)
  const [imprimir, setImprimir] = useState(null)

  const [transferEntradaId, setTransferEntradaId] = useState(null)
  const [mailReceptor, setMailReceptor] = useState('')
  const [transferError, setTransferError] = useState('')
  const [transferMsg, setTransferMsg] = useState(null) // { idEntrada, texto }
  const [enviando, setEnviando] = useState(false)
  const [confirmarEnvio, setConfirmarEnvio] = useState(null) // { idEntrada, mail }

  const traer = useCallback(() => (
    fetchEntradas()
      .then(data => { setEntradas(data); setError('') })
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

  // Imprimir una sola entrada: la clase .para-imprimir marca cuál, y el bloque
  // @media print de MisEntradas.css oculta todo lo demás. El efecto corre después del
  // render, así que la clase ya está en el DOM cuando se abre el diálogo del navegador.
  // El reset va por 'afterprint' y no pegado a print(): en Safari el control vuelve
  // antes de que se cierre la vista previa y la tarjeta se desmarcaba a mitad de camino.
  useEffect(() => {
    if (imprimir == null) return
    const limpiar = () => setImprimir(null)
    window.addEventListener('afterprint', limpiar)
    window.print()
    return () => window.removeEventListener('afterprint', limpiar)
  }, [imprimir])

  function openTransfer(idEntrada) {
    setTransferEntradaId(idEntrada)
    setMailReceptor('')
    setTransferError('')
    setTransferMsg(null)
  }

  // Mandar una entrada a un mail tipeado a mano no se deshace: es la única
  // acción de la página que faltaba confirmar, y era la de mayor riesgo.
  function handleTransfer(e) {
    e.preventDefault()
    setTransferError('')

    const parsed = emailSchema.safeParse(mailReceptor)
    if (!parsed.success) {
      setTransferError(parsed.error.issues[0].message)
      return
    }

    setConfirmarEnvio({ idEntrada: transferEntradaId, mail: parsed.data })
  }

  async function enviarTransfer({ idEntrada, mail }) {
    setEnviando(true)
    try {
      const data = await transferirEntrada(idEntrada, mail)
      // Antes la lista no se tocaba: la tarjeta seguía diciendo "Disponible" con
      // el botón activo, el usuario creía que había fallado y mandaba la misma
      // entrada dos veces.
      setEntradas(prev => prev.map(en => (
        en.idEntrada === idEntrada ? { ...en, transferencia_pendiente: true } : en
      )))
      setTransferMsg({
        idEntrada,
        texto: data?.mensaje || `Solicitud enviada a ${mail}. La entrada queda reservada hasta que la acepte.`,
      })
      setTransferEntradaId(null)
      setMailReceptor('')
    } catch (err) {
      setTransferError(err.message)
      setTransferEntradaId(idEntrada)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <h1>Mis entradas</h1>

      {loading && <Cargando texto="Cargando entradas…" />}
      <ErrorBanner mensaje={error} onReintentar={reintentar} reintentando={loading} />

      {!loading && !error && entradas.length === 0 && (
        <p>No tenés entradas asignadas.</p>
      )}

      {entradas.map(entrada => {
        const consumida = !!entrada.consumido
        const transferenciaPendiente = !!entrada.transferencia_pendiente
        const emailId = `receptor-${entrada.idEntrada}`

        return (
          <div
            className={`entrada-card ${consumida ? 'consumida' : ''} ${transferenciaPendiente ? 'transferencia-pendiente' : ''} ${imprimir === entrada.idEntrada ? 'para-imprimir' : ''}`}
            key={entrada.idEntrada}
          >
            {/* La franja del partido: el mismo tratamiento que .match-header ya
                usa en PartidoPage. La entrada es el objeto que más lo merecía y
                era justo el que lo esquivaba, rendeado como una grilla de
                etiqueta/valor gris. */}
            <div className="entrada-banda">
              <div className="entrada-badges">
                {transferenciaPendiente
                  ? <span className="entrada-badge pendiente">Transferencia pendiente</span>
                  : <span className={`entrada-badge ${consumida ? 'consumida' : 'disponible'}`}>
                      {consumida ? 'Consumida' : 'Disponible'}
                    </span>
                }
              </div>

              <p className="entrada-teams">
                <span className="entrada-equipo">
                  <Bandera pais={entrada.equipo_local} />
                  {entrada.equipo_local}
                </span>
                <span className="entrada-vs">vs</span>
                <span className="entrada-equipo">
                  <Bandera pais={entrada.equipo_visitante} />
                  {entrada.equipo_visitante}
                </span>
              </p>

              <p className="entrada-meta">
                <span>{entrada.estadio}</span>
                <span>Sector {entrada.sector}</span>
                <span className="entrada-fecha">{formatearFecha(entrada.fecha_hora)}</span>
              </p>
            </div>

            <div className="entrada-cuerpo">

            {/* El aviso va en la tarjeta afectada: arriba de todo quedaba fuera
                de pantalla en mobile, justo donde el usuario estaba mirando. */}
            {transferMsg?.idEntrada === entrada.idEntrada && (
              <p className="success" aria-live="polite">{transferMsg.texto}</p>
            )}

            {!consumida && (
              <div className="entrada-actions">
                <button
                  className="btn-chico"
                  disabled={transferenciaPendiente}
                  aria-expanded={qrEntradaId === entrada.idEntrada}
                  onClick={() =>
                    setQrEntradaId(
                      qrEntradaId === entrada.idEntrada ? null : entrada.idEntrada
                    )
                  }
                >
                  {qrEntradaId === entrada.idEntrada ? 'Ocultar QR' : 'Mostrar QR'}
                </button>

                {transferEntradaId !== entrada.idEntrada && (
                  <button
                    className="btn-chico btn-secundario"
                    disabled={transferenciaPendiente}
                    onClick={() => openTransfer(entrada.idEntrada)}
                  >
                    Transferir
                  </button>
                )}

                <button
                  className="btn-chico btn-secundario"
                  onClick={() => setImprimir(entrada.idEntrada)}
                >
                  Imprimir comprobante
                </button>
              </div>
            )}

            {qrEntradaId === entrada.idEntrada && (
              <EntradaQR idEntrada={entrada.idEntrada} />
            )}

            {/* Sólo sale en papel. El QR no se puede imprimir: rota cada 30 s y la
                validación acepta la ventana actual y la anterior, así que un código
                impreso nace vencido. Por eso esto es un comprobante, no una entrada. */}
            <div className="comprobante">
              <p><strong>Entrada N.º {entrada.idEntrada}</strong></p>
              <p>Titular: {user?.nombre} ({user?.mail})</p>
              <p>
                Este comprobante no sirve para ingresar. El código QR se muestra
                desde la app en la puerta del estadio.
              </p>
            </div>

            {/* <form> de verdad: antes Enter no enviaba nada. */}
            {transferEntradaId === entrada.idEntrada && (
              <form className="transfer-form" onSubmit={handleTransfer}>
                <label htmlFor={emailId}>Email de quien recibe la entrada</label>
                <input
                  id={emailId}
                  name="mailReceptor"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  placeholder="receptor@ejemplo.com"
                  value={mailReceptor}
                  onChange={(e) => setMailReceptor(e.target.value)}
                />

                {transferError && (
                  <p className="error" role="alert">{transferError}</p>
                )}

                <div className="entrada-actions">
                  <button type="submit" className="btn-chico" disabled={enviando}>
                    {enviando ? 'Enviando…' : 'Enviar solicitud'}
                  </button>

                  <button
                    type="button"
                    className="btn-chico btn-secundario"
                    disabled={enviando}
                    onClick={() => setTransferEntradaId(null)}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
            </div>
          </div>
        )
      })}

      {confirmarEnvio && (
        <ConfirmDialog
          titulo="Transferir entrada"
          mensaje={`Le vas a enviar la entrada a ${confirmarEnvio.mail}. Si la acepta, deja de ser tuya.`}
          confirmar="Enviar solicitud"
          onResolve={(ok) => {
            const pedido = confirmarEnvio
            setConfirmarEnvio(null)
            if (ok) enviarTransfer(pedido)
          }}
        />
      )}
    </>
  )
}
