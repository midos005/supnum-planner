/**
 * Générateur de planning (examens, devoirs, TP).
 *
 * Règles :
 *  1. Le travail est réparti entre aujourd'hui et chaque échéance.
 *  2. Plus de temps pour ce qui est difficile (durée par chapitre selon la difficulté).
 *  3. Examen : la veille = révision générale de la matière.
 *     Devoir / TP : le dernier jour possible = séance de finalisation / relecture.
 *  4. Au maximum N heures de travail par jour (réglable, et par jour de semaine).
 *  5. Le jour d'un examen, on ne commence aucun travail jamais entamé
 *     (on peut continuer ce qui est commencé, et faire les révisions / finalisations).
 *  Les cours ne génèrent pas de tâches : ils bloquent seulement des créneaux.
 *
 * Tout est compté en minutes. Les morceaux de travail sont des multiples de 30 min.
 * Chaque jour, on avance l'échéance la plus « sous pression »
 * (minutes restantes / capacité restante avant sa date limite), avec un
 * contrôle de marge « Earliest Deadline First » : on ne donne jamais du temps
 * à une échéance lointaine si cela rend impossible une échéance plus proche.
 */

import { addDays, dateRange, weekday } from './dates.js'
import { toMin } from './time.js'
import { defaultSettings } from './storage.js'
import { assignSlots, slotCapacity } from './slots.js'

export const STEP = 30 // granularité des morceaux (minutes)
/** Durée d'un chapitre selon la difficulté : 1 h, 1 h 30, 2 h. */
export const CHAPTER_MIN = { 1: 60, 2: 90, 3: 120 }
/** Durée de la révision générale de la veille : 1 h, 1 h 30, 2 h. */
export const REVIEW_MIN = { 1: 60, 2: 90, 3: 120 }
/** Durée maximale d'une séance de devoir / TP. */
export const SESSION_MAX = 120

/** Version du format de planning : un planning plus ancien est régénéré au démarrage. */
export const PLAN_VERSION = 3

export const DEADLINE_TYPES = ['exam', 'assignment', 'lab']
export const isDeadline = (item) => DEADLINE_TYPES.includes(item.type)

/** Identifiant stable d'une tâche (sert à retrouver les cases cochées). */
export function taskId(itemId, pieceId, date) {
  return `${itemId}:${pieceId}:${date}`
}

/** Clé d'un morceau de travail (chapitre, séance) pour cumuler le temps déjà fait. */
export function pieceKey(itemId, pieceId) {
  return `${itemId}:${pieceId}`
}

/** Trie les échéances par date puis heure. */
export function sortItems(items) {
  return [...items].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
}

/** Maximum de minutes de travail pour une date (réglage du jour de semaine ou défaut). */
export function maxMinutesFor(settings, date) {
  const byDay = settings.maxHoursByDay?.[weekday(date)]
  return Math.round((byDay ?? settings.maxHours) * 60)
}

/** Durée de la séance de finalisation d'un devoir / TP. */
export function finalMinutes(totalMin) {
  if (totalMin <= STEP) return totalMin
  return totalMin >= 180 ? 60 : 30
}

/**
 * Dernier jour utilisable pour un devoir / TP : le jour du rendu s'il reste
 * assez de temps entre le début de journée et l'heure de rendu (finalisation + 1 h
 * de marge), sinon la veille.
 */
export function lastWorkDay(item, settings) {
  const total = Math.round((item.hours || 1) * 60)
  const room = toMin(item.time || '23:59') - toMin(settings.dayStart || '08:00')
  return room >= finalMinutes(total) + 60 ? item.date : addDays(item.date, -1)
}

/** Découpe un devoir / TP en séances (hors finalisation). */
export function assignmentPieces(item) {
  const total = Math.round((item.hours || 1) * 60 / STEP) * STEP || STEP
  const work = total - finalMinutes(total)
  if (work <= 0) return { pieces: [], final: total }
  // n séances de taille égale (multiples de 30 min), le reste va aux premières.
  const n = Math.ceil(work / SESSION_MAX)
  const steps = work / STEP
  const base = Math.floor(steps / n)
  const pieces = []
  for (let k = 1; k <= n; k++) {
    const minutes = (base + (k <= steps % n ? 1 : 0)) * STEP
    pieces.push({ pieceId: `s${k}`, title: item.title, session: k, sessions: n, total: minutes })
  }
  return { pieces, final: finalMinutes(total) }
}

/**
 * Génère le planning.
 * @param {object} p
 * @param {Array}  p.items      échéances et cours
 * @param {object} p.settings   réglages (maxHours, maxHoursByDay, dayStart…)
 * @param {string} p.startDate  premier jour (aujourd'hui)
 * @param {object} [p.doneMin]  minutes déjà faites par morceau { 'itemId:pieceId': min }
 * @param {Array}  [p.locked]   tâches déjà cochées aujourd'hui, conservées telles quelles
 * @param {number} [p.nowMin]   minutes écoulées aujourd'hui (on ne planifie pas dans le passé)
 * @param {boolean}[p.slots]    seconde passe horaire (true par défaut)
 */
export function generatePlan({ items, settings: rawSettings, startDate, doneMin = {}, locked = [], nowMin = 0, slots = true }) {
  const settings = { ...defaultSettings(), ...rawSettings }
  const deadlines = sortItems(items.filter(isDeadline)).filter((e) => e.date >= startDate)
  if (deadlines.length === 0) return { planVersion: PLAN_VERSION, generatedOn: startDate, days: [], unplanned: [] }

  const lastDate = deadlines[deadlines.length - 1].date
  const dates = dateRange(startDate, lastDate)
  const dayIndex = Object.fromEntries(dates.map((d, i) => [d, i]))

  const examIdsByDate = {}
  const dueIdsByDate = {}
  for (const e of deadlines) {
    const map = e.type === 'exam' ? examIdsByDate : dueIdsByDate
    ;(map[e.date] ||= []).push(e.id)
  }
  const isExamDay = (i) => Boolean(examIdsByDate[dates[i]])

  // Capacité (minutes) : le maximum du jour, limité par le temps réellement libre
  // (cours, examens, heure de coucher, pauses ; et pas avant « maintenant » aujourd'hui).
  const lockedBusy = (d) =>
    locked.filter((t) => t.date === d && t.start && t.end).map((t) => ({ start: toMin(t.start), end: toMin(t.end) }))
  const cap = dates.map((d) => {
    const max = maxMinutesFor(settings, d)
    if (!slots) return max
    const free = slotCapacity(d, items, settings, { from: d === startDate ? nowMin : 0, extraBusy: lockedBusy(d) })
    return Math.min(max, free)
  })
  const tasks = dates.map(() => [])

  // 0. Tâches déjà faites aujourd'hui : gardées, leur durée est retirée de la capacité.
  for (const t of locked) {
    const i = dayIndex[t.date]
    if (i === undefined) continue
    tasks[i].push(t)
    cap[i] = Math.max(0, cap[i] - Math.round(t.hours * 60))
  }
  const lockedKinds = new Set(locked.map((t) => `${t.itemId}:${t.kind}`))

  // 1. Séances fixes : révision générale la veille d'un examen,
  //    finalisation le dernier jour possible d'un devoir / TP.
  const jobs = []
  for (const e of deadlines) {
    if (e.type === 'exam') {
      const eve = addDays(e.date, -1)
      const i = dayIndex[eve]
      if (i !== undefined && !lockedKinds.has(`${e.id}:review`) && !(doneMin[pieceKey(e.id, 'review')] > 0)) {
        const min = Math.min(REVIEW_MIN[e.difficulty] || 90, cap[i])
        if (min > 0) {
          cap[i] -= min
          tasks[i].push(makeTask(e, 'review', 'review', e.subject, min, eve))
        }
      }
      let deadline = addDays(e.date, -2)
      if (deadline < startDate) deadline = eve
      jobs.push(makeJob(e, deadline, startDate, dayIndex, (e.chapters || []).map((c) => ({
        pieceId: c.id, title: c.title, total: CHAPTER_MIN[e.difficulty] || 90,
      })), doneMin))
    } else {
      const last = lastWorkDay(e, settings)
      const { pieces, final } = assignmentPieces(e)
      const i = dayIndex[last]
      if (i !== undefined && !lockedKinds.has(`${e.id}:final`) && !(doneMin[pieceKey(e.id, 'final')] > 0)) {
        const min = Math.min(final, cap[i])
        if (min > 0) {
          cap[i] -= min
          tasks[i].push(makeTask(e, 'final', 'final', e.title, min, last))
        }
      }
      let deadline = addDays(last, -1)
      if (deadline < startDate) deadline = last
      jobs.push(makeJob(e, deadline, startDate, dayIndex, pieces, doneMin))
    }
  }
  const remainingOf = (job) => job.pieces.reduce((s, c) => s + c.remaining, 0)

  // Ajoute (ou fusionne) un morceau dans la journée i.
  const place = (i, job, piece, min) => {
    const date = dates[i]
    const id = taskId(job.item.id, piece.pieceId, date)
    const existing = tasks[i].find((t) => t.id === id)
    if (existing) existing.hours += min / 60
    else {
      const t = makeTask(job.item, piece.pieceId, job.item.type === 'exam' ? 'chapter' : 'work', piece.title, min, date)
      if (piece.session) Object.assign(t, { session: piece.session, sessions: piece.sessions })
      tasks[i].push(t)
    }
    piece.remaining -= min
    cap[i] -= min
    job.started = true
  }

  const supply = (i, j) => {
    let s = 0
    for (let k = i; k <= j; k++) s += cap[k]
    return s
  }

  // 2. Répartition jour par jour.
  for (let i = 0; i < dates.length; i++) {
    let guard = 0
    while (cap[i] >= STEP && guard++ < 300) {
      const active = jobs.filter((j) => j.deadlineIdx >= i && remainingOf(j) > 0)
      if (active.length === 0) break

      // Marge maximale donnable à un job sans mettre en danger les échéances plus proches.
      const slackBefore = (job) => {
        let slack = Infinity
        for (const other of active) {
          if (other.deadlineIdx >= job.deadlineIdx) continue
          const demand = active.filter((o) => o.deadlineIdx <= other.deadlineIdx).reduce((s, o) => s + remainingOf(o), 0)
          slack = Math.min(slack, supply(i, other.deadlineIdx) - demand)
        }
        return slack
      }

      // Règle 5 : un travail pas encore commencé doit l'être avant le prochain jour
      // d'examen si plus aucun jour « libre » n'existe avant sa date limite.
      const mustStartToday = (job) => {
        if (job.started) return false
        for (let k = i + 1; k <= job.deadlineIdx; k++) if (!isExamDay(k)) return false
        return true
      }

      const candidates = active
        .filter((j) => !isExamDay(i) || j.started)
        .map((j) => ({ job: j, slack: slackBefore(j), urgent: mustStartToday(j) }))
        .filter((c) => c.slack >= STEP || (c.slack > 0 && c.job.pieces.some((p) => p.remaining > 0 && p.remaining <= c.slack)))
      if (candidates.length === 0) break

      const pressure = (c) => remainingOf(c.job) / Math.max(1, supply(i, c.job.deadlineIdx))
      candidates.sort((a, b) => {
        if (a.urgent !== b.urgent) return a.urgent ? -1 : 1
        if (pressure(b) !== pressure(a)) return pressure(b) - pressure(a)
        return a.job.deadlineIdx - b.job.deadlineIdx
      })

      // Taille du morceau : multiple de 30 min, sauf s'il termine le chapitre / la séance.
      const chunkFor = (c) => {
        const piece = c.job.pieces.find((p) => p.remaining > 0)
        let min = Math.min(piece.remaining, cap[i], c.slack)
        if (min < piece.remaining) min = Math.floor(min / STEP) * STEP
        return { ...c, piece, min }
      }
      let pick = chunkFor(candidates[0])
      if (!pick.urgent && pick.min < pick.piece.remaining && pick.min < 60) {
        // Éviter les petits bouts : préférer un morceau qui tient entièrement…
        const whole = candidates.map(chunkFor).find((c) => c.min > 0 && c.min === c.piece.remaining)
        if (whole) pick = whole
      }
      if (!pick.urgent && pick.min < pick.piece.remaining && pick.min < 60) {
        // …ou laisser ce temps libre si les jours suivants suffisent encore.
        const effDeadline = (j) => {
          if (j.started) return j.deadlineIdx
          for (let k = j.deadlineIdx; k > i; k--) if (!isExamDay(k)) return k
          return i
        }
        const laterIsEnough = active.every((j) => {
          const dl = effDeadline(j)
          const demand = active.filter((o) => effDeadline(o) <= dl).reduce((s, o) => s + remainingOf(o), 0)
          return demand <= supply(i + 1, dl)
        })
        if (laterIsEnough) break
      }
      if (pick.min <= 0) break
      place(i, pick.job, pick.piece, pick.min)
    }
  }

  // 3. Numérotation des chapitres coupés en plusieurs jours (« partie 1/2 »).
  const parts = {}
  dates.forEach((_, i) =>
    tasks[i].forEach((t) => {
      if (t.kind === 'chapter' || t.kind === 'work') (parts[pieceKey(t.itemId, t.pieceId)] ||= []).push(t)
    }),
  )
  for (const list of Object.values(parts)) {
    if (list.length < 2) continue
    list.forEach((t, n) => Object.assign(t, { part: n + 1, parts: list.length }))
  }

  // 4. Seconde passe : un horaire précis pour chaque tâche.
  const timeline = dates.map(() => ({ busy: [], breaks: [] }))
  const unfitTasks = []
  if (slots)
    dates.forEach((d, i) => {
      const r = assignSlots(d, tasks[i], items, settings, { from: i === 0 ? nowMin : 0 })
      tasks[i] = r.tasks
      timeline[i] = { busy: r.busy, breaks: r.breaks }
      unfitTasks.push(...r.unfit)
    })

  // 5. Ce qui n'a pas pu être placé (pas assez de jours, ou aucun créneau libre).
  const unplanned = unfitTasks.map((t) => ({ itemId: t.itemId, subject: t.subject, title: t.title, hours: t.hours, reason: 'slot' }))
  for (const job of jobs)
    for (const p of job.pieces)
      if (p.remaining > 0)
        unplanned.push({ itemId: job.item.id, subject: job.item.subject, title: p.title, hours: p.remaining / 60 })

  const order = { review: 0, final: 0, chapter: 1, work: 1, recall: 2 }
  return {
    planVersion: PLAN_VERSION,
    generatedOn: startDate,
    days: dates.map((date, i) => ({
      date,
      examIds: examIdsByDate[date] || [],
      dueIds: dueIdsByDate[date] || [],
      // Avec horaires : ordre chronologique ; sinon révision / finalisation d'abord.
      tasks: slots ? tasks[i] : tasks[i].sort((a, b) => (order[a.kind] ?? 1) - (order[b.kind] ?? 1)),
      busy: timeline[i].busy,
      breaks: timeline[i].breaks,
    })),
    unplanned,
  }
}

/** Crée une tâche. */
function makeTask(item, pieceId, kind, title, minutes, date) {
  return {
    id: taskId(item.id, pieceId, date),
    itemId: item.id,
    itemType: item.type,
    subject: item.subject,
    kind,
    pieceId,
    title,
    hours: minutes / 60,
    date,
  }
}

/** Crée un « job » (ensemble de morceaux avec une date limite). */
function makeJob(item, deadline, startDate, dayIndex, pieces, doneMin) {
  const list = pieces.map((p) => {
    const done = Math.round(doneMin[pieceKey(item.id, p.pieceId)] || 0)
    return { ...p, remaining: Math.max(0, p.total - done) }
  })
  return {
    item,
    deadlineIdx: deadline < startDate ? -1 : dayIndex[deadline],
    pieces: list,
    started: list.some((p) => p.remaining < p.total),
  }
}

/** Minutes déjà faites par morceau, d'après les tâches cochées. */
export function doneMinutes(completed) {
  const out = {}
  for (const { task } of Object.values(completed)) {
    const k = pieceKey(task.itemId, task.pieceId)
    out[k] = (out[k] || 0) + Math.round(task.hours * 60)
  }
  return out
}

/**
 * Régénère le planning à partir d'aujourd'hui en tenant compte de ce qui est déjà fait.
 */
export function replan(state, today, extra = {}) {
  // extra : { nowMin } (minutes écoulées aujourd'hui)
  const locked = Object.values(state.completed)
    .map((c) => c.task)
    .filter((t) => t.date === today)
    .map((t) => ({ ...t }))
  return generatePlan({
    items: state.items,
    settings: state.settings,
    startDate: today,
    doneMin: doneMinutes(state.completed),
    locked,
    ...extra,
  })
}
