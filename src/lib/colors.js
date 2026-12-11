/**
 * Couleur stable pour chaque matière (frise, barres, graphiques).
 * Deux palettes : teintes soutenues sur fond clair, teintes claires sur fond sombre
 * (contraste ≥ 3:1 avec la surface dans les deux cas, pour les éléments non textuels).
 */
export const LIGHT = ['#4F46E5', '#B45309', '#0369A1', '#BE123C', '#7C3AED', '#047857', '#C2410C', '#A21CAF']
export const DARK = ['#818CF8', '#FBBF24', '#38BDF8', '#FB7185', '#A78BFA', '#34D399', '#FB923C', '#E879F9']

/** Couleur d'une matière selon son ordre d'apparition. */
export function subjectColor(subjects, subject, dark = false) {
  const i = subjects.indexOf(subject)
  const palette = dark ? DARK : LIGHT
  return palette[(i < 0 ? subjects.length : i) % palette.length]
}
