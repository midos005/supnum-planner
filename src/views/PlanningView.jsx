/**
 * Vue « Planning » : rangée de jours défilable (jour courant mis en avant,
 * examens et rendus marqués par une icône et une couleur), puis le détail
 * du jour choisi : alertes, frise horaire et agenda.
 */
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { Agenda, TimelineBar } from '../components/DayTimeline.jsx'
import Icon from '../components/Icon.jsx'
import { Badge, Button, Card, EmptyState } from '../ui/index.js'
import { formatHours, formatLongDate, formatShortDate, formatTime, intlLocale } from '../lib/dates.js'
import { nowMinutes } from '../lib/time.js'

/** « ven. » et « 11 » pour la pastille d'un jour. */
function dayParts(iso, lang) {
  const d = new Date(`${iso}T12:00:00Z`)
  const loc = intlLocale(lang)
  return {
    wd: new Intl.DateTimeFormat(loc, { weekday: 'short', timeZone: 'UTC' }).format(d).replace('.', ''),
    num: new Intl.DateTimeFormat(loc, { day: 'numeric', timeZone: 'UTC' }).format(d),
  }
}

export default function PlanningView({ state, today, colorOf, actions }) {
  const { t, lang } = useI18n()
  const days = state.plan?.days || []
  const byId = Object.fromEntries(state.items.map((e) => [e.id, e]))
  const initial = days.find((d) => d.date >= today)?.date || days[0]?.date
  const [selected, setSelected] = useState(initial)
  const rowRef = useRef(null)
  const day = days.find((d) => d.date === selected) || days.find((d) => d.date === initial)

  // Faire défiler la rangée jusqu'au jour choisi
  useEffect(() => {
    rowRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [selected])

  if (days.length === 0)
    return (
      <div className="space-y-5">
        <h1 className="text-display">{t('planning.title')}</h1>
        <Card>
          <EmptyState icon="planning" title={t('planning.emptyTitle')} text={t('planning.emptyText')} action={<Button icon="plus" onClick={() => actions.openAdd()}>{t('today.addExam')}</Button>} />
        </Card>
      </div>
    )

  const total = day.tasks.reduce((s, x) => s + x.hours, 0)
  const done = day.tasks.filter((x) => state.completed[x.id]).length

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-display">{t('planning.title')}</h1>
          <p className="mt-1 text-small text-muted">
            {t('planning.subtitle', { hours: formatHours(state.settings.maxHours, lang), date: formatShortDate(state.plan.generatedOn, lang) })}
          </p>
        </div>
        <Button variant="secondary" size="sm" icon="refresh" onClick={actions.replanNow}>{t('planning.regenerate')}</Button>
      </div>

      {/* Rangée de jours */}
      <div ref={rowRef} role="group" aria-label={t('planning.weekLabel')} className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1">
        {days.map((d) => {
          const { wd, num } = dayParts(d.date, lang)
          const isExam = d.examIds.length > 0
          const isDue = (d.dueIds || []).length > 0
          const isToday = d.date === today
          const sel = d.date === day.date
          const allDone = d.tasks.length > 0 && d.tasks.every((x) => state.completed[x.id])
          const extra = [isExam && t('planning.examDay'), isDue && t('planning.dueDay')].filter(Boolean).join(', ')
          return (
            <button
              key={d.date}
              type="button"
              aria-pressed={sel}
              aria-current={isToday ? 'date' : undefined}
              aria-label={`${t('planning.dayLabel', { date: formatLongDate(d.date, lang), n: d.tasks.length })}${extra ? `, ${extra}` : ''}`}
              onClick={() => setSelected(d.date)}
              className={`flex w-14 shrink-0 snap-center flex-col items-center gap-1 rounded-card py-2.5 transition duration-fast ${
                sel ? 'bg-primary text-primary-fg shadow-card' : isExam ? 'bg-danger-soft text-danger-soft-fg' : 'bg-surface text-fg ring-1 ring-line hover:bg-surface-2'
              } ${isToday && !sel ? 'ring-2 ring-primary' : ''}`}
            >
              <span className={`text-micro font-semibold uppercase ${sel ? 'opacity-90' : 'opacity-75'}`}>{wd}</span>
              <span className="tabular text-title leading-none">{num}</span>
              <span className="flex h-4 items-center gap-0.5" aria-hidden="true">
                {isExam ? (
                  <Icon name="exam" size={14} />
                ) : isDue ? (
                  <Icon name="assignment" size={14} className={sel ? '' : 'text-warn'} />
                ) : allDone ? (
                  <Icon name="check" size={14} className={sel ? '' : 'text-success'} />
                ) : (
                  Array.from({ length: Math.min(3, d.tasks.length) }, (_, i) => (
                    <span key={i} className={`h-1.5 w-1.5 rounded-full ${sel ? 'bg-primary-fg' : 'bg-primary'}`} />
                  ))
                )}
              </span>
            </button>
          )
        })}
      </div>

      {/* Détail du jour choisi */}
      <section key={day.date} aria-labelledby="day-detail" className="animate-fade-up space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="day-detail" className="text-title">{formatLongDate(day.date, lang)}</h2>
          {day.tasks.length > 0 && (
            <Badge tone={done === day.tasks.length ? 'success' : 'neutral'} icon="clock">
              <span className="tabular">{done}/{day.tasks.length} · {formatHours(total, lang)}</span>
            </Badge>
          )}
        </div>

        {day.examIds.map((id) => (
          <Card key={id} tone="danger" className="flex items-center gap-3 py-3.5">
            <Icon name="exam" size={22} />
            <p className="text-small font-semibold">{t('planning.exam', { subject: byId[id]?.subject, time: formatTime(byId[id]?.time) })}</p>
          </Card>
        ))}
        {(day.dueIds || []).map((id) => (
          <Card key={id} tone="warn" className="flex items-center gap-3 py-3.5">
            <Icon name={byId[id]?.type || 'assignment'} size={22} />
            <p className="text-small font-semibold">{t('planning.due', { title: byId[id]?.title, time: formatTime(byId[id]?.time) })}</p>
          </Card>
        ))}

        <Card padded={false} className="px-3 pb-3 pt-4">
          {day.tasks.length === 0 && (day.busy || []).length === 0 ? (
            <EmptyState compact icon="leaf" title={t('planning.rest')} text={t('planning.restText')} />
          ) : (
            <div className="space-y-4">
              <div className="px-2">
                <TimelineBar day={day} settings={state.settings} colorOf={colorOf} nowMin={day.date === today ? nowMinutes() : null} />
              </div>
              <Agenda day={day} state={state} colorOf={colorOf} actions={actions} showBreaks />
            </div>
          )}
        </Card>
      </section>
    </div>
  )
}
