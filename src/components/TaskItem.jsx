/**
 * Une tâche du planning :
 *  - vraie case à cocher (accessible au clavier) avec titre, horaire, matière, durée ;
 *  - ligne d'actions : méthode d'apprentissage (suggérée, modifiable)
 *    et questions d'auto-questionnement pour les chapitres et rappels.
 */
import { useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { translations } from '../i18n/translations.js'
import { formatHours, formatTime } from '../lib/dates.js'
import { METHOD_IDS, methodKey, methodOf, suggestMethod } from '../lib/methods.js'
import Icon from './Icon.jsx'
import QuestionsDialog from './QuestionsDialog.jsx'

export default function TaskItem({ task, done, color, onToggle, state, actions }) {
  const { t, lang } = useI18n()
  const [questionsOpen, setQuestionsOpen] = useState(false)
  const list = translations[lang].methods.list

  const isReview = task.kind === 'review'
  const isFinal = task.kind === 'final'
  const isRecall = task.kind === 'recall'
  const title = isReview ? t('task.review') : task.title
  const meta = [
    task.start ? `${formatTime(task.start)}–${formatTime(task.end)}` : null,
    task.subject,
    isFinal ? t('task.final') : null,
    isRecall ? t('task.recall', { n: task.offset }) : null,
    task.session && task.sessions > 1 ? t('task.session', { n: task.session, total: task.sessions }) : null,
    task.part ? t('task.part', { part: task.part, parts: task.parts }) : null,
    formatHours(task.hours, lang),
  ]
    .filter(Boolean)
    .join(' · ')

  // Méthode suggérée / choisie
  const suggestion = suggestMethod(task)
  const method = methodOf(task, state?.methodOverrides)
  const uid = `m-${task.id}`

  // Questions : un chapitre (ou le chapitre d'un rappel) ; la révision générale reprend tout l'examen.
  const item = state?.items.find((i) => i.id === task.itemId)
  const groups =
    item?.type === 'exam'
      ? isReview
        ? item.chapters.map((c) => ({ key: `${item.id}:${c.id}`, title: c.title }))
        : [{ key: `${item.id}:${isRecall ? task.chapterId : task.pieceId}`, title: task.title }]
      : []
  const qCount = groups.reduce((n, g) => n + (state?.questions?.[g.key]?.length || 0), 0)

  return (
    <li className="rounded-2xl transition hover:bg-slate-50 dark:hover:bg-slate-800/60">
      <label className={`group flex min-h-[56px] cursor-pointer items-center gap-3 p-3 pb-1 ${done ? 'opacity-70' : ''}`}>
        <input type="checkbox" className="peer sr-only" checked={done} onChange={onToggle} aria-label={t('task.markDone', { title: `${title} (${task.subject})` })} />
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 transition peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 peer-focus-visible:ring-offset-2 dark:peer-focus-visible:ring-offset-slate-900 ${
            done ? 'animate-pop border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 text-transparent group-hover:border-indigo-400 dark:border-slate-600'
          }`}
          aria-hidden="true"
        >
          <Icon name="check" className="h-4 w-4" strokeWidth={3} />
        </span>
        <span className="h-9 w-1 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className={`block font-semibold ${done ? 'text-slate-500 line-through dark:text-slate-400' : ''}`}>
            {(isReview || isFinal || isRecall) && <Icon name={task.kind} size={16} className="-mt-0.5 me-1.5 inline text-muted" />}
            {title}
          </span>
          <span className="muted block truncate text-sm">{meta}</span>
        </span>
      </label>

      {state && actions && (
        <div className="flex flex-wrap items-center gap-2 pb-2 pe-3 ps-[4.25rem]">
          <label htmlFor={uid} className="sr-only">{`${t('methods.method')} · ${title}`}</label>
          <select
            id={uid}
            value={method}
            onChange={(e) => actions.setMethod(methodKey(task), e.target.value === suggestion.primary ? null : e.target.value)}
            className="min-h-[44px] max-w-full truncate rounded-full border-0 bg-indigo-50 py-1 pe-8 ps-3 text-xs font-semibold text-indigo-800 ring-1 ring-inset ring-indigo-100 focus:ring-2 focus:ring-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-100 dark:ring-indigo-400/20"
          >
            {METHOD_IDS.map((id) => (
              <option key={id} value={id}>
                {list[id].name}
                {id === suggestion.primary ? ` (${t('methods.suggested')})` : ''}
              </option>
            ))}
          </select>
          {method === suggestion.primary && suggestion.secondary && (
            <span className="muted text-xs">{t('methods.plus', { name: list[suggestion.secondary].name })}</span>
          )}
          {!done && actions.startFocus && (
            <button
              type="button"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              onClick={() => actions.startFocus(task)}
              aria-label={t('task.startLabel', { title })}
            >
              <Icon name="play" className="h-4 w-4" />
              {t('task.start')}
            </button>
          )}
          {groups.length > 0 && (
            <button
              type="button"
              className="min-h-[44px] rounded-full bg-slate-100 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              onClick={() => setQuestionsOpen(true)}
            >
              <Icon name="question" size={16} className="-mt-0.5 me-1 inline" />
              {t('questions.button', { n: qCount })}
            </button>
          )}
        </div>
      )}

      {questionsOpen && (
        <QuestionsDialog
          groups={groups}
          questions={state.questions || {}}
          today={actions.today}
          onChange={actions.setQuestions}
          onClose={() => setQuestionsOpen(false)}
          startSession={(isRecall || isReview) && qCount > 0}
        />
      )}
    </li>
  )
}
