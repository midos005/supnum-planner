/**
 * Génère les icônes PWA et l'image Open Graph à partir du logo Q05.
 *   node scripts/brand-assets.mjs [chemin-du-navigateur]
 * - icônes « any » : tuile arrondie blanche (et version sombre #0F172A)
 * - icônes « maskable » : fond plein, logo dans la zone sûre (≈ 60 %)
 * - public/og-image.png : 1200 × 630 pour le partage du lien
 */
import fs from 'node:fs'
import { chromium } from 'playwright-core'

const EXE = process.argv[2] || process.env.CHROME_PATH || '/usr/bin/brave-browser'
const light = fs.readFileSync('public/logo.svg', 'utf8')
const dark = fs.readFileSync('public/logo-dark.svg', 'utf8')
const uri = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

/** Tuile carrée : fond, rayon, logo centré à `scale` de la taille. */
const tile = (size, bg, logo, scale, radius) => `
  <div style="width:${size}px;height:${size}px;background:${bg};border-radius:${radius}px;display:flex;align-items:center;justify-content:center">
    <img src="${uri(logo)}" style="width:${size * scale}px;height:${size * scale}px">
  </div>`

const ICONS = [
  ['icon-192.png', 192, '#FFFFFF', light, 0.74, 42],
  ['icon-512.png', 512, '#FFFFFF', light, 0.74, 112],
  ['maskable-512.png', 512, '#FFFFFF', light, 0.6, 0],
  ['apple-touch-icon.png', 180, '#FFFFFF', light, 0.66, 0],
  ['icon-dark-192.png', 192, '#0F172A', dark, 0.74, 42],
  ['icon-dark-512.png', 512, '#0F172A', dark, 0.74, 112],
  ['maskable-dark-512.png', 512, '#0F172A', dark, 0.6, 0],
]

const browser = await chromium.launch({ executablePath: EXE, headless: true })
for (const [name, size, bg, logo, scale, radius] of ICONS) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<html><body style="margin:0;background:transparent">${tile(size, bg, logo, scale, radius)}</body></html>`)
  await page.waitForTimeout(100)
  await page.screenshot({ path: `public/icons/${name}`, omitBackground: true })
  await page.close()
}

// Image Open Graph 1200 × 630
const og = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await og.setContent(`<!doctype html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600&family=Space+Grotesk:wght@700&display=swap" rel="stylesheet">
<style>
  body{margin:0;width:1200px;height:630px;background:#F8FAFC;font-family:Inter,sans-serif;overflow:hidden;position:relative}
  .ring{position:absolute;border-radius:50%;border:2px solid rgba(79,70,229,.10)}
  .wrap{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 96px}
  .mark{display:flex;align-items:center;gap:18px}
  .mark span{font:700 168px/1 'Space Grotesk',sans-serif;color:#0F172A;letter-spacing:-.04em}
  h1{margin:36px 0 0;font:600 44px/1.2 Inter,sans-serif;color:#0F172A;max-width:900px}
  p{margin:18px 0 0;font:500 28px/1.4 Inter,sans-serif;color:#475569}
  .bar{position:absolute;left:0;right:0;bottom:0;height:14px;background:linear-gradient(90deg,#4F46E5 0 70%,#10B981 70% 100%)}
</style></head><body>
  <div class="ring" style="width:760px;height:760px;right:-220px;top:-180px"></div>
  <div class="ring" style="width:520px;height:520px;right:-100px;top:-60px;border-color:rgba(16,185,129,.14)"></div>
  <div class="wrap">
    <div class="mark"><img src="${uri(light)}" style="width:190px;height:190px"><span>05</span></div>
    <h1>Ton planning de révisions, à l'heure près.</h1>
    <p>Examens · Devoirs · TP · Rappels · Méthodes · Français / العربية</p>
  </div>
  <div class="bar"></div>
</body></html>`)
await og.evaluate(() => document.fonts.ready)
await og.waitForTimeout(400)
await og.screenshot({ path: 'public/og-image.png' })
await browser.close()
console.log('Icônes et image Open Graph générées.')
