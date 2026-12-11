/**
 * Date du jour qui se met à jour à minuit (si l'appli reste ouverte).
 */
import { useEffect, useState } from 'react'
import { todayISO } from '../lib/dates.js'

export function useToday() {
  const [today, setToday] = useState(todayISO)
  useEffect(() => {
    const id = setInterval(() => {
      const now = todayISO()
      setToday((prev) => (prev === now ? prev : now))
    }, 60_000)
    return () => clearInterval(id)
  }, [])
  return today
}
