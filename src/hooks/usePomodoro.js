/**
 * Minuteur Pomodoro (durées réglables) : travail → pause courte, et
 * pause longue toutes les N sessions.
 * Le minuteur vit dans App : il continue quand on change d'onglet.
 * On stocke l'heure de fin (et non un compteur) pour rester précis même si
 * l'onglet du navigateur est en arrière-plan.
 * `onWorkSegment(secondes)` reçoit chaque tranche de travail réellement
 * écoulée (pause, fin, réinitialisation…) pour mesurer le temps réel.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { playChime, unlockAudio } from '../lib/sound.js'
import { nextPhase, phaseSeconds } from '../lib/pomodoro.js'

export function usePomodoro({ durations, onWorkComplete, onBreakComplete, onWorkSegment }) {
  const [mode, setMode] = useState('work') // 'work' | 'short' | 'long'
  const [endAt, setEndAt] = useState(null) // timestamp de fin si en cours
  const [remaining, setRemaining] = useState(() => phaseSeconds('work', durations))
  const [justFinished, setJustFinished] = useState(null) // 'work' | 'short' | 'long' | null
  const [workDone, setWorkDone] = useState(0) // sessions de travail du cycle
  const runStart = useRef(null) // début de la tranche de travail en cours
  const cb = useRef({})
  cb.current = { onWorkComplete, onBreakComplete, onWorkSegment }

  const running = endAt !== null
  const total = phaseSeconds(mode, durations)

  /** Envoie la tranche de travail écoulée (s'il y en a une). */
  const flush = useCallback(() => {
    if (runStart.current) {
      const sec = (Date.now() - runStart.current) / 1000
      runStart.current = null
      if (sec >= 5) cb.current.onWorkSegment?.(sec)
    }
  }, [])

  // Réglages modifiés pendant que le minuteur est à l'arrêt et non entamé : nouvelle durée.
  const prevTotal = useRef(total)
  useEffect(() => {
    if (!running && remaining === prevTotal.current) setRemaining(total)
    prevTotal.current = total
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total])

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
        let done = workDone
        if (mode === 'work') {
          flush()
          done = workDone + 1
          setWorkDone(done)
          cb.current.onWorkComplete?.()
        } else {
          if (mode === 'long') setWorkDone(0)
          cb.current.onBreakComplete?.(mode)
        }
        const next = nextPhase(mode, done, durations.every)
        setMode(next)
        setRemaining(phaseSeconds(next, durations))
      }
    }
    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [running, endAt, mode, workDone, durations, flush])

  const start = useCallback(() => {
    unlockAudio() // le clic autorise le son de fin
    setJustFinished(null)
    if (mode === 'work') runStart.current = Date.now()
    setEndAt(Date.now() + remaining * 1000)
  }, [remaining, mode])

  const pause = useCallback(() => {
    flush()
    setEndAt(null)
  }, [flush])

  const reset = useCallback(() => {
    flush()
    setEndAt(null)
    setJustFinished(null)
    setRemaining(phaseSeconds(mode, durations))
  }, [mode, durations, flush])

  const skip = useCallback(() => {
    flush()
    // Passer une session de travail → pause courte (elle ne compte pas) ; passer une pause → travail.
    const next = mode === 'work' ? 'short' : 'work'
    setEndAt(null)
    setJustFinished(null)
    if (mode === 'long') setWorkDone(0)
    setMode(next)
    setRemaining(phaseSeconds(next, durations))
  }, [mode, workDone, durations, flush])

  /** Remet le minuteur en début de session de travail (nouvelle tâche). */
  const restartWork = useCallback(() => {
    flush()
    setEndAt(null)
    setJustFinished(null)
    setMode('work')
    setRemaining(phaseSeconds('work', durations))
  }, [durations, flush])

  return { mode, remaining, running, justFinished, workDone, start, pause, reset, skip, flush, restartWork, total, every: durations.every }
}
