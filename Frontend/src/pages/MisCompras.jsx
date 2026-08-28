import { useCallback, useEffect, useState } from 'react'
import { fetchCompras, cancelarCompra } from '../api/entradas'
import ErrorBanner from '../components/ErrorBanner'
import ConfirmDialog from '../components/ConfirmDialog'
import { formatearFecha, plata } from '../format'
import Cargando from '../components/Cargando'
import { claseEstado } from '../estados'

export default function MisCompras() {
  const [compras, setCompras] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [confirmando, setConfirmando] = useState(null) // la compra a cancelar
  const [cancelando, setCancelando] = useState(false)
  const [aviso, setAviso] = useState(null)             // { idCompra, texto }
  const [avisoError, setAvisoError] = useState(null)   // { idCompra, texto }

  const traer = useCallback(() => (
    fetchCompras()
      .then(data => { setCompras(data); setError('') })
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

  // El backend es la autoridad sobre si la compra se puede cancelar (chequea entradas
  // consumidas, transferidas y transferencias pendientes bajo lock), así que acá el
  // error que devuelve se muestra tal cual en la tarjeta afectada.
  async function ejecutarCancelacion(compra) {
    setCancelando(true)
    setAviso(null)
    setAvisoError(null)
    try {
      const data = await cancelarCompra(compra.idCompra)
      setAviso({
        idCompra: compra.idCompra,
        texto: `${data?.mensaje ?? 'Compra cancelada.'} Se te reembolsaron ${plata(data.montoReembolsado)}.`,
      })
      await traer()
    } catch (err) {
      setAvisoError({ idCompra: compra.idCompra, texto: err.message })
    } finally {
      setCancelando(false)
    }
  }

  return (
    <>
      <h1>Mis compras</h1>

      {loading && <Cargando />}
      <ErrorBanner mensaje={error} onReintentar={reintentar} reintentando={loading} />

      {!loading && !error && compras.length === 0 && (
        <p>No tenés compras registradas.</p>
      )}

      {compras.map(compra => {
        const cancelable = compra.estado === 'Confirmada'

        return (
          <div className={`card ${claseEstado(compra.estado)}`} key={compra.idCompra}>
            <strong>Compra #{compra.idCompra}</strong>

            <p>Fecha: {formatearFecha(compra.fecha)}</p>

            <p className="estado">
              Estado:{' '}
              <span className={claseEstado(compra.estado)}>{compra.estado}</span>
            </p>

            {/* Al cancelar, las entradas se sueltan (idCompra vuelve a NULL), así que
                el contador daría 0: para una compra cancelada no dice nada útil. */}
            {compra.estado !== 'Cancelada' && (
              <p>Cantidad de entradas: {compra.cantidadEntradas}</p>
            )}

            <p>Total: {plata(compra.montoTotal)}</p>

            {aviso?.idCompra === compra.idCompra && (
              <p className="success" aria-live="polite">{aviso.texto}</p>
            )}

            {avisoError?.idCompra === compra.idCompra && (
              <p className="error" role="alert">{avisoError.texto}</p>
            )}

            {cancelable && (
              <button
                className="btn-chico btn-secundario"
                disabled={cancelando}
                onClick={() => setConfirmando(compra)}
              >
                {cancelando ? 'Cancelando…' : 'Cancelar compra'}
              </button>
            )}
          </div>
        )
      })}

      {/* Cancelar no se deshace: las entradas vuelven al stock y las puede comprar otro. */}
      {confirmando && (
        <ConfirmDialog
          titulo="Cancelar compra"
          peligro
          mensaje={`Se te van a reembolsar ${plata(confirmando.montoTotal)} y las ${confirmando.cantidadEntradas} entradas vuelven a estar a la venta. No se puede deshacer.`}
          confirmar="Cancelar compra"
          onResolve={(ok) => {
            const compra = confirmando
            setConfirmando(null)
            if (ok) ejecutarCancelacion(compra)
          }}
        />
      )}
    </>
  )
}
