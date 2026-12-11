/**
 * Bouton « Installer l'appli » : capture l'évènement beforeinstallprompt
 * (Chrome / Edge / Android). Sur iPhone, l'installation passe par
 * Partager → « Sur l'écran d'accueil » (on l'explique dans Réglages).
 */
import { useEffect, useState } from 'react'

export function useInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState(null)
  const [installed, setInstalled] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches,
  )
  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault()
      setPromptEvent(e)
    }
    const onInstalled = () => setInstalled(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])
  const install = async () => {
    if (!promptEvent) return
    promptEvent.prompt()
    try {
      await promptEvent.userChoice
    } finally {
      setPromptEvent(null)
    }
  }
  return { canInstall: Boolean(promptEvent), installed, install }
}
