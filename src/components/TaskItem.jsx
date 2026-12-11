/**
 * Une tâche du planning avec sa case à cocher (vraie checkbox = accessible au clavier).
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import { formatHours, formatTime } from '../lib/dates.js'
import Icon from './Icon.jsx'

export default function TaskItem({ task, done, color, onToggle }) {
  const { t, lang } = useI18n()
  const isReview = task.kind === 'review'
  const isFinal = task.kind === 'final'
  const title = isReview ? t('task.review') : task.title
  const meta = [
    task.start ? `${formatTime(task.start)}–${formatTime(task.end)}` : null,
    task.subject,
    isFinal ? t('task.final') : null,
    task.session && task.sessions > 1 ? t('task.session', { n: task.session, total: task.sessions }) : null,
    task.part ? t('task.part', { part: task.part, parts: task.parts }) : null,
    formatHours(task.hours, lang),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <li>
      <label
        className={`group flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl p-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
          done ? 'opacity-70' : ''
        }`}
      >
        <input type="checkbox" className="peer sr-only" checked={done} onChange={onToggle} aria-label={t('task.markDone', { title: `${title} (${task.subject})` })} />
        {/* Case visuelle */}
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 transition peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 peer-focus-visible:ring-offset-2 dark:peer-focus-visible:ring-offset-slate-900 ${
            done ? 'animate-pop border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 text-transparent group-hover:border-indigo-400 dark:border-slate-600'
          }`}
          aria-hidden="true"
        >
          <Icon name="check" className="h-4 w-4" strokeWidth={3} />
        </span>
        <span className="h-9 w-1 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className={`block font-semibold ${done ? 'text-slate-500 line-through dark:text-slate-400' : ''}`}>
            {isReview && <span aria-hidden="true">🔁 </span>}
            {isFinal && <span aria-hidden="true">✍️ </span>}
            {title}
          </span>
          <span className="muted block truncate text-sm">{meta}</span>
        </span>
      </label>
    </li>
  )
}
