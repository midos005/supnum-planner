/**
 * Calculs dérivés de l'état : progression, heures révisées, série de jours.
 */

import { addDays } from './dates.js'

/** Tâches du jour dans le planning. */
export function tasksForDate(plan, date) {
  return plan?.days.find((d) => d.date === date)?.tasks || []
}

/** Heures (prévues) des tâches cochées aujourd'hui. */
export function hoursDoneOn(completed, date) {
  return Object.values(completed)
    .filter((c) => c.doneOn === date)
    .reduce((s, c) => s + c.task.hours, 0)
}

/**
 * Temps de travail estimé aujourd'hui : le maximum entre les tâches cochées
 * et le temps passé en Pomodoro (on ne les additionne pas, car un étudiant
 * coche souvent la tâche qu'il vient de faire en Pomodoro).
 */
export function studiedToday(state, today) {
  const tasks = hoursDoneOn(state.completed, today)
  const work = state.settings?.pomodoro?.work ?? 25
  const pomos = ((state.pomodoro[today] || 0) * work) / 60
  const logged = (state.focusLog || []).filter((l) => l.date === today).reduce((s, l) => s + l.minutes, 0) / 60
  return Math.max(tasks, pomos, logged)
}

/** Minutes réellement passées sur une tâche (minuteur). */
export function actualMinutes(focusLog = [], taskId) {
  return focusLog.filter((l) => l.taskId === taskId).reduce((s, l) => s + l.minutes, 0)
}

/**
 * Temps prévu vs temps réel par matière, pour les tâches terminées
 * qui ont été suivies avec le minuteur (comparaison juste).
 * @returns {Array<{ subject, planned, actual }>} en heures
 */
export function plannedVsActual(state) {
  const bySubject = {}
  for (const { task } of Object.values(state.completed)) {
    const actual = actualMinutes(state.focusLog, task.id)
    if (actual <= 0) continue
    const row = (bySubject[task.subject] ||= { subject: task.subject, planned: 0, actual: 0 })
    row.planned += task.hours
    row.actual += actual / 60
  }
  return Object.values(bySubject).sort((a, b) => b.planned - a.planned)
}

/**
 * Répartition du travail terminé par méthode (heures).
 * @param {Function} methodOf (task) => methodId
 */
export function hoursByMethod(state, methodOf) {
  const map = {}
  for (const { task } of Object.values(state.completed)) {
    const m = methodOf(task)
    map[m] = (map[m] || 0) + task.hours
  }
  return Object.entries(map)
    .map(([method, hours]) => ({ method, hours }))
    .sort((a, b) => b.hours - a.hours)
}

/** Progression globale (heures faites / heures totales) pour les échéances à venir. */
export function globalProgress(state, today) {
  const upcomingIds = new Set(state.items.filter((e) => e.date && e.date >= today).map((e) => e.id))
  let done = 0
  for (const { task } of Object.values(state.completed)) if (upcomingIds.has(task.itemId)) done += task.hours
  let todo = 0
  for (const day of state.plan?.days || [])
    for (const t of day.tasks) if (!state.completed[t.id]) todo += t.hours
  for (const u of state.plan?.unplanned || []) todo += u.hours
  const total = done + todo
  return { done, total, ratio: total ? done / total : 0 }
}

/** Heures révisées par matière (toutes les tâches cochées). */
export function hoursBySubject(completed) {
  const map = {}
  for (const { task } of Object.values(completed)) map[task.subject] = (map[task.subject] || 0) + task.hours
  return Object.entries(map)
    .map(([subject, hours]) => ({ subject, hours }))
    .sort((a, b) => b.hours - a.hours)
}

/**
 * Série de jours consécutifs avec au moins une tâche cochée ou un Pomodoro.
 * Si aujourd'hui n'est pas encore actif, la série d'hier compte encore.
 */
export function streak(state, today) {
  const active = new Set(Object.values(state.completed).map((c) => c.doneOn))
  for (const [date, n] of Object.entries(state.pomodoro)) if (n > 0) active.add(date)
  let day = active.has(today) ? today : addDays(today, -1)
  let count = 0
  while (active.has(day)) {
    count++
    day = addDays(day, -1)
  }
  return count
}

/** Tâches des jours passés non cochées. */
export function lateTasks(state, today) {
  return (state.plan?.days || [])
    .filter((d) => d.date < today)
    .flatMap((d) => d.tasks)
    .filter((t) => !state.completed[t.id])
}
