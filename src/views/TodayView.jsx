/**
 * Vue « Aujourd'hui » : tâches du jour, progression du jour et globale,
 * encouragement, comptes à rebours et bien-être.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import { translations } from '../i18n/translations.js'
import ProgressBar from '../components/ProgressBar.jsx'
import { Agenda, TimelineBar } from '../components/DayTimeline.jsx'
import CountdownCard from '../components/CountdownCard.jsx'
import WellbeingCard from '../components/WellbeingCard.jsx'
import Icon from '../components/Icon.jsx'
import { formatHours, formatLongDate, formatTime } from '../lib/dates.js'
import { globalProgress, lateTasks, studiedToday, tasksForDate } from '../lib/stats.js'
import { busyBlocks } from '../lib/slots.js'
import { fromMin } from '../lib/time.js'
import { isDeadline, sortItems } from '../lib/scheduler.js'

/** Message d'encouragement selon la progression du jour. */
function encouragement(lang, ratio, hasTasks, name, seed) {
  const e = translations[lang].encourage
  const list = !hasTasks ? e.rest : ratio >= 1 ? e.done : ratio >= 0.6 ? e.almost : ratio > 0 ? e.mid : e.start
  return list[seed % list.length].replace('{name}', name || '')
}

export default function TodayView({ state, today, colorOf, actions }) {
  const { t, lang } = useI18n()
  const tasks = tasksForDate(state.plan, today)
  // Journée du planning (ou journée « vide » avec les cours du jour)
  const day = state.plan?.days.find((d) => d.date === today) || {
    date: today,
    tasks: [],
    breaks: [],
    busy: busyBlocks(today, state.items).map((b) => ({ ...b, start: fromMin(b.start), end: fromMin(b.end) })),
  }
  const done = tasks.filter((x) => state.completed[x.id]).length
  const dayRatio = tasks.length ? done / tasks.length : 0
  const global = globalProgress(state, today)
  const late = lateTasks(state, today)
  const upcoming = sortItems(state.items.filter(isDeadline)).filter((e) => e.date >= today)
  const examsToday = upcoming.filter((e) => e.date === today && e.type === 'exam')
  const dueToday = upcoming.filter((e) => e.date === today && e.type !== 'exam')
  const unplannedHours = (state.plan?.unplanned || []).reduce((s, u) => s + u.hours, 0)

  return (
    <div className="space-y-6">
      {/* Salutation + encouragement */}
      <section className="animate-fade-up">
        <p className="muted text-sm font-medium">{formatLongDate(today, lang)}</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
          {state.name ? t('today.hello', { name: state.name }) : t('today.helloNoName')}
        </h1>
        <p className="mt-1 text-slate-700 dark:text-slate-300">{encouragement(lang, dayRatio, tasks.length > 0, state.name, today.charCodeAt(9))}</p>
      </section>

      {/* Examen aujourd'hui */}
      {examsToday.map((e) => (
        <div key={e.id} role="status" className="rounded-3xl bg-rose-600 p-4 font-semibold text-white shadow-sm dark:bg-rose-500/90">
          {t('today.examToday', { subject: e.subject, time: formatTime(e.time) })}
        </div>
      ))}

      {/* Devoir / TP à rendre aujourd'hui */}
      {dueToday.map((e) => (
        <div key={e.id} role="status" className="rounded-3xl bg-amber-100 p-4 font-semibold text-amber-950 ring-1 ring-amber-300 dark:bg-amber-500/20 dark:text-amber-50 dark:ring-amber-400/40">
          <Icon name="assignment" size={18} className="-mt-0.5 me-1.5 inline" />
          {t('today.dueToday', { title: e.title, time: formatTime(e.time) })}
        </div>
      ))}

      {/* Retard : proposition de replanifier */}
      {late.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-amber-50 p-4 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:ring-amber-400/30">
          <p className="flex items-center gap-2 text-sm font-medium text-amber-900 dark:text-amber-100">
            <Icon name="alert" className="h-5 w-5 shrink-0" />
            {t('today.late', { n: late.length })}
          </p>
          <button type="button" className="btn-soft" onClick={actions.replanNow}>
            <Icon name="refresh" />
            {t('today.replan')}
          </button>
        </div>
      )}

      {/* Pas assez de temps */}
      {unplannedHours > 0 && (
        <p className="flex gap-2 rounded-3xl bg-amber-50 p-4 text-sm font-medium text-amber-900 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-100 dark:ring-amber-400/30">
          <Icon name="alert" className="h-5 w-5 shrink-0" />
          {t('today.unplanned', { hours: formatHours(unplannedHours, lang) })}
        </p>
      )}

      {!state.plan || upcoming.length === 0 ? (
        <div className="card text-center">
          <p className="muted">{t('today.noPlan')}</p>
          <button type="button" className="btn-primary mt-4" onClick={() => actions.goTo('exams')}>
            <Icon name="plus" />
            {t('today.addExam')}
          </button>
        </div>
      ) : (
        <>
          {/* Progression */}
          <section className="card space-y-4" aria-label={t('today.dayProgress')}>
            <div>
              <div className="mb-2 flex items-baseline justify-between text-sm">
                <span className="font-semibold">{t('today.dayProgress')}</span>
                <span className="font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
                  {done}/{tasks.length}
                </span>
              </div>
              <ProgressBar value={dayRatio} label={t('today.dayProgress')} size="h-3" />
            </div>
            <div>
              <div className="mb-2 flex items-baseline justify-between text-sm">
                <span className="font-semibold">{t('today.globalProgress')}</span>
                <span className="font-bold tabular-nums text-emerald-700 dark:text-emerald-300">{Math.round(global.ratio * 100)} %</span>
              </div>
              <ProgressBar value={global.ratio} label={t('today.globalProgress')} color="bg-emerald-500 dark:bg-emerald-400" />
            </div>
          </section>

          {/* Tâches du jour */}
          <section className="card px-2 py-4" aria-labelledby="today-tasks">
            <h2 id="today-tasks" className="section-title px-3 pb-2">
              {t('today.tasksTitle')}
            </h2>
            {tasks.length === 0 && <p className="muted px-3 pb-2">{t('today.noTasks')}</p>}
            {(tasks.length > 0 || day.busy.length > 0) && (
              <div className="space-y-3">
                <TimelineBar day={day} settings={state.settings} colorOf={colorOf} />
                <Agenda day={day} state={state} colorOf={colorOf} actions={actions} showBreaks />
              </div>
            )}
          </section>

          {/* Comptes à rebours (défilement horizontal) */}
          <section aria-labelledby="today-countdowns">
            <h2 id="today-countdowns" className="section-title mb-3">
              {t('today.upcoming')}
            </h2>
            <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
              {upcoming.map((e) => (
                <CountdownCard key={e.id} exam={e} today={today} color={colorOf(e.subject)} compact />
              ))}
            </div>
          </section>
        </>
      )}

      <WellbeingCard studied={studiedToday(state, today)} maxHours={state.settings.maxHours} today={today} />
    </div>
  )
}
