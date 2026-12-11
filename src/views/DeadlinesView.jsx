/**
 * Vue « Mes échéances » : examens, devoirs, TP et cours.
 * Filtres par type, comptes à rebours, emploi du temps de la semaine,
 * ajout / modification / suppression.
 */
import { useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { translations } from '../i18n/translations.js'
import CountdownCard from '../components/CountdownCard.jsx'
import ItemForm from '../components/ItemForm.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Icon from '../components/Icon.jsx'
import { isDeadline, sortItems } from '../lib/scheduler.js'
import { formatHours, formatShortDate, formatTime, weekdayName } from '../lib/dates.js'

const FILTERS = ['all', 'exam', 'assignment', 'lab', 'class']
const WEEK = [1, 2, 3, 4, 5, 6, 0]

export default function DeadlinesView({ state, today, colorOf, actions }) {
  const { t, lang } = useI18n()
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState(null) // null | 'new' | item
  const [toDelete, setToDelete] = useState(null)

  const show = (type) => filter === 'all' || filter === type
  const deadlines = sortItems(state.items.filter(isDeadline)).filter((i) => show(i.type))
  const upcoming = deadlines.filter((i) => i.date >= today)
  const classes = state.items
    .filter((i) => i.type === 'class' && show('class'))
    .sort((a, b) => WEEK.indexOf(a.weekday) - WEEK.indexOf(b.weekday) || a.start.localeCompare(b.start))
  const nothing = deadlines.length === 0 && classes.length === 0

  const itemName = (i) => (i.type === 'exam' || i.type === 'class' ? i.subject : i.title)

  /** Boutons modifier / supprimer d'un élément. */
  const renderActions = (item) => (
    <div className="flex shrink-0 gap-1">
      <button type="button" className="btn-ghost w-11 px-0" onClick={() => setEditing(item)} aria-label={`${t('exams.edit')} ${itemName(item)}`}>
        <Icon name="edit" />
      </button>
      <button type="button" className="btn-ghost w-11 px-0 text-rose-600 dark:text-rose-400" onClick={() => setToDelete(item)} aria-label={`${t('exams.delete')} ${itemName(item)}`}>
        <Icon name="trash" />
      </button>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold tracking-tight">{t('exams.title')}</h1>
        {!editing && (
          <button type="button" className="btn-primary" onClick={() => setEditing('new')}>
            <Icon name="plus" />
            {t('exams.add')}
          </button>
        )}
      </div>

      {editing && (
        <ItemForm
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? null : editing}
          defaultType={filter === 'all' ? 'exam' : filter}
          today={today}
          onCancel={() => setEditing(null)}
          onSubmit={(item) => {
            editing === 'new' ? actions.addItem(item) : actions.updateItem(item)
            setEditing(null)
          }}
        />
      )}

      {/* Filtres par type */}
      <div role="group" aria-label={t('exams.filter')} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`btn shrink-0 rounded-full px-4 ${
              filter === f
                ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-800'
            }`}
          >
            {f !== 'all' && <Icon name={f} size={16} />}
            {t(`items.plural.${f}`)}
          </button>
        ))}
      </div>

      {/* Comptes à rebours */}
      {upcoming.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {upcoming.map((e) => (
            <CountdownCard key={e.id} exam={e} today={today} color={colorOf(e.subject)} />
          ))}
        </div>
      )}

      {nothing && <p className="card muted text-center">{filter === 'all' ? t('exams.empty') : t('exams.emptyFilter')}</p>}

      {/* Liste détaillée des échéances */}
      {deadlines.length > 0 && (
        <ul className="space-y-3">
          {deadlines.map((e) => (
            <li key={e.id} className={`card ${e.date < today ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-bold">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: colorOf(e.subject) }} aria-hidden="true" />
                    <span className="truncate">{itemName(e)}</span>
                  </p>
                  <p className="muted mt-0.5 text-sm">
                    <Icon name={e.type} size={16} className="-mt-0.5 me-1 inline" />
                    {t(`items.types.${e.type}`)}
                    {e.type !== 'exam' && ` · ${e.subject}`}
                  </p>
                  <p className="muted text-sm">
                    {formatShortDate(e.date, lang)} · {formatTime(e.time)} · {t(`form.diff.${e.difficulty}`)}
                    {e.type !== 'exam' && ` · ${t('exams.estimated', { hours: formatHours(e.hours, lang) })}`}
                  </p>
                </div>
                {renderActions(e)}
              </div>
              {e.type === 'exam' && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {e.chapters.map((c) => (
                    <li key={c.id} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {c.title}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Emploi du temps */}
      {classes.length > 0 && (
        <section aria-labelledby="timetable-title" className="space-y-3">
          <h2 id="timetable-title" className="section-title">{t('exams.timetable')}</h2>
          <ul className="card divide-y divide-slate-100 px-2 py-1 dark:divide-slate-800">
            {classes.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-3 py-3">
                <span className="h-10 w-1 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{c.subject}</p>
                  <p className="muted text-sm">
                    {weekdayName(c.weekday, lang)} · <span dir="ltr">{formatTime(c.start)}–{formatTime(c.end)}</span>
                    {c.room && ` · ${c.room}`}
                  </p>
                </div>
                {renderActions(c)}
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={t('exams.deleteTitle')}
        body={t('exams.deleteBody', { subject: toDelete ? itemName(toDelete) : '' })}
        confirmLabel={t('exams.delete')}
        cancelLabel={t('set.cancel')}
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          actions.deleteItem(toDelete.id)
          setToDelete(null)
        }}
      />
    </div>
  )
}
