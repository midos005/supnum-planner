/**
 * Réglages : profil et langue, minuteur, disponibilités (horaires et maximum
 * par jour de semaine), rappels et calendrier, installation, données.
 */
import { useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import RemindersSettings from '../components/RemindersSettings.jsx'
import Icon from '../components/Icon.jsx'
import { Button, Card, ConfirmSheet, Input, Segmented, Select, Toggle } from '../ui/index.js'
import { formatHours, weekdayName } from '../lib/dates.js'
import { toMin } from '../lib/time.js'

const WEEK = [1, 2, 3, 4, 5, 6, 0]
const HOUR_OPTIONS = Array.from({ length: 21 }, (_, i) => i / 2) // 0 à 10 h
const BUFFER_OPTIONS = [0, 5, 10, 15, 20, 25, 30]
const TIME_INPUT = 'min-h-[44px] w-40 rounded-control border-0 bg-surface text-small font-semibold ring-1 ring-inset ring-line focus:ring-2 focus:ring-ring aria-[invalid=true]:ring-danger'

/** Section titrée. */
function Section({ id, title, hint, children }) {
  return (
    <Card as="section" aria-labelledby={id} className="space-y-4">
      <div>
        <h2 id={id} className="text-heading">{title}</h2>
        {hint && <p className="mt-1 text-caption text-muted">{hint}</p>}
      </div>
      {children}
    </Card>
  )
}

export default function SettingsView({ state, today, actions }) {
  const { t, lang } = useI18n()
  const [dialog, setDialog] = useState(null) // 'reset' | 'sample' | null
  const [name, setName] = useState(state.name)
  const st = state.settings
  const [win, setWin] = useState({ dayStart: st.dayStart, dayEnd: st.dayEnd, bedtime: st.bedtime })
  const winError = toMin(win.dayEnd) <= toMin(win.dayStart) ? t('set.errWindow') : undefined
  const [meal, setMeal] = useState(st.meal)
  const mealError = meal.enabled && toMin(meal.end) <= toMin(meal.start) ? t('set.errMeal') : undefined
  const h0 = (h) => (h === 0 ? ({ ar: '0 س', en: '0h' }[lang] || '0 h') : formatHours(h, lang))

  /** Enregistre les horaires si valides (le planning est régénéré). */
  const saveWindow = (patch) => {
    const next = { ...win, ...patch }
    setWin(next)
    if (next.dayStart && next.dayEnd && next.bedtime && toMin(next.dayEnd) > toMin(next.dayStart)) actions.setSettings(next)
  }

  /** Enregistre la pause repas si elle est valide (le planning est régénéré). */
  const saveMeal = (patch) => {
    const next = { ...meal, ...patch }
    setMeal(next)
    if (!next.enabled || (next.start && next.end && toMin(next.end) > toMin(next.start))) actions.setSettings({ meal: next })
  }

  return (
    <div className="space-y-5">
      <h1 className="text-display">{t('set.title')}</h1>

      <Section id="set-profile" title={t('set.name')}>
        <Input id="set-name" label={t('set.name')} labelHidden value={name} onChange={(e) => setName(e.target.value)} onBlur={() => actions.setName(name.trim())} autoComplete="given-name" />
        <Segmented
          name="set-lang"
          legend={t('set.language')}
          cols={3}
          value={lang}
          onChange={actions.setLang}
          options={[
            { value: 'fr', label: 'Français' },
            { value: 'en', label: 'English' },
            { value: 'ar', label: 'العربية' },
          ]}
        />
      </Section>

      <Section id="set-availability" title={t('set.availability')} hint={t('set.availabilityHint')}>
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <label htmlFor="set-hours" className="text-small font-semibold">{t('set.maxHours')}</label>
            <span className="tabular text-heading text-primary">{formatHours(st.maxHours, lang)}</span>
          </div>
          <input
            id="set-hours"
            type="range"
            min={1}
            max={10}
            step={0.5}
            value={st.maxHours}
            onChange={(e) => actions.setMaxHours(Number(e.target.value))}
            className="h-11 w-full accent-[rgb(var(--primary))]"
            aria-valuetext={t('set.maxHoursValue', { hours: formatHours(st.maxHours, lang) })}
          />
        </div>
        <div className="space-y-2">
          {['dayStart', 'dayEnd', 'bedtime'].map((k) => (
            <div key={k} className="flex items-center justify-between gap-3 rounded-control bg-surface-2 py-1 pe-1 ps-4">
              <label htmlFor={`set-${k}`} className="text-small font-medium">{t(`set.${k}`)}</label>
              <input
                id={`set-${k}`}
                type="time"
                dir="ltr"
                className="min-h-[44px] w-40 rounded-control border-0 bg-surface text-small font-semibold ring-1 ring-inset ring-line focus:ring-2 focus:ring-ring aria-[invalid=true]:ring-danger"
                value={win[k]}
                aria-invalid={k === 'dayEnd' && winError ? true : undefined}
                aria-describedby={k === 'dayEnd' && winError ? 'set-window-error' : undefined}
                onChange={(e) => saveWindow({ [k]: e.target.value })}
              />
            </div>
          ))}
          {winError && <p id="set-window-error" role="alert" className="text-caption font-medium text-danger">{winError}</p>}
        </div>
        <Toggle id="set-meal" label={t('set.meal')} description={t('set.mealHint')} checked={meal.enabled} onChange={(v) => saveMeal({ enabled: v })}>
          <div className="space-y-2">
            {['start', 'end'].map((k) => (
              <div key={k} className="flex items-center justify-between gap-3 rounded-control bg-surface py-1 pe-1 ps-3">
                <label htmlFor={`set-meal-${k}`} className="text-small font-medium">{t(k === 'start' ? 'set.mealStart' : 'set.mealEnd')}</label>
                <input
                  id={`set-meal-${k}`}
                  type="time"
                  dir="ltr"
                  className={TIME_INPUT}
                  value={meal[k]}
                  aria-invalid={k === 'end' && mealError ? true : undefined}
                  aria-describedby={k === 'end' && mealError ? 'set-meal-error' : undefined}
                  onChange={(e) => saveMeal({ [k]: e.target.value })}
                />
              </div>
            ))}
            {mealError && <p id="set-meal-error" role="alert" className="text-caption font-medium text-danger">{mealError}</p>}
          </div>
        </Toggle>
        <div className="rounded-control bg-surface-2 py-1 pe-1 ps-4">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="set-buffer" className="text-small font-medium">{t('set.classBuffer')}</label>
            <select
              id="set-buffer"
              aria-describedby="set-buffer-hint"
              className={TIME_INPUT}
              value={st.classBuffer ?? 15}
              onChange={(e) => actions.setSettings({ classBuffer: Number(e.target.value) })}
            >
              {BUFFER_OPTIONS.map((n) => <option key={n} value={n}>{n === 0 ? t('set.none') : t('set.minutes', { n })}</option>)}
            </select>
          </div>
          <p id="set-buffer-hint" className="pb-2 pe-3 text-caption text-muted">{t('set.classBufferHint')}</p>
        </div>
        <fieldset>
          <legend className="text-small font-semibold">{t('set.perDay')}</legend>
          <p className="mb-2 text-caption text-muted">{t('set.perDayHint')}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {WEEK.map((d) => (
              <div key={d} className="flex items-center justify-between gap-3 rounded-control bg-surface-2 py-1 pe-1 ps-4">
                <label htmlFor={`set-day-${d}`} className="text-small font-medium">{weekdayName(d, lang)}</label>
                <select
                  id={`set-day-${d}`}
                  className="min-h-[44px] w-40 rounded-control border-0 bg-surface text-small font-semibold ring-1 ring-inset ring-line focus:ring-2 focus:ring-ring"
                  value={st.maxHoursByDay?.[d] ?? ''}
                  onChange={(e) => actions.setSettings({ maxHoursByDay: { ...st.maxHoursByDay, [d]: e.target.value === '' ? null : Number(e.target.value) } })}
                >
                  <option value="">{t('set.default')} ({formatHours(st.maxHours, lang)})</option>
                  {HOUR_OPTIONS.map((h) => <option key={h} value={h}>{h0(h)}</option>)}
                </select>
              </div>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section id="set-timer" title={t('set.timer')}>
        <div className="grid grid-cols-2 gap-3">
          {[
            ['work', [15, 20, 25, 30, 40, 45, 50, 60, 90]],
            ['short', [3, 5, 10, 15]],
            ['long', [10, 15, 20, 30]],
            ['every', [2, 3, 4, 5, 6]],
          ].map(([k, opts]) => (
            <Select key={k} id={`set-pomo-${k}`} label={t(`set.${k}`)} value={st.pomodoro[k]} onChange={(e) => actions.setPomodoro({ [k]: Number(e.target.value) })}>
              {[...new Set([...opts, st.pomodoro[k]])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n}</option>)}
            </Select>
          ))}
        </div>
      </Section>

      <RemindersSettings state={state} today={today} actions={actions} notify={actions.notify} />

      <Section id="set-data" title={t('set.data')} hint={t('set.dataHint')}>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="soft" icon="sparkles" onClick={() => setDialog('sample')}>{t('set.loadSample')}</Button>
          <Button variant="danger-soft" icon="trash" onClick={() => setDialog('reset')}>{t('set.reset')}</Button>
        </div>
      </Section>

      <p className="flex items-center justify-center gap-1.5 text-center text-caption text-muted">
        <Icon name="leaf" size={14} />
        {t('set.about')}
      </p>

      <ConfirmSheet
        open={dialog === 'reset'}
        title={t('set.resetTitle')}
        body={t('set.resetBody')}
        confirmLabel={t('set.confirmReset')}
        cancelLabel={t('set.cancel')}
        danger
        onCancel={() => setDialog(null)}
        onConfirm={() => { setDialog(null); actions.reset() }}
      />
      <ConfirmSheet
        open={dialog === 'sample'}
        title={t('set.sampleTitle')}
        body={t('set.sampleBody')}
        confirmLabel={t('set.confirm')}
        cancelLabel={t('set.cancel')}
        onCancel={() => setDialog(null)}
        onConfirm={() => { setDialog(null); actions.loadSample() }}
      />
    </div>
  )
}
