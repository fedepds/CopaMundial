// Un error de red no puede ser el fin del camino: el mensaje viene siempre con
// la salida al lado. Sin onReintentar se comporta como el <p className="error"> de antes.
export default function ErrorBanner({ mensaje, onReintentar, reintentando = false }) {
  if (!mensaje) return null

  return (
    <div className="error" role="alert">
      <p>{mensaje}</p>
      {onReintentar && (
        <button
          type="button"
          className="reintentar-btn"
          onClick={onReintentar}
          disabled={reintentando}
        >
          {reintentando ? 'Reintentando…' : 'Reintentar'}
        </button>
      )}
    </div>
  )
}
