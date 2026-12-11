/**
 * Active recall : l'étudiant écrit ses propres questions sur un chapitre,
 * puis l'appli les pose une par une (« Je savais » / « À revoir »).
 * Une question « À revoir » revient en fin de séance et dès aujourd'hui
 * la prochaine fois ; une question sue revient plus tard (1, 3, 7, 14, 30 j).
 * Modale accessible : rendue dans <body>, Échap pour fermer, focus géré.
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../i18n/I18nContext.jsx'
import { answerQuestion, questionQueue } from '../lib/recall.js'
import Icon from './Icon.jsx'

/**
 * @param {Array<{key, title}>} groups   chapitres concernés (1 pour un chapitre, tous pour une révision générale)
 * @param {boolean} startSession          ouvrir directement en mode séance
 */
export default function QuestionsDialog({ groups, questions, today, onChange, onClose, startSession = false }) {
  const { t } = useI18n()
  const editable = groups.length === 1
  const all = groups.flatMap((g) => (questions[g.key] || []).map((q) => ({ ...q, key: g.key })))
  const [text, setText] = useState('')
  const [session, setSession] = useState(null) // { queue: [{id,key}], index, knew, again, requeued: Set }
  const dialogRef = useRef(null)
  const firstRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const previous = document.activeElement
    firstRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onCloseRef.current()
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus?.()
    }
  }, [])

  const begin = () => {
    const queue = questionQueue(all, today).map((q) => ({ id: q.id, key: q.key }))
    setSession({ queue, index: 0, knew: 0, again: 0, requeued: new Set() })
  }
  useEffect(() => {
    if (startSession && all.length) begin()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const add = (e) => {
    e.preventDefault()
    const v = text.trim()
    if (!v) return
    const key = groups[0].key
    onChange(key, [...(questions[key] || []), { id: `q${Date.now().toString(36)}`, text: v, level: 0, due: today }])
    setText('')
  }
  const remove = (q) => onChange(q.key, (questions[q.key] || []).filter((x) => x.id !== q.id))

  const answer = (knew) => {
    const cur = session.queue[session.index]
    const list = questions[cur.key] || []
    onChange(cur.key, list.map((q) => (q.id === cur.id ? answerQuestion(q, knew, today) : q)))
    const queue = [...session.queue]
    const requeued = new Set(session.requeued)
    // « À revoir » : la question revient une fois en fin de séance
    if (!knew && !requeued.has(cur.id)) {
      queue.push(cur)
      requeued.add(cur.id)
    }
    setSession({ ...session, queue, requeued, index: session.index + 1, knew: session.knew + (knew ? 1 : 0), again: session.again + (knew ? 0 : 1) })
  }

  const current = session && session.queue[session.index]
  const currentQ = current && (questions[current.key] || []).find((q) => q.id === current.id)
  const dueCount = all.filter((q) => q.due <= today).length
  const title = groups.length === 1 ? groups[0].title : groups.map((g) => g.title).join(' · ')

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="q-title" className="card relative max-h-[85vh] w-full max-w-md animate-fade-up overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <h2 id="q-title" className="text-lg font-bold">{t('questions.title', { title })}</h2>
          <button ref={firstRef} type="button" className="btn-ghost -me-2 -mt-2 w-11 px-0" onClick={onClose} aria-label={t('questions.close')}>
            <Icon name="close" />
          </button>
        </div>

        {session ? (
          <div className="mt-4" aria-live="polite">
            {currentQ ? (
              <>
                <p className="muted text-sm">{t('questions.progress', { n: session.index + 1, total: session.queue.length })}</p>
                <p className="mt-3 rounded-2xl bg-indigo-50 p-5 text-lg font-semibold text-indigo-950 dark:bg-indigo-500/15 dark:text-indigo-50">{currentQ.text}</p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button type="button" className="btn bg-amber-100 text-amber-950 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-50" onClick={() => answer(false)}>
                    <Icon name="review" size={18} />
                    {t('questions.again')}
                  </button>
                  <button type="button" className="btn bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => answer(true)}>
                    <Icon name="check" size={18} />
                    {t('questions.knew')}
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-4 text-center">
                <p className="text-lg font-semibold">{t('questions.done', { knew: session.knew, again: session.again })}</p>
                <button type="button" className="btn-primary" onClick={onClose}>{t('questions.close')}</button>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-2 space-y-4">
            <p className="muted text-sm">{t('questions.intro')}</p>
            {editable && (
              <form onSubmit={add} className="flex gap-2">
                <label htmlFor="q-new" className="sr-only">{t('questions.label')}</label>
                <input id="q-new" className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('questions.placeholder')} autoComplete="off" />
                <button type="submit" className="btn-primary shrink-0" disabled={!text.trim()}>{t('questions.add')}</button>
              </form>
            )}
            {all.length === 0 ? (
              <p className="muted text-sm">{t('questions.empty')}</p>
            ) : (
              <ul className="space-y-2">
                {all.map((q) => (
                  <li key={q.id} className="flex items-center gap-2 rounded-2xl bg-slate-50 py-1 pe-1 ps-3 dark:bg-slate-800/60">
                    <span className="min-w-0 flex-1 text-sm">{q.text}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${q.due <= today ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-100' : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-100'}`}>
                      {t('questions.level', { n: q.level })}
                    </span>
                    {editable && (
                      <button type="button" className="btn-ghost w-11 shrink-0 px-0 text-rose-600 dark:text-rose-400" onClick={() => remove(q)} aria-label={`${t('questions.delete')} : ${q.text}`}>
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {all.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="muted text-sm">{t('questions.dueNow', { n: dueCount })}</p>
                <button type="button" className="btn-primary" onClick={begin}>{t('questions.start')}</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
