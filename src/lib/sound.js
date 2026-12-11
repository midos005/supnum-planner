/**
 * Petit son de fin de Pomodoro généré avec la Web Audio API (aucun fichier).
 * Les navigateurs bloquent le son tant que l'utilisateur n'a pas cliqué :
 * `unlockAudio()` est donc appelée sur le clic « Démarrer ».
 */

let ctx = null

export function unlockAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    if (!ctx) ctx = new AC()
    if (ctx.state === 'suspended') ctx.resume()
  } catch {
    /* audio indisponible */
  }
}

/** Trois notes douces montantes. */
export function playChime() {
  try {
    if (!ctx) return
    const notes = [660, 880, 1046]
    notes.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.22
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.55)
    })
  } catch {
    /* audio indisponible */
  }
}
