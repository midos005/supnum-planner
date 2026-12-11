/**
 * Export calendrier (.ics, RFC 5545) : tâches du planning, cours (récurrents),
 * examens et rendus, chacun avec une alarme (VALARM). Une fois importé, le
 * calendrier du téléphone sonne même si l'appli est fermée.
 * Heures « flottantes » (sans fuseau) : elles suivent l'heure locale du téléphone.
 */

import { addDays, weekday } from './dates.js'
import { toMin } from './time.js'
import { isDeadline, sortItems } from './scheduler.js'

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

/** Échappe un texte (virgules, points-virgules, antislash, retours à la ligne). */
export function escapeText(s = '') {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** Plie une ligne à 75 octets (UTF-8), suite précédée d'un espace. */
export function fold(line) {
  const enc = new TextEncoder()
  if (enc.encode(line).length <= 75) return line
  const out = []
  let cur = ''
  let size = 0
  for (const ch of line) {
    const n = enc.encode(ch).length
    if (size + n > (out.length ? 74 : 75)) {
      out.push(cur)
      cur = ''
      size = 0
    }
    cur += ch
    size += n
  }
  out.push(cur)
  return out.join('\r\n ')
}

/** « 2026-12-14 » + 540 min → « 20261214T090000 » (heure locale flottante). */
export function stamp(date, minutes) {
  const extra = Math.floor(minutes / 1440)
  const d = extra ? addDays(date, extra) : date
  const m = ((minutes % 1440) + 1440) % 1440
  return `${d.replace(/-/g, '')}T${String(Math.floor(m / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}00`
}

/** Durée ISO pour un déclencheur avant l'événement : 90 → « -PT1H30M », 1440 → « -P1D ». */
export function trigger(minutesBefore) {
  if (minutesBefore % 1440 === 0) return `-P${minutesBefore / 1440}D`
  const h = Math.floor(minutesBefore / 60)
  const m = minutesBefore % 60
  return `-PT${h ? `${h}H` : ''}${m || !h ? `${m}M` : ''}`
}

function event({ uid, start, end, summary, description = '', location = '', rrule = '', alarms = [], dtstamp }) {
  const lines = [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeText(summary)}`,
  ]
  if (description) lines.push(`DESCRIPTION:${escapeText(description)}`)
  if (location) lines.push(`LOCATION:${escapeText(location)}`)
  if (rrule) lines.push(`RRULE:${rrule}`)
  for (const a of alarms)
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(a.text || summary)}`, `TRIGGER:${trigger(a.before)}`, 'END:VALARM')
  lines.push('END:VEVENT')
  return lines
}

/**
 * Construit le fichier .ics.
 * @param {object} state
 * @param {{ today: string, now?: Date, t: Function }} opts
 */
export function buildICS(state, { today, now = new Date(), t }) {
  const dtstamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const r = state.settings.reminders || {}
  const lead = r.nextTaskMinutes ?? 5
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SupNum Planner//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${escapeText(t('appName'))}`]

  // Tâches du planning (à partir d'aujourd'hui, non cochées)
  for (const day of state.plan?.days || []) {
    if (day.date < today) continue
    for (const task of day.tasks) {
      if (!task.start || state.completed[task.id]) continue
      const label = task.kind === 'review' ? t('task.review') : task.kind === 'final' ? t('task.final') : task.title
      lines.push(...event({
        uid: `${task.id}@supnum-planner`, dtstamp,
        start: stamp(day.date, toMin(task.start)), end: stamp(day.date, toMin(task.end)),
        summary: `${task.subject} · ${label}`,
        alarms: [{ before: lead }],
      }))
    }
  }

  const deadlines = sortItems(state.items.filter(isDeadline)).filter((i) => i.date >= today)
  const until = deadlines.length ? deadlines[deadlines.length - 1].date : addDays(today, 30)

  for (const it of deadlines) {
    const s = toMin(it.time || '09:00')
    if (it.type === 'exam') {
      const wake = Math.min(toMin(r.wakeTime || '07:00'), s - 120)
      lines.push(...event({
        uid: `${it.id}@supnum-planner`, dtstamp,
        start: stamp(it.date, s), end: stamp(it.date, s + Math.round((it.duration || 2) * 60)),
        summary: `${t('items.types.exam')} · ${it.subject}`,
        // Réveil du matin + rappel 1 h avant
        alarms: [{ before: s - wake, text: t('remind.wakeTitle') }, { before: 60 }],
      }))
    } else {
      lines.push(...event({
        uid: `${it.id}@supnum-planner`, dtstamp,
        start: stamp(it.date, s), end: stamp(it.date, s + 15),
        summary: `${t(`items.types.${it.type}`)} · ${it.title}`,
        description: it.subject,
        // La veille (24 h avant) + 2 h avant
        alarms: [{ before: 1440, text: t('remind.dueTitle') }, { before: 120 }],
      }))
    }
  }

  // Cours : événements hebdomadaires jusqu'à la dernière échéance
  for (const c of state.items.filter((i) => i.type === 'class')) {
    let first = today
    while (weekday(first) !== c.weekday) first = addDays(first, 1)
    lines.push(...event({
      uid: `${c.id}@supnum-planner`, dtstamp,
      start: stamp(first, toMin(c.start)), end: stamp(first, toMin(c.end)),
      summary: `${t('items.types.class')} · ${c.subject}`,
      location: c.room,
      rrule: `FREQ=WEEKLY;BYDAY=${BYDAY[c.weekday]};UNTIL=${until.replace(/-/g, '')}T235959`,
      alarms: [{ before: 10 }],
    }))
  }

  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

/** Propose le fichier au téléchargement (le téléphone l'ouvre avec son calendrier). */
export function downloadICS(content, filename = 'supnum-planner.ics') {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
