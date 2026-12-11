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
import { Button, Card, Input, Toggle } from '../ui/index.js'

export default function RemindersSettings({ state, today, actions, notify }) {
  const { t, lang } = useI18n()
  const [perm, setPerm] = useState(permissionState)
  const { canInstall, installed, install } = useInstallPrompt()
  const r = state.settings.reminders
  const set = (patch) => actions.setSettings({ reminders: { ...r, ...patch } })
  const isIos = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)
  const tone = { granted: 'success', denied: 'danger', default: 'primary', unsupported: 'warn' }[perm]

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

  return (
    <>
      <Card as="section" aria-labelledby="set-reminders" className="space-y-4">
        <div>
          <h2 id="set-reminders" className="text-heading">{t('remind.title')}</h2>
          <p className="mt-1 flex gap-1.5 text-caption text-muted">
            <Icon name="info" size={16} className="mt-0.5" />
            {t('remind.honest')}
          </p>
        </div>

        <Card tone={tone} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="flex items-center gap-2 text-small font-semibold" aria-live="polite">
            <Icon name={perm === 'granted' ? 'circle-check' : 'bell'} size={18} />
            {t(`remind.status.${perm}`)}
          </p>
          {perm === 'default' && <Button size="sm" icon="bell" onClick={enable}>{t('remind.enable')}</Button>}
          {perm === 'granted' && <Button size="sm" variant="secondary" icon="volume" onClick={test}>{t('remind.test')}</Button>}
          {perm === 'denied' && <p className="w-full text-caption">{t('remind.deniedHelp')}</p>}
        </Card>

        <div className="space-y-2">
          <Toggle id="rm-next" label={t('remind.nextTask')} checked={r.nextTask} onChange={(v) => set({ nextTask: v })}>
            <label htmlFor="rm-next-min" className="sr-only">{t('remind.nextTask')}</label>
            <select id="rm-next-min" className="min-h-[44px] rounded-control border-0 bg-surface text-small font-semibold ring-1 ring-inset ring-line" value={r.nextTaskMinutes} onChange={(e) => set({ nextTaskMinutes: Number(e.target.value) })}>
              {[0, 5, 10, 15, 30].map((m) => <option key={m} value={m}>{t('remind.minutesBefore', { min: m })}</option>)}
            </select>
          </Toggle>
          <Toggle id="rm-pomo" label={t('remind.pomodoroEnd')} checked={r.pomodoroEnd} onChange={(v) => set({ pomodoroEnd: v })} />
          <Toggle id="rm-90" label={t('remind.break90')} checked={r.break90} onChange={(v) => set({ break90: v })} />
          <Toggle id="rm-bed" label={t('remind.bedtime')} checked={r.bedtime} onChange={(v) => set({ bedtime: v })} />
          <Toggle id="rm-wake" label={t('remind.examMorning')} checked={r.examMorning} onChange={(v) => set({ examMorning: v })}>
            <Input id="rm-wake-time" type="time" dir="ltr" label={t('remind.wakeTime')} fieldClass="w-44" className="bg-surface" value={r.wakeTime} onChange={(e) => e.target.value && set({ wakeTime: e.target.value })} />
          </Toggle>
          <Toggle id="rm-due" label={t('remind.dueEve')} checked={r.dueEve} onChange={(v) => set({ dueEve: v })} />
          <Toggle id="rm-sound" label={t('remind.sound')} checked={r.sound} onChange={(v) => set({ sound: v })} />
        </div>
      </Card>

      <Card as="section" aria-labelledby="set-calendar" className="space-y-3">
        <h2 id="set-calendar" className="text-heading">{t('remind.calendarTitle')}</h2>
        <p className="text-caption text-muted">{t('remind.calendarHint')}</p>
        <Button variant="soft" icon="download" disabled={!state.plan} onClick={() => { downloadICS(buildICS(state, { today, t })); notify(t('remind.calendarDone')) }}>
          {t('remind.calendarButton')}
        </Button>
      </Card>

      <Card as="section" aria-labelledby="set-install" className="space-y-3">
        <h2 id="set-install" className="text-heading">{t('remind.install')}</h2>
        <p className="text-caption text-muted">{t('remind.installHint')}</p>
        {installed ? (
          <p className="flex items-center gap-2 text-small font-semibold text-success"><Icon name="circle-check" size={18} />{t('remind.installed')}</p>
        ) : canInstall ? (
          <Button icon="phone" onClick={install}>{t('remind.install')}</Button>
        ) : (
          isIos && <p className="text-small font-medium">{t('remind.installIos')}</p>
        )}
      </Card>
    </>
  )
}
