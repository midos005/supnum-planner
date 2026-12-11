/**
 * Peut-on afficher de la 3D ? Il faut WebGL, et l'utilisateur ne doit pas
 * avoir demandé moins d'animations. Sinon : illustration SVG statique.
 */
let webgl = null

export function webglAvailable() {
  if (webgl !== null) return webgl
  try {
    const c = document.createElement('canvas')
    webgl = Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    webgl = false
  }
  return webgl
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

export function can3D() {
  return typeof window !== 'undefined' && webglAvailable() && !prefersReducedMotion()
}

/** Couleurs Q05 (logo) pour la 3D, en clair et en sombre. */
export const Q05 = {
  light: { indigo: '#4F46E5', green: '#10B981', slate: '#CBD5E1' },
  dark: { indigo: '#818CF8', green: '#34D399', slate: '#334155' },
}
