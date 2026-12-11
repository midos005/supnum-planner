/**
 * Calcul des rappels à programmer (fonction pure, testée).
 * Rappels liés au planning : début de la prochaine tâche, coucher,
 * réveil le jour d'un examen, échéance de devoir / TP la veille.
 * Les rappels « fin du Pomodoro » et « pause après 90 min » sont déclenchés
 * par le minuteur lui-même (voir App.jsx).
 */

import { addDays, toISODate } from './dates.js'
import { toMin, fromMin } from './time.js'
import { isDeadline } from './scheduler.js'

/** Timestamp (ms) d'une date « AAAA-MM-JJ » + minutes, en heure locale. */
export function at(date, minutes) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d, Math.floor(minutes / 60), minutes % 60, 0, 0).getTime()
}

/** Heure du rappel « veille d'un rendu ». */
export const DUE_EVE_TIME = '19:00'
/** Le rappel du coucher sonne 30 min avant l'heure de coucher. */
export const BEDTIME_LEAD = 30

/**
 * @param {object} state  état de l'appli
 * @param {number} nowMs  maintenant (ms)
 * @param {Function} t    traduction
 * @param {number} horizonMs  ne garder que les rappels des prochaines X ms (24 h par défaut)
 * @returns {Array<{ id, kind, at, title, body }>} triés par date
 */
export function computeReminders(state, nowMs, t, horizonMs = 24 * 3600 * 1000) {
  const r = state.settings.reminders || {}
  const out = []
  const today = toISODate(new Date(nowMs))
  const days = [today, addDays(today, 1)]
  const itemName = (i) => (i.type === 'exam' ? i.subject : i.title)

  // Début de la prochaine tâche
  if (r.nextTask)
    for (const day of state.plan?.days || []) {
      if (!days.includes(day.date)) continue
      for (const task of day.tasks) {
        if (!task.start || state.completed[task.id]) continue
        const name = task.kind === 'review' ? `${t('task.review')} · ${task.subject}` : task.kind === 'final' ? `${t('task.final')} · ${task.title}` : task.title
        out.push({
          id: `task:${task.id}`,
          kind: 'nextTask',
          at: at(day.date, toMin(task.start) - (r.nextTaskMinutes ?? 5)),
          title: t('remind.nextTaskTitle', { min: r.nextTaskMinutes ?? 5 }),
          body: `${task.start} · ${name}`,
        })
      }
    }

  // Coucher
  if (r.bedtime)
    for (const d of days)
      out.push({
        id: `bed:${d}`,
        kind: 'bedtime',
        at: at(d, toMin(state.settings.bedtime || '23:00') - BEDTIME_LEAD),
        title: t('remind.bedTitle'),
        body: t('remind.bedBody', { time: state.settings.bedtime || '23:00' }),
      })

  for (const it of state.items.filter(isDeadline)) {
    // Réveil le jour d'un examen (au plus tard 2 h avant l'examen)
    if (r.examMorning && it.type === 'exam' && days.includes(it.date)) {
      const wake = Math.min(toMin(r.wakeTime || '07:00'), toMin(it.time) - 120)
      out.push({
        id: `wake:${it.id}`,
        kind: 'examMorning',
        at: at(it.date, wake),
        title: t('remind.wakeTitle'),
        body: t('remind.wakeBody', { subject: it.subject, time: it.time }),
      })
    }
    // Veille d'un rendu de devoir / TP
    if (r.dueEve && it.type !== 'exam') {
      const eve = addDays(it.date, -1)
      if (days.includes(eve))
        out.push({
          id: `due:${it.id}`,
          kind: 'dueEve',
          at: at(eve, toMin(DUE_EVE_TIME)),
          title: t('remind.dueTitle'),
          body: t('remind.dueBody', { title: itemName(it), time: fromMin(toMin(it.time)) }),
        })
    }
  }

  return out.filter((x) => x.at > nowMs && x.at <= nowMs + horizonMs).sort((a, b) => a.at - b.at)
}
