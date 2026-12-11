/**
 * Programme les rappels des prochaines 24 h tant que l'appli est ouverte.
 * - Navigateurs avec Notification Triggers : programmés aussi dans le service worker.
 * - Sinon : setTimeout (ne fonctionne que si la page est ouverte / en arrière-plan récent).
 * Les rappels sont recalculés à chaque changement d'état (et toutes les 30 min).
 */
import { useEffect, useRef, useState } from 'react'
import { computeReminders } from '../lib/reminders.js'
import { permissionState, showNotification, triggersSupported } from '../lib/notify.js'
import { playChime } from '../lib/sound.js'

export function useReminders(state, t, onFire) {
  const fired = useRef(new Set())
  const [tick, setTick] = useState(0)
  const onFireRef = useRef(onFire)
  onFireRef.current = onFire

  // Recalcul périodique (nouveau jour, tâches de demain…)
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 30 * 60 * 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (permissionState() !== 'granted') return
    const now = Date.now()
    const list = computeReminders(state, now, t)
    const timers = []
    for (const r of list) {
      if (fired.current.has(r.id)) continue
      if (triggersSupported()) showNotification(r.title, { body: r.body, tag: r.id, lang: state.lang, atMs: r.at })
      timers.push(
        setTimeout(() => {
          fired.current.add(r.id)
          if (!triggersSupported()) showNotification(r.title, { body: r.body, tag: r.id, lang: state.lang })
          if (state.settings.reminders?.sound) playChime()
          onFireRef.current?.(r)
        }, r.at - now),
      )
    }
    return () => timers.forEach(clearTimeout)
  }, [state.plan, state.items, state.settings, state.completed, state.lang, t, tick])
}
