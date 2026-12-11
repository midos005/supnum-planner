/**
 * Captures de démo 390×844 (clair / sombre, FR / AR par défaut) :
 * accueil, puis Aujourd'hui et Planning après « Voir un exemple ».
 * Nécessite `npm run dev` ; utilise playwright-core et un Chromium local.
 *
 *   node scripts/screenshots-demo.mjs [dossier] [url]
 *   LANGS=fr,en,ar node scripts/screenshots-demo.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const OUT = process.argv[2] || 'docs/screenshots/demo'
const URL = process.argv[3] || 'http://localhost:5173/'
const EXE = process.env.CHROME_PATH || '/usr/bin/brave-browser'
const LANGS = (process.env.LANGS || 'fr,ar').split(',')
const KEY = 'supnum-planner:v2'

fs.mkdirSync(OUT, { recursive: true })
// WebGL logiciel pour voir la scène 3D de l'accueil
const browser = await chromium.launch({ executablePath: EXE, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const errors = []
for (const scheme of ['light', 'dark'])
  for (const lang of LANGS) {
    const tag = `${lang}-${scheme}`
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: scheme })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errors.push(`${tag}: ${e.message}`))
    await page.goto(URL)
    await page.evaluate(([k, l]) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify({ lang: l })) }, [KEY, lang])
    await page.reload()
    await page.waitForTimeout(2500) // scène 3D
    await page.locator('#onb-name').blur()
    await page.screenshot({ path: path.join(OUT, `welcome-${tag}.png`) })
    await page.locator('button:has(svg.lucide-sparkles)').first().click()
    await page.waitForTimeout(900)
    await page.screenshot({ path: path.join(OUT, `today-${tag}.png`) })
    await page.locator('nav button').nth(1).click()
    await page.waitForTimeout(700)
    await page.screenshot({ path: path.join(OUT, `planning-${tag}.png`) })
    await ctx.close()
    console.log(`✓ ${tag}`)
  }
await browser.close()
console.log(errors.length ? `Erreurs :\n${errors.join('\n')}` : 'Aucune erreur console.')
