/**
 * Sauvegarde locale (localStorage), version 2.
 * Chaque accès est protégé par try/catch : en navigation privée, avec un
 * stockage plein ou bloqué, l'appli continue de fonctionner (en mémoire).
 *
 * v1 → v2 : les « exams » deviennent des « items » typés
 * (exam | assignment | lab | class), les chapitres deviennent des objets
 * { id, title } et les tâches cochées passent de examId/chapterIdx à
 * itemId/pieceId. Les identifiants de tâches restent identiques
 * (`examId:c0:date`), donc aucune case cochée n'est perdue.
 */

export const VERSION = 2
// Clés historiques conservées malgré le nouveau nom (Q05) : les renommer ferait perdre les données.
const KEY_V2 = 'supnum-planner:v2'
const KEY_V1 = 'supnum-planner:v1'

/** Réglages par défaut (complétés au fil des étapes). */
export function defaultSettings() {
  return {
    maxHours: 4,
    // Maximum par jour de semaine (0 = dimanche … 6 = samedi) ; null = valeur par défaut
    maxHoursByDay: { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null },
    dayStart: '08:00',
    dayEnd: '22:00',
    bedtime: '23:00',
    // Pause repas bloquée chaque jour, et battement (min) après la fin de chaque cours
    meal: { enabled: true, start: '12:30', end: '14:00' },
    classBuffer: 15,
    // Rappels (étape 3) : chacun activable séparément
    reminders: {
      nextTask: true,
      nextTaskMinutes: 5,
      pomodoroEnd: true,
      break90: true,
      bedtime: true,
      examMorning: true,
      wakeTime: '07:00',
      dueEve: true,
      sound: true,
    },
    // Minuteur (étape 5) : minutes de travail, pause courte, pause longue toutes les N sessions
    pomodoro: { work: 25, short: 5, long: 15, every: 4 },
  }
}

/** État initial d'un nouvel utilisateur. */
export function initialState() {
  return {
    version: VERSION,
    lang: 'fr',
    name: '',
    onboarded: false,
    settings: defaultSettings(),
    // Échéances et cours : { id, type, ... } (voir ItemForm)
    items: [],
    // Planning généré : { generatedOn, days: [{ date, examIds, dueIds, tasks }], unplanned }
    plan: null,
    // Tâches cochées : { [taskId]: { task, doneOn } } (copie de la tâche = historique)
    completed: {},
    // Sessions Pomodoro terminées par jour : { 'AAAA-MM-JJ': nombre }
    pomodoro: {},
    // Méthode choisie par l'étudiant : { 'itemId:pieceId': methodId }
    methodOverrides: {},
    // Questions d'auto-questionnement : { 'itemId:chapterId': [{ id, text, level, due }] }
    questions: {},
    // Temps réellement passé (minuteur lancé sur une tâche) :
    // [{ date, taskId, itemId, subject, method, minutes }]
    focusLog: [],
  }
}

/** Convertit une tâche v1 (examId, chapterIdx) en tâche v2 (itemId, pieceId). */
function migrateTask(task) {
  const { examId, chapterIdx, ...rest } = task
  return {
    ...rest,
    itemId: task.itemId ?? examId,
    pieceId: task.pieceId ?? (task.kind === 'chapter' ? `c${chapterIdx}` : task.kind),
  }
}

/** Migration d'un état v1 vers v2 (fonction pure, testée). */
export function migrateV1(v1) {
  const items = (v1.exams || []).map((e) => ({
    id: e.id,
    type: 'exam',
    subject: e.subject,
    date: e.date,
    time: e.time || '09:00',
    duration: 2,
    difficulty: e.difficulty || 2,
    chapters: (e.chapters || []).map((title, i) => ({ id: `c${i}`, title })),
  }))
  const completed = {}
  for (const [id, rec] of Object.entries(v1.completed || {})) completed[id] = { ...rec, task: migrateTask(rec.task) }
  // Le planning migré est gardé pour l'affichage ; App le régénère au démarrage (planVersion absent).
  const plan = v1.plan
    ? {
        ...v1.plan,
        days: v1.plan.days.map((d) => ({ ...d, dueIds: [], tasks: d.tasks.map(migrateTask) })),
        unplanned: (v1.plan.unplanned || []).map(({ examId, ...u }) => ({ ...u, itemId: examId })),
      }
    : null
  return {
    ...initialState(),
    lang: v1.lang || 'fr',
    name: v1.name || '',
    onboarded: Boolean(v1.onboarded),
    settings: { ...defaultSettings(), maxHours: v1.settings?.maxHours ?? 4 },
    items,
    plan,
    completed,
    pomodoro: v1.pomodoro || {},
  }
}

/** Complète un état v2 avec les champs ajoutés depuis (valeurs par défaut). */
export function normalize(parsed) {
  const base = initialState()
  return {
    ...base,
    ...parsed,
    version: VERSION,
    settings: {
      ...base.settings,
      ...(parsed.settings || {}),
      maxHoursByDay: { ...base.settings.maxHoursByDay, ...(parsed.settings?.maxHoursByDay || {}) },
      reminders: { ...base.settings.reminders, ...(parsed.settings?.reminders || {}) },
      pomodoro: { ...base.settings.pomodoro, ...(parsed.settings?.pomodoro || {}) },
      meal: { ...base.settings.meal, ...(parsed.settings?.meal || {}) },
    },
  }
}

/** Lit l'état sauvegardé (v2, ou v1 migré), ou l'état initial. */
export function loadState() {
  try {
    const raw = window.localStorage.getItem(KEY_V2)
    if (raw) return normalize(JSON.parse(raw))
    const old = window.localStorage.getItem(KEY_V1)
    if (old) return normalize(migrateV1(JSON.parse(old)))
  } catch {
    /* données illisibles : on repart de zéro */
  }
  return initialState()
}

/** Écrit l'état (silencieux en cas d'échec). L'ancienne clé v1 est gardée en secours. */
export function saveState(state) {
  try {
    window.localStorage.setItem(KEY_V2, JSON.stringify(state))
  } catch {
    /* stockage indisponible : on garde l'état en mémoire */
  }
}

/** Efface toutes les données (v1 et v2). */
export function clearState() {
  try {
    window.localStorage.removeItem(KEY_V2)
    window.localStorage.removeItem(KEY_V1)
  } catch {
    /* rien à faire */
  }
}
