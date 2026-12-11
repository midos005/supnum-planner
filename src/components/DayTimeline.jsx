/**
 * Frise horaire d'une journée + agenda chronologique.
 *  - TimelineBar : barre proportionnelle (cours en gris, examen en rouge atténué,
 *    tâches dans la couleur de la matière, pauses et pause repas en vert pâle). Décorative :
 *    l'agenda en dessous porte l'information.
 *  - Agenda : cours, examens, tâches (cochables) et pauses, dans l'ordre.
 * En arabe, la frise se lit de droite à gauche (inset-inline-start).
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import { formatTime } from '../lib/dates.js'
import { toMin } from '../lib/time.js'
import { windowOf } from '../lib/slots.js'
import TaskItem from './TaskItem.jsx'
import Icon from './Icon.jsx'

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

export function TimelineBar({ day, settings, colorOf, nowMin }) {
  const { start, end } = range(day, settings)
  const span = Math.max(60, end - start)
  const pos = (s, e) => ({
    insetInlineStart: `${((toMin(s) - start) / span) * 100}%`,
    width: `${Math.max(0.8, ((toMin(e) - toMin(s)) / span) * 100)}%`,
  })
  const hours = []
  for (let h = start; h <= end; h += 120) hours.push(h)
  const showNow = nowMin != null && nowMin > start && nowMin < end

  return (
    <div aria-hidden="true">
      <div className="relative h-6 overflow-hidden rounded-full bg-surface-2">
        {(day.busy || []).map((b, i) => (
          <span key={`b${i}`} className={`absolute inset-y-0 ${{ exam: 'bg-danger/35', meal: 'bg-success/25' }[b.kind] || 'bg-muted/35'}`} style={pos(b.start, b.end)} />
        ))}
        {(day.breaks || []).map((b, i) => (
          <span key={`p${i}`} className="absolute inset-y-0 bg-success/25" style={pos(b.start, b.end)} />
        ))}
        {day.tasks.filter((t) => t.start).map((t) => (
          <span key={t.id} className="absolute inset-y-1 rounded-[4px]" style={{ ...pos(t.start, t.end), backgroundColor: colorOf(t.subject) }} />
        ))}
        {showNow && <span className="absolute inset-y-0 w-0.5 bg-fg" style={{ insetInlineStart: `${((nowMin - start) / span) * 100}%` }} />}
      </div>
      <div className="tabular relative mt-1 h-4 text-micro text-muted">
        {hours.map((h) => (
          <span key={h} className="absolute -translate-x-1/2 rtl:translate-x-1/2" style={{ insetInlineStart: `${((h - start) / span) * 100}%` }}>
            {h / 60}h
          </span>
        ))}
      </div>
    </div>
  )
}

/** Ligne non cochable (cours, examen, pause, pause repas). */
function Row({ kind, start, end, title, meta }) {
  const styles = {
    class: 'bg-surface-2 text-fg',
    exam: 'bg-danger-soft text-danger-soft-fg',
    pause: 'text-success',
    meal: 'text-success',
  }
  const icon = { class: 'class', exam: 'exam', pause: 'coffee', meal: 'meal' }[kind]
  const light = kind === 'pause' || kind === 'meal'
  return (
    <li className={`flex items-center gap-3 rounded-control px-3 ${light ? 'min-h-[32px] text-caption' : 'min-h-[48px] text-small'} ${styles[kind]}`}>
      <Icon name={icon} size={light ? 14 : 18} className={light ? '' : 'opacity-80'} />
      <span className="min-w-0 flex-1 truncate font-semibold">
        <bdi>{title}</bdi>
        {meta && <span className="font-normal opacity-80"> · {meta}</span>}
      </span>
      <span className="tabular shrink-0 font-medium opacity-90" dir="ltr">
        {formatTime(start)}–{formatTime(end)}
      </span>
    </li>
  )
}

/**
 * Agenda chronologique d'une journée.
 * @param {boolean} showBreaks afficher les pauses
 * @param {Function} filter    garder seulement certaines tâches (ex. non faites)
 */
export function Agenda({ day, state, colorOf, actions, showBreaks = false, filter = () => true }) {
  const { t } = useI18n()
  const entries = [
    ...(day.busy || []).map((b) => ({ type: b.kind, at: b.start, b })),
    ...day.tasks.filter(filter).map((task) => ({ type: 'task', at: task.start || '99:99', task })),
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
        if (e.type === 'pause') return <Row key={`p${e.at}`} kind="pause" start={e.b.start} end={e.b.end} title={t('timeline.pause')} />
        if (e.type === 'meal') return <Row key={`m${e.at}`} kind="meal" start={e.b.start} end={e.b.end} title={t('timeline.meal')} />
        return (
          <Row
            key={`${e.type}${e.b.itemId}${e.at}`}
            kind={e.type}
            start={e.b.start}
            end={e.b.end}
            title={e.b.subject}
            meta={e.type === 'exam' ? t('timeline.examBlock') : e.b.room}
          />
        )
      })}
    </ul>
  )
}
