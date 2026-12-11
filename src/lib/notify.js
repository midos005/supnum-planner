/**
 * Notifications du navigateur.
 * - La permission n'est demandée qu'après un clic explicite (Réglages).
 * - Affichage via le service worker quand il existe (obligatoire sur Android),
 *   sinon `new Notification()`.
 * - Notification Triggers (TimestampTrigger) : utilisés seulement si le
 *   navigateur les propose (rare) ; sinon les rappels reposent sur setTimeout,
 *   donc ne partent que si l'appli est ouverte (ou en arrière-plan récent).
 */

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window
}

/** 'granted' | 'denied' | 'default' | 'unsupported' */
export function permissionState() {
  if (!notificationsSupported()) return 'unsupported'
  return Notification.permission
}

/** À appeler uniquement dans un gestionnaire de clic. */
export async function requestPermission() {
  if (!notificationsSupported()) return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return Notification.permission
  }
}

async function registration() {
  try {
    if (!('serviceWorker' in navigator)) return null
    return (await navigator.serviceWorker.getRegistration()) || null
  } catch {
    return null
  }
}

/** Les déclencheurs programmés (Notification Triggers) sont-ils disponibles ? */
export function triggersSupported() {
  return typeof window !== 'undefined' && 'TimestampTrigger' in window
}

/**
 * Affiche une notification maintenant, ou à `atMs` si les Notification Triggers existent.
 * @returns {Promise<boolean>} true si la notification a été affichée / programmée
 */
export async function showNotification(title, { body = '', tag, lang = 'fr', atMs } = {}) {
  if (permissionState() !== 'granted') return false
  const options = {
    body,
    tag,
    lang,
    dir: lang === 'ar' ? 'rtl' : 'ltr',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
  }
  try {
    const reg = await registration()
    if (atMs && triggersSupported() && reg) {
      // eslint-disable-next-line no-undef
      await reg.showNotification(title, { ...options, showTrigger: new TimestampTrigger(atMs) })
      return true
    }
    if (reg) {
      await reg.showNotification(title, options)
      return true
    }
    new Notification(title, options)
    return true
  } catch {
    return false
  }
}
