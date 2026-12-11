/**
 * Vue « Planning » : tous les jours jusqu'au dernier examen, jours d'examen en rouge.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import { Agenda, TimelineBar } from '../components/DayTimeline.jsx'
import Icon from '../components/Icon.jsx'
import { formatHours, formatShortDate, formatTime } from '../lib/dates.js'

export default function PlanningView({ state, today, colorOf, actions }) {
  const { t, lang } = useI18n()
  const days = state.plan?.days || []
  const examById = Object.fromEntries(state.items.map((e) => [e.id, e]))

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{t('planning.title')}</h1>
          {state.plan && (
            <p className="muted mt-1 text-sm">
              {t('planning.subtitle', { hours: formatHours(state.settings.maxHours, lang), date: formatShortDate(state.plan.generatedOn, lang) })}
            </p>
          )}
        </div>
        {state.items.length > 0 && (
          <button type="button" className="btn-soft shrink-0" onClick={actions.replanNow}>
            <Icon name="refresh" />
            {t('planning.regenerate')}
          </button>
        )}
      </div>

      {days.length === 0 && <p className="card muted text-center">{t('planning.empty')}</p>}

      <ol className="space-y-4">
        {days.map((day) => {
          const isExam = day.examIds.length > 0
          const isToday = day.date === today
          const total = day.tasks.reduce((s, x) => s + x.hours, 0)
          return (
            <li
              key={day.date}
              className={`card animate-fade-up px-2 py-4 ${
                isExam ? 'bg-rose-50 ring-2 ring-rose-300 dark:bg-rose-500/10 dark:ring-rose-500/50' : ''
              } ${isToday ? 'ring-2 ring-indigo-400 dark:ring-indigo-400' : ''}`}
              aria-current={isToday ? 'date' : undefined}
            >
              <div className="flex items-center justify-between px-3">
                <h2 className={`font-bold ${isExam ? 'text-rose-700 dark:text-rose-300' : ''}`}>
                  {formatShortDate(day.date, lang)}
                  {isToday && (
                    <span className="ms-2 rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white dark:bg-indigo-500">
                      {t('planning.today')}
                    </span>
                  )}
                </h2>
                {total > 0 && <span className="muted text-sm tabular-nums">{formatHours(total, lang)}</span>}
              </div>

              {/* Bandeau examen */}
              {day.examIds.map((id) => (
                <p key={id} className="mx-3 mt-2 rounded-2xl bg-rose-600 px-3 py-2 text-sm font-bold text-white dark:bg-rose-500">
                  <Icon name="exam" size={16} className="-mt-0.5 me-1.5 inline" />
                  {t('planning.exam', { subject: examById[id]?.subject, time: formatTime(examById[id]?.time) })}
                </p>
              ))}

              {/* Bandeau rendu de devoir / TP */}
              {(day.dueIds || []).map((id) => (
                <p key={id} className="mx-3 mt-2 rounded-2xl bg-amber-100 px-3 py-2 text-sm font-bold text-amber-950 dark:bg-amber-500/25 dark:text-amber-50">
                  <Icon name="assignment" size={16} className="-mt-0.5 me-1.5 inline" />
                  {t('planning.due', { title: examById[id]?.title, time: formatTime(examById[id]?.time) })}
                </p>
              ))}

              {(day.tasks.length > 0 || (day.busy || []).length > 0) && (
                <div className="mt-3 space-y-2">
                  <TimelineBar day={day} settings={state.settings} colorOf={colorOf} />
                  <Agenda day={day} state={state} colorOf={colorOf} actions={actions} />
                </div>
              )}
              {day.tasks.length === 0 && !isExam && <p className="muted mt-2 px-3 text-sm">{t('planning.rest')}</p>}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
