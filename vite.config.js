import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configuration Vite.
// `base: './'` : chemins relatifs, le site fonctionne donc sur GitHub Pages
// quel que soit le nom du dépôt (https://<utilisateur>.github.io/<depot>/).
// L'appli n'a pas de routeur (navigation par onglets en mémoire) : aucun 404 au rechargement.
export default defineConfig({
  plugins: [react()],
  base: './',
})
