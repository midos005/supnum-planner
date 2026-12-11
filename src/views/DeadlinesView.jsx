/**
 * Vue « Mes échéances » : examens, devoirs, TP et cours.
 * Filtres par type (pastilles), comptes à rebours, liste détaillée,
 * emploi du temps ; modification dans le panneau « Ajouter »,
 * suppression immédiate avec « Annuler » dans le toast.
 */
import { useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import CountdownCard from '../components/CountdownCard.jsx'
import Icon from '../components/Icon.jsx'
import { Badge, Button, Card, Chip, EmptyState } from '../ui/index.js'
import { isDeadline, sortItems } from '../lib/scheduler.js'
import { formatHours, formatShortDate, formatTime, weekdayName } from '../lib/dates.js'

const FILTERS = ['all', 'exam', 'assignment', 'lab', 'class']
const WEEK = [1, 2, 3, 4, 5, 6, 0]

export default function DeadlinesView({ state, today, colorOf, actions }) {
  const { t, lang } = useI18n()
  const [filter, setFilter] = useState('all')

  const show = (type) => filter === 'all' || filter === type
  const deadlines = sortItems(state.items.filter(isDeadline)).filter((i) => show(i.type))
  const upcoming = deadlines.filter((i) => i.date >= today)
  const classes = state.items
    .filter((i) => i.type === 'class' && show('class'))
    .sort((a, b) => WEEK.indexOf(a.weekday) - WEEK.indexOf(b.weekday) || a.start.localeCompare(b.start))
  const nothing = deadlines.length === 0 && classes.length === 0
  const name = (i) => (i.type === 'assignment' || i.type === 'lab' ? i.title : i.subject)

  const itemActions = (item) => (
    <div className="flex shrink-0">
      <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-fg" onClick={() => actions.openEdit(item)} aria-label={`${t('exams.edit')} ${name(item)}`}>
        <Icon name="edit" size={18} />
      </button>
      <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full text-danger hover:bg-danger-soft" onClick={() => actions.deleteItem(item.id)} aria-label={`${t('exams.delete')} ${name(item)}`}>
        <Icon name="trash" size={18} />
      </button>
    </div>
  )

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-display">{t('exams.title')}</h1>
        <Button icon="plus" onClick={() => actions.openAdd(filter === 'all' ? undefined : filter)}>{t('exams.add')}</Button>
      </div>

      {/* Filtres par type */}
      <div role="group" aria-label={t('exams.filter')} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((f) => (
          <Chip key={f} selected={filter === f} icon={f === 'all' ? undefined : f} onClick={() => setFilter(f)}>
            {t(`items.plural.${f}`)}
          </Chip>
        ))}
      </div>

      {upcoming.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {upcoming.map((e) => <CountdownCard key={e.id} exam={e} today={today} color={colorOf(e.subject)} />)}
        </div>
      )}

      {nothing && (
        <Card>
          <EmptyState
            icon={filter === 'all' ? 'inbox' : filter}
            title={filter === 'all' ? t('exams.empty') : t('exams.emptyFilter')}
            action={<Button variant="soft" icon="plus" onClick={() => actions.openAdd(filter === 'all' ? undefined : filter)}>{t('exams.add')}</Button>}
          />
        </Card>
      )}

      {deadlines.length > 0 && (
        <ul className="space-y-3">
          {deadlines.map((e) => (
            <Card as="li" key={e.id} className={`py-4 ${e.date < today ? 'opacity-60' : ''}`}>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2" style={{ color: colorOf(e.subject) }}>
                  <Icon name={e.type} size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-heading">{name(e)}</p>
                  <p className="text-caption text-muted">
                    {t(`items.types.${e.type}`)}
                    {e.type !== 'exam' && ` · ${e.subject}`}
                  </p>
                  <p className="tabular mt-1.5 flex items-center gap-1.5 text-caption font-medium">
                    <Icon name="planning" size={14} className="text-muted" />
                    {formatShortDate(e.date, lang)} · {formatTime(e.time)} ·{' '}
                    {e.type === 'exam' ? t('exams.chapters', { n: e.chapters.length }) : t('exams.estimated', { hours: formatHours(e.hours, lang) })}
                  </p>
                  <Badge className="mt-2" tone={e.difficulty === 3 ? 'danger' : e.difficulty === 2 ? 'warn' : 'success'}>{t(`form.diff.${e.difficulty}`)}</Badge>
                </div>
                {itemActions(e)}
              </div>
            </Card>
          ))}
        </ul>
      )}

      {classes.length > 0 && (
        <section aria-labelledby="timetable-title" className="space-y-3">
          <h2 id="timetable-title" className="text-heading">{t('exams.timetable')}</h2>
          <Card padded={false} as="ul" className="divide-y divide-line">
            {classes.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2 pe-2 ps-4">
                <Icon name="class" className="text-muted" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-small font-semibold">{c.subject}</p>
                  <p className="tabular text-caption text-muted">
                    {weekdayName(c.weekday, lang)} · <span dir="ltr">{formatTime(c.start)}–{formatTime(c.end)}</span>
                    {c.room && ` · ${c.room}`}
                  </p>
                </div>
                {itemActions(c)}
              </li>
            ))}
          </Card>
        </section>
      )}
    </div>
  )
}
