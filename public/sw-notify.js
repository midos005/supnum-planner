/**
 * Ajout au service worker (chargé par importScripts) :
 * un clic sur une notification ouvre l'appli, ou remet au premier plan
 * l'onglet / la fenêtre déjà ouverte.
 */
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const scope = self.registration.scope
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => c.url.startsWith(scope))
      if (open) return open.focus()
      return self.clients.openWindow(scope)
    }),
  )
})
