/**
 * Vue « Focus » : onglets « Minuteur | Méthodes ».
 * Minuteur Pomodoro (durées réglables, pause longue toutes les N sessions).
 * Lancé depuis une tâche (« Commencer »), il affiche la tâche et sa méthode
 * conseillée, mesure le temps réel et propose de cocher la tâche à la fin.
 */
import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { translations } from '../i18n/translations.js'
import Icon from '../components/Icon.jsx'
import MethodsLibrary from '../components/MethodsLibrary.jsx'
import { formatHours } from '../lib/dates.js'
import { METHOD_ICON, methodOf } from '../lib/methods.js'
import { actualMinutes } from '../lib/stats.js'

function mmss(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
}

export default function FocusView(props) {
  const { t } = useI18n()
  const [tab, setTab] = useState('timer')
  const tabs = [
    ['timer', t('methods.timerTab')],
    ['library', t('methods.libraryTab')],
  ]
  const focusMethod = props.focusTask ? methodOf(props.focusTask, props.state.methodOverrides) : undefined

  return (
    <div className="space-y-5">
      {/* Onglets (motif ARIA tablist) */}
      <div role="tablist" aria-label={t('nav.focus')} className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            onClick={() => setTab(id)}
            className={`min-h-[44px] rounded-xl text-sm font-semibold transition ${tab === id ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-950 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-300'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'timer' ? <Timer {...props} /> : <MethodsLibrary highlight={focusMethod} />}
      </div>
    </div>
  )
}

/** Carte de la tâche en cours : méthode conseillée, temps réel / prévu, actions. */
function FocusTaskCard({ task, state, onFinish, onClear }) {
  const { t, lang } = useI18n()
  const m = translations[lang].methods.list[methodOf(task, state.methodOverrides)]
  const real = actualMinutes(state.focusLog, task.id)
  const title = task.kind === 'review' ? `${t('task.review')} · ${task.subject}` : task.title
  return (
    <section className="card space-y-3" aria-labelledby="focus-task-title">
      <p className="muted text-xs font-semibold uppercase tracking-wide">{t('focus.task.title')}</p>
      <h2 id="focus-task-title" className="text-lg font-bold">{title}</h2>
      <p className="muted text-sm">
        {task.subject} · {t('focus.task.spent', { real: formatHours(real / 60, lang), planned: formatHours(task.hours, lang) })}
      </p>
      <details className="rounded-2xl bg-indigo-50 p-3 dark:bg-indigo-500/10">
        <summary className="flex min-h-[32px] cursor-pointer items-center gap-2 text-sm font-semibold text-indigo-900 dark:text-indigo-100">
          <Icon name={METHOD_ICON[methodOf(task, state.methodOverrides)]} size={18} />
          {t('focus.task.method')} : {m.name}
        </summary>
        <p className="mt-2 text-sm text-indigo-900 dark:text-indigo-100">{m.short}</p>
        <ol className="mt-2 list-decimal space-y-1 ps-5 text-sm text-indigo-900/90 dark:text-indigo-100/90">
          {m.steps.map((s) => <li key={s}>{s}</li>)}
        </ol>
      </details>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn bg-emerald-600 text-white hover:bg-emerald-700" onClick={onFinish}>
          <Icon name="check" />
          {t('focus.task.finish')}
        </button>
        <button type="button" className="btn-ghost" onClick={onClear}>{t('focus.task.clear')}</button>
      </div>
    </section>
  )
}

function Timer({ pomodoro, sessionsToday, focusTask, state, actions }) {
  const { t, lang } = useI18n()
  const { mode, remaining, running, justFinished, start, pause, reset, skip, total, workDone, every } = pomodoro
  const [prompt, setPrompt] = useState(false) // proposer de cocher la tâche
  const isWork = mode === 'work'
  const progress = 1 - remaining / total
  const R = 110
  const C = 2 * Math.PI * R
  const started = remaining !== total
  const done = focusTask && Boolean(state.completed[focusTask.id])

  // Fin d'une session de travail sur une tâche → proposer de la cocher.
  useEffect(() => {
    if (justFinished === 'work' && focusTask && !done) setPrompt(true)
  }, [justFinished, focusTask, done])

  const finish = () => {
    pomodoro.pause() // enregistre le temps écoulé
    setPrompt(true)
  }
  const check = () => {
    actions.completeFocusTask()
    setPrompt(false)
  }

  const label = isWork ? t('focus.work') : mode === 'long' ? t('focus.long') : t('focus.short')
  const real = focusTask ? actualMinutes(state.focusLog, focusTask.id) : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{t('focus.title')}</h1>
        <p className="muted mt-1 text-sm">{t('focus.hint', { every })}</p>
      </div>

      {focusTask && !done ? (
        <FocusTaskCard task={focusTask} state={state} onFinish={finish} onClear={actions.clearFocus} />
      ) : (
        !focusTask && <p className="muted text-sm">{t('focus.task.none')}</p>
      )}

      {/* Annonces : fin de session, proposition de cocher (lues par les lecteurs d'écran) */}
      <div aria-live="polite" className="space-y-3">
        {prompt && focusTask && !done && (
          <div className="animate-fade-up rounded-3xl bg-emerald-50 p-4 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:ring-emerald-400/30">
            <p className="font-semibold text-emerald-900 dark:text-emerald-100">
              {t('focus.task.promptTitle', { title: focusTask.kind === 'review' ? t('task.review') : focusTask.title })}
            </p>
            <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-200">
              {t('focus.task.spent', { real: formatHours(real / 60, lang), planned: formatHours(focusTask.hours, lang) })}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn bg-emerald-600 text-white hover:bg-emerald-700" onClick={check}>
                <Icon name="check" />
                {t('focus.task.check')}
              </button>
              <button type="button" className="btn-ghost" onClick={() => setPrompt(false)}>{t('focus.task.later')}</button>
            </div>
          </div>
        )}
        {focusTask && done && (
          <p className="rounded-3xl bg-emerald-50 p-4 text-center font-semibold text-emerald-900 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-100 dark:ring-emerald-400/30">
            {t('focus.task.checked', { real: formatHours(real / 60, lang) })}
          </p>
        )}
        {justFinished && !prompt && !(focusTask && done) && (
          <p className="animate-fade-up rounded-3xl bg-emerald-50 p-4 text-center font-semibold text-emerald-900 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-100 dark:ring-emerald-400/30">
            {justFinished === 'work' ? t('focus.workDone') : t('focus.breakDone')}
          </p>
        )}
      </div>

      <section className="card flex flex-col items-center py-8" aria-label={t('focus.title')}>
        <span
          className={`rounded-full px-4 py-1 text-sm font-bold ${
            isWork ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200'
          }`}
        >
          {label}
        </span>

        {/* Anneau de progression */}
        <div className="relative mt-6 h-64 w-64 max-w-full">
          <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="120" cy="120" r={R} fill="none" strokeWidth="12" className="stroke-slate-200 dark:stroke-slate-800" />
            <circle
              cx="120"
              cy="120"
              r={R}
              fill="none"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - progress)}
              className={`transition-[stroke-dashoffset] duration-300 ${isWork ? 'stroke-indigo-500' : 'stroke-emerald-500'}`}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-6xl font-extrabold tabular-nums tracking-tight" role="timer" aria-live="off" dir="ltr">
              {mmss(remaining)}
            </span>
          </div>
        </div>
        <p className="muted mt-3 text-xs">{t('focus.cycle', { n: Math.min(workDone + (isWork ? 1 : 0), every) || 1, every })}</p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {running ? (
            <button type="button" className="btn-primary min-w-[9rem] py-3 text-base" onClick={pause}>
              <Icon name="pause" />
              {t('focus.pause')}
            </button>
          ) : (
            <button type="button" className="btn-primary min-w-[9rem] py-3 text-base" onClick={start}>
              <Icon name="play" />
              {started ? t('focus.resume') : t('focus.start')}
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={reset} disabled={!started}>
            <Icon name="refresh" />
            {t('focus.reset')}
          </button>
          <button type="button" className="btn-ghost" onClick={skip}>
            <Icon name="skip" className="h-5 w-5 rtl:-scale-x-100" />
            {t('focus.skip')}
          </button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <div className="card text-center">
          <p className="text-4xl font-extrabold tabular-nums text-indigo-600 dark:text-indigo-300">{sessionsToday}</p>
          <p className="muted mt-1 text-sm">{t('focus.sessions')}</p>
          {/* Pastilles de sessions (8 max affichées) */}
          <div className="mt-3 flex justify-center gap-1.5" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} className={`h-2 w-2 rounded-full ${i < sessionsToday ? 'bg-primary' : 'bg-surface-2'}`} />
            ))}
          </div>
        </div>
        <div className="card">
          <p className="text-sm font-bold">{t('focus.tipsTitle')}</p>
          <ul className="muted mt-2 space-y-1 text-sm">
            {translations[lang].focus.tips.map((tip) => (
              <li key={tip}>• {tip}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
