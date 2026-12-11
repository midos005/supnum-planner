/**
 * Générateur de planning de révisions.
 *
 * Règles (cahier des charges) :
 *  1. Les chapitres sont répartis entre aujourd'hui et la date de chaque examen.
 *  2. Plus de temps pour les matières difficiles (durée d'un chapitre et de la
 *     révision générale selon la difficulté 1 à 3).
 *  3. La veille de chaque examen : révision générale de cette matière.
 *  4. Au maximum N heures par jour (réglable).
 *  5. Pas de nouvelle matière le jour d'un examen : ce jour-là, on ne commence
 *     pas une matière qui n'a pas encore été entamée (on peut continuer une
 *     matière déjà commencée, et faire la révision de la veille de l'examen suivant).
 *
 * L'algorithme travaille en unités de 30 min (entiers → aucun arrondi flottant).
 * Pour chaque jour, il choisit la matière la plus « sous pression »
 * (heures restantes / temps disponible avant sa date limite), sans jamais
 * rendre impossible une matière dont la date limite est plus proche
 * (contrôle de marge façon « Earliest Deadline First »).
 */

import { addDays, dateRange } from './dates.js'

export const UNIT = 0.5 // heure par unité

/** Durée d'un chapitre (en unités de 30 min) selon la difficulté : 1 h, 1 h 30, 2 h. */
export const CHAPTER_UNITS = { 1: 2, 2: 3, 3: 4 }
/** Durée de la révision générale de la veille : 1 h, 1 h 30, 2 h. */
export const REVIEW_UNITS = { 1: 2, 2: 3, 3: 4 }

/** Identifiant stable d'une tâche (sert à retrouver les cases cochées). */
export function taskId(examId, kind, chapterIdx, date) {
  return kind === 'review' ? `${examId}:review:${date}` : `${examId}:c${chapterIdx}:${date}`
}

/** Clé d'un chapitre (pour cumuler les heures déjà faites). */
export function chapterKey(examId, chapterIdx) {
  return `${examId}:${chapterIdx}`
}

/** Trie les examens par date puis heure. */
export function sortExams(exams) {
  return [...exams].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
}

/**
 * Génère le planning.
 * @param {object} p
 * @param {Array}  p.exams       examens { id, subject, date, time, difficulty, chapters[] }
 * @param {number} p.maxHours    heures maximum par jour
 * @param {string} p.startDate   premier jour du planning (aujourd'hui)
 * @param {object} [p.doneHours] heures déjà faites par chapitre { 'examId:idx': h }
 * @param {Array}  [p.locked]    tâches déjà cochées aujourd'hui, conservées telles quelles
 * @returns {{ generatedOn, days: Array, unplanned: Array }}
 */
export function generatePlan({ exams, maxHours, startDate, doneHours = {}, locked = [] }) {
  const maxUnits = Math.max(1, Math.round(maxHours / UNIT))
  const upcoming = sortExams(exams).filter((e) => e.date >= startDate)
  if (upcoming.length === 0) return { generatedOn: startDate, days: [], unplanned: [] }

  const lastDate = upcoming[upcoming.length - 1].date
  const dates = dateRange(startDate, lastDate)
  const dayIndex = Object.fromEntries(dates.map((d, i) => [d, i]))

  // Jours d'examen : date → [examId]
  const examIdsByDate = {}
  for (const e of upcoming) (examIdsByDate[e.date] ||= []).push(e.id)

  // Capacité restante (unités) et tâches de chaque jour
  const cap = dates.map(() => maxUnits)
  const tasks = dates.map(() => [])

  // 0. Tâches déjà faites aujourd'hui : on les garde et on retire leur durée de la capacité.
  for (const t of locked) {
    const i = dayIndex[t.date]
    if (i === undefined) continue
    tasks[i].push(t)
    cap[i] = Math.max(0, cap[i] - Math.round(t.hours / UNIT))
  }

  // 1. Révision générale la veille de chaque examen (prioritaire sur les chapitres).
  for (const e of upcoming) {
    const eve = addDays(e.date, -1)
    const i = dayIndex[eve]
    if (i === undefined) continue // examen aujourd'hui : plus de veille
    if (locked.some((t) => t.examId === e.id && t.kind === 'review')) continue
    const units = Math.min(REVIEW_UNITS[e.difficulty] || 3, cap[i])
    if (units <= 0) continue
    cap[i] -= units
    tasks[i].push({
      id: taskId(e.id, 'review', null, eve),
      examId: e.id,
      subject: e.subject,
      kind: 'review',
      chapterIdx: null,
      title: e.subject,
      hours: units * UNIT,
      date: eve,
    })
  }

  // 2. Chapitres restants de chaque examen, avec leur date limite :
  //    l'avant-veille (la veille est réservée à la révision générale) ;
  //    si elle est déjà passée, la veille ; sinon aucun jour possible.
  const jobs = upcoming.map((e) => {
    const eve = addDays(e.date, -1)
    let deadline = addDays(e.date, -2)
    if (deadline < startDate) deadline = eve
    const chapters = (e.chapters || []).map((title, idx) => {
      const total = CHAPTER_UNITS[e.difficulty] || 3
      const done = Math.round((doneHours[chapterKey(e.id, idx)] || 0) / UNIT)
      return { idx, title, remaining: Math.max(0, total - done), total }
    })
    return {
      exam: e,
      deadline: deadline < startDate ? null : deadline,
      deadlineIdx: deadline < startDate ? -1 : dayIndex[deadline],
      chapters,
      // « commencée » si au moins un morceau a déjà été fait
      started: chapters.some((c) => c.remaining < c.total),
    }
  })
  const remainingOf = (job) => job.chapters.reduce((s, c) => s + c.remaining, 0)

  // Ajoute (ou fusionne) un morceau de chapitre dans la journée i.
  const place = (i, job, chapter, units) => {
    const date = dates[i]
    const id = taskId(job.exam.id, 'chapter', chapter.idx, date)
    const existing = tasks[i].find((t) => t.id === id)
    if (existing) existing.hours += units * UNIT
    else
      tasks[i].push({
        id,
        examId: job.exam.id,
        subject: job.exam.subject,
        kind: 'chapter',
        chapterIdx: chapter.idx,
        title: chapter.title,
        hours: units * UNIT,
        date,
      })
    chapter.remaining -= units
    cap[i] -= units
    job.started = true
  }

  // Capacité totale disponible des jours i..j inclus.
  const supply = (i, j) => {
    let s = 0
    for (let k = i; k <= j; k++) s += cap[k]
    return s
  }

  // 3. Répartition jour par jour.
  for (let i = 0; i < dates.length; i++) {
    const isExamDay = Boolean(examIdsByDate[dates[i]])
    let guard = 0
    while (cap[i] > 0 && guard++ < 200) {
      const active = jobs.filter((j) => j.deadlineIdx >= i && remainingOf(j) > 0)
      if (active.length === 0) break

      // Marge maximale qu'on peut donner à un examen sans mettre en danger
      // ceux dont la date limite est plus proche.
      const slackBefore = (job) => {
        let slack = Infinity
        for (const other of active) {
          if (other.deadlineIdx >= job.deadlineIdx) continue
          const demand = active
            .filter((o) => o.deadlineIdx <= other.deadlineIdx)
            .reduce((s, o) => s + remainingOf(o), 0)
          slack = Math.min(slack, supply(i, other.deadlineIdx) - demand)
        }
        return slack
      }

      // Une matière pas encore commencée doit l'être avant le prochain jour
      // d'examen si plus aucun jour « libre » n'existe avant sa date limite (règle 5).
      const mustStartToday = (job) => {
        if (job.started) return false
        for (let k = i + 1; k <= job.deadlineIdx; k++) if (!examIdsByDate[dates[k]]) return false
        return true
      }

      const candidates = active
        .filter((j) => !isExamDay || j.started) // règle 5
        .map((j) => ({ job: j, slack: slackBefore(j), urgent: mustStartToday(j) }))
        .filter((c) => c.slack > 0)
      if (candidates.length === 0) break

      // Urgences d'abord, puis la plus forte pression ; à égalité, l'examen le plus proche.
      const pressure = (c) => remainingOf(c.job) / Math.max(1, supply(i, c.job.deadlineIdx))
      candidates.sort((a, b) => {
        if (a.urgent !== b.urgent) return a.urgent ? -1 : 1
        if (pressure(b) !== pressure(a)) return pressure(b) - pressure(a)
        return a.job.deadlineIdx - b.job.deadlineIdx
      })

      const chunkFor = (c) => {
        const chapter = c.job.chapters.find((ch) => ch.remaining > 0)
        return { ...c, chapter, units: Math.min(chapter.remaining, cap[i], c.slack) }
      }
      let pick = chunkFor(candidates[0])
      // Éviter les petits bouts de chapitre (< 1 h) : si un autre chapitre tient
      // entièrement dans le temps restant, on le préfère (sauf urgence).
      if (!pick.urgent && pick.units < pick.chapter.remaining && pick.units < 2) {
        const whole = candidates.map(chunkFor).find((c) => c.units === c.chapter.remaining)
        if (whole) pick = whole
      }
      // Toujours un petit bout ? On laisse plutôt ces 30 min libres si les
      // jours suivants suffisent encore pour toutes les dates limites.
      if (!pick.urgent && pick.units < pick.chapter.remaining && pick.units < 2) {
        // Date limite effective : une matière non commencée doit démarrer
        // au plus tard le dernier jour sans examen avant sa date limite (règle 5).
        const effDeadline = (j) => {
          if (j.started) return j.deadlineIdx
          for (let k = j.deadlineIdx; k > i; k--) if (!examIdsByDate[dates[k]]) return k
          return i
        }
        const laterIsEnough = active.every((j) => {
          const dl = effDeadline(j)
          const demand = active.filter((o) => effDeadline(o) <= dl).reduce((s, o) => s + remainingOf(o), 0)
          return demand <= supply(i + 1, dl)
        })
        if (laterIsEnough) break
      }
      place(i, pick.job, pick.chapter, pick.units)
    }
  }

  // 4. Numérotation des chapitres coupés en plusieurs jours (« partie 1/2 »).
  const parts = {}
  dates.forEach((_, i) =>
    tasks[i].forEach((t) => {
      if (t.kind !== 'chapter') return
      ;(parts[chapterKey(t.examId, t.chapterIdx)] ||= []).push(t)
    }),
  )
  for (const list of Object.values(parts)) {
    if (list.length < 2) continue
    list.forEach((t, n) => {
      t.part = n + 1
      t.parts = list.length
    })
  }

  // 5. Ce qui n'a pas pu être placé (pas assez de temps).
  const unplanned = []
  for (const job of jobs)
    for (const c of job.chapters)
      if (c.remaining > 0)
        unplanned.push({ examId: job.exam.id, subject: job.exam.subject, title: c.title, hours: c.remaining * UNIT })

  return {
    generatedOn: startDate,
    days: dates.map((date, i) => ({
      date,
      examIds: examIdsByDate[date] || [],
      // Révision générale en premier, puis chapitres
      tasks: tasks[i].sort((a, b) => (a.kind === 'review' ? -1 : 0) - (b.kind === 'review' ? -1 : 0)),
    })),
    unplanned,
  }
}

/**
 * Régénère le planning à partir d'aujourd'hui en tenant compte de ce qui est déjà fait.
 * @param {object} state état de l'appli
 * @param {string} today date du jour
 */
export function replan(state, today) {
  const doneHours = {}
  const locked = []
  for (const { task } of Object.values(state.completed)) {
    if (task.kind === 'chapter') {
      const k = chapterKey(task.examId, task.chapterIdx)
      doneHours[k] = (doneHours[k] || 0) + task.hours
    }
    // Les tâches prévues aujourd'hui et déjà cochées restent dans la journée.
    if (task.date === today) locked.push({ ...task })
  }
  return generatePlan({
    exams: state.exams,
    maxHours: state.settings.maxHours,
    startDate: today,
    doneHours,
    locked,
  })
}
