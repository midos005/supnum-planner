/**
 * Vue « Aujourd'hui » :
 *  1. salutation + message d'encouragement ;
 *  2. alertes (examen ou rendu du jour, retard, temps insuffisant) ;
 *  3. la prochaine tâche avec un gros bouton « Commencer » ;
 *  4. progression du jour (anneau) et globale ;
 *  5. la frise et l'agenda de la journée (tâches terminées repliées en bas) ;
 *  6. prochaines échéances et bien-être.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import { translations } from '../i18n/translations.js'
import { Agenda, TimelineBar } from '../components/DayTimeline.jsx'
import CountdownCard from '../components/CountdownCard.jsx'
import WellbeingCard from '../components/WellbeingCard.jsx'
import TaskItem from '../components/TaskItem.jsx'
import Icon from '../components/Icon.jsx'
import { Button, Card, EmptyState, ProgressBar, ProgressRing } from '../ui/index.js'
import { formatHours, formatLongDate, formatTime } from '../lib/dates.js'
import { globalProgress, lateTasks, studiedToday, tasksForDate } from '../lib/stats.js'
import { busyBlocks } from '../lib/slots.js'
import { fromMin, nowMinutes, toMin } from '../lib/time.js'
import { isDeadline, sortItems } from '../lib/scheduler.js'
import { METHOD_ICON, methodOf } from '../lib/methods.js'

/** Message d'encouragement selon la progression du jour. */
function encouragement(lang, ratio, hasTasks, name, seed) {
  const e = translations[lang].encourage
  const list = !hasTasks ? e.rest : ratio >= 1 ? e.done : ratio >= 0.6 ? e.almost : ratio > 0 ? e.mid : e.start
  return list[seed % list.length].replace('{name}', name || '')
}

/** Carte « Prochaine tâche » (ou journée terminée). */
function NextTask({ task, state, colorOf, actions }) {
  const { t, lang } = useI18n()
  const method = methodOf(task, state.methodOverrides)
  const title = task.kind === 'review' ? `${t('task.review')} · ${task.subject}` : task.title
  return (
    <section aria-labelledby="next-title" className="overflow-hidden rounded-card bg-primary text-primary-fg shadow-float">
      <div className="space-y-3 p-5">
        <p id="next-title" className="text-caption font-semibold uppercase tracking-wider opacity-85">{t('today.next')}</p>
        {/* Titre et horaire alignés sur le même bord que le libellé et le badge ;
            la couleur de la matière est une pastille dans la ligne (pas une barre
            en tête de ligne, qui décalait le texte et disparaissait sur l'indigo). */}
        <div className="min-w-0">
          <p className="text-title"><bdi>{title}</bdi></p>
          <p className="tabular mt-1 text-small opacity-90">
            <span className="me-1.5 inline-block h-2.5 w-2.5 rounded-full align-baseline ring-2 ring-white/70" style={{ backgroundColor: colorOf(task.subject) }} aria-hidden="true" />
            {task.start && <bdi dir="ltr">{formatTime(task.start)}–{formatTime(task.end)}</bdi>}
            {task.start && ' · '}
            {task.kind !== 'review' && <><bdi>{task.subject}</bdi>{' · '}</>}
            <bdi>{formatHours(task.hours, lang)}</bdi>
          </p>
        </div>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-caption font-semibold">
          <Icon name={METHOD_ICON[method]} size={14} />
          {translations[lang].methods.list[method].name}
        </p>
      </div>
      <div className="border-t border-white/15 p-3">
        <button
          type="button"
          onClick={() => actions.startFocus(task)}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-control bg-primary-fg text-body font-bold text-primary transition duration-fast hover:opacity-95 active:scale-[0.98]"
        >
          <Icon name="play" size={20} />
          {t('task.start')}
        </button>
      </div>
    </section>
  )
}

export default function TodayView({ state, today, colorOf, actions }) {
  const { t, lang } = useI18n()
  const tasks = tasksForDate(state.plan, today)
  const doneTasks = tasks.filter((x) => state.completed[x.id])
  const pending = tasks.filter((x) => !state.completed[x.id])
  const ratio = tasks.length ? doneTasks.length / tasks.length : 0
  const global = globalProgress(state, today)
  const late = lateTasks(state, today)
  const upcoming = sortItems(state.items.filter(isDeadline)).filter((e) => e.date >= today)
  const examsToday = upcoming.filter((e) => e.date === today && e.type === 'exam')
  const dueToday = upcoming.filter((e) => e.date === today && e.type !== 'exam')
  const unplannedHours = (state.plan?.unplanned || []).reduce((s, u) => s + u.hours, 0)
  const now = nowMinutes()
  // Prochaine tâche : la première non faite qui n'est pas déjà terminée dans le temps, sinon la première non faite.
  const next = pending.find((x) => !x.end || toMin(x.end) > now) || pending[0]
  const day = state.plan?.days.find((d) => d.date === today) || {
    date: today,
    tasks: [],
    breaks: [],
    busy: busyBlocks(today, state.items, state.settings).map((b) => ({ ...b, start: fromMin(b.start), end: fromMin(b.end) })),
  }
  const hasPlan = Boolean(state.plan) && upcoming.length > 0

  return (
    <div className="space-y-6">
      {/* Salutation */}
      <section>
        <p className="text-small font-medium text-muted">{formatLongDate(today, lang)}</p>
        <h1 className="mt-1 text-display">{state.name ? t('today.hello', { name: state.name }) : t('today.helloNoName')}</h1>
        <p className="mt-1 text-body text-muted">{encouragement(lang, ratio, tasks.length > 0, state.name, today.charCodeAt(9))}</p>
      </section>

      {/* Alertes du jour */}
      {examsToday.map((e) => (
        <Card key={e.id} tone="danger" role="status" className="flex items-center gap-3 py-4">
          <Icon name="exam" size={24} />
          <p className="text-small font-semibold">{t('today.examToday', { subject: e.subject, time: formatTime(e.time) })}</p>
        </Card>
      ))}
      {dueToday.map((e) => (
        <Card key={e.id} tone="warn" role="status" className="flex items-center gap-3 py-4">
          <Icon name={e.type} size={24} />
          <p className="text-small font-semibold">{t('today.dueToday', { title: e.title, time: formatTime(e.time) })}</p>
        </Card>
      ))}
      {late.length > 0 && (
        <Card tone="warn" className="flex flex-wrap items-center justify-between gap-3 py-4">
          <p className="flex items-center gap-2 text-small font-semibold">
            <Icon name="alert" />
            {t('today.late', { n: late.length })}
          </p>
          <Button variant="secondary" size="sm" icon="refresh" onClick={actions.replanNow}>{t('today.replan')}</Button>
        </Card>
      )}
      {unplannedHours > 0 && (
        <Card tone="warn" className="flex gap-3 py-4">
          <Icon name="alert" />
          <p className="text-small font-medium">{t('today.unplanned', { hours: formatHours(unplannedHours, lang) })}</p>
        </Card>
      )}

      {!hasPlan ? (
        <Card>
          <EmptyState
            icon="calendar-clock"
            title={t('today.noPlanTitle')}
            text={t('today.noPlanText')}
            action={<Button icon="plus" onClick={() => actions.openAdd()}>{t('today.addExam')}</Button>}
          />
        </Card>
      ) : (
        <>
          {/* Prochaine tâche / journée terminée */}
          {next ? (
            <NextTask task={next} state={state} colorOf={colorOf} actions={actions} />
          ) : tasks.length > 0 ? (
            <Card tone="success" className="flex animate-pop items-center gap-4" role="status">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-success text-success-fg">
                <Icon name="party" size={28} />
              </span>
              <div>
                <p className="text-title">{t('today.allDoneTitle')}</p>
                <p className="text-small">{t('today.allDoneText')}</p>
              </div>
            </Card>
          ) : null}

          {/* Progression */}
          <Card className="flex items-center gap-5">
            <ProgressRing value={ratio} label={t('today.dayProgress')} tone={ratio >= 1 ? 'success' : 'primary'}>
              <span className="tabular text-title">{Math.round(ratio * 100)}%</span>
            </ProgressRing>
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <p className="text-heading">{t('today.dayProgress')}</p>
                <p className="tabular text-small text-muted">
                  {doneTasks.length}/{tasks.length} · {t('today.left', { n: pending.length })} · {t('today.studied', { hours: formatHours(studiedToday(state, today), lang) })}
                </p>
              </div>
              <div>
                <div className="mb-1 flex justify-between text-caption font-semibold">
                  <span>{t('today.globalProgress')}</span>
                  <span className="tabular text-success">{Math.round(global.ratio * 100)}%</span>
                </div>
                <ProgressBar value={global.ratio} label={t('today.globalProgress')} tone="success" />
              </div>
            </div>
          </Card>

          {/* Ma journée : frise + agenda */}
          <Card padded={false} as="section" aria-labelledby="day-title" className="px-3 pb-3 pt-5">
            <h2 id="day-title" className="mb-3 px-2 text-heading">{t('today.myDay')}</h2>
            {tasks.length === 0 && day.busy.length === 0 ? (
              <EmptyState compact icon="leaf" title={t('today.noTasksTitle')} text={t('today.noTasksText')} />
            ) : (
              <div className="space-y-4">
                <div className="px-2">
                  <TimelineBar day={day} settings={state.settings} colorOf={colorOf} nowMin={now} />
                </div>
                <Agenda day={day} state={state} colorOf={colorOf} actions={actions} showBreaks filter={(x) => !state.completed[x.id]} />
                {doneTasks.length > 0 && (
                  <details className="group rounded-control bg-surface-2/60">
                    <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between rounded-control px-3 text-small font-semibold text-muted [&::-webkit-details-marker]:hidden">
                      <span className="flex items-center gap-2">
                        <Icon name="circle-check" size={18} className="text-success" />
                        {t('today.doneSection', { n: doneTasks.length })}
                      </span>
                      <Icon name="chevron-down" className="transition duration-base group-open:rotate-180" />
                    </summary>
                    <ul className="space-y-1 pb-2">
                      {doneTasks.map((task) => (
                        <TaskItem key={task.id} task={task} done color={colorOf(task.subject)} onToggle={() => actions.toggleTask(task)} state={state} actions={actions} />
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            )}
          </Card>

          {/* Prochaines échéances */}
          <section aria-labelledby="today-countdowns">
            <h2 id="today-countdowns" className="mb-3 text-heading">{t('today.upcoming')}</h2>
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
