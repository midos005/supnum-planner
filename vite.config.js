import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Configuration Vite.
// `base: './'` : chemins relatifs, le site fonctionne donc sur GitHub Pages
// quel que soit le nom du dépôt (https://<utilisateur>.github.io/<depot>/).
// L'appli n'a pas de routeur (navigation par onglets en mémoire) : aucun 404 au rechargement.

/**
 * Morceaux chargés à la demande, exclus du pré-cache : la 3D (Three.js et
 * @react-three sont dans « Stage ») et les statistiques (Recharts est dans
 * « StatsView »). Pas de découpage manuel (manualChunks) : Rollup y entraîne
 * les dépendances partagées (React) et le morceau serait chargé dès le départ.
 */
const LAZY_CHUNKS = ['Stage', 'HeroScene', 'CelebrationScene', 'StatsTowers', 'StatsView']

export default defineConfig({
  base: './',
  plugins: [
    react(),
    // PWA : installable + hors ligne. Le service worker (Workbox) met en cache
    // l'appli (sauf 3D et graphiques, mis en cache à la première utilisation) et les polices ;
    // sw-notify.js gère le clic sur une notification.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Q05',
        short_name: 'Q05',
        description: 'Q05 : examens, devoirs et TP planifiés à l’heure près, rappels, méthodes d’apprentissage et bien-être pour étudiants.',
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#4F46E5',
        background_color: '#f8fafc',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        // Hors pré-cache : la 3D (Three.js, scènes) et Recharts, lourds et non essentiels.
        // Ils sont mis en cache à leur première utilisation (runtimeCaching ci-dessous).
        globIgnores: LAZY_CHUNKS.map((name) => `assets/${name}-*.js`),
        importScripts: ['sw-notify.js'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Expression écrite en dur : Workbox recopie cette fonction telle quelle dans le service worker.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/assets\/(Stage|HeroScene|CelebrationScene|StatsTowers|StatsView)-[\w-]+\.js$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'q05-lazy-chunks',
              // Noms avec empreinte (hash) : une nouvelle version = une nouvelle URL.
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
