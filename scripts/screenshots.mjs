/**
 * Captures d'écran de toutes les vues (mobile 390 px), en clair / sombre et FR / AR.
 * Utilise playwright-core avec le navigateur Chromium déjà installé sur la machine
 * (aucun téléchargement de navigateur).
 *
 *   node scripts/screenshots.mjs <dossier> [url] [chemin-du-navigateur] [--motion]
 *   ex. node scripts/screenshots.mjs docs/screenshots/after http://localhost:5173/
 * --motion : animations et scènes 3D actives (WebGL logiciel SwiftShader) ;
 *            sans l'option, « réduire les animations » (replis SVG, captures stables).
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const MOTION = process.argv.includes('--motion')
const OUT = args[0] || 'docs/screenshots/after'
const URL = args[1] || 'http://localhost:5173/'
const EXE = args[2] || process.env.CHROME_PATH || '/usr/bin/brave-browser'
const KEY = 'supnum-planner:v2'

fs.mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({
  executablePath: EXE,
  headless: true,
  args: MOTION ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
})
const WAIT_3D = MOTION ? 2200 : 400
const errors = []

async function newPage(colorScheme) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    colorScheme,
    reducedMotion: MOTION ? 'no-preference' : 'reduce', // sans --motion : captures stables, replis SVG
  })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(`${colorScheme}: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && errors.push(`${colorScheme}: ${m.text()}`))
  return { ctx, page }
}

/** Étape 2 de l'onboarding (rythme) → étape 3. */
const nextFromRhythm = (page) => page.locator('#onb-hours').locator('xpath=ancestor::div[contains(@class,"space-y-6")][1]').locator('button').last().click()

/** Prépare un état de démo (exemple chargé + 1 tâche cochée) une seule fois. */
async function demoState() {
  const { ctx, page } = await newPage('light')
  await page.goto(URL)
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.locator('#onb-name').fill('Aminetou')
  await page.locator('#onb-name').press('Enter')
  await nextFromRhythm(page)
  await page.locator('button:has-text("exemple")').first().click()
  await page.waitForTimeout(600)
  await page.locator('main input[type=checkbox]').first().evaluate((el) => el.click())
  await page.waitForTimeout(300)
  const state = await page.evaluate((k) => localStorage.getItem(k), KEY)
  await ctx.close()
  return JSON.parse(state)
}

/**
 * Capture pleine page. L'en-tête et la barre du bas (position fixe) sont rendus
 * statiques le temps de la capture, sinon ils apparaissent au milieu de l'image.
 */
async function shoot(page, name) {
  const style = await page.addStyleTag({ content: 'header.sticky, nav[aria-label] { position: static !important; }' })
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true })
  await style.evaluate((el) => el.remove())
}
const nav = (page, i) => page.locator('nav[aria-label] button').nth(i).click()

const base = await demoState()

for (const scheme of ['light', 'dark']) {
  for (const lang of (process.env.LANGS || 'fr,en,ar').split(',')) {
    const tag = `${lang}-${scheme}`
    const { ctx, page } = await newPage(scheme)
    await page.goto(URL)

    // Onboarding (étapes 1 et 2)
    await page.evaluate(([k, l]) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify({ lang: l })) }, [KEY, lang])
    await page.reload()
    await page.waitForTimeout(WAIT_3D)
    await shoot(page, `onboarding-1-${tag}`)
    await page.locator('#onb-name').fill('Aminetou')
    await page.locator('#onb-name').press('Enter')
    await page.waitForTimeout(400)
    await shoot(page, `onboarding-2-${tag}`)
    await nextFromRhythm(page)
    await page.waitForTimeout(400)
    await shoot(page, `onboarding-3-${tag}`)

    // Appli avec l'exemple
    await page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [KEY, { ...base, lang }])
    await page.reload()
    await page.waitForTimeout(600)
    await shoot(page, `today-${tag}`)
    // Navigation : 0 Aujourd'hui · 1 Planning · 2 Ajouter · 3 Focus · 4 Plus
    await nav(page, 1); await page.waitForTimeout(400); await shoot(page, `planning-${tag}`)
    await nav(page, 2); await page.waitForTimeout(500)
    await page.screenshot({ path: path.join(OUT, `add-${tag}.png`) }); await page.keyboard.press('Escape'); await page.waitForTimeout(300)
    await nav(page, 3); await page.waitForTimeout(400); await shoot(page, `focus-${tag}`)
    await page.locator('main fieldset label').nth(1).click(); await page.waitForTimeout(400); await shoot(page, `methods-${tag}`)
    const more = async (i) => { await nav(page, 4); await page.waitForTimeout(300); await page.locator('main ul button').nth(i).click(); await page.waitForTimeout(500) }
    await nav(page, 4); await page.waitForTimeout(300); await shoot(page, `more-${tag}`)
    await more(0); await shoot(page, `deadlines-${tag}`)
    await more(1); await page.waitForTimeout(WAIT_3D); await shoot(page, `stats-${tag}`)
    await more(2); await shoot(page, `settings-${tag}`)
    // Fin de journée : cocher les tâches restantes → célébration
    await nav(page, 0); await page.waitForTimeout(400)
    const overlay = page.locator('div.fixed.inset-0.z-\\[55\\]')
    for (let i = 0; i < 6 && !(await overlay.count()); i++) {
      const box = page.locator('main input[type=checkbox]:not(:checked)').first()
      if (!(await box.count())) break
      await box.evaluate((el) => el.click()); await page.waitForTimeout(150)
    }
    if (process.env.DEBUG) console.log('surcouche avant attente :', await overlay.count())
    await page.waitForTimeout(MOTION ? 1000 : 300)
    if (process.env.DEBUG) console.log('surcouche avant capture :', await overlay.count())
    await page.screenshot({ path: path.join(OUT, `celebration-${tag}.png`) })
    await ctx.close()
    console.log(`✓ ${tag}`)
  }
}

await browser.close()
console.log(errors.length ? `Erreurs console :\n${errors.join('\n')}` : 'Aucune erreur console.')
