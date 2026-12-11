/**
 * Réglages : prénom, heures max par jour, langue, exemple, réinitialisation.
 */
import { useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import RemindersSettings from '../components/RemindersSettings.jsx'
import Icon from '../components/Icon.jsx'
import { formatHours, weekdayName } from '../lib/dates.js'
import { toMin } from '../lib/time.js'

const WEEK = [1, 2, 3, 4, 5, 6, 0]
const HOUR_OPTIONS = Array.from({ length: 21 }, (_, i) => i / 2) // 0 à 10 h

export default function SettingsView({ state, today, actions }) {
  const { t, lang } = useI18n()
  const [dialog, setDialog] = useState(null) // 'reset' | 'sample' | null
  const [name, setName] = useState(state.name)
  const st = state.settings
  const [win, setWin] = useState({ dayStart: st.dayStart, dayEnd: st.dayEnd, bedtime: st.bedtime })
  const [winError, setWinError] = useState('')

  /** Enregistre les horaires (le planning est régénéré). */
  const saveWindow = (patch) => {
    const next = { ...win, ...patch }
    setWin(next)
    if (!next.dayStart || !next.dayEnd || !next.bedtime) return
    if (toMin(next.dayEnd) <= toMin(next.dayStart)) return setWinError(t('set.errWindow'))
    setWinError('')
    actions.setSettings(next)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight">{t('set.title')}</h1>

      <section className="card space-y-5">
        <div>
          <label htmlFor="set-name" className="label">
            {t('set.name')}
          </label>
          <input
            id="set-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => actions.setName(name.trim())}
            autoComplete="given-name"
          />
        </div>

        <div>
          <label htmlFor="set-hours" className="label">
            {t('set.maxHours')}
          </label>
          <div className="flex items-center gap-4">
            <input
              id="set-hours"
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={state.settings.maxHours}
              onChange={(e) => actions.setMaxHours(Number(e.target.value))}
              className="h-11 flex-1 accent-indigo-600"
              aria-valuetext={t('set.maxHoursValue', { hours: formatHours(state.settings.maxHours, lang) })}
            />
            <span className="w-24 text-end font-bold tabular-nums text-indigo-700 dark:text-indigo-300">{formatHours(state.settings.maxHours, lang)}</span>
          </div>
        </div>

        <div>
          <p className="label">{t('set.language')}</p>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('set.language')}>
            {[
              ['fr', 'Français'],
              ['ar', 'العربية'],
            ].map(([code, label]) => (
              <button
                key={code}
                type="button"
                lang={code}
                aria-pressed={lang === code}
                onClick={() => actions.setLang(code)}
                className={`btn ${lang === code ? 'bg-indigo-600 text-white dark:bg-indigo-500' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Minuteur Pomodoro : durées réglables */}
      <section className="card space-y-3" aria-labelledby="set-timer">
        <h2 id="set-timer" className="section-title">{t('set.timer')}</h2>
        <div className="grid grid-cols-2 gap-3">
          {[
            ['work', 5, 90],
            ['short', 1, 30],
            ['long', 5, 60],
            ['every', 2, 8],
          ].map(([k, min, max]) => (
            <div key={k}>
              <label htmlFor={`set-pomo-${k}`} className="label">{t(`set.${k}`)}</label>
              <input
                id={`set-pomo-${k}`}
                type="number"
                inputMode="numeric"
                min={min}
                max={max}
                className="input"
                value={st.pomodoro[k]}
                onChange={(e) => {
                  const v = Math.round(Number(e.target.value))
                  if (v >= min && v <= max) actions.setPomodoro({ [k]: v })
                }}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Disponibilités : horaires et maximum par jour de semaine */}
      <section className="card space-y-4" aria-labelledby="set-availability">
        <div>
          <h2 id="set-availability" className="section-title">{t('set.availability')}</h2>
          <p className="muted mt-1 text-sm">{t('set.availabilityHint')}</p>
        </div>
        <div className="space-y-2">
          {['dayStart', 'dayEnd', 'bedtime'].map((k) => (
            <div key={k} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-1 dark:bg-slate-800/60">
              <label htmlFor={`set-${k}`} className="text-sm font-medium">{t(`set.${k}`)}</label>
              <input id={`set-${k}`} type="time" dir="ltr" className="input w-40 bg-white py-1.5 dark:bg-slate-900" value={win[k]} onChange={(e) => saveWindow({ [k]: e.target.value })} />
            </div>
          ))}
        </div>
        {winError && <p role="alert" className="text-sm font-medium text-rose-700 dark:text-rose-300">{winError}</p>}

        <fieldset>
          <legend className="label">{t('set.perDay')}</legend>
          <p className="muted -mt-1 mb-2 text-xs">{t('set.perDayHint')}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {WEEK.map((d) => (
              <div key={d} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-1 dark:bg-slate-800/60">
                <label htmlFor={`set-day-${d}`} className="text-sm font-medium">{weekdayName(d, lang)}</label>
                <select
                  id={`set-day-${d}`}
                  className="input w-36 bg-white py-1.5 dark:bg-slate-900"
                  value={st.maxHoursByDay?.[d] ?? ''}
                  onChange={(e) =>
                    actions.setSettings({ maxHoursByDay: { ...st.maxHoursByDay, [d]: e.target.value === '' ? null : Number(e.target.value) } })
                  }
                >
                  <option value="">{t('set.default')} ({formatHours(st.maxHours, lang)})</option>
                  {HOUR_OPTIONS.map((h) => (
                    <option key={h} value={h}>{h === 0 ? (lang === 'ar' ? '0 س' : '0 h') : formatHours(h, lang)}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </fieldset>
      </section>

      <RemindersSettings state={state} today={today} actions={actions} notify={actions.notify} />

      <section className="card space-y-3">
        <h2 className="section-title">{t('set.data')}</h2>
        <p className="muted text-sm">{t('set.dataHint')}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" className="btn-soft" onClick={() => setDialog('sample')}>
            <Icon name="sparkles" />
            {t('set.loadSample')}
          </button>
          <button type="button" className="btn bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-200 dark:hover:bg-rose-500/25" onClick={() => setDialog('reset')}>
            <Icon name="trash" />
            {t('set.reset')}
          </button>
        </div>
      </section>

      <p className="muted text-center text-xs">{t('set.about')}</p>

      <ConfirmDialog
        open={dialog === 'reset'}
        title={t('set.resetTitle')}
        body={t('set.resetBody')}
        confirmLabel={t('set.confirmReset')}
        cancelLabel={t('set.cancel')}
        danger
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          setDialog(null)
          actions.reset()
        }}
      />
      <ConfirmDialog
        open={dialog === 'sample'}
        title={t('set.sampleTitle')}
        body={t('set.sampleBody')}
        confirmLabel={t('set.confirm')}
        cancelLabel={t('set.cancel')}
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          setDialog(null)
          actions.loadSample()
        }}
      />
    </div>
  )
}
