import { useEffect, useRef } from 'react'

// <dialog> nativo: showModal() ya trae Escape, focus trap, ::backdrop, fondo inerte
// y devolución del foco. <form method="dialog"> cierra y deja el value en returnValue,
// así que no hace falta un solo onClick.
export default function ConfirmDialog({
  titulo,
  mensaje,
  confirmar = 'Confirmar',
  peligro = false,
  onResolve,
}) {
  const ref = useRef(null)

  // El guard es por StrictMode: re-ejecuta el efecto y showModal() sobre un
  // <dialog> ya abierto tira InvalidStateError.
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="confirm-titulo"
      onClose={(e) => onResolve(e.target.returnValue === 'confirmar')}
    >
      <form method="dialog">
        <h2 id="confirm-titulo">{titulo}</h2>
        {/* Un string va en <p>; si viene markup (el desglose de la compra) se
            rendea tal cual, porque un <p> no puede contener divs. */}
        {mensaje && (typeof mensaje === 'string' ? <p>{mensaje}</p> : mensaje)}
        <div className="modal-actions">
          <button value="cancelar" className="btn-secundario btn-grande">Cancelar</button>
          <button value="confirmar" className={peligro ? 'btn-peligro btn-grande' : 'btn-grande'}>
            {confirmar}
          </button>
        </div>
      </form>
    </dialog>
  )
}
