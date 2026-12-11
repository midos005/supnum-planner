/**
 * Formulaire d'ajout / modification d'un élément. Les champs changent selon le type :
 *  - Examen : matière, date, heure, durée, difficulté, chapitres
 *  - Devoir / TP : titre, matière, date et heure de rendu, durée estimée, difficulté
 *  - Cours : matière, jour de semaine, début, fin, salle (facultative)
 * Validation en direct (après la première saisie d'un champ, et à l'envoi),
 * messages reliés aux champs (aria-describedby), premier champ en erreur focalisé.
 * Chapitres : ajout avec Entrée, réordonner, supprimer ; leurs identifiants sont
 * conservés pour que les cases déjà cochées restent liées.
 */
import { useId, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { weekdayName } from '../lib/dates.js'
import { toMin } from '../lib/time.js'
import Icon from './Icon.jsx'
import { Button, Input, Segmented, Select } from '../ui/index.js'

const TYPES = ['exam', 'assignment', 'lab', 'class']
const WEEK = [1, 2, 3, 4, 5, 6, 0] // lundi → dimanche

/** Éditeur de chapitres : liste ordonnée + champ « nouveau chapitre ». */
function ChaptersEditor({ id, chapters, onChange }) {
  const { t } = useI18n()
  const [text, setText] = useState('')
  const nextId = () => `c${chapters.reduce((m, c) => Math.max(m, Number(c.id.slice(1)) + 1 || 0), 0)}`
  const add = () => {
    const v = text.trim()
    if (!v) return
    onChange([...chapters, { id: nextId(), title: v }])
    setText('')
  }
  const move = (i, d) => {
    const next = [...chapters]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    onChange(next)
  }
  return (
    <fieldset>
      <legend className="mb-1.5 block text-small font-semibold">{t('form.chapters')}</legend>
      {chapters.length > 0 ? (
        <ol className="mb-2 space-y-1.5">
          {chapters.map((c, i) => (
            <li key={c.id} className="flex items-center gap-1 rounded-control bg-surface-2 py-1 pe-1 ps-3">
              <span className="tabular w-5 shrink-0 text-caption font-bold text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-small font-medium">{c.title}</span>
              <button type="button" className="flex h-11 w-9 items-center justify-center rounded-control text-muted hover:bg-line disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('form.moveUp', { title: c.title })}>
                <Icon name="up" size={16} />
              </button>
              <button type="button" className="flex h-11 w-9 items-center justify-center rounded-control text-muted hover:bg-line disabled:opacity-30" disabled={i === chapters.length - 1} onClick={() => move(i, 1)} aria-label={t('form.moveDown', { title: c.title })}>
                <Icon name="down" size={16} />
              </button>
              <button type="button" className="flex h-11 w-11 items-center justify-center rounded-control text-danger hover:bg-danger-soft" onClick={() => onChange(chapters.filter((x) => x.id !== c.id))} aria-label={t('form.removeChapter', { title: c.title })}>
                <Icon name="trash" size={16} />
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mb-2 text-caption text-muted">{t('form.chaptersEmpty')}</p>
      )}
      <div className="flex items-start gap-2">
        <Input
          id={id}
          label={t('form.newChapter')}
          labelHidden
          fieldClass="flex-1"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
          placeholder={t('form.chapterPlaceholder')}
          hint={t('form.chaptersHint')}
          autoComplete="off"
          enterKeyHint="done"
        />
        <Button variant="soft" size="icon" className="rounded-control" onClick={add} disabled={!text.trim()} aria-label={t('form.addChapter')}>
          <Icon name="plus" />
        </Button>
      </div>
    </fieldset>
  )
}

export default function ItemForm({ initial, today, onSubmit, onCancel, defaultType = 'exam', bare = false }) {
  const { t, lang } = useI18n()
  const uid = useId()
  const formRef = useRef(null)
  const [type, setType] = useState(initial?.type || defaultType || 'exam')
  const [v, setV] = useState({
    subject: initial?.subject || '',
    title: initial?.title || '',
    date: initial?.date || '',
    time: initial?.time || ((initial?.type || defaultType) === 'exam' || !defaultType ? '09:00' : '18:00'),
    duration: initial?.duration ?? 2,
    hours: initial?.hours ?? 3,
    difficulty: initial?.difficulty || 2,
    weekday: initial?.weekday ?? 1,
    start: initial?.start || '08:00',
    end: initial?.end || '10:00',
    room: initial?.room || '',
  })
  const [chapters, setChapters] = useState(initial?.chapters || [])
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const isTask = type === 'assignment' || type === 'lab'
  const f = (name) => `${uid}-${name}`
  const set = (patch) => {
    setV((cur) => ({ ...cur, ...patch }))
    setTouched((cur) => ({ ...cur, ...Object.fromEntries(Object.keys(patch).map((k) => [k, true])) }))
  }

  // Validation (recalculée à chaque saisie)
  const errors = {}
  if (!v.subject.trim()) errors.subject = t('form.errSubject')
  if (type === 'class') {
    if (toMin(v.end) <= toMin(v.start)) errors.end = t('form.errTimes')
  } else {
    if (!v.date || v.date < today) errors.date = t('form.errDate')
    if (isTask) {
      if (!v.title.trim()) errors.title = t('form.errTitle')
      const h = Number(v.hours)
      if (!(h >= 0.5 && h <= 40)) errors.hours = t('form.errHours')
    }
  }
  const show = (k) => (touched[k] || submitted ? errors[k] : undefined)

  const submit = (e) => {
    e.preventDefault()
    setSubmitted(true)
    const first = Object.keys(errors)[0]
    if (first) {
      formRef.current?.querySelector(`#${CSS.escape(f(first))}`)?.focus()
      return
    }
    const id = initial?.id || `${type}-${Date.now().toString(36)}`
    if (type === 'class')
      return onSubmit({ id, type, subject: v.subject.trim(), weekday: Number(v.weekday), start: v.start, end: v.end, room: v.room.trim() })
    if (type === 'exam')
      return onSubmit({
        id, type, subject: v.subject.trim(), date: v.date, time: v.time || '09:00',
        duration: Math.max(0.5, Number(v.duration) || 2), difficulty: v.difficulty,
        chapters: chapters.length ? chapters : [{ id: 'c0', title: t('form.defaultChapter') }],
      })
    return onSubmit({ id, type, title: v.title.trim(), subject: v.subject.trim(), date: v.date, time: v.time || '18:00', hours: Math.round(Number(v.hours) * 2) / 2, difficulty: v.difficulty })
  }

  return (
    <form ref={formRef} onSubmit={submit} className={bare ? 'space-y-5' : 'space-y-5 rounded-card bg-surface p-5 ring-1 ring-line'} noValidate>
      {!bare && <h2 className="text-title">{initial ? t('form.editTitle') : t('form.addTitle')}</h2>}

      {/* Le type n'est modifiable qu'à la création */}
      {!initial && (
        <Segmented
          name={f('type')}
          legend={t('form.type')}
          cols={4}
          value={type}
          onChange={(nt) => {
            setType(nt)
            setV((cur) => ({ ...cur, time: nt === 'exam' ? '09:00' : '18:00' }))
          }}
          options={TYPES.map((x) => ({ value: x, label: t(`items.types.${x}`), icon: x }))}
        />
      )}

      {isTask && (
        <Input id={f('title')} label={t('form.title')} value={v.title} onChange={(e) => set({ title: e.target.value })} placeholder={t('form.titlePlaceholder')} error={show('title')} autoComplete="off" />
      )}
      <Input id={f('subject')} label={t('form.subject')} value={v.subject} onChange={(e) => set({ subject: e.target.value })} placeholder={t('form.subjectPlaceholder')} error={show('subject')} autoComplete="off" />

      {type === 'class' ? (
        <>
          <Select id={f('weekday')} label={t('form.weekday')} value={v.weekday} onChange={(e) => set({ weekday: Number(e.target.value) })}>
            {WEEK.map((d) => <option key={d} value={d}>{weekdayName(d, lang)}</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input id={f('start')} type="time" dir="ltr" label={t('form.start')} value={v.start} onChange={(e) => set({ start: e.target.value })} />
            <Input id={f('end')} type="time" dir="ltr" label={t('form.end')} value={v.end} onChange={(e) => set({ end: e.target.value })} error={show('end')} />
          </div>
          <Input id={f('room')} label={t('form.room')} value={v.room} onChange={(e) => set({ room: e.target.value })} placeholder={t('form.roomPlaceholder')} autoComplete="off" />
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Input id={f('date')} type="date" dir="ltr" min={today} label={isTask ? t('form.dueDate') : t('form.date')} value={v.date} onChange={(e) => set({ date: e.target.value })} error={show('date')} />
            <Input id={f('time')} type="time" dir="ltr" label={isTask ? t('form.dueTime') : t('form.time')} value={v.time} onChange={(e) => set({ time: e.target.value })} />
          </div>
          <Input
            id={f('hours')}
            type="number"
            inputMode="decimal"
            min={0.5}
            max={isTask ? 40 : 8}
            step={0.5}
            label={isTask ? t('form.hours') : t('form.duration')}
            value={isTask ? v.hours : v.duration}
            onChange={(e) => set(isTask ? { hours: e.target.value } : { duration: e.target.value })}
            error={isTask ? show('hours') : undefined}
          />
          <Segmented
            name={f('diff')}
            legend={t('form.difficulty')}
            size="lg"
            value={v.difficulty}
            onChange={(d) => set({ difficulty: d })}
            options={[1, 2, 3].map((d) => ({ value: d, label: t(`form.diff.${d}`), dots: d }))}
          />
          {type === 'exam' && <ChaptersEditor id={f('chapter')} chapters={chapters} onChange={setChapters} />}
        </>
      )}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        {onCancel && <Button variant="ghost" onClick={onCancel}>{t('form.cancel')}</Button>}
        <Button type="submit" size="lg" icon={initial ? 'check' : 'plus'}>{initial ? t('form.save') : t('form.add')}</Button>
      </div>
    </form>
  )
}
