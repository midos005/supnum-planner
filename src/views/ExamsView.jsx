/**
 * Vue « Examens » : comptes à rebours + gestion (ajout, modification, suppression).
 */
import { useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import CountdownCard from '../components/CountdownCard.jsx'
import ExamForm from '../components/ExamForm.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Icon from '../components/Icon.jsx'
import { sortExams } from '../lib/scheduler.js'
import { formatShortDate, formatTime } from '../lib/dates.js'

export default function ExamsView({ state, today, colorOf, actions }) {
  const { t, lang } = useI18n()
  const [editing, setEditing] = useState(null) // null | 'new' | exam
  const [toDelete, setToDelete] = useState(null)
  const exams = sortExams(state.exams)
  const upcoming = exams.filter((e) => e.date >= today)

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
        <ExamForm
          initial={editing === 'new' ? null : editing}
          today={today}
          onCancel={() => setEditing(null)}
          onSubmit={(exam) => {
            editing === 'new' ? actions.addExam(exam) : actions.updateExam(exam)
            setEditing(null)
          }}
        />
      )}

      {/* Comptes à rebours */}
      {upcoming.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {upcoming.map((e) => (
            <CountdownCard key={e.id} exam={e} today={today} color={colorOf(e.subject)} />
          ))}
        </div>
      )}

      {/* Liste détaillée */}
      {exams.length === 0 ? (
        <p className="card muted text-center">{t('exams.empty')}</p>
      ) : (
        <ul className="space-y-3">
          {exams.map((e) => (
            <li key={e.id} className={`card ${e.date < today ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-bold">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: colorOf(e.subject) }} aria-hidden="true" />
                    <span className="truncate">{e.subject}</span>
                  </p>
                  <p className="muted mt-0.5 text-sm">
                    {formatShortDate(e.date, lang)} · {formatTime(e.time)} · {t(`form.diff.${e.difficulty}`)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button type="button" className="btn-ghost w-11 px-0" onClick={() => setEditing(e)} aria-label={`${t('exams.edit')} ${e.subject}`}>
                    <Icon name="edit" />
                  </button>
                  <button type="button" className="btn-ghost w-11 px-0 text-rose-600 dark:text-rose-400" onClick={() => setToDelete(e)} aria-label={`${t('exams.delete')} ${e.subject}`}>
                    <Icon name="trash" />
                  </button>
                </div>
              </div>
              <ul className="mt-3 flex flex-wrap gap-2">
                {e.chapters.map((c, i) => (
                  <li key={i} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {c}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={t('exams.deleteTitle')}
        body={t('exams.deleteBody', { subject: toDelete?.subject })}
        confirmLabel={t('exams.delete')}
        cancelLabel={t('set.cancel')}
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          actions.deleteExam(toDelete.id)
          setToDelete(null)
        }}
      />
    </div>
  )
}
