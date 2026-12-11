/**
 * Heures de la journée : conversions « HH:MM » ↔ minutes depuis minuit.
 */

/** « 09:30 » → 570 */
export function toMin(hhmm) {
  if (!hhmm) return 0
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + (m || 0)
}

/** 570 → « 09:30 » (borné à 00:00–23:59) */
export function fromMin(min) {
  const m = Math.max(0, Math.min(23 * 60 + 59, Math.round(min)))
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/** Minutes actuelles depuis minuit. */
export function nowMinutes(d = new Date()) {
  return d.getHours() * 60 + d.getMinutes()
}

/** Arrondit au multiple supérieur de `step` minutes. */
export function ceilTo(min, step) {
  return Math.ceil(min / step) * step
}
