/**
 * Tests de l'algorithme de planning (node scripts/test-scheduler.mjs).
 * Vérifie les règles du cahier des charges sur plusieurs jours de départ.
 */
import assert from 'node:assert/strict'
import { generatePlan, replan, CHAPTER_UNITS, UNIT } from '../src/lib/scheduler.js'
import { buildSampleExams } from '../src/lib/sampleData.js'
import { addDays } from '../src/lib/dates.js'

let passed = 0
function test(name, fn) {
  try {
    fn()
    passed++
    console.log(`  ✓ ${name}`)
  } catch (err) {
    console.error(`  ✗ ${name}\n    ${err.message}`)
    process.exitCode = 1
  }
}

function checkRules(plan, exams, maxHours, label) {
  const examDates = new Map()
  for (const e of exams) (examDates.get(e.date) || examDates.set(e.date, []).get(e.date)).push(e.id)
  const started = new Set()
  for (const day of plan.days) {
    const total = day.tasks.reduce((s, t) => s + t.hours, 0)
    assert.ok(total <= maxHours + 1e-9, `${label} ${day.date}: ${total} h > ${maxHours} h`)
    for (const t of day.tasks) {
      const exam = exams.find((e) => e.id === t.examId)
      assert.ok(t.date < exam.date, `${label}: tâche ${t.id} le jour ou après l'examen`)
      if (t.kind === 'chapter') {
        if (examDates.has(day.date))
          assert.ok(started.has(t.examId), `${label} ${day.date}: nouvelle matière ${t.subject} un jour d'examen`)
        assert.ok(t.date < addDays(exam.date, -1) || t.date === plan.generatedOn || addDays(exam.date, -2) < plan.generatedOn,
          `${label}: chapitre ${t.title} placé la veille sans nécessité`)
      }
    }
    for (const t of day.tasks) if (t.kind === 'chapter') started.add(t.examId)
  }
}

console.log('Planning — exemple SupNum')
// Vendredi 11/12/2026 → examens lun 14 … jeu 17
for (const start of ['2026-12-11', '2026-12-08', '2026-12-10', '2026-12-13']) {
  const exams = buildSampleExams(start)
  const plan = generatePlan({ exams, maxHours: 4, startDate: start })

  test(`départ ${start} : règles respectées (max 4 h, pas de nouvelle matière le jour J)`, () =>
    checkRules(plan, exams, 4, start))

  test(`départ ${start} : révision générale la veille de chaque examen`, () => {
    for (const e of exams) {
      const eve = addDays(e.date, -1)
      if (eve < start) continue
      const day = plan.days.find((d) => d.date === eve)
      assert.ok(day.tasks.some((t) => t.kind === 'review' && t.examId === e.id), `pas de révision ${e.subject} le ${eve}`)
    }
  })

  test(`départ ${start} : tous les chapitres sont planifiés`, () => {
    assert.equal(plan.unplanned.length, 0, JSON.stringify(plan.unplanned))
  })

  test(`départ ${start} : matières difficiles = plus de temps par chapitre`, () => {
    const py = exams[0] // difficulté 3
    const hours = plan.days.flatMap((d) => d.tasks).filter((t) => t.examId === py.id && t.kind === 'chapter')
      .reduce((s, t) => s + t.hours, 0)
    assert.equal(hours, py.chapters.length * CHAPTER_UNITS[3] * UNIT)
  })
}

console.log('Cas limites')
test('trop peu de temps → chapitres non planifiés signalés, jamais plus que le max', () => {
  const exams = [{ id: 'a', subject: 'A', date: '2026-12-13', time: '09:00', difficulty: 3, chapters: ['1', '2', '3', '4', '5'] }]
  const plan = generatePlan({ exams, maxHours: 2, startDate: '2026-12-11' })
  checkRules(plan, exams, 2, 'court')
  assert.ok(plan.unplanned.length > 0)
})

test('examen aujourd’hui → aucune tâche, chapitres non planifiés', () => {
  const exams = [{ id: 'a', subject: 'A', date: '2026-12-11', time: '09:00', difficulty: 1, chapters: ['1'] }]
  const plan = generatePlan({ exams, maxHours: 4, startDate: '2026-12-11' })
  assert.equal(plan.days[0].tasks.length, 0)
})

test('examen passé ignoré', () => {
  const plan = generatePlan({ exams: [{ id: 'a', subject: 'A', date: '2026-12-01', time: '09:00', difficulty: 1, chapters: ['1'] }], maxHours: 4, startDate: '2026-12-11' })
  assert.equal(plan.days.length, 0)
})

test('replan garde les tâches cochées aujourd’hui et retire les heures faites', () => {
  const start = '2026-12-11'
  const exams = buildSampleExams(start)
  const plan = generatePlan({ exams, maxHours: 4, startDate: start })
  const first = plan.days[0].tasks[0]
  const state = { exams, settings: { maxHours: 4 }, completed: { [first.id]: { task: first, doneOn: start } } }
  const again = replan(state, start)
  assert.ok(again.days[0].tasks.some((t) => t.id === first.id), 'tâche cochée perdue')
  const total = again.days.flatMap((d) => d.tasks).filter((t) => t.examId === first.examId && t.chapterIdx === first.chapterIdx)
    .reduce((s, t) => s + t.hours, 0)
  assert.equal(total, CHAPTER_UNITS[3] * UNIT, 'chapitre compté deux fois')
  checkRules(again, exams, 4, 'replan')
})

console.log(`\n${passed} tests réussis${process.exitCode ? ' — ÉCHECS ci-dessus' : ''}`)
