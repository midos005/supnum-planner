/**
 * Tests du planificateur et de la migration (node scripts/test-scheduler.mjs).
 */
import assert from 'node:assert/strict'
import {
  generatePlan, replan, CHAPTER_MIN, assignmentPieces, lastWorkDay, isDeadline,
} from '../src/lib/scheduler.js'
import { buildSampleItems } from '../src/lib/sampleData.js'
import { addDays } from '../src/lib/dates.js'
import { migrateV1, defaultSettings, normalize } from '../src/lib/storage.js'
import { busyBlocks, blockedTime, BREAK_MIN, EXAM_MARGIN } from '../src/lib/slots.js'
import { toMin } from '../src/lib/time.js'
import { computeReminders, at } from '../src/lib/reminders.js'
import { buildICS, fold, escapeText, trigger, stamp } from '../src/lib/ics.js'
import { makeTPure } from './i18n-node.mjs'
import { suggestMethod, methodOf, methodKey } from '../src/lib/methods.js'
import { syncRecalls, answerQuestion, questionQueue, RECALL_OFFSETS } from '../src/lib/recall.js'
import { nextPhase, phaseSeconds } from '../src/lib/pomodoro.js'
import { plannedVsActual, hoursByMethod, actualMinutes, studiedToday } from '../src/lib/stats.js'

let passed = 0
let section = ''
function test(name, fn) {
  try {
    fn()
    passed++
    console.log(`  ✓ ${name}`)
  } catch (err) {
    console.error(`  ✗ [${section}] ${name}\n    ${err.message}`)
    process.exitCode = 1
  }
}
const group = (name) => { section = name; console.log(`\n${name}`) }
const settings = (over = {}) => ({ ...defaultSettings(), ...over })
const allTasks = (plan) => plan.days.flatMap((d) => d.tasks)
const minutesOf = (tasks) => Math.round(tasks.reduce((s, t) => s + t.hours * 60, 0))

/** Règles communes : max par jour, jamais après l'échéance, règle du jour J. */
function checkRules(plan, items, maxHours, label) {
  const examDates = new Set(items.filter((i) => i.type === 'exam').map((i) => i.date))
  const started = new Set()
  for (const day of plan.days) {
    const total = minutesOf(day.tasks)
    assert.ok(total <= maxHours * 60, `${label} ${day.date}: ${total} min > ${maxHours} h`)
    for (const t of day.tasks) {
      const item = items.find((i) => i.id === t.itemId)
      if (item.type === 'exam') assert.ok(t.date < item.date, `${label}: ${t.id} le jour de l'examen ou après`)
      else assert.ok(t.date <= item.date, `${label}: ${t.id} après le rendu`)
      if ((t.kind === 'chapter' || t.kind === 'work') && examDates.has(day.date))
        assert.ok(started.has(t.itemId), `${label} ${day.date}: ${t.title} commencé un jour d'examen`)
    }
    for (const t of day.tasks) if (t.kind === 'chapter' || t.kind === 'work') started.add(t.itemId)
  }
}

group('Exemple SupNum (examens + devoir + TP + cours)')
for (const start of ['2026-12-11', '2026-12-08', '2026-12-10', '2026-12-13']) {
  const items = buildSampleItems(start)
  const plan = generatePlan({ items, settings: settings(), startDate: start })

  test(`départ ${start} : max 4 h, pas de nouveau travail le jour d'un examen`, () => checkRules(plan, items, 4, start))

  test(`départ ${start} : révision générale la veille de chaque examen`, () => {
    for (const e of items.filter((i) => i.type === 'exam')) {
      const eve = addDays(e.date, -1)
      if (eve < start) continue
      const day = plan.days.find((d) => d.date === eve)
      assert.ok(day.tasks.some((t) => t.kind === 'review' && t.itemId === e.id), `pas de révision ${e.subject} le ${eve}`)
    }
  })

  test(`départ ${start} : finalisation le dernier jour possible de chaque devoir / TP`, () => {
    for (const a of items.filter((i) => i.type === 'assignment' || i.type === 'lab')) {
      const last = lastWorkDay(a, settings())
      const day = plan.days.find((d) => d.date === last)
      assert.ok(day.tasks.some((t) => t.kind === 'final' && t.itemId === a.id), `pas de finalisation ${a.title} le ${last}`)
      assert.ok(!allTasks(plan).some((t) => t.itemId === a.id && t.kind === 'review'), 'un devoir n’a pas de révision générale')
    }
  })

  test(`départ ${start} : tout est planifié`, () => assert.equal(plan.unplanned.length, 0, JSON.stringify(plan.unplanned)))

  test(`départ ${start} : matières difficiles = plus de temps par chapitre`, () => {
    const py = items[0]
    const min = minutesOf(allTasks(plan).filter((t) => t.itemId === py.id && t.kind === 'chapter'))
    assert.equal(min, py.chapters.length * CHAPTER_MIN[3])
  })

  test(`départ ${start} : un devoir reçoit exactement sa durée estimée`, () => {
    for (const a of items.filter((i) => i.type === 'assignment' || i.type === 'lab'))
      assert.equal(minutesOf(allTasks(plan).filter((t) => t.itemId === a.id)), a.hours * 60, a.title)
  })

  test(`départ ${start} : les cours ne génèrent aucune tâche`, () => {
    const classIds = new Set(items.filter((i) => i.type === 'class').map((i) => i.id))
    assert.ok(!allTasks(plan).some((t) => classIds.has(t.itemId)))
  })
}

group('Devoirs et TP')
test('découpage en séances de 2 h max + finalisation', () => {
  const { pieces, final } = assignmentPieces({ hours: 5 })
  assert.equal(final, 60)
  assert.equal(pieces.reduce((s, p) => s + p.total, 0), 240)
  assert.ok(pieces.every((p) => p.total <= 120 && p.total % 30 === 0))
})
test('devoir court : tout en finalisation', () => {
  const { pieces, final } = assignmentPieces({ hours: 0.5 })
  assert.equal(pieces.length, 0)
  assert.equal(final, 30)
})
test('rendu tôt le matin → dernier jour = la veille', () => {
  assert.equal(lastWorkDay({ date: '2026-12-15', time: '08:30', hours: 3 }, settings()), '2026-12-14')
  assert.equal(lastWorkDay({ date: '2026-12-15', time: '18:00', hours: 3 }, settings()), '2026-12-15')
})
test('règle du jour J aussi pour un devoir : il démarre avant la série d’examens', () => {
  const items = [
    { id: 'e1', type: 'exam', subject: 'A', date: '2026-12-14', time: '09:00', difficulty: 1, chapters: [{ id: 'c0', title: '1' }] },
    { id: 'e2', type: 'exam', subject: 'B', date: '2026-12-15', time: '09:00', difficulty: 1, chapters: [{ id: 'c0', title: '1' }] },
    { id: 'd1', type: 'assignment', title: 'Devoir', subject: 'C', date: '2026-12-16', time: '18:00', hours: 3, difficulty: 2 },
  ]
  const plan = generatePlan({ items, settings: settings(), startDate: '2026-12-12' })
  checkRules(plan, items, 4, 'jour J devoir')
  assert.equal(plan.unplanned.length, 0)
})

group('Horaires précis (seconde passe)')
/** Vérifie les horaires d'un planning. */
function checkSlots(plan, items, st, label) {
  const win = { start: toMin(st.dayStart), end: Math.min(toMin(st.dayEnd), toMin(st.bedtime)) }
  for (const day of plan.days) {
    // Temps bloqué : cours (+ battement), pause repas, examens (− 1 h)
    const busy = blockedTime(day.date, items, st)
    const sorted = [...day.tasks].sort((a, b) => toMin(a.start) - toMin(b.start))
    sorted.forEach((t, k) => {
      assert.ok(t.start && t.end, `${label} ${t.id} sans horaire`)
      const s = toMin(t.start), e = toMin(t.end)
      assert.equal(e - s, Math.round(t.hours * 60), `${label} ${t.id} durée incohérente`)
      assert.ok(s >= win.start && e <= win.end, `${label} ${t.id} hors fenêtre (${t.start}-${t.end})`)
      for (const b of busy) assert.ok(e <= b.start || s >= b.end, `${label} ${t.id} chevauche ${b.kind} ${b.subject}`)
      if (k > 0) assert.ok(s - toMin(sorted[k - 1].end) >= 10, `${label} ${day.date}: pas de pause entre ${sorted[k - 1].id} et ${t.id}`)
    })
  }
}
for (const start of ['2026-12-11', '2026-12-08', '2026-12-13']) {
  const items = buildSampleItems(start)
  const st = settings()
  const plan = generatePlan({ items, settings: st, startDate: start })
  test(`départ ${start} : aucun chevauchement (cours + battement, repas, examens − 1 h), pauses, fenêtre respectée`, () => checkSlots(plan, items, st, start))
  test(`départ ${start} : la finalisation du jour de rendu finit avant l'heure de rendu`, () => {
    for (const t of allTasks(plan).filter((x) => x.kind === 'final')) {
      const item = items.find((i) => i.id === t.itemId)
      if (t.date === item.date) assert.ok(toMin(t.end) <= toMin(item.time) - 30, `${t.id} finit à ${t.end}, rendu ${item.time}`)
    }
  })
}
test('heure de coucher avancée (20:00) : aucune tâche après', () => {
  const items = buildSampleItems('2026-12-08')
  const st = settings({ bedtime: '20:00' })
  const plan = generatePlan({ items, settings: st, startDate: '2026-12-08' })
  for (const t of allTasks(plan)) assert.ok(toMin(t.end) <= toMin('20:00'), `${t.id} finit à ${t.end}`)
  checkSlots(plan, items, st, 'coucher 20:00')
})
test('journée courte (08:00–12:00) avec un cours : la capacité baisse, rien ne chevauche', () => {
  const items = [
    { id: 'e', type: 'exam', subject: 'A', date: '2026-12-16', time: '09:00', difficulty: 3, chapters: ['1', '2', '3'].map((t, i) => ({ id: `c${i}`, title: t })) },
    { id: 'k', type: 'class', subject: 'Cours', weekday: 5, start: '08:00', end: '11:00' }, // vendredi
  ]
  const st = settings({ dayStart: '08:00', dayEnd: '12:00' })
  const plan = generatePlan({ items, settings: st, startDate: '2026-12-11' })
  checkSlots(plan, items, st, 'courte')
  assert.ok(Math.round(plan.days[0].tasks.reduce((s, t) => s + t.hours * 60, 0)) <= 60, 'vendredi : 1 h libre seulement')
})
test('aujourd’hui à 20:30 : rien n’est placé dans le passé', () => {
  const items = buildSampleItems('2026-12-11')
  const plan = generatePlan({ items, settings: settings(), startDate: '2026-12-11', nowMin: toMin('20:30') })
  for (const t of plan.days[0].tasks) assert.ok(toMin(t.start) >= toMin('20:30'), `${t.id} à ${t.start}`)
})
test('pas de créneau assez long → la tâche est signalée (unplanned), pas tronquée', () => {
  const items = [{ id: 'e', type: 'exam', subject: 'A', date: '2026-12-13', time: '09:00', difficulty: 3, chapters: [{ id: 'c0', title: 'Long' }] }]
  // fenêtre de 45 min seulement : un chapitre de 2 h ne rentre jamais
  const plan = generatePlan({ items, settings: settings({ dayStart: '08:00', dayEnd: '08:45' }), startDate: '2026-12-11' })
  assert.ok(plan.unplanned.length > 0)
  for (const t of allTasks(plan)) assert.ok(toMin(t.end) <= toMin('08:45'))
})
test(`pause de ${BREAK_MIN} min et marge de ${EXAM_MARGIN} min avant un examen`, () => {
  assert.ok(BREAK_MIN >= 10 && BREAK_MIN <= 15)
  const b = busyBlocks('2026-12-14', [{ id: 'e', type: 'exam', date: '2026-12-14', time: '09:00', duration: 2 }])
  assert.deepEqual([b[0].start, b[0].end], [toMin('08:00'), toMin('11:00')])
})

group('Pause repas et battement après les cours')
{
  /** Toutes les tâches de la semaine d'exemple, avec leur date. */
  const sampleTasks = (st, start = '2026-12-11') => {
    const items = buildSampleItems(start)
    return { items, tasks: allTasks(generatePlan({ items, settings: st, startDate: start })) }
  }
  const overlaps = (t, s, e) => toMin(t.start) < e && toMin(t.end) > s

  test('réglages par défaut : repas 12:30–14:00 activé, battement 15 min', () => {
    const d = defaultSettings()
    assert.deepEqual(d.meal, { enabled: true, start: '12:30', end: '14:00' })
    assert.equal(d.classBuffer, 15)
  })
  test('aucune tâche pendant la pause repas (12:30–14:00)', () => {
    const { tasks } = sampleTasks(settings())
    assert.ok(tasks.length > 0)
    for (const t of tasks) assert.ok(!overlaps(t, toMin('12:30'), toMin('14:00')), `${t.id} ${t.date} ${t.start}–${t.end}`)
  })
  test('aucune tâche dans les 15 min qui suivent un cours', () => {
    const { items, tasks } = sampleTasks(settings())
    const days = new Set(tasks.map((t) => t.date))
    let checked = 0
    for (const date of days)
      for (const c of busyBlocks(date, items).filter((b) => b.kind === 'class')) {
        checked++
        for (const t of tasks.filter((x) => x.date === date)) assert.ok(!overlaps(t, c.end, c.end + 15), `${t.id} commence à ${t.start}, cours fini à ${c.end / 60}h`)
      }
    assert.ok(checked > 0, 'au moins un cours vérifié')
  })
  test('cas signalé : cours jusqu’à 12:15 → pas de tâche à 12:15, ni avant 14:00', () => {
    // Vendredi 11/12 : cours 10:15–12:15 (Indexation et SEO)
    const { tasks } = sampleTasks(settings())
    const friday = tasks.filter((t) => t.date === '2026-12-11')
    assert.ok(!friday.some((t) => t.start === '12:15'))
    for (const t of friday) assert.ok(toMin(t.end) <= toMin('12:30') || toMin(t.start) >= toMin('14:00'), `${t.id} ${t.start}–${t.end}`)
  })
  test('battement réglable : 30 min après un cours', () => {
    const items = [
      { id: 'e', type: 'exam', subject: 'A', date: '2026-12-16', time: '09:00', difficulty: 2, chapters: [{ id: 'c0', title: '1' }] },
      { id: 'k', type: 'class', subject: 'Cours', weekday: 5, start: '08:00', end: '10:00' },
    ]
    const st = settings({ classBuffer: 30, dayStart: '08:00', dayEnd: '12:30', meal: { enabled: false, start: '12:30', end: '14:00' } })
    const day = generatePlan({ items, settings: st, startDate: '2026-12-11' }).days[0]
    assert.ok(day.tasks.length > 0)
    for (const t of day.tasks) assert.ok(toMin(t.start) >= toMin('10:30'), `${t.id} à ${t.start}`)
  })
  test('pause repas désactivée : le créneau de midi est de nouveau utilisable', () => {
    // Journée 11:00–15:00 sans cours : avec le repas, un bloc de 2 h ne rentre pas avant 14:00.
    const items = [{ id: 'e', type: 'exam', subject: 'A', date: '2026-12-16', time: '09:00', difficulty: 3, chapters: ['1', '2', '3'].map((x, i) => ({ id: `c${i}`, title: x })) }]
    const base = { dayStart: '11:00', dayEnd: '15:00' }
    const on = generatePlan({ items, settings: settings(base), startDate: '2026-12-11' }).days[0].tasks
    const off = generatePlan({ items, settings: settings({ ...base, meal: { enabled: false, start: '12:30', end: '14:00' } }), startDate: '2026-12-11' }).days[0].tasks
    for (const t of on) assert.ok(!overlaps(t, toMin('12:30'), toMin('14:00')), `repas activé : ${t.start}–${t.end}`)
    assert.ok(off.some((t) => overlaps(t, toMin('12:30'), toMin('14:00'))), 'repas désactivé : une tâche occupe midi')
    assert.ok(minutesOf(off) > minutesOf(on), 'plus de temps disponible sans repas')
  })
  test('la pause repas apparaît dans la frise, sans recouvrir un cours', () => {
    const items = [{ id: 'k', type: 'class', subject: 'Cours', weekday: 5, start: '12:00', end: '13:00' }]
    const meal = busyBlocks('2026-12-11', items, settings()).filter((b) => b.kind === 'meal')
    assert.deepEqual(meal.map((b) => [b.start, b.end]), [[toMin('13:00'), toMin('14:00')]])
    assert.equal(busyBlocks('2026-12-11', [], settings({ meal: { enabled: false, start: '12:30', end: '14:00' } })).length, 0)
  })
  test('migration : un utilisateur existant reçoit repas et battement par défaut', () => {
    const v2 = normalize({ version: 2, settings: { maxHours: 5, dayStart: '09:00' } })
    assert.deepEqual(v2.settings.meal, defaultSettings().meal)
    assert.equal(v2.settings.classBuffer, 15)
    assert.equal(v2.settings.dayStart, '09:00')
    const v1 = normalize(migrateV1({ version: 1, settings: { maxHours: 3 }, exams: [] }))
    assert.equal(v1.settings.meal.enabled, true)
    const partial = normalize({ settings: { meal: { enabled: false } } })
    assert.deepEqual(partial.settings.meal, { enabled: false, start: '12:30', end: '14:00' })
  })
}

group('Rappels (calcul)')
{
  const t = makeTPure('fr')
  const start = '2026-12-13' // dimanche, veille de l'examen de Python
  const items = buildSampleItems('2026-12-11')
  const st = settings()
  const plan = generatePlan({ items, settings: st, startDate: start })
  const state = { items, settings: st, plan, completed: {}, lang: 'fr' }
  const now = at(start, toMin('07:00'))
  const list = computeReminders(state, now, t)
  test('rappel 5 min avant chaque tâche à venir (aujourd’hui et demain)', () => {
    const first = plan.days[0].tasks[0]
    const r = list.find((x) => x.id === `task:${first.id}`)
    assert.ok(r, 'rappel manquant')
    assert.equal(r.at, at(start, toMin(first.start) - 5))
  })
  test('rappel du coucher 30 min avant, réveil le jour de l’examen (≤ 2 h avant)', () => {
    assert.equal(list.find((x) => x.id === `bed:${start}`).at, at(start, toMin('22:30')))
    const wake = list.find((x) => x.kind === 'examMorning')
    assert.equal(wake.at, at('2026-12-14', toMin('07:00')))
  })
  test('uniquement le futur, dans les 24 h, triés', () => {
    assert.ok(list.every((x) => x.at > now && x.at <= now + 24 * 3600e3))
    assert.ok(list.every((x, i) => i === 0 || list[i - 1].at <= x.at))
  })
  test('rappels désactivés → absents ; tâche cochée → pas de rappel', () => {
    const first = plan.days[0].tasks[0]
    const off = { ...state, completed: { [first.id]: { task: first, doneOn: start } }, settings: { ...st, reminders: { ...st.reminders, bedtime: false, examMorning: false } } }
    const l2 = computeReminders(off, now, t)
    assert.ok(!l2.some((x) => x.kind === 'bedtime' || x.kind === 'examMorning'))
    assert.ok(!l2.some((x) => x.id === `task:${first.id}`))
  })
  test('veille d’un rendu à 19:00', () => {
    const due = items.find((i) => i.type === 'assignment')
    const eve = addDays(due.date, -1)
    const l3 = computeReminders({ ...state, plan: null }, at(eve, toMin('08:00')), t)
    assert.equal(l3.find((x) => x.kind === 'dueEve').at, at(eve, toMin('19:00')))
  })
}

group('Export calendrier (.ics)')
{
  const t = makeTPure('fr')
  const items = buildSampleItems('2026-12-11')
  const plan = generatePlan({ items, settings: settings(), startDate: '2026-12-11' })
  const ics = buildICS({ items, settings: settings(), plan, completed: {} }, { today: '2026-12-11', now: new Date(Date.UTC(2026, 11, 11)), t })
  const lines = ics.split('\r\n')
  test('structure : VCALENDAR, un VEVENT par tâche / examen / rendu / cours, une VALARM au moins par événement', () => {
    assert.equal(lines[0], 'BEGIN:VCALENDAR')
    const events = lines.filter((l) => l === 'BEGIN:VEVENT').length
    const expected = plan.days.flatMap((d) => d.tasks).length + items.length
    assert.equal(events, expected)
    assert.ok(lines.filter((l) => l === 'BEGIN:VALARM').length >= events)
    assert.equal(lines.filter((l) => l.startsWith('BEGIN')).length, lines.filter((l) => l.startsWith('END')).length)
  })
  test('cours récurrents (RRULE hebdomadaire) et lignes ≤ 75 octets', () => {
    assert.ok(lines.some((l) => l.startsWith('RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=')))
    const enc = new TextEncoder()
    assert.ok(lines.every((l) => enc.encode(l).length <= 75))
  })
  test('helpers : échappement, pliage, déclencheurs, horodatage', () => {
    assert.equal(escapeText('a,b;c\nd'), 'a\\,b\;c\\nd')
    assert.equal(fold('x'.repeat(80)).split('\r\n ').map((p) => p.length).join(','), '75,5')
    assert.equal(trigger(5), '-PT5M')
    assert.equal(trigger(90), '-PT1H30M')
    assert.equal(trigger(1440), '-P1D')
    assert.equal(stamp('2026-12-14', 540), '20261214T090000')
  })
}

group('Méthodes d’apprentissage')
test('suggestion selon le type de tâche et la matière', () => {
  assert.equal(suggestMethod({ kind: 'chapter', subject: 'Python' }).primary, 'practice')
  assert.equal(suggestMethod({ kind: 'chapter', subject: 'Anglais' }).primary, 'spaced')
  assert.equal(suggestMethod({ kind: 'chapter', subject: 'Big Data' }).primary, 'recall')
  assert.equal(suggestMethod({ kind: 'chapter', subject: 'Communication' }).primary, 'sq3r')
  assert.deepEqual(suggestMethod({ kind: 'review', subject: 'Python' }), { primary: 'practice', secondary: 'feynman' })
  assert.equal(suggestMethod({ kind: 'work', subject: 'SOA' }).primary, 'pomodoro')
  assert.equal(suggestMethod({ kind: 'final', subject: 'SOA' }).primary, 'pomodoro')
})
test('le choix de l’étudiant remplace la suggestion', () => {
  const task = { itemId: 'e', pieceId: 'c0', kind: 'chapter', subject: 'Python' }
  assert.equal(methodOf(task, { [methodKey(task)]: 'feynman' }), 'feynman')
  assert.equal(methodOf(task, {}), 'practice')
})

group('Répétition espacée (séances de rappel)')
{
  const start = '2026-12-08' // mardi : beaucoup de marge avant les examens (lun 14 → jeu 17)
  const items = buildSampleItems(start)
  const st = settings()
  const base = generatePlan({ items, settings: st, startDate: start })
  const chap = allTasks(base).find((x) => x.kind === 'chapter' && x.itemId === 'demo-bigdata' && !x.part)
  const state = { items, settings: st, completed: { [chap.id]: { task: chap, doneOn: start } } }
  const plan = syncRecalls(base, state, start)
  const recalls = allTasks(plan).filter((x) => x.kind === 'recall')
  const exam = items.find((i) => i.id === 'demo-bigdata')
  test('rappels à J+1, J+3, J+7 seulement avant l’examen ; absents uniquement si le jour est plein', () => {
    const expected = RECALL_OFFSETS.map((o) => addDays(start, o)).filter((d) => d < exam.date)
    assert.ok(recalls.length > 0, 'aucun rappel placé')
    assert.ok(recalls.every((r) => expected.includes(r.date) && r.date < exam.date))
    assert.ok(recalls.every((r) => Math.round(r.hours * 60) === 15), '15 min (difficulté 2)')
    for (const d of expected.filter((x) => !recalls.some((r) => r.date === x))) {
      const used = minutesOf(plan.days.find((x) => x.date === d).tasks)
      assert.ok(used + 15 > 240, `${d} : rappel absent alors qu'il reste de la place (${used} min)`)
    }
  })
  test('dans la capacité du jour et sans chevaucher les autres tâches ni les cours', () => {
    checkRules(plan, items, 4, 'rappels')
    checkSlots(plan, items, st, 'rappels')
  })
  test('ne remplace rien : les autres tâches restent identiques', () => {
    const others = (p) => allTasks(p).filter((x) => x.kind !== 'recall').map((x) => `${x.id}@${x.start}`).sort()
    assert.deepEqual(others(plan), others(base))
  })
  test('jour plein → pas de rappel ce jour-là', () => {
    const full = settings({ maxHoursByDay: { ...st.maxHoursByDay, 3: 0 } }) // mercredi 9 : jour de repos (0 h)
    const p2 = syncRecalls(generatePlan({ items, settings: full, startDate: start }), { ...state, settings: full }, start)
    for (const d of p2.days) assert.ok(minutesOf(d.tasks) <= (d.date === '2026-12-09' ? 0 : 240), `${d.date} dépasse le maximum`)
    assert.ok(!allTasks(p2).some((x) => x.kind === 'recall' && x.date === '2026-12-09'))
  })
  test('chapitre décoché → rappels non faits retirés', () => {
    const p3 = syncRecalls(plan, { ...state, completed: {} }, start)
    assert.equal(allTasks(p3).filter((x) => x.kind === 'recall').length, 0)
  })
  test('chapitre coupé en 2 : rappels seulement quand il est entièrement terminé', () => {
    const parts = allTasks(base).filter((x) => x.kind === 'chapter' && x.parts === 2)
    if (parts.length < 2) return
    const half = { ...state, completed: { [parts[0].id]: { task: parts[0], doneOn: start } } }
    assert.equal(allTasks(syncRecalls(base, half, start)).filter((x) => x.kind === 'recall' && x.chapterId === parts[0].pieceId).length, 0)
  })
}

group('Active recall (questions)')
test('« Je savais » espace la question, « À revoir » la ramène aujourd’hui', () => {
  const q = { id: 'q', text: '?', level: 0, due: '2026-12-11' }
  const a = answerQuestion(q, true, '2026-12-11')
  assert.deepEqual([a.level, a.due], [1, '2026-12-12'])
  const b = answerQuestion(answerQuestion(a, true, '2026-12-12'), true, '2026-12-15')
  assert.deepEqual([b.level, b.due], [3, '2026-12-22'])
  const c = answerQuestion(b, false, '2026-12-22')
  assert.deepEqual([c.level, c.due], [0, '2026-12-22'])
})
test('file : questions dues d’abord, les plus faibles en premier', () => {
  const qs = [
    { id: 'a', level: 2, due: '2026-12-20' },
    { id: 'b', level: 3, due: '2026-12-10' },
    { id: 'c', level: 0, due: '2026-12-11' },
  ]
  assert.deepEqual(questionQueue(qs, '2026-12-11').map((q) => q.id), ['c', 'b', 'a'])
})

group('Focus : Pomodoro et temps réel')
test('pause longue toutes les 4 sessions, sinon pause courte', () => {
  const seq = []
  let mode = 'work'
  let done = 0
  for (let k = 0; k < 10; k++) {
    if (mode === 'work') done++
    const next = nextPhase(mode, done, 4)
    if (mode === 'long') done = 0
    seq.push(next)
    mode = next
  }
  assert.deepEqual(seq, ['short', 'work', 'short', 'work', 'short', 'work', 'long', 'work', 'short', 'work'])
})
test('durées réglables', () => {
  assert.equal(phaseSeconds('work', { work: 50, short: 10, long: 20, every: 3 }), 3000)
  assert.equal(phaseSeconds('long', { work: 50, short: 10, long: 20, every: 3 }), 1200)
})
{
  const task = { id: 't1', itemId: 'e', pieceId: 'c0', kind: 'chapter', subject: 'Python', hours: 2, date: '2026-12-11' }
  const task2 = { id: 't2', itemId: 'e', pieceId: 'c1', kind: 'chapter', subject: 'Python', hours: 1, date: '2026-12-11' }
  const st = {
    settings: settings(), pomodoro: {}, methodOverrides: { 'e:c1': 'feynman' },
    completed: { t1: { task, doneOn: '2026-12-11' }, t2: { task: task2, doneOn: '2026-12-11' } },
    focusLog: [
      { date: '2026-12-11', taskId: 't1', subject: 'Python', method: 'practice', minutes: 100 },
      { date: '2026-12-11', taskId: 't1', subject: 'Python', method: 'practice', minutes: 50 },
    ],
  }
  test('temps réel par tâche et prévu vs réel (seulement les tâches suivies)', () => {
    assert.equal(actualMinutes(st.focusLog, 't1'), 150)
    assert.deepEqual(plannedVsActual(st), [{ subject: 'Python', planned: 2, actual: 2.5 }])
  })
  test('répartition par méthode (choix de l’étudiant pris en compte)', () => {
    const rows = hoursByMethod(st, (x) => methodOf(x, st.methodOverrides))
    assert.deepEqual(rows, [{ method: 'practice', hours: 2 }, { method: 'feynman', hours: 1 }])
  })
  test('temps étudié aujourd’hui = max(tâches cochées, minuteur)', () => {
    assert.equal(studiedToday(st, '2026-12-11'), 3)
    assert.equal(studiedToday({ ...st, focusLog: [{ date: '2026-12-11', minutes: 240 }] }, '2026-12-11'), 4)
  })
}

group('Cas limites')
test('trop peu de temps → non planifié signalé, jamais plus que le max', () => {
  const items = [{ id: 'a', type: 'exam', subject: 'A', date: '2026-12-13', time: '09:00', difficulty: 3, chapters: ['1', '2', '3', '4', '5'].map((t, i) => ({ id: `c${i}`, title: t })) }]
  const plan = generatePlan({ items, settings: settings({ maxHours: 2 }), startDate: '2026-12-11' })
  checkRules(plan, items, 2, 'court')
  assert.ok(plan.unplanned.length > 0)
})
test('examen aujourd’hui → aucune tâche', () => {
  const items = [{ id: 'a', type: 'exam', subject: 'A', date: '2026-12-11', time: '09:00', difficulty: 1, chapters: [{ id: 'c0', title: '1' }] }]
  assert.equal(generatePlan({ items, settings: settings(), startDate: '2026-12-11' }).days[0].tasks.length, 0)
})
test('échéance passée ignorée', () => {
  const items = [{ id: 'a', type: 'exam', subject: 'A', date: '2026-12-01', time: '09:00', difficulty: 1, chapters: [{ id: 'c0', title: '1' }] }]
  assert.equal(generatePlan({ items, settings: settings(), startDate: '2026-12-11' }).days.length, 0)
})
test('maximum différent selon le jour de la semaine', () => {
  const items = buildSampleItems('2026-12-11')
  const s = settings({ maxHoursByDay: { ...defaultSettings().maxHoursByDay, 6: 2 } }) // samedi 2 h
  const plan = generatePlan({ items, settings: s, startDate: '2026-12-11' })
  assert.ok(minutesOf(plan.days.find((d) => d.date === '2026-12-12').tasks) <= 120)
})
test('replan garde les tâches cochées aujourd’hui et ne compte rien deux fois', () => {
  const start = '2026-12-11'
  const items = buildSampleItems(start)
  const plan = generatePlan({ items, settings: settings(), startDate: start })
  const first = plan.days[0].tasks[0]
  const state = { items, settings: settings(), completed: { [first.id]: { task: first, doneOn: start } } }
  const again = replan(state, start)
  assert.ok(again.days[0].tasks.some((t) => t.id === first.id), 'tâche cochée perdue')
  const same = allTasks(again).filter((t) => t.itemId === first.itemId && t.pieceId === first.pieceId)
  assert.equal(minutesOf(same), CHAPTER_MIN[3], 'chapitre compté deux fois')
  checkRules(again, items, 4, 'replan')
})

group('Migration localStorage v1 → v2')
test('examens, cases cochées et réglages conservés', () => {
  const v1 = {
    version: 1, lang: 'ar', name: 'Aminetou', onboarded: true, settings: { maxHours: 5 },
    exams: [{ id: 'e1', subject: 'Python', date: '2026-12-14', time: '09:00', difficulty: 3, chapters: ['POO', 'Fichiers'] }],
    plan: { generatedOn: '2026-12-11', days: [{ date: '2026-12-11', examIds: [], tasks: [
      { id: 'e1:c1:2026-12-11', examId: 'e1', subject: 'Python', kind: 'chapter', chapterIdx: 1, title: 'Fichiers', hours: 2, date: '2026-12-11' },
    ] }], unplanned: [] },
    completed: { 'e1:c1:2026-12-11': { doneOn: '2026-12-11', task: { id: 'e1:c1:2026-12-11', examId: 'e1', subject: 'Python', kind: 'chapter', chapterIdx: 1, title: 'Fichiers', hours: 2, date: '2026-12-11' } } },
    pomodoro: { '2026-12-11': 3 },
  }
  const v2 = migrateV1(v1)
  assert.equal(v2.version, 2)
  assert.equal(v2.lang, 'ar')
  assert.equal(v2.settings.maxHours, 5)
  assert.equal(v2.items[0].type, 'exam')
  assert.deepEqual(v2.items[0].chapters, [{ id: 'c0', title: 'POO' }, { id: 'c1', title: 'Fichiers' }])
  const rec = v2.completed['e1:c1:2026-12-11']
  assert.equal(rec.task.itemId, 'e1')
  assert.equal(rec.task.pieceId, 'c1')
  assert.equal(v2.plan.days[0].tasks[0].pieceId, 'c1')
  assert.equal(v2.pomodoro['2026-12-11'], 3)
  // Le chapitre coché n'est pas replanifié.
  const plan = replan(v2, '2026-12-11')
  assert.equal(minutesOf(allTasks(plan).filter((t) => t.pieceId === 'c1')), 120)
  assert.ok(plan.days[0].tasks.some((t) => t.id === 'e1:c1:2026-12-11'))
})
test('isDeadline exclut les cours', () => {
  assert.ok(isDeadline({ type: 'lab' }))
  assert.ok(!isDeadline({ type: 'class' }))
})

console.log(`\n${passed} tests réussis${process.exitCode ? ' — ÉCHECS ci-dessus' : ''}`)
