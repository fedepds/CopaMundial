// Las tres tablas de AdminEstadisticas eran la misma composición copiada:
// un <h2> con id, el chequeo de vacío, el wrapper que scrollea y una <table>
// atada al título con aria-labelledby.
//
// El wrapper scrollea (no el body) para que en mobile la página no se vaya de
// ancho; por eso la tabla nunca se rendea suelta.
export default function TablaScroll({ id, titulo, vacio, columnas, filas, children }) {
  return (
    <>
      <h2 id={id}>{titulo}</h2>

      {filas.length === 0 ? (
        <p>{vacio}</p>
      ) : (
        <div className="tabla-scroll">
          <table aria-labelledby={id}>
            <thead>
              <tr>
                {columnas.map(c => <th key={c}>{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {filas.map(children)}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
