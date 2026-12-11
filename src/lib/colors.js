/**
 * Couleur stable pour chaque matière (point coloré, graphique).
 * Teintes moyennes lisibles en clair comme en sombre.
 */
const PALETTE = ['#6366f1', '#10b981', '#f59e0b', '#0ea5e9', '#f43f5e', '#8b5cf6', '#14b8a6', '#f97316']

/** Couleur d'une matière selon son ordre d'apparition. */
export function subjectColor(subjects, subject) {
  const i = subjects.indexOf(subject)
  return PALETTE[(i < 0 ? subjects.length : i) % PALETTE.length]
}
