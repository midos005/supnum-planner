/**
 * Vue « Focus » : onglets « Minuteur | Méthodes ».
 * Écran calme et immersif : gros minuteur lisible, trois contrôles,
 * la tâche en cours et sa méthode ; à la fin, proposition de cocher la tâche.
 */
import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { translations } from '../i18n/translations.js'
import Icon from '../components/Icon.jsx'
import MethodsLibrary from '../components/MethodsLibrary.jsx'
import { Button, Card, Segmented, Sheet } from '../ui/index.js'
import { formatHours } from '../lib/dates.js'
import { METHOD_ICON, methodOf } from '../lib/methods.js'
import { actualMinutes } from '../lib/stats.js'

const mmss = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`

export default function FocusView(props) {
  const { t } = useI18n()
  const [tab, setTab] = useState('timer')
  const focusMethod = props.focusTask ? methodOf(props.focusTask, props.state.methodOverrides) : undefined
  return (
    <div className="space-y-5">
      <Segmented
        name="focus-tab"
        cols={2}
        value={tab}
        onChange={setTab}
        options={[
          { value: 'timer', label: t('methods.timerTab'), icon: 'focus' },
          { value: 'library', label: t('methods.libraryTab'), icon: 'chapter' },
        ]}
      />
      <div key={tab} className="animate-fade-up">
        {tab === 'timer' ? <Timer {...props} /> : <MethodsLibrary highlight={focusMethod} />}
      </div>
    </div>
  )
}

/** Tâche en cours : titre, temps réel / prévu, méthode (détail dans un panneau). */
function FocusTask({ task, state, onFinish, onClear }) {
  const { t, lang } = useI18n()
  const [howTo, setHowTo] = useState(false)
  const id = methodOf(task, state.methodOverrides)
  const m = translations[lang].methods.list[id]
  const real = actualMinutes(state.focusLog, task.id)
  const title = task.kind === 'review' ? `${t('task.review')} · ${task.subject}` : task.title
  return (
    <Card className="space-y-4">
      <div>
        <p className="text-caption font-semibold uppercase tracking-wider text-muted">{t('focus.task.title')}</p>
        <p className="mt-1 text-title"><bdi>{title}</bdi></p>
        <p className="tabular mt-0.5 text-small text-muted">
          {task.subject} · {t('focus.task.spent', { real: formatHours(real / 60, lang), planned: formatHours(task.hours, lang) })}
        </p>
      </div>
      <button type="button" onClick={() => setHowTo(true)} className="flex min-h-[48px] w-full items-center gap-3 rounded-control bg-primary-soft px-3 text-start text-primary-soft-fg">
        <Icon name={METHOD_ICON[id]} />
        <span className="min-w-0 flex-1 text-small font-semibold">{m.name}</span>
        <span className="text-caption font-semibold underline underline-offset-2">{t('focus.howTo')}</span>
      </button>
      <div className="flex flex-wrap gap-2">
        <Button variant="success" icon="check" onClick={onFinish}>{t('focus.task.finish')}</Button>
        <Button variant="ghost" onClick={onClear}>{t('focus.task.clear')}</Button>
      </div>
      {howTo && (
        <Sheet title={m.name} description={m.short} onClose={() => setHowTo(false)}>
          <p className="text-small font-semibold">{t('methods.steps')}</p>
          <ol className="mt-2 space-y-2">
            {m.steps.map((s, i) => (
              <li key={s} className="flex gap-3 text-small">
                <span className="tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-caption font-bold text-primary-soft-fg">{i + 1}</span>
                <span className="pt-0.5">{s}</span>
              </li>
            ))}
          </ol>
        </Sheet>
      )}
    </Card>
  )
}

function Timer({ pomodoro, sessionsToday, focusTask, state, actions }) {
  const { t, lang } = useI18n()
  const { mode, remaining, running, justFinished, start, pause, reset, skip, total, workDone, every } = pomodoro
  const [prompt, setPrompt] = useState(false)
  const isWork = mode === 'work'
  const progress = 1 - remaining / total
  const started = remaining !== total
  const done = focusTask && Boolean(state.completed[focusTask.id])
  const real = focusTask ? actualMinutes(state.focusLog, focusTask.id) : 0
  const label = isWork ? t('focus.work') : mode === 'long' ? t('focus.long') : t('focus.short')
  const R = 128
  const C = 2 * Math.PI * R
  const cycle = Math.min(workDone + (isWork ? 1 : 0), every) || 1

  // Fin d'une session de travail sur une tâche → proposer de la cocher.
  useEffect(() => {
    if (justFinished === 'work' && focusTask && !done) setPrompt(true)
  }, [justFinished, focusTask, done])

  return (
    <div className="space-y-5">
      {focusTask && !done && (
        <FocusTask task={focusTask} state={state} onFinish={() => { pomodoro.pause(); setPrompt(true) }} onClear={actions.clearFocus} />
      )}
      {!focusTask && <p className="text-center text-small text-muted">{t('focus.task.none')}</p>}

      {/* Annonces (lecteurs d'écran) */}
      <div aria-live="polite" className="space-y-3">
        {prompt && focusTask && !done && (
          <Card tone="success" className="animate-sheet-up">
            <p className="text-heading">{t('focus.task.promptTitle', { title: focusTask.kind === 'review' ? t('task.review') : focusTask.title })}</p>
            <p className="tabular mt-1 text-small">{t('focus.task.spent', { real: formatHours(real / 60, lang), planned: formatHours(focusTask.hours, lang) })}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="success" icon="check" onClick={() => { actions.completeFocusTask(); setPrompt(false) }}>{t('focus.task.check')}</Button>
              <Button variant="ghost" onClick={() => setPrompt(false)}>{t('focus.task.later')}</Button>
            </div>
          </Card>
        )}
        {focusTask && done && (
          <Card tone="success" className="flex items-center gap-3">
            <Icon name="circle-check" size={24} />
            <p className="text-small font-semibold">{t('focus.task.checked', { real: formatHours(real / 60, lang) })}</p>
          </Card>
        )}
        {justFinished && !prompt && !(focusTask && done) && (
          <p className="rounded-card bg-success-soft p-4 text-center text-small font-semibold text-success-soft-fg">
            {justFinished === 'work' ? t('focus.workDone') : t('focus.breakDone')}
          </p>
        )}
      </div>

      {/* Minuteur */}
      <section aria-label={t('focus.title')} className="flex flex-col items-center py-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-small font-bold ${isWork ? 'bg-primary-soft text-primary-soft-fg' : 'bg-success-soft text-success-soft-fg'}`}>
          <Icon name={isWork ? 'target' : 'coffee'} size={16} />
          {label}
        </span>
        <div className="relative mt-5 aspect-square w-full max-w-[18rem]">
          <svg viewBox="0 0 280 280" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="140" cy="140" r={R} fill="none" strokeWidth="10" className="stroke-surface-2" />
            <circle
              cx="140"
              cy="140"
              r={R}
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - progress)}
              className={`transition-[stroke-dashoffset] duration-slow ease-out ${isWork ? 'stroke-primary' : 'stroke-success'}`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="tabular text-timer" role="timer" aria-live="off" dir="ltr">{mmss(remaining)}</span>
            <span className="mt-3 flex gap-1.5" aria-label={t('focus.cycle', { n: cycle, every })} role="img">
              {Array.from({ length: every }, (_, i) => (
                <span key={i} className={`h-2 w-2 rounded-full ${i < cycle ? (isWork ? 'bg-primary' : 'bg-success') : 'bg-line'}`} />
              ))}
            </span>
          </div>
        </div>

        {/* Contrôles : réinitialiser · démarrer / pause · passer */}
        <div className="mt-6 flex items-center justify-center gap-6">
          <button type="button" onClick={reset} disabled={!started} className="flex h-14 w-14 items-center justify-center rounded-full bg-surface text-fg ring-1 ring-line transition duration-fast hover:bg-surface-2 disabled:opacity-40" aria-label={t('focus.reset')}>
            <Icon name="refresh" size={22} />
          </button>
          <button
            type="button"
            onClick={running ? pause : start}
            className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-fg shadow-fab transition duration-fast active:scale-95"
            aria-label={running ? t('focus.pause') : started ? t('focus.resume') : t('focus.start')}
          >
            <Icon name={running ? 'pause' : 'play'} size={32} strokeWidth={2} />
          </button>
          <button type="button" onClick={skip} className="flex h-14 w-14 items-center justify-center rounded-full bg-surface text-fg ring-1 ring-line transition duration-fast hover:bg-surface-2" aria-label={t('focus.skip')}>
            <Icon name="skip" size={22} />
          </button>
        </div>
        <p className="mt-3 text-small font-semibold text-muted">{running ? t('focus.pause') : started ? t('focus.resume') : t('focus.start')}</p>
      </section>

      {/* Sessions du jour + conseils */}
      <Card className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-soft-fg">
          <Icon name="flame" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="tabular text-heading">{t('focus.today', { n: sessionsToday })}</p>
          <p className="text-caption text-muted">{translations[lang].focus.tips.join(' · ')}</p>
        </div>
      </Card>
    </div>
  )
}
