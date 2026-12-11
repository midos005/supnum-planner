/**
 * Logique du minuteur Pomodoro (25 min travail / 5 min pause).
 * Le minuteur vit dans App : il continue quand on change d'onglet.
 * On stocke l'heure de fin (et non un compteur) pour rester précis même si
 * l'onglet du navigateur est en arrière-plan.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { playChime, unlockAudio } from '../lib/sound.js'

export const DURATIONS = { work: 25 * 60, break: 5 * 60 }

export function usePomodoro({ onWorkComplete, onBreakComplete }) {
  const [mode, setMode] = useState('work') // 'work' | 'break'
  const [endAt, setEndAt] = useState(null) // timestamp de fin si en cours
  const [remaining, setRemaining] = useState(DURATIONS.work) // secondes
  const [justFinished, setJustFinished] = useState(null) // 'work' | 'break' | null
  const onCompleteRef = useRef(onWorkComplete)
  onCompleteRef.current = onWorkComplete
  const onBreakRef = useRef(onBreakComplete)
  onBreakRef.current = onBreakComplete

  const running = endAt !== null

  // Tic toutes les 250 ms tant que le minuteur tourne.
  useEffect(() => {
    if (!running) return
    const tick = () => {
      const left = Math.max(0, Math.round((endAt - Date.now()) / 1000))
      setRemaining(left)
      if (left === 0) {
        playChime()
        setEndAt(null)
        setJustFinished(mode)
        if (mode === 'work') onCompleteRef.current?.()
        else onBreakRef.current?.()
        const next = mode === 'work' ? 'break' : 'work'
        setMode(next)
        setRemaining(DURATIONS[next])
      }
    }
    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [running, endAt, mode])

  const start = useCallback(() => {
    unlockAudio() // le clic autorise le son de fin
    setJustFinished(null)
    setEndAt(Date.now() + remaining * 1000)
  }, [remaining])

  const pause = useCallback(() => setEndAt(null), [])

  const reset = useCallback(() => {
    setEndAt(null)
    setJustFinished(null)
    setRemaining(DURATIONS[mode])
  }, [mode])

  const skip = useCallback(() => {
    const next = mode === 'work' ? 'break' : 'work'
    setEndAt(null)
    setJustFinished(null)
    setMode(next)
    setRemaining(DURATIONS[next])
  }, [mode])

  return { mode, remaining, running, justFinished, start, pause, reset, skip, total: DURATIONS[mode] }
}
