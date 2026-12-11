/**
 * Logique pure du Pomodoro (testée) : enchaînement des phases.
 * Travail → pause courte, et pause longue toutes les `every` sessions.
 */

export const DEFAULT_POMODORO = { work: 25, short: 5, long: 15, every: 4 }

/**
 * Phase suivante.
 * @param {'work'|'short'|'long'} mode   phase qui vient de se terminer
 * @param {number} workDone               sessions de travail terminées dans le cycle (après celle-ci)
 * @param {number} every                  pause longue toutes les `every` sessions
 */
export function nextPhase(mode, workDone, every) {
  if (mode !== 'work') return 'work'
  return workDone > 0 && workDone % Math.max(1, every) === 0 ? 'long' : 'short'
}

/** Durée (secondes) d'une phase selon les réglages. */
export function phaseSeconds(mode, p = DEFAULT_POMODORO) {
  return Math.round((p[mode] ?? DEFAULT_POMODORO[mode]) * 60)
}
