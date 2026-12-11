/**
 * Tests du planificateur et de la migration (node scripts/test-scheduler.mjs).
 */
import assert from 'node:assert/strict'
import {
  generatePlan, replan, CHAPTER_MIN, assignmentPieces, lastWorkDay, isDeadline,
} from '../src/lib/scheduler.js'
import { buildSampleItems } from '../src/lib/sampleData.js'
import { addDays } from '../src/lib/dates.js'
import { migrateV1, defaultSettings } from '../src/lib/storage.js'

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
