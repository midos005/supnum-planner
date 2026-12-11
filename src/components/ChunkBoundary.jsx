/**
 * Limite d'erreur pour un morceau chargé à la demande (3D, statistiques).
 * Ces morceaux ne sont pas pré-cachés : hors ligne, avant leur première
 * utilisation, l'import échoue. On affiche alors `fallback` au lieu de
 * faire tomber tout l'écran. `fallback` peut être une fonction (erreur).
 */
import { Component } from 'react'

export default class ChunkBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    const { fallback, children } = this.props
    if (this.state.error) return typeof fallback === 'function' ? fallback(this.state.error) : fallback
    return children
  }
}
