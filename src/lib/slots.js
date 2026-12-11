/**
 * Seconde passe du planning : placer chaque tâche sur un créneau horaire précis.
 *
 * Fenêtre d'étude : [début de journée, min(fin de journée, heure de coucher)].
 * Temps bloqué : les cours du jour (plus un battement après chacun), la pause
 * repas (si activée) et chaque examen (de 1 h avant jusqu'à sa fin).
 * Entre deux blocs de travail consécutifs, une pause de BREAK_MIN minutes.
 * Une tâche qui ne rentre dans aucun créneau est retirée et signalée (unplanned).
 */

import { weekday } from './dates.js'
import { toMin, fromMin, ceilTo } from './time.js'

export const BREAK_MIN = 15
/** Marge avant un examen (on ne révise pas dans l'heure qui précède). */
export const EXAM_MARGIN = 60

/** Fin de la fenêtre d'étude : jamais après l'heure de coucher. */
export function windowOf(settings) {
  const start = toMin(settings.dayStart || '08:00')
  let end = toMin(settings.dayEnd || '22:00')
  const bed = toMin(settings.bedtime || '23:00')
  // Coucher après minuit (ex. 00:30) : n'écourte pas la journée.
  if (bed > start) end = Math.min(end, bed)
  return { start, end }
}

/** Battement par défaut après un cours (minutes), si le réglage est absent. */
export const CLASS_BUFFER = 15

/** Pause repas d'une journée en minutes, ou null si désactivée / invalide. */
export function mealWindow(settings) {
  const m = settings?.meal
  if (!m?.enabled) return null
  const start = toMin(m.start || '12:30')
  const end = toMin(m.end || '14:00')
  return end > start ? { start, end } : null
}

/** Retire de [start, end] les parties couvertes par `blocks` (morceaux d'au moins 5 min). */
function subtract(start, end, blocks) {
  let parts = [{ start, end }]
  for (const b of blocks) {
    parts = parts.flatMap((p) =>
      b.end <= p.start || b.start >= p.end
        ? [p]
        : [
            ...(b.start > p.start ? [{ start: p.start, end: b.start }] : []),
            ...(b.end < p.end ? [{ start: b.end, end: p.end }] : []),
          ],
    )
  }
  return parts.filter((p) => p.end - p.start >= 5)
}

/**
 * Créneaux occupés d'une date, pour l'affichage : cours (gris), examens
 * (rouge) et pause repas (comme les pauses). La pause repas n'est montrée
 * que là où elle ne recouvre pas un cours ou un examen.
 */
export function busyBlocks(date, items, settings) {
  const wd = weekday(date)
  const out = []
  for (const it of items) {
    if (it.type === 'class' && it.weekday === wd)
      out.push({ kind: 'class', itemId: it.id, subject: it.subject, room: it.room || '', start: toMin(it.start), end: toMin(it.end) })
    if (it.type === 'exam' && it.date === date) {
      const s = toMin(it.time || '09:00')
      out.push({ kind: 'exam', itemId: it.id, subject: it.subject, start: s - EXAM_MARGIN, end: s + Math.round((it.duration || 2) * 60) })
    }
  }
  const meal = mealWindow(settings)
  if (meal) for (const p of subtract(meal.start, meal.end, out)) out.push({ kind: 'meal', ...p })
  return out.sort((a, b) => a.start - b.start)
}

/** Temps bloqué pour le placement : créneaux occupés + battement après chaque cours. */
export function blockedTime(date, items, settings) {
  const busy = busyBlocks(date, items, settings)
  const buffer = Math.max(0, Number(settings?.classBuffer ?? CLASS_BUFFER))
  const meal = mealWindow(settings)
  const out = [...busy]
  // La pause repas entière est bloquée (même la partie masquée par un cours).
  if (meal) out.push({ kind: 'meal', ...meal })
  if (buffer) for (const b of busy) if (b.kind === 'class') out.push({ kind: 'buffer', start: b.end, end: b.end + buffer })
  return out
}

/**
 * Segments libres d'une date. `from` (minutes) permet d'ignorer le passé
 * pour aujourd'hui ; `extraBusy` ajoute des blocs (tâches déjà cochées…).
 */
export function freeSegments(date, items, settings, { from = 0, extraBusy = [] } = {}) {
  const win = windowOf(settings)
  let segs = [{ start: Math.max(win.start, ceilTo(from, 15)), end: win.end }]
  for (const b of [...blockedTime(date, items, settings), ...extraBusy]) {
    const next = []
    for (const s of segs) {
      if (b.end <= s.start || b.start >= s.end) next.push(s)
      else {
        if (b.start > s.start) next.push({ start: s.start, end: b.start })
        if (b.end < s.end) next.push({ start: b.end, end: s.end })
      }
    }
    segs = next
  }
  return segs.filter((s) => s.end - s.start >= 15)
}

/** Minutes de travail réalistes dans un segment, pauses comprises (blocs d'environ 1 h). */
export function usableMinutes(len) {
  if (len <= 0) return 0
  const blocks = Math.ceil(len / (60 + BREAK_MIN))
  return Math.max(0, len - BREAK_MIN * (blocks - 1))
}

/** Capacité horaire d'une date (somme des segments libres). */
export function slotCapacity(date, items, settings, opts) {
  return freeSegments(date, items, settings, opts).reduce((s, seg) => s + usableMinutes(seg.end - seg.start), 0)
}

/**
 * Place les tâches d'une journée. Les tâches qui ont déjà un horaire
 * (cochées aujourd'hui) restent en place et bloquent leur créneau.
 * Placement « first fit » des plus longues d'abord (meilleur remplissage),
 * puis affichage dans l'ordre chronologique.
 * @returns {{ tasks, breaks, busy, unfit }}
 */
export function assignSlots(date, tasks, items, settings, { from = 0 } = {}) {
  const fixed = tasks.filter((t) => t.start && t.end)
  const toPlace = tasks.filter((t) => !(t.start && t.end))
  const segs = freeSegments(date, items, settings, {
    from,
    extraBusy: fixed.map((t) => ({ start: toMin(t.start) - BREAK_MIN, end: toMin(t.end) + BREAK_MIN })),
  }).map((s) => ({ ...s, cursor: s.start, placed: [] }))

  // Une finalisation le jour du rendu doit finir au moins 30 min avant l'heure de rendu.
  const latestEnd = (t) => {
    if (t.kind !== 'final') return Infinity
    const item = items.find((i) => i.id === t.itemId)
    return item && item.date === date ? toMin(item.time || '23:59') - 30 : Infinity
  }

  const unfit = []
  // Les plus contraintes (heure limite) puis les plus longues d'abord.
  const order = [...toPlace].sort((a, b) => latestEnd(a) - latestEnd(b) || b.hours - a.hours)
  for (const t of order) {
    const dur = Math.round(t.hours * 60)
    const seg = segs.find((s) => s.cursor + dur <= Math.min(s.end, latestEnd(t)))
    if (!seg) {
      unfit.push(t)
      continue
    }
    t.start = fromMin(seg.cursor)
    t.end = fromMin(seg.cursor + dur)
    seg.placed.push(t)
    seg.cursor += dur + BREAK_MIN
  }

  // Les tâches d'un même segment sont recalées dans l'ordre du plan
  // (révision / finalisation d'abord) pour un déroulé logique.
  const rank = { review: 0, final: 0, chapter: 1, work: 1, recall: 2 }
  const breaks = []
  for (const s of segs) {
    if (s.placed.length === 0) continue
    s.placed.sort((a, b) => (rank[a.kind] ?? 1) - (rank[b.kind] ?? 1))
    let cur = s.start
    s.placed.forEach((t, k) => {
      const dur = Math.round(t.hours * 60)
      t.start = fromMin(cur)
      t.end = fromMin(cur + dur)
      cur += dur
      if (k < s.placed.length - 1) {
        breaks.push({ start: fromMin(cur), end: fromMin(cur + BREAK_MIN) })
        cur += BREAK_MIN
      }
    })
  }

  const placed = tasks.filter((t) => !unfit.includes(t)).sort((a, b) => toMin(a.start) - toMin(b.start))
  const busy = busyBlocks(date, items, settings).map((b) => ({ ...b, start: fromMin(Math.max(0, b.start)), end: fromMin(b.end) }))
  return { tasks: placed, breaks, busy, unfit }
}
