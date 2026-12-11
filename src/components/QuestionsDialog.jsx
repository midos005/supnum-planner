/**
 * Active recall : l'étudiant écrit ses propres questions sur un chapitre,
 * puis l'appli les pose une par une (« Je savais » / « À revoir »).
 * Une question « À revoir » revient en fin de séance et dès aujourd'hui
 * la prochaine fois ; une question sue revient plus tard (1, 3, 7, 14, 30 j).
 */
import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { answerQuestion, questionQueue } from '../lib/recall.js'
import Icon from './Icon.jsx'
import { Badge, Button, EmptyState, Input, ProgressBar, Sheet } from '../ui/index.js'

/**
 * @param {Array<{key, title}>} groups   chapitres concernés (1 pour un chapitre, tous pour une révision générale)
 * @param {boolean} startSession          ouvrir directement en mode séance
 */
export default function QuestionsDialog({ groups, questions, today, onChange, onClose, startSession = false }) {
  const { t } = useI18n()
  const editable = groups.length === 1
  const all = groups.flatMap((g) => (questions[g.key] || []).map((q) => ({ ...q, key: g.key })))
  const [text, setText] = useState('')
  const [session, setSession] = useState(null) // { queue: [{id,key}], index, knew, again, requeued }

  const begin = () => setSession({ queue: questionQueue(all, today).map((q) => ({ id: q.id, key: q.key })), index: 0, knew: 0, again: 0, requeued: new Set() })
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
    onChange(cur.key, (questions[cur.key] || []).map((q) => (q.id === cur.id ? answerQuestion(q, knew, today) : q)))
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

  return (
    <Sheet title={t('questions.title', { title })} description={session ? undefined : t('questions.intro')} onClose={onClose}>
      {session ? (
        <div aria-live="polite" className="pb-2">
          {currentQ ? (
            <>
              <div className="flex items-center justify-between text-caption font-semibold text-muted">
                <span className="tabular">{t('questions.progress', { n: session.index + 1, total: session.queue.length })}</span>
              </div>
              <ProgressBar className="mt-2" value={session.index / session.queue.length} label={t('questions.progress', { n: session.index + 1, total: session.queue.length })} />
              <p key={current.id + session.index} className="mt-5 animate-fade-up rounded-card bg-primary-soft p-6 text-title text-primary-soft-fg">{currentQ.text}</p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <Button variant="secondary" size="lg" icon="review" onClick={() => answer(false)}>{t('questions.again')}</Button>
                <Button variant="success" size="lg" icon="check" onClick={() => answer(true)}>{t('questions.knew')}</Button>
              </div>
            </>
          ) : (
            <EmptyState icon="party" title={t('questions.done', { knew: session.knew, again: session.again })} action={<Button onClick={onClose}>{t('questions.close')}</Button>} />
          )}
        </div>
      ) : (
        <div className="space-y-4 pb-2">
          {editable && (
            <form onSubmit={add} className="flex items-start gap-2">
              <Input id="q-new" label={t('questions.label')} labelHidden fieldClass="flex-1" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('questions.placeholder')} autoComplete="off" />
              <Button type="submit" disabled={!text.trim()}>{t('questions.add')}</Button>
            </form>
          )}
          {all.length === 0 ? (
            <EmptyState compact icon="question" title={t('questions.empty')} />
          ) : (
            <ul className="space-y-2">
              {all.map((q) => (
                <li key={q.id} className="flex items-center gap-2 rounded-control bg-surface-2 py-1 pe-1 ps-3">
                  <span className="min-w-0 flex-1 py-2 text-small">{q.text}</span>
                  <Badge tone={q.due <= today ? 'warn' : 'success'}>{t('questions.level', { n: q.level })}</Badge>
                  {editable && (
                    <button type="button" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-danger hover:bg-danger-soft" onClick={() => remove(q)} aria-label={`${t('questions.delete')} : ${q.text}`}>
                      <Icon name="trash" size={16} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {all.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-small text-muted">{t('questions.dueNow', { n: dueCount })}</p>
              <Button icon="play" onClick={begin}>{t('questions.start')}</Button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  )
}
