import { Component } from 'react'

// React sólo expone esto como clase. Sin el boundary, un render que tira
// (un partido que vuelve sin sectores, un campo que el backend dejó de mandar)
// deja la pantalla entera en blanco, sin navbar y sin forma de volver.
// Layout lo remonta con key={pathname}, así navegar a otra ruta ya lo limpia.
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="card" role="alert">
        <strong>No pudimos mostrar esta página</strong>
        <p>Algo se rompió al armar la pantalla. Podés recargar o ir a otra sección desde el menú.</p>
        <button type="button" onClick={() => window.location.reload()}>
          Recargar la página
        </button>
      </div>
    )
  }
}
