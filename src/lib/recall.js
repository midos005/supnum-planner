/**
 * Répétition espacée et active recall.
 *
 * 1. Séances de rappel : quand un chapitre est entièrement coché le jour D,
 *    de courtes séances (15 min, 20 min si difficile) sont ajoutées à J+1, J+3
 *    et J+7, uniquement si elles tombent avant l'examen, dans la capacité
 *    restante du jour et dans un créneau libre (jamais à la place d'autre chose).
 * 2. Questions d'auto-questionnement : boîtes de Leitner simplifiées.
 *    « Je savais » → la question revient plus tard (1, 3, 7, 14, 30 jours) ;
 *    « À revoir » → niveau 0, elle revient aujourd'hui.
 */

import { addDays } from './dates.js'
import { toMin, fromMin } from './time.js'
import { CHAPTER_MIN, maxMinutesFor, pieceKey, taskId } from './scheduler.js'
import { freeSegments, BREAK_MIN } from './slots.js'

export const RECALL_OFFSETS = [1, 3, 7]
export const recallMinutes = (difficulty) => (difficulty >= 3 ? 20 : 15)
export const LEITNER_DAYS = [1, 3, 7, 14, 30]

/** Date à laquelle chaque chapitre a été terminé (cumul des parties cochées). */
export function chapterCompletions(state) {
  const byPiece = {}
  for (const rec of Object.values(state.completed)) {
    if (rec.task.kind !== 'chapter') continue
    ;(byPiece[pieceKey(rec.task.itemId, rec.task.pieceId)] ||= []).push(rec)
  }
  const out = []
  for (const recs of Object.values(byPiece)) {
    const { itemId, pieceId } = recs[0].task
    const item = state.items.find((i) => i.id === itemId)
    if (!item || item.type !== 'exam') continue
    const total = CHAPTER_MIN[item.difficulty] || 90
    let sum = 0
    for (const r of [...recs].sort((a, b) => a.doneOn.localeCompare(b.doneOn))) {
      sum += Math.round(r.task.hours * 60)
      if (sum >= total) {
        out.push({ item, pieceId, title: item.chapters.find((c) => c.id === pieceId)?.title || recs[0].task.title, doneOn: r.doneOn })
        break
      }
    }
  }
  return out
}

/**
 * Synchronise les séances de rappel du planning avec les chapitres terminés.
 * Fonction pure : renvoie un nouveau planning.
 * @param {object} plan   planning courant
 * @param {object} state  état (items, completed, settings)
 * @param {string} today  on ne touche qu'aux jours ≥ aujourd'hui
 * @param {number} nowMin minutes écoulées aujourd'hui
 */
export function syncRecalls(plan, state, today, nowMin = 0) {
  if (!plan) return plan
  const wanted = new Map() // taskId → tâche de rappel souhaitée
  for (const c of chapterCompletions(state)) {
    for (const o of RECALL_OFFSETS) {
      const date = addDays(c.doneOn, o)
      if (date < today || date >= c.item.date) continue // avant l'examen uniquement
      const pieceId = `r${o}-${c.pieceId}`
      const id = taskId(c.item.id, pieceId, date)
      wanted.set(id, {
        id, itemId: c.item.id, itemType: 'exam', subject: c.item.subject, kind: 'recall',
        pieceId, chapterId: c.pieceId, offset: o, title: c.title,
        hours: recallMinutes(c.item.difficulty) / 60, date,
      })
    }
  }

  const days = plan.days.map((day) => {
    if (day.date < today) return day
    // Retirer les rappels qui ne sont plus souhaités (chapitre décoché), sauf s'ils sont faits.
    let tasks = day.tasks.filter((t) => t.kind !== 'recall' || wanted.has(t.id) || state.completed[t.id])
    const breaks = [...(day.breaks || [])]
    for (const r of wanted.values()) {
      if (r.date !== day.date || tasks.some((t) => t.id === r.id)) continue
      const dur = Math.round(r.hours * 60)
      // Capacité du jour : jamais au-delà du maximum.
      const used = tasks.reduce((s, t) => s + Math.round(t.hours * 60), 0)
      if (used + dur > maxMinutesFor(state.settings, day.date)) continue
      // Créneau libre (pause de 15 min autour des autres tâches).
      const segs = freeSegments(day.date, state.items, state.settings, {
        from: day.date === today ? nowMin : 0,
        extraBusy: tasks.filter((t) => t.start).map((t) => ({ start: toMin(t.start) - BREAK_MIN, end: toMin(t.end) + BREAK_MIN })),
      })
      const seg = segs.find((s) => s.end - s.start >= dur)
      if (!seg) continue
      tasks = [...tasks, { ...r, start: fromMin(seg.start), end: fromMin(seg.start + dur) }]
    }
    tasks.sort((a, b) => (a.start || '99').localeCompare(b.start || '99'))
    return { ...day, tasks, breaks }
  })
  return { ...plan, days }
}

/** Questions à poser pendant une séance : celles dues d'abord, les plus faibles en premier. */
export function questionQueue(questions, today) {
  return [...questions].sort((a, b) => {
    const da = a.due <= today ? 0 : 1
    const db = b.due <= today ? 0 : 1
    return da - db || a.level - b.level || a.due.localeCompare(b.due)
  })
}

/** Réponse à une question : renvoie la question mise à jour. */
export function answerQuestion(q, knew, today) {
  if (!knew) return { ...q, level: 0, due: today }
  const level = Math.min(q.level + 1, LEITNER_DAYS.length)
  return { ...q, level, due: addDays(today, LEITNER_DAYS[level - 1]) }
}
