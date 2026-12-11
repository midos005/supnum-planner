/**
 * Une tâche du planning (compacte) :
 *  - vraie case à cocher (clavier, lecteur d'écran), coche animée ;
 *  - titre, horaire, matière, durée, méthode conseillée ;
 *  - bouton « Commencer » (ouvre Focus) et options repliables
 *    (choix de la méthode, questions d'auto-questionnement).
 */
import { useId, useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { translations } from '../i18n/translations.js'
import { formatHours, formatTime } from '../lib/dates.js'
import { METHOD_ICON, METHOD_IDS, methodKey, methodOf, suggestMethod } from '../lib/methods.js'
import Icon from './Icon.jsx'
import QuestionsDialog from './QuestionsDialog.jsx'
import { Select } from '../ui/index.js'

export default function TaskItem({ task, done, color, onToggle, state, actions }) {
  const { t, lang } = useI18n()
  const uid = useId()
  const [open, setOpen] = useState(false)
  const [questionsOpen, setQuestionsOpen] = useState(false)
  const list = translations[lang].methods.list

  const isReview = task.kind === 'review'
  const isFinal = task.kind === 'final'
  const isRecall = task.kind === 'recall'
  const title = isReview ? `${t('task.review')} · ${task.subject}` : task.title
  const meta = [
    isReview ? null : task.subject,
    isFinal ? t('task.final') : null,
    isRecall ? t('task.recall', { n: task.offset }) : null,
    task.session && task.sessions > 1 ? t('task.session', { n: task.session, total: task.sessions }) : null,
    task.part ? t('task.part', { part: task.part, parts: task.parts }) : null,
    formatHours(task.hours, lang),
  ].filter(Boolean)

  const suggestion = suggestMethod(task)
  const method = methodOf(task, state?.methodOverrides)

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
    <li className="rounded-control transition duration-fast hover:bg-surface-2/60">
      <div className="flex items-center gap-1 pe-1">
        <label className="flex min-h-[60px] min-w-0 flex-1 cursor-pointer items-center gap-3 py-2 ps-2">
          <input
            type="checkbox"
            className="peer sr-only"
            checked={done}
            onChange={onToggle}
            aria-label={t('task.markDone', { title: `${title}${isReview ? '' : ` (${task.subject})`}` })}
          />
          <span
            aria-hidden="true"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition duration-base ease-out peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface ${
              done ? 'animate-pop border-success bg-success text-success-fg' : 'border-line text-transparent hover:border-primary'
            }`}
          >
            <Icon name="check" size={16} strokeWidth={3} />
          </span>
          <span className="w-1 self-stretch rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className={`flex items-center gap-1.5 text-small font-semibold ${done ? 'text-muted line-through' : 'text-fg'}`}>
              {(isReview || isFinal || isRecall) && <Icon name={task.kind} size={16} className="text-muted" />}
              <span className="truncate" dir="auto">{title}</span>
            </span>
            <span className="tabular block truncate text-caption text-muted">
              {/* Heures isolées en LTR : « 14:30–16:30 » reste lisible en arabe */}
              {task.start && <bdi dir="ltr">{formatTime(task.start)}–{formatTime(task.end)}</bdi>}
              {task.start && ' · '}
              {meta.join(' · ')}
            </span>
            {!done && (
              <span className="mt-0.5 flex items-center gap-1 text-caption font-medium text-primary">
                <Icon name={METHOD_ICON[method]} size={14} />
                {list[method].name}
              </span>
            )}
          </span>
        </label>
        {!done && actions?.startFocus && (
          <button
            type="button"
            onClick={() => actions.startFocus(task)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-soft-fg transition duration-fast hover:bg-primary hover:text-primary-fg"
            aria-label={t('task.startLabel', { title })}
          >
            <Icon name="play" size={18} />
          </button>
        )}
        {state && actions && !done && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={`${uid}-opts`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition duration-fast hover:bg-surface-2 hover:text-fg"
            aria-label={t('task.options', { title })}
          >
            <Icon name="chevron-down" className={`transition duration-base ${open ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>

      {open && !done && (
        <div id={`${uid}-opts`} className="flex animate-fade-up flex-wrap items-end gap-2 pb-3 pe-3 ps-[3.25rem]">
          <Select
            id={`${uid}-method`}
            label={t('methods.method')}
            fieldClass="min-w-[12rem] flex-1"
            value={method}
            onChange={(e) => actions.setMethod(methodKey(task), e.target.value === suggestion.primary ? null : e.target.value)}
          >
            {METHOD_IDS.map((id) => (
              <option key={id} value={id}>
                {list[id].name}
                {id === suggestion.primary ? ` (${t('methods.suggested')})` : ''}
              </option>
            ))}
          </Select>
          {groups.length > 0 && (
            <button
              type="button"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control bg-surface-2 px-3 text-small font-semibold hover:bg-line"
              onClick={() => setQuestionsOpen(true)}
            >
              <Icon name="question" size={18} />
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
