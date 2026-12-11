/**
 * Vue « Focus » : minuteur Pomodoro 25/5 avec anneau de progression.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import { translations } from '../i18n/translations.js'
import Icon from '../components/Icon.jsx'
import MethodsLibrary from '../components/MethodsLibrary.jsx'
import { useState } from 'react'

function mmss(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
}

export default function FocusView({ pomodoro, sessionsToday }) {
  const { t } = useI18n()
  const [tab, setTab] = useState('timer')

  // Onglets « Minuteur | Méthodes » (motif ARIA tablist)
  const tabs = [
    ['timer', t('methods.timerTab')],
    ['library', t('methods.libraryTab')],
  ]
  return (
    <div className="space-y-5">
      <div role="tablist" aria-label={t('nav.focus')} className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">
        {tabs.map(([id, label]) => (
          <button
            key={id}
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
        {tab === 'timer' ? <Timer pomodoro={pomodoro} sessionsToday={sessionsToday} /> : <MethodsLibrary />}
      </div>
    </div>
  )
}

/** Minuteur Pomodoro. */
function Timer({ pomodoro, sessionsToday }) {
  const { t, lang } = useI18n()
  const { mode, remaining, running, justFinished, start, pause, reset, skip, total } = pomodoro
  const isWork = mode === 'work'
  const progress = 1 - remaining / total
  const R = 110
  const C = 2 * Math.PI * R
  const started = remaining !== total

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{t('focus.title')}</h1>
        <p className="muted mt-1 text-sm">{t('focus.hint')}</p>
      </div>

      {/* Message de fin de session (annoncé aux lecteurs d'écran) */}
      <div aria-live="polite">
        {justFinished && (
          <p className="animate-fade-up rounded-3xl bg-emerald-50 p-4 text-center font-semibold text-emerald-900 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-100 dark:ring-emerald-400/30">
            {justFinished === 'work' ? t('focus.workDone') : t('focus.breakDone')}
          </p>
        )}
      </div>

      <section className="card flex flex-col items-center py-8">
        <span
          className={`rounded-full px-4 py-1 text-sm font-bold ${
            isWork ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200'
          }`}
        >
          {isWork ? t('focus.work') : t('focus.break')}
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

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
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
          <p className="mt-2 text-lg" aria-hidden="true">
            {'🍅'.repeat(Math.min(sessionsToday, 8))}
          </p>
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
