/**
 * Composant racine : état global (sauvegardé dans localStorage), actions,
 * navigation (4 onglets + bouton « Ajouter » + « Plus »), minuteur Pomodoro
 * partagé, toasts de confirmation avec « Annuler ».
 */
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { I18nProvider, makeT } from './i18n/I18nContext.jsx'
import { translations } from './i18n/translations.js'
import Header from './components/Header.jsx'
import BottomNav from './components/BottomNav.jsx'
import AddSheet from './components/AddSheet.jsx'
import MoreView from './views/MoreView.jsx'
import Celebration from './three/Celebration.jsx'
import BackgroundMotif from './components/BackgroundMotif.jsx'
import ChunkBoundary from './components/ChunkBoundary.jsx'
import { flushSync } from 'react-dom'
import Onboarding from './views/Onboarding.jsx'
import TodayView from './views/TodayView.jsx'
import PlanningView from './views/PlanningView.jsx'
import DeadlinesView from './views/DeadlinesView.jsx'
import FocusView from './views/FocusView.jsx'
import SettingsView from './views/SettingsView.jsx'
import { clearState, initialState, loadState, saveState } from './lib/storage.js'
import { isDeadline, PLAN_VERSION, replan, sortItems } from './lib/scheduler.js'
import { buildSampleItems, SAMPLE_NAME } from './lib/sampleData.js'
import { subjectColor } from './lib/colors.js'
import { Button, EmptyState, PageSkeleton, useToast } from './ui/index.js'
import { tasksForDate } from './lib/stats.js'
import { usePrefersDark } from './hooks/usePrefersDark.js'
import { usePomodoro } from './hooks/usePomodoro.js'
import { useToday } from './hooks/useToday.js'
import { useReminders } from './hooks/useReminders.js'
import { showNotification } from './lib/notify.js'
import { nowMinutes } from './lib/time.js'
import { syncRecalls } from './lib/recall.js'
import { methodOf } from './lib/methods.js'

// La vue Stats (Recharts, ~350 ko) n'est chargée qu'à la première ouverture.

export default function App() {
  const [state, setState] = useState(loadState)
  const [view, setView] = useState('today')
  const [add, setAdd] = useState(null) // panneau « Ajouter / Modifier » : { initial?, type? }
  const [celebrate, setCelebrate] = useState(false) // célébration 3D de fin de journée
  const toast = useToast()
  const setNotice = useCallback((message) => toast.show({ message }), [toast])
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
      setLang: (lang) => setState((s) => ({ ...s, lang })),
      setName: (name) => setState((s) => ({ ...s, name })),
      setMaxHours: (maxHours) => updateAndReplan((s) => ({ ...s, settings: { ...s.settings, maxHours } })),
      // Réglages du minuteur : pas de replanification nécessaire
      setPomodoro: (patch) => setState((s) => ({ ...s, settings: { ...s.settings, pomodoro: { ...s.settings.pomodoro, ...patch } } })),
      setSettings: (patch) => updateAndReplan((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
      addItem: (item) => updateAndReplan((s) => ({ ...s, items: [...s.items, item] })),
      updateItem: (item) => updateAndReplan((s) => ({ ...s, items: s.items.map((e) => (e.id === item.id ? item : e)) })),
      // Suppression immédiate + toast « Annuler » (restaure l'élément, ses tâches cochées et le planning)
      deleteItem: (id) => {
        const cur = stateRef.current
        const snapshot = { items: cur.items, completed: cur.completed, plan: cur.plan }
        const it = cur.items.find((e) => e.id === id)
        const name = it ? (it.type === 'assignment' || it.type === 'lab' ? it.title : it.subject) : ''
        updateAndReplan((s) => ({
          ...s,
          items: s.items.filter((e) => e.id !== id),
          // On retire aussi ses tâches cochées (et donc ses statistiques).
          completed: Object.fromEntries(Object.entries(s.completed).filter(([, c]) => c.task.itemId !== id)),
        }))
        const tr = makeT(cur.lang)
        toast.show({
          message: tr('toast.deleted', { name }),
          action: { label: tr('common.undo'), onClick: () => setState((s) => ({ ...s, ...snapshot })) },
        })
      },
      openAdd: (type) => setAdd({ type }),
      openEdit: (item) => setAdd({ initial: item }),
      finishOnboarding: () => {
        updateAndReplan((s) => ({ ...s, onboarded: true }))
        setView('today')
      },
      loadSample: () => {
        // Prénom d'exemple seulement si l'étudiant n'en a pas encore saisi.
        updateAndReplan((s) => ({ ...s, onboarded: true, name: s.name || SAMPLE_NAME[s.lang] || SAMPLE_NAME.fr, items: buildSampleItems(today), completed: {} }))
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
      toggleTask: (task) => {
        const wasDone = Boolean(stateRef.current.completed[task.id])
        setState((s) => toggleIn(s, task))
        const tr = makeT(stateRef.current.lang)
        if (wasDone) {
          // Décocher : toast avec « Annuler » (recoche la tâche)
          toast.show({ message: tr('toast.unchecked'), action: { label: tr('common.undo'), onClick: () => setState((s) => (s.completed[task.id] ? s : toggleIn(s, task))) } })
        } else {
          // Retour tactile court (si l'appareil le permet)
          try { navigator.vibrate?.(12) } catch { /* non disponible */ }
          // Dernière tâche du jour cochée → félicitations
          const todays = tasksForDate(stateRef.current.plan, today)
          if (task.date === today && todays.length > 0 && todays.every((x) => x.id === task.id || stateRef.current.completed[x.id])) {
            toast.show({ message: tr('toast.dayDone') })
            setCelebrate(true)
          }
        }
      },
      reset: () => {
        clearState()
        setState((s) => ({ ...initialState(), lang: s.lang }))
        setView('today')
      },
      goTo: (v) => {
        setView(v)
        window.scrollTo({ top: 0 })
      },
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

  // Statistiques (avec Recharts) chargées à la demande et non pré-cachées : hors ligne avant
  // la première visite, l'import échoue. « Réessayer » recrée le composant paresseux.
  const [statsTry, setStatsTry] = useState(0)
  const StatsView = useMemo(() => lazy(() => import('./views/StatsView.jsx')), [statsTry])

  // Couleur stable par matière (échéances par date, puis cours).
  const subjects = useMemo(
    () => [...new Set([...sortItems(state.items.filter(isDeadline)), ...state.items.filter((i) => i.type === 'class')].map((e) => e.subject))],
    [state.items],
  )
  const dark = usePrefersDark()
  const colorOf = useCallback((subject) => subjectColor(subjects, subject, dark), [subjects, dark])

  // Changement d'onglet : transition douce (View Transitions si disponible, sauf « réduire
  // les animations »), retour en haut et focus sur le contenu (clavier / lecteur d'écran).
  const goTo = (v) => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (document.startViewTransition && !reduce) document.startViewTransition(() => flushSync(() => setView(v)))
    else setView(v)
    window.scrollTo({ top: 0 })
    requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }))
  }

  const props = { state, today, colorOf, actions }
  const stateRef = useRef(state)
  stateRef.current = state
  const endCelebration = useCallback(() => setCelebrate(false), [])

  /** Enregistre l'élément du panneau « Ajouter / Modifier ». */
  const submitItem = (item) => {
    const editing = Boolean(add?.initial)
    editing ? actions.updateItem(item) : actions.addItem(item)
    setAdd(null)
    toast.show({ message: t(editing ? 'toast.saved' : 'toast.added') })
  }

  // Sous-pages de « Plus » : en-tête avec bouton retour
  const subTitle = { exams: t('more.exams'), stats: t('more.stats'), settings: t('more.settings') }[view]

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
      <BackgroundMotif />
      {!state.onboarded ? (
        <Onboarding state={state} today={today} actions={actions} />
      ) : (
        <>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2">
            {t('nav.skip')}
          </a>
          <Header onSetLang={actions.setLang} title={subTitle} onBack={subTitle ? () => goTo('more') : undefined} />
          <main id="main" ref={mainRef} tabIndex={-1} className="mx-auto max-w-2xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-5 outline-none">
            <div key={view} className="animate-fade-up">
              {view === 'today' && <TodayView {...props} />}
              {view === 'planning' && <PlanningView {...props} />}
              {view === 'exams' && <DeadlinesView {...props} />}
              {view === 'focus' && (
                <FocusView pomodoro={pomodoro} sessionsToday={state.pomodoro[today] || 0} focusTask={focusTask} state={state} actions={actions} />
              )}
              {view === 'stats' && (
                <ChunkBoundary
                  key={statsTry}
                  fallback={
                    <EmptyState
                      icon="wifi-off"
                      title={t('stats.offlineTitle')}
                      text={t('stats.offlineText')}
                      action={<Button variant="soft" icon="refresh" onClick={() => setStatsTry((n) => n + 1)}>{t('stats.retry')}</Button>}
                    />
                  }
                >
                  <Suspense fallback={<PageSkeleton />}>
                    <StatsView {...props} />
                  </Suspense>
                </ChunkBoundary>
              )}
              {view === 'settings' && <SettingsView {...props} />}
              {view === 'more' && <MoreView {...props} />}
            </div>
          </main>
          <BottomNav current={view} onChange={goTo} onAdd={() => setAdd({})} focusRunning={pomodoro.running} />
          {celebrate && <Celebration onDone={endCelebration} />}
          <AddSheet open={Boolean(add)} today={today} initial={add?.initial} defaultType={add?.type} onSubmit={submitItem} onClose={() => setAdd(null)} />
        </>
      )}
    </I18nProvider>
  )
}
