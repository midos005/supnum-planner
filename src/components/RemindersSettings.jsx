/**
 * Réglages des rappels : permission (sur clic uniquement), rappels activables
 * séparément, son, export .ics (alarmes fiables via le calendrier du téléphone)
 * et installation de l'appli (PWA).
 */
import { useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { permissionState, requestPermission, showNotification } from '../lib/notify.js'
import { buildICS, downloadICS } from '../lib/ics.js'
import { playChime, unlockAudio } from '../lib/sound.js'
import { useInstallPrompt } from '../hooks/useInstallPrompt.js'
import Icon from './Icon.jsx'

/** Interrupteur accessible (vraie case à cocher, rôle switch). */
function Toggle({ id, label, checked, onChange, children }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
      <label htmlFor={id} className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3">
        <span className="text-sm font-medium">{label}</span>
        <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span
          aria-hidden="true"
          className="relative h-7 w-12 shrink-0 rounded-full bg-slate-300 transition peer-checked:bg-indigo-600 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 peer-focus-visible:ring-offset-2 dark:bg-slate-600 dark:peer-checked:bg-indigo-500 after:absolute after:start-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5"
        />
      </label>
      {checked && children}
    </div>
  )
}

export default function RemindersSettings({ state, today, actions, notify }) {
  const { t, lang } = useI18n()
  const [perm, setPerm] = useState(permissionState)
  const { canInstall, installed, install } = useInstallPrompt()
  const r = state.settings.reminders
  const set = (patch) => actions.setSettings({ reminders: { ...r, ...patch } })
  const isIos = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)

  // La permission n'est demandée qu'ici, après un clic explicite.
  const enable = async () => {
    unlockAudio()
    setPerm(await requestPermission())
  }
  const test = async () => {
    unlockAudio()
    if (r.sound) playChime()
    await showNotification(t('remind.testTitle'), { body: t('remind.testBody'), tag: 'test', lang })
  }
  const exportCalendar = () => {
    downloadICS(buildICS(state, { today, t }))
    notify(t('remind.calendarDone'))
  }

  return (
    <>
      <section className="card space-y-4" aria-labelledby="set-reminders">
        <div>
          <h2 id="set-reminders" className="section-title">{t('remind.title')}</h2>
          <p className="muted mt-1 text-sm">{t('remind.honest')}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-indigo-50 p-3 dark:bg-indigo-500/10">
          <p className="text-sm font-semibold" aria-live="polite">{t(`remind.status.${perm}`)}</p>
          {perm === 'default' && (
            <button type="button" className="btn-primary" onClick={enable}>
              <Icon name="bell" />
              {t('remind.enable')}
            </button>
          )}
          {perm === 'granted' && (
            <button type="button" className="btn-soft" onClick={test}>{t('remind.test')}</button>
          )}
        </div>
        {perm === 'denied' && <p className="muted text-sm">{t('remind.deniedHelp')}</p>}

        <div className="space-y-2">
          <Toggle id="rm-next" label={t('remind.nextTask')} checked={r.nextTask} onChange={(v) => set({ nextTask: v })}>
            <label htmlFor="rm-next-min" className="sr-only">{t('remind.nextTask')}</label>
            <select id="rm-next-min" className="input mb-1 mt-1 w-40 bg-white py-1.5 dark:bg-slate-900" value={r.nextTaskMinutes} onChange={(e) => set({ nextTaskMinutes: Number(e.target.value) })}>
              {[0, 5, 10, 15, 30].map((m) => <option key={m} value={m}>{t('remind.minutesBefore', { min: m })}</option>)}
            </select>
          </Toggle>
          <Toggle id="rm-pomo" label={t('remind.pomodoroEnd')} checked={r.pomodoroEnd} onChange={(v) => set({ pomodoroEnd: v })} />
          <Toggle id="rm-90" label={t('remind.break90')} checked={r.break90} onChange={(v) => set({ break90: v })} />
          <Toggle id="rm-bed" label={t('remind.bedtime')} checked={r.bedtime} onChange={(v) => set({ bedtime: v })} />
          <Toggle id="rm-wake" label={t('remind.examMorning')} checked={r.examMorning} onChange={(v) => set({ examMorning: v })}>
            <label htmlFor="rm-wake-time" className="muted text-xs">{t('remind.wakeTime')}</label>
            <input id="rm-wake-time" type="time" dir="ltr" className="input mb-1 mt-1 w-40 bg-white py-1.5 dark:bg-slate-900" value={r.wakeTime} onChange={(e) => e.target.value && set({ wakeTime: e.target.value })} />
          </Toggle>
          <Toggle id="rm-due" label={t('remind.dueEve')} checked={r.dueEve} onChange={(v) => set({ dueEve: v })} />
          <Toggle id="rm-sound" label={t('remind.sound')} checked={r.sound} onChange={(v) => set({ sound: v })} />
        </div>
      </section>

      <section className="card space-y-3" aria-labelledby="set-calendar">
        <h2 id="set-calendar" className="section-title">{t('remind.calendarTitle')}</h2>
        <p className="muted text-sm">{t('remind.calendarHint')}</p>
        <button type="button" className="btn-soft w-full sm:w-auto" onClick={exportCalendar} disabled={!state.plan}>
          <Icon name="planning" />
          {t('remind.calendarButton')}
        </button>
      </section>

      <section className="card space-y-3" aria-labelledby="set-install">
        <h2 id="set-install" className="section-title">{t('remind.install')}</h2>
        <p className="muted text-sm">{t('remind.installHint')}</p>
        {installed ? (
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{t('remind.installed')}</p>
        ) : canInstall ? (
          <button type="button" className="btn-primary" onClick={install}>{t('remind.install')}</button>
        ) : (
          isIos && <p className="text-sm font-medium">{t('remind.installIos')}</p>
        )}
      </section>
    </>
  )
}
