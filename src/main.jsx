/**
 * Point d'entrée : monte l'application React.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { ToastProvider } from './ui/Toast.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </StrictMode>,
)

// Écran de démarrage : retiré dès que l'appli est affichée (au moins 500 ms, total < 1 s).
const splash = document.getElementById('splash')
if (splash) {
  const shownFor = performance.now()
  setTimeout(() => {
    splash.classList.add('out')
    setTimeout(() => splash.remove(), 220)
  }, Math.max(0, 500 - shownFor))
}
