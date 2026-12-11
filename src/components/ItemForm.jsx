/**
 * Formulaire d'ajout / modification d'un élément. Les champs changent selon le type :
 *  - Examen : matière, date, heure, durée, difficulté, chapitres (un par ligne)
 *  - Devoir / TP : titre, matière, date et heure de rendu, durée estimée, difficulté
 *  - Cours : matière, jour de semaine, début, fin, salle (facultative)
 */
import { useId, useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { translations } from '../i18n/translations.js'
import { weekdayName } from '../lib/dates.js'
import { toMin } from '../lib/time.js'

const TYPES = ['exam', 'assignment', 'lab', 'class']
// Ordre des jours affiché : lundi → dimanche
const WEEK = [1, 2, 3, 4, 5, 6, 0]

/** Choix segmenté accessible (vrais boutons radio). */
function Segmented({ name, legend, options, value, onChange, cols = 3 }) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className={`grid gap-2 ${cols === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-2 text-sm font-semibold ring-1 transition focus-within:ring-2 focus-within:ring-indigo-500 ${
              value === o.value
                ? 'bg-indigo-600 text-white ring-indigo-600 dark:bg-indigo-500'
                : 'bg-slate-100 text-slate-700 ring-transparent hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.icon && <span aria-hidden="true">{o.icon}</span>}
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Garde l'identifiant des chapitres existants (les cases cochées restent liées). */
function toChapters(text, previous = []) {
  const used = new Set()
  let next = previous.reduce((m, c) => Math.max(m, Number(c.id.slice(1)) + 1 || 0), 0)
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((title) => {
      const same = previous.find((c) => c.title === title && !used.has(c.id))
      const id = same ? same.id : `c${next++}`
      used.add(id)
      return { id, title }
    })
}

export default function ItemForm({ initial, today, onSubmit, onCancel, defaultType = 'exam' }) {
  const { t, lang } = useI18n()
  const uid = useId()
  const [type, setType] = useState(initial?.type || defaultType)
  const [subject, setSubject] = useState(initial?.subject || '')
  const [title, setTitle] = useState(initial?.title || '')
  const [date, setDate] = useState(initial?.date || '')
  const [time, setTime] = useState(initial?.time || (defaultType === 'exam' ? '09:00' : '18:00'))
  const [duration, setDuration] = useState(initial?.duration ?? 2)
  const [hours, setHours] = useState(initial?.hours ?? 3)
  const [difficulty, setDifficulty] = useState(initial?.difficulty || 2)
  const [chapters, setChapters] = useState((initial?.chapters || []).map((c) => c.title).join('\n'))
  const [weekday, setWeekday] = useState(initial?.weekday ?? 1)
  const [start, setStart] = useState(initial?.start || '08:00')
  const [end, setEnd] = useState(initial?.end || '10:00')
  const [room, setRoom] = useState(initial?.room || '')
  const [error, setError] = useState('')

  const isTask = type === 'assignment' || type === 'lab'
  const field = (name) => `${uid}-${name}`

  const submit = (e) => {
    e.preventDefault()
    const id = initial?.id || `${type}-${Date.now().toString(36)}`
    if (!subject.trim()) return setError(t('form.errSubject'))
    if (type === 'class') {
      if (toMin(end) <= toMin(start)) return setError(t('form.errTimes'))
      return onSubmit({ id, type, subject: subject.trim(), weekday: Number(weekday), start, end, room: room.trim() })
    }
    if (!date || date < today) return setError(t('form.errDate'))
    if (type === 'exam') {
      const list = toChapters(chapters, initial?.chapters)
      return onSubmit({
        id, type, subject: subject.trim(), date, time: time || '09:00',
        duration: Math.max(0.5, Number(duration) || 2), difficulty,
        chapters: list.length ? list : [{ id: 'c0', title: t('form.defaultChapter') }],
      })
    }
    if (!title.trim()) return setError(t('form.errTitle'))
    const h = Number(hours)
    if (!(h >= 0.5 && h <= 40)) return setError(t('form.errHours'))
    return onSubmit({ id, type, title: title.trim(), subject: subject.trim(), date, time: time || '18:00', hours: Math.round(h * 2) / 2, difficulty })
  }

  const typeOptions = TYPES.map((v) => ({ value: v, label: t(`items.types.${v}`), icon: translations[lang].items.icons[v] }))

  return (
    <form onSubmit={submit} className="card animate-fade-up space-y-4" noValidate>
      <h2 className="section-title">{initial ? t('form.editTitle') : t('form.addTitle')}</h2>

      {/* Le type n'est modifiable qu'à la création */}
      {!initial && (
        <Segmented name={field('type')} legend={t('form.type')} options={typeOptions} value={type} onChange={(v) => { setType(v); setTime(v === 'exam' ? '09:00' : '18:00'); setError('') }} cols={4} />
      )}

      {isTask && (
        <div>
          <label htmlFor={field('title')} className="label">{t('form.title')}</label>
          <input id={field('title')} className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('form.titlePlaceholder')} autoComplete="off" />
        </div>
      )}

      <div>
        <label htmlFor={field('subject')} className="label">{t('form.subject')}</label>
        <input id={field('subject')} className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={t('form.subjectPlaceholder')} autoComplete="off" required />
      </div>

      {type === 'class' ? (
        <>
          <div>
            <label htmlFor={field('weekday')} className="label">{t('form.weekday')}</label>
            <select id={field('weekday')} className="input" value={weekday} onChange={(e) => setWeekday(Number(e.target.value))}>
              {WEEK.map((d) => <option key={d} value={d}>{weekdayName(d, lang)}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={field('start')} className="label">{t('form.start')}</label>
              <input id={field('start')} type="time" className="input" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div>
              <label htmlFor={field('end')} className="label">{t('form.end')}</label>
              <input id={field('end')} type="time" className="input" value={end} onChange={(e) => setEnd(e.target.value)} />
            </div>
          </div>
          <div>
            <label htmlFor={field('room')} className="label">{t('form.room')}</label>
            <input id={field('room')} className="input" value={room} onChange={(e) => setRoom(e.target.value)} placeholder={t('form.roomPlaceholder')} autoComplete="off" />
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={field('date')} className="label">{isTask ? t('form.dueDate') : t('form.date')}</label>
              <input id={field('date')} type="date" className="input" min={today} value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div>
              <label htmlFor={field('time')} className="label">{isTask ? t('form.dueTime') : t('form.time')}</label>
              <input id={field('time')} type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>

          <div>
            <label htmlFor={field('hours')} className="label">{isTask ? t('form.hours') : t('form.duration')}</label>
            <input
              id={field('hours')}
              type="number"
              inputMode="decimal"
              min={0.5}
              max={isTask ? 40 : 8}
              step={0.5}
              className="input"
              value={isTask ? hours : duration}
              onChange={(e) => (isTask ? setHours(e.target.value) : setDuration(e.target.value))}
            />
          </div>

          <Segmented
            name={field('diff')}
            legend={t('form.difficulty')}
            options={[1, 2, 3].map((d) => ({ value: d, label: t(`form.diff.${d}`), icon: '●'.repeat(d) }))}
            value={difficulty}
            onChange={setDifficulty}
          />

          {type === 'exam' && (
            <div>
              <label htmlFor={field('chapters')} className="label">{t('form.chapters')}</label>
              <textarea
                id={field('chapters')}
                className="input min-h-[120px] resize-y"
                value={chapters}
                onChange={(e) => setChapters(e.target.value)}
                placeholder={t('form.chaptersPlaceholder')}
                aria-describedby={field('hint')}
              />
              <p id={field('hint')} className="muted mt-1 text-xs">{t('form.chaptersHint')}</p>
            </div>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 dark:bg-rose-500/15 dark:text-rose-200">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <button type="button" className="btn-ghost" onClick={onCancel}>{t('form.cancel')}</button>
        )}
        <button type="submit" className="btn-primary">{initial ? t('form.save') : t('form.add')}</button>
      </div>
    </form>
  )
}
