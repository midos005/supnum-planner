/**
 * Formulaire d'ajout / modification d'un examen :
 * matière, date, heure, difficulté (1 à 3) et chapitres (un par ligne).
 */
import { useId, useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'

export default function ExamForm({ initial, today, onSubmit, onCancel }) {
  const { t } = useI18n()
  const uid = useId()
  const [subject, setSubject] = useState(initial?.subject || '')
  const [date, setDate] = useState(initial?.date || '')
  const [time, setTime] = useState(initial?.time || '09:00')
  const [difficulty, setDifficulty] = useState(initial?.difficulty || 2)
  const [chapters, setChapters] = useState((initial?.chapters || []).join('\n'))
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    if (!subject.trim()) return setError(t('form.errSubject'))
    if (!date || date < today) return setError(t('form.errDate'))
    const list = chapters
      .split('\n')
      .map((c) => c.trim())
      .filter(Boolean)
    onSubmit({
      id: initial?.id || `exam-${Date.now().toString(36)}`,
      subject: subject.trim(),
      date,
      time: time || '09:00',
      difficulty,
      chapters: list.length ? list : [t('form.defaultChapter')],
    })
  }

  return (
    <form onSubmit={submit} className="card animate-fade-up space-y-4" noValidate>
      <h2 className="section-title">{initial ? t('form.editTitle') : t('form.addTitle')}</h2>

      <div>
        <label htmlFor={`${uid}-subject`} className="label">
          {t('form.subject')}
        </label>
        <input
          id={`${uid}-subject`}
          className="input"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder={t('form.subjectPlaceholder')}
          autoComplete="off"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${uid}-date`} className="label">
            {t('form.date')}
          </label>
          <input id={`${uid}-date`} type="date" className="input" min={today} value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div>
          <label htmlFor={`${uid}-time`} className="label">
            {t('form.time')}
          </label>
          <input id={`${uid}-time`} type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
      </div>

      {/* Difficulté : groupe de boutons radio stylés */}
      <fieldset>
        <legend className="label">{t('form.difficulty')}</legend>
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((d) => (
            <label
              key={d}
              className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-2xl px-2 text-sm font-semibold ring-1 transition focus-within:ring-2 focus-within:ring-indigo-500 ${
                difficulty === d
                  ? 'bg-indigo-600 text-white ring-indigo-600 dark:bg-indigo-500'
                  : 'bg-slate-100 text-slate-700 ring-transparent hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <input type="radio" name={`${uid}-diff`} value={d} checked={difficulty === d} onChange={() => setDifficulty(d)} className="sr-only" />
              <span aria-hidden="true">{'●'.repeat(d)}</span>
              <span>{t(`form.diff.${d}`)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={`${uid}-chapters`} className="label">
          {t('form.chapters')}
        </label>
        <textarea
          id={`${uid}-chapters`}
          className="input min-h-[120px] resize-y"
          value={chapters}
          onChange={(e) => setChapters(e.target.value)}
          placeholder={t('form.chaptersPlaceholder')}
          aria-describedby={`${uid}-hint`}
        />
        <p id={`${uid}-hint`} className="muted mt-1 text-xs">
          {t('form.chaptersHint')}
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-200">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <button type="button" className="btn-ghost" onClick={onCancel}>
            {t('form.cancel')}
          </button>
        )}
        <button type="submit" className="btn-primary">
          {initial ? t('form.save') : t('form.add')}
        </button>
      </div>
    </form>
  )
}
