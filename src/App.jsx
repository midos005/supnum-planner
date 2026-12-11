/**
 * Composant racine : état global (sauvegardé dans localStorage), actions,
 * navigation par onglets et minuteur Pomodoro partagé.
 */
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { I18nProvider, makeT } from './i18n/I18nContext.jsx'
import { translations } from './i18n/translations.js'
import Header from './components/Header.jsx'
import BottomNav from './components/BottomNav.jsx'
import Onboarding from './views/Onboarding.jsx'
import TodayView from './views/TodayView.jsx'
import PlanningView from './views/PlanningView.jsx'
import DeadlinesView from './views/DeadlinesView.jsx'
import FocusView from './views/FocusView.jsx'
import SettingsView from './views/SettingsView.jsx'
import { clearState, initialState, loadState, saveState } from './lib/storage.js'
import { isDeadline, PLAN_VERSION, replan, sortItems } from './lib/scheduler.js'
import { buildSampleItems } from './lib/sampleData.js'
import { subjectColor } from './lib/colors.js'
import { ToastProvider } from './ui/index.js'
import { usePrefersDark } from './hooks/usePrefersDark.js'
import { usePomodoro } from './hooks/usePomodoro.js'
import { useToday } from './hooks/useToday.js'
import { useReminders } from './hooks/useReminders.js'
import { showNotification } from './lib/notify.js'
import { nowMinutes } from './lib/time.js'
import { syncRecalls } from './lib/recall.js'
import { methodOf } from './lib/methods.js'

// La vue Stats (Recharts, ~350 ko) n'est chargée qu'à la première ouverture.
const StatsView = lazy(() => import('./views/StatsView.jsx'))

export default function App() {
  const [state, setState] = useState(loadState)
  const [view, setView] = useState('today')
  const [notice, setNotice] = useState('')
  const today = useToday()
  const mainRef = useRef(null)

  // Au démarrage : (re)générer le planning s'il manque ou date d'une ancienne version
  // (ex. utilisateur v1 migré). Les tâches cochées sont conservées par replan().
  useEffect(() => {
    setState((s) =>
      s.items.some(isDeadline) && s.plan?.planVersion !== PLAN_VERSION
        ? { ...s, plan: syncRecalls(replan(s, today, { nowMin: nowMinutes() }), s, today, nowMinutes()) }
        : s,
    )
  }, [today])

  // Sauvegarde automatique à chaque changement.
  useEffect(() => saveState(state), [state])

  // Petit message temporaire (annoncé par aria-live).
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(''), 2500)
    return () => clearTimeout(id)
  }, [notice])

  /** Applique une modification puis régénère le planning. */
  const updateAndReplan = useCallback(
    (fn) =>
      setState((s) => {
        const next = fn(s)
        if (!next.items.some(isDeadline)) return { ...next, plan: null }
        // Planning + séances de rappel (répétition espacée) dans la place restante
        return { ...next, plan: syncRecalls(replan(next, today, { nowMin: nowMinutes() }), next, today, nowMinutes()) }
      }),
    [today],
  )

  const t = useMemo(() => makeT(state.lang), [state.lang])
  const reminders = state.settings.reminders

  // Rappels liés au planning (prochaine tâche, coucher, réveil d'examen, veille de rendu).
  useReminders(state, t, (r) => setNotice(`${r.title} · ${r.body}`))

  /** Notification « système » si l'appli n'est pas au premier plan (sinon le message dans l'appli suffit). */
  const notifyIfHidden = (title, body, tag) => {
    if (document.visibilityState !== 'visible') showNotification(title, { body, tag, lang: state.lang })
  }

  // Tâche suivie dans Focus (lancée avec « Commencer »)
  const [focusTask, setFocusTask] = useState(null)
  const focusRef = useRef(null)
  focusRef.current = focusTask

  // Étude continue : minutes de travail Pomodoro enchaînées sans vraie pause (≥ 15 min).
  const continuous = useRef({ minutes: 0, lastEnd: 0 })

  // Pomodoro : +1 session aujourd'hui à la fin de chaque période de travail.
  const pomodoro = usePomodoro({
    durations: state.settings.pomodoro,
    // Temps réellement passé sur la tâche suivie (chaque tranche de travail écoulée)
    onWorkSegment: (sec) => {
      const task = focusRef.current
      if (!task) return
      setState((s) => ({
        ...s,
        focusLog: [
          ...(s.focusLog || []),
          { date: today, taskId: task.id, itemId: task.itemId, subject: task.subject, method: methodOf(task, s.methodOverrides), minutes: Math.round((sec / 60) * 10) / 10 },
        ],
      }))
    },
    onWorkComplete: () => {
      setState((s) => ({ ...s, pomodoro: { ...s.pomodoro, [today]: (s.pomodoro[today] || 0) + 1 } }))
      if (reminders.pomodoroEnd) notifyIfHidden(t('remind.pomoWorkTitle'), t('remind.pomoWorkBody'), 'pomodoro')
      // Pause conseillée après 90 min d'étude continue
      const now = Date.now()
      const c = continuous.current
      const workMin = state.settings.pomodoro.work
      if (c.lastEnd && now - c.lastEnd - workMin * 60000 > 15 * 60000) c.minutes = 0
      c.minutes += workMin
      c.lastEnd = now
      if (c.minutes >= 90) {
        c.minutes = 0
        if (reminders.break90) {
          setNotice(`${t('remind.break90Title')} ${t('remind.break90Body')}`)
          showNotification(t('remind.break90Title'), { body: t('remind.break90Body'), tag: 'break90', lang: state.lang })
        }
      }
    },
    onBreakComplete: () => {
      if (reminders.pomodoroEnd) notifyIfHidden(t('remind.pomoBreakTitle'), t('remind.pomoBreakBody'), 'pomodoro')
    },
  })

  // Titre de l'onglet = minuteur quand il tourne.
  useEffect(() => {
    const base = translations[state.lang].appName
    if (!pomodoro.running) {
      document.title = base
      return
    }
    const m = String(Math.floor(pomodoro.remaining / 60)).padStart(2, '0')
    const s = String(pomodoro.remaining % 60).padStart(2, '0')
    document.title = `${m}:${s} · ${base}`
  }, [pomodoro.running, pomodoro.remaining, state.lang])

  const actions = useMemo(
    () => ({
      toggleLang: () => setState((s) => ({ ...s, lang: s.lang === 'fr' ? 'ar' : 'fr' })),
      setLang: (lang) => setState((s) => ({ ...s, lang })),
      setName: (name) => setState((s) => ({ ...s, name })),
      setMaxHours: (maxHours) => updateAndReplan((s) => ({ ...s, settings: { ...s.settings, maxHours } })),
      // Réglages du minuteur : pas de replanification nécessaire
      setPomodoro: (patch) => setState((s) => ({ ...s, settings: { ...s.settings, pomodoro: { ...s.settings.pomodoro, ...patch } } })),
      setSettings: (patch) => updateAndReplan((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
      addItem: (item) => updateAndReplan((s) => ({ ...s, items: [...s.items, item] })),
      updateItem: (item) => updateAndReplan((s) => ({ ...s, items: s.items.map((e) => (e.id === item.id ? item : e)) })),
      deleteItem: (id) =>
        updateAndReplan((s) => ({
          ...s,
          items: s.items.filter((e) => e.id !== id),
          // On retire aussi ses tâches cochées (et donc ses statistiques).
          completed: Object.fromEntries(Object.entries(s.completed).filter(([, c]) => c.task.itemId !== id)),
        })),
      finishOnboarding: () => {
        updateAndReplan((s) => ({ ...s, onboarded: true }))
        setView('today')
      },
      loadSample: () => {
        updateAndReplan((s) => ({ ...s, onboarded: true, items: buildSampleItems(today), completed: {} }))
        setView('today')
      },
      replanNow: () => {
        updateAndReplan((s) => s)
        setNotice(translations[state.lang].today.replanDone)
      },
      // Focus : ouvrir le minuteur sur une tâche
      startFocus: (task) => {
        if (focusRef.current?.id !== task.id) pomodoro.restartWork()
        setFocusTask(task)
        setView('focus')
        window.scrollTo({ top: 0 })
      },
      clearFocus: () => {
        pomodoro.flush()
        setFocusTask(null)
      },
      completeFocusTask: () => {
        const task = focusRef.current
        if (task) setState((s) => (s.completed[task.id] ? s : toggleIn(s, task)))
      },
      toggleTask: (task) => setState((s) => toggleIn(s, task)),
      reset: () => {
        clearState()
        setState((s) => ({ ...initialState(), lang: s.lang }))
        setView('today')
      },
      goTo: (v) => setView(v),
      notify: (msg) => setNotice(msg),
      today,
      setMethod: (key, methodId) =>
        setState((s) => {
          const methodOverrides = { ...s.methodOverrides }
          if (methodId) methodOverrides[key] = methodId
          else delete methodOverrides[key]
          return { ...s, methodOverrides }
        }),
      setQuestions: (key, list) => setState((s) => ({ ...s, questions: { ...s.questions, [key]: list } })),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [today, updateAndReplan, state.lang, pomodoro.restartWork, pomodoro.flush],
  )

  // Couleur stable par matière (échéances par date, puis cours).
  const subjects = useMemo(
    () => [...new Set([...sortItems(state.items.filter(isDeadline)), ...state.items.filter((i) => i.type === 'class')].map((e) => e.subject))],
    [state.items],
  )
  const dark = usePrefersDark()
  const colorOf = useCallback((subject) => subjectColor(subjects, subject, dark), [subjects, dark])

  // Changement d'onglet : remonter en haut et placer le focus sur le contenu (clavier / lecteur d'écran).
  const goTo = (v) => {
    setView(v)
    window.scrollTo({ top: 0 })
    requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }))
  }

  const props = { state, today, colorOf, actions }

  /** Coche / décoche une tâche (et synchronise les rappels de répétition espacée). */
  function toggleIn(s, task) {
    const completed = { ...s.completed }
    if (completed[task.id]) delete completed[task.id]
    else completed[task.id] = { task, doneOn: today }
    const next = { ...s, completed }
    return task.kind === 'chapter' ? { ...next, plan: syncRecalls(s.plan, next, today, nowMinutes()) } : next
  }

  return (
    <I18nProvider lang={state.lang}>
      <ToastProvider>
      {!state.onboarded ? (
        <Onboarding state={state} today={today} actions={actions} />
      ) : (
        <>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 dark:focus:bg-slate-900">
            {state.lang === 'ar' ? 'انتقل إلى المحتوى' : 'Aller au contenu'}
          </a>
          <Header
            onToggleLang={actions.toggleLang}
            settingsOpen={view === 'settings'}
            onOpenSettings={() => goTo(view === 'settings' ? 'today' : 'settings')}
          />
          <main id="main" ref={mainRef} tabIndex={-1} className="mx-auto max-w-2xl px-4 pb-28 pt-5 outline-none">
            <div key={view} className="animate-fade-up">
              {view === 'today' && <TodayView {...props} />}
              {view === 'planning' && <PlanningView {...props} />}
              {view === 'exams' && <DeadlinesView {...props} />}
              {view === 'focus' && (
                <FocusView pomodoro={pomodoro} sessionsToday={state.pomodoro[today] || 0} focusTask={focusTask} state={state} actions={actions} />
              )}
              {view === 'stats' && (
                <Suspense fallback={<div className="card h-64 animate-pulse" />}>
                  <StatsView {...props} />
                </Suspense>
              )}
              {view === 'settings' && <SettingsView {...props} />}
            </div>
          </main>
          <BottomNav current={view} onChange={goTo} focusRunning={pomodoro.running} />
        </>
      )}
      {/* Notifications courtes */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4">
        {notice && <p className="animate-fade-up rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-lg dark:bg-white dark:text-slate-900">{notice}</p>}
      </div>
      </ToastProvider>
    </I18nProvider>
  )
}
