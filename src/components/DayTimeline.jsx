/**
 * Frise horaire d'une journée + agenda chronologique.
 *  - TimelineBar : barre proportionnelle (début → fin de journée) :
 *    cours en gris, examen en rouge, tâches dans la couleur de la matière,
 *    pauses en vert pâle. Décorative : l'agenda en dessous porte l'information.
 *  - Agenda : liste chronologique des cours, examens, tâches (cochables) et pauses.
 * En arabe, la frise se lit de droite à gauche (inset-inline-start).
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import { formatTime } from '../lib/dates.js'
import { toMin } from '../lib/time.js'
import { windowOf } from '../lib/slots.js'
import TaskItem from './TaskItem.jsx'

/** Bornes affichées : fenêtre d'étude élargie aux cours / examens qui débordent. */
function range(day, settings) {
  const win = windowOf(settings)
  let start = win.start
  let end = win.end
  for (const b of day.busy || []) {
    start = Math.min(start, toMin(b.start))
    end = Math.max(end, toMin(b.end))
  }
  return { start: Math.floor(start / 60) * 60, end: Math.ceil(end / 60) * 60 }
}

export function TimelineBar({ day, settings, colorOf }) {
  const { start, end } = range(day, settings)
  const span = Math.max(60, end - start)
  const pos = (s, e) => ({
    insetInlineStart: `${((toMin(s) - start) / span) * 100}%`,
    width: `${Math.max(0.8, ((toMin(e) - toMin(s)) / span) * 100)}%`,
  })
  const hours = []
  for (let h = start; h <= end; h += 120) hours.push(h)

  return (
    <div aria-hidden="true" className="px-3">
      <div className="relative h-5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        {(day.busy || []).map((b, i) => (
          <span
            key={`b${i}`}
            className={`absolute inset-y-0 ${b.kind === 'exam' ? 'bg-rose-500/80' : 'bg-slate-400/70 dark:bg-slate-500/80'}`}
            style={pos(b.start, b.end)}
          />
        ))}
        {(day.breaks || []).map((b, i) => (
          <span key={`p${i}`} className="absolute inset-y-0 bg-emerald-200 dark:bg-emerald-400/40" style={pos(b.start, b.end)} />
        ))}
        {day.tasks.filter((t) => t.start).map((t) => (
          <span key={t.id} className="absolute inset-y-0.5 rounded-sm" style={{ ...pos(t.start, t.end), backgroundColor: colorOf(t.subject) }} />
        ))}
      </div>
      <div className="relative mt-1 h-4 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
        {hours.map((h) => (
          <span key={h} className="absolute -translate-x-1/2 rtl:translate-x-1/2" style={{ insetInlineStart: `${((h - start) / span) * 100}%` }}>
            {h / 60}h
          </span>
        ))}
      </div>
    </div>
  )
}

/** Ligne non cochable (cours, examen, pause). */
function Row({ kind, start, end, title, meta }) {
  const styles = {
    class: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    exam: 'bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:text-rose-200',
    pause: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200',
  }
  return (
    <li className={`mx-1 flex items-center gap-3 rounded-2xl px-3 ${kind === 'pause' ? 'py-1.5 text-xs' : 'py-2.5 text-sm'} ${styles[kind]}`}>
      <span className="w-[5.5rem] shrink-0 font-semibold tabular-nums" dir="ltr">
        {formatTime(start)}–{formatTime(end)}
      </span>
      <span className="min-w-0 flex-1 truncate font-medium">
        {title}
        {meta && <span className="opacity-80"> · {meta}</span>}
      </span>
    </li>
  )
}

/**
 * Agenda chronologique d'une journée.
 * @param {boolean} showBreaks afficher les pauses (vue Aujourd'hui)
 */
export function Agenda({ day, state, colorOf, actions, showBreaks = false }) {
  const { t } = useI18n()
  const entries = [
    ...(day.busy || []).map((b) => ({ type: b.kind, at: b.start, b })),
    ...day.tasks.map((task) => ({ type: 'task', at: task.start || '99:99', task })),
    ...(showBreaks ? (day.breaks || []).map((b) => ({ type: 'pause', at: b.start, b })) : []),
  ].sort((a, b) => a.at.localeCompare(b.at))

  return (
    <ul className="space-y-1">
      {entries.map((e) => {
        if (e.type === 'task')
          return (
            <TaskItem
              key={e.task.id}
              task={e.task}
              done={Boolean(state.completed[e.task.id])}
              color={colorOf(e.task.subject)}
              onToggle={() => actions.toggleTask(e.task)}
              actions={actions}
              state={state}
            />
          )
        if (e.type === 'pause')
          return <Row key={`p${e.at}`} kind="pause" start={e.b.start} end={e.b.end} title={`☕ ${t('timeline.pause')}`} />
        return (
          <Row
            key={`${e.type}${e.b.itemId}${e.at}`}
            kind={e.type}
            start={e.b.start}
            end={e.b.end}
            title={`${e.type === 'exam' ? '📝' : '🎓'} ${e.b.subject}`}
            meta={e.type === 'exam' ? t('timeline.examBlock') : e.b.room}
          />
        )
      })}
    </ul>
  )
}
