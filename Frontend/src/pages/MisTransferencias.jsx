import { useCallback, useEffect, useState } from 'react'
import { getUser } from '../api/auth'
import {
  fetchTransferencias,
  fetchTransferenciasPendientes,
  aceptarTransferencia,
  rechazarTransferencia,
  cancelarTransferencia,
} from '../api/entradas'
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorBanner from '../components/ErrorBanner'
import { formatearFecha } from '../format'
import Cargando from '../components/Cargando'
import { claseEstado } from '../estados'

export default function MisTransferencias() {
  const user = getUser()
  const [transferencias, setTransferencias] = useState([])
  const [pendientes, setPendientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // { id, tipo }: con sólo el id, "Procesando…" aparecía en Aceptar y en
  // Rechazar a la vez, sin decir cuál de las dos estaba corriendo.
  const [enVuelo, setEnVuelo] = useState(null)
  const [confirmando, setConfirmando] = useState(null)
  const [mensaje, setMensaje] = useState('')

  const cargarDatos = useCallback(() => (
    Promise.all([
      fetchTransferencias(),
      fetchTransferenciasPendientes(),
    ]).then(([transferenciasData, pendientesData]) => {
      setTransferencias(transferenciasData)
      setPendientes(pendientesData)
    })
  ), [])

  const traer = useCallback(() => (
    cargarDatos()
      .then(() => setError(''))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  ), [cargarDatos])

  useEffect(() => { traer() }, [traer])

  // El estado "cargando" se toca sólo acá: dentro del effect, un setState
  // sincrónico dispara renders en cascada (react-hooks/set-state-in-effect).
  function reintentar() {
    setLoading(true)
    setError('')
    traer()
  }

  // Una sola ruta para las tres acciones: bloquea la fila en vuelo y recarga.
  async function ejecutar(pedido) {
    setError('')
    setMensaje('')
    setEnVuelo({ id: pedido.id, tipo: pedido.tipo })
    try {
      await pedido.accion(pedido.id)
      await cargarDatos()
      // Antes las listas se re-rendeaban en silencio: aceptabas una entrada del
      // mundial y la página no decía nada.
      setMensaje(pedido.exito)
    } catch (err) {
      setError(err.message)
    } finally {
      setEnVuelo(null)
    }
  }

  // Una transferencia recibida y todavía pendiente aparece arriba, con acciones.
  const idsPendientes = new Set(pendientes.map(t => t.id))
  const historial = transferencias.filter(t => !idsPendientes.has(t.id))

  function resolverConfirmacion(ok) {
    const pedido = confirmando
    setConfirmando(null)
    if (ok && pedido) ejecutar(pedido)
  }

  return (
    <>
      <h1>Mis transferencias</h1>

      {loading && <Cargando />}
      <ErrorBanner mensaje={error} onReintentar={reintentar} reintentando={loading} />
      {mensaje && <p className="success" aria-live="polite">{mensaje}</p>}

      <h2>Esperando tu respuesta</h2>

      {!loading && pendientes.length === 0 && (
        <p>Nadie te mandó una entrada por ahora.</p>
      )}

      {pendientes.map(t => (
        <div className="card estado-pendiente" key={t.id}>
          <strong>{t.equipo_local} vs {t.equipo_visitante}</strong>
          <p>Estadio: {t.estadio}</p>
          <p>Sector: {t.sector}</p>
          <p>Partido: {formatearFecha(t.fecha_hora)}</p>
          <p>Te la manda {t.mailClienteRealiza}</p>
          <p>Solicitada el {formatearFecha(t.fecha)}</p>

          <div className="card-actions">
            <button
              className="btn-chico"
              disabled={enVuelo?.id === t.id}
              onClick={() => setConfirmando({
                id: t.id,
                accion: aceptarTransferencia,
                tipo: 'aceptar',
                exito: `Listo, la entrada de ${t.equipo_local} vs ${t.equipo_visitante} ya es tuya. La vas a encontrar en Mis entradas.`,
                titulo: 'Aceptar transferencia',
                mensaje: `La entrada de ${t.equipo_local} vs ${t.equipo_visitante} va a pasar a tu nombre.`,
                confirmar: 'Aceptar entrada',
              })}
            >
              {enVuelo?.id === t.id && enVuelo.tipo === 'aceptar' ? 'Procesando…' : 'Aceptar'}
            </button>

            <button
              className="btn-chico btn-peligro"
              disabled={enVuelo?.id === t.id}
              onClick={() => setConfirmando({
                id: t.id,
                accion: rechazarTransferencia,
                tipo: 'rechazar',
                exito: 'Rechazaste la transferencia. La entrada vuelve a quien te la mandó.',
                titulo: 'Rechazar transferencia',
                mensaje: 'La entrada vuelve a quedar a nombre de quien te la envió. No se puede deshacer.',
                confirmar: 'Rechazar entrada',
                peligro: true,
              })}
            >
              {enVuelo?.id === t.id && enVuelo.tipo === 'rechazar' ? 'Procesando…' : 'Rechazar'}
            </button>
          </div>
        </div>
      ))}

      <h2>Historial</h2>

      {/* Las recibidas pendientes ya están arriba con sus botones: repetirlas acá
          como fila sin acciones hacía parecer que eran dos transferencias. */}
      {!loading && historial.length === 0 && (
        <p>Todavía no hay nada en el historial.</p>
      )}

      {historial.map(t => {
        const enviada = t.mailClienteRealiza === user?.mail
        return (
        <div className={`card ${claseEstado(t.estado)}`} key={t.id}>
          {/* El backend no manda el partido en este endpoint, así que el número
              de entrada es la referencia: es el mismo que figura en el recibo. */}
          <strong>Entrada #{t.idEntrada}</strong>

          {/* Dirección, no resultado: "Recibiste" contradecía al estado cuando la
              transferencia terminó rechazada o cancelada. */}
          <p>
            {enviada
              ? `Se la enviaste a ${t.mailClienteRecibe}`
              : `Te la envió ${t.mailClienteRealiza}`}
          </p>

          <p className="estado">
            Estado:{' '}
            <span className={claseEstado(t.estado)}>{t.estado}</span>
          </p>

          {t.fecha && <p>Fecha: {formatearFecha(t.fecha)}</p>}

          {t.estado === 'Pendiente' && enviada && (
            <div className="card-actions">
              <button
                className="btn-chico btn-secundario"
                disabled={enVuelo?.id === t.id}
                onClick={() => setConfirmando({
                  id: t.id,
                  accion: cancelarTransferencia,
                  tipo: 'cancelar',
                  exito: 'Cancelaste la solicitud. La entrada sigue siendo tuya.',
                  titulo: 'Cancelar transferencia',
                  mensaje: 'La solicitud se anula y la entrada sigue siendo tuya.',
                  confirmar: 'Cancelar solicitud',
                  peligro: true,
                })}
              >
                {enVuelo?.id === t.id ? 'Procesando…' : 'Cancelar transferencia'}
              </button>
            </div>
          )}
        </div>
        )
      })}

      {confirmando && (
        <ConfirmDialog {...confirmando} onResolve={resolverConfirmacion} />
      )}
    </>
  )
}
