// Envoltorio de un campo de formulario: la etiqueta, el control y su mensaje
// de error. Estaba repetido 13 veces a mano entre CompletarPerfil y AdminPage,
// y `.field` no tenía ni una regla de CSS: era markup copiado, nada más.
//
// El contrato del id es el que importa: el error se rendea con id="<id>-error",
// y el control tiene que apuntarle con aria-describedby (en CompletarPerfil lo
// hace `errProps`, que ya lee su propio objeto de errores). Sin las dos mitades
// el mensaje no se anuncia.
export default function Campo({ id, label, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <span className="error" id={`${id}-error`}>{error}</span>}
    </div>
  )
}

