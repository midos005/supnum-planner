/**
 * Sauvegarde locale (localStorage).
 * Chaque accès est protégé par try/catch : en navigation privée, avec un
 * stockage plein ou bloqué, l'appli continue de fonctionner (en mémoire).
 */

const KEY = 'supnum-planner:v1'

/** État initial d'un nouvel utilisateur. */
export function initialState() {
  return {
    version: 1,
    lang: 'fr',
    name: '',
    onboarded: false,
    settings: { maxHours: 4 },
    exams: [],
    // Planning généré : { generatedOn, days: [{ date, examIds, tasks }], unplanned }
    plan: null,
    // Tâches cochées : { [taskId]: { task, doneOn } } (la tâche est copiée
    // pour garder l'historique même si le planning est régénéré)
    completed: {},
    // Sessions Pomodoro terminées par jour : { 'AAAA-MM-JJ': nombre }
    pomodoro: {},
  }
}

/** Lit l'état sauvegardé, ou l'état initial si rien n'est lisible. */
export function loadState() {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return initialState()
    const parsed = JSON.parse(raw)
    // Fusion avec l'état initial : les nouveaux champs ont une valeur par défaut.
    return {
      ...initialState(),
      ...parsed,
      settings: { ...initialState().settings, ...(parsed.settings || {}) },
    }
  } catch {
    return initialState()
  }
}

/** Écrit l'état (silencieux en cas d'échec). */
export function saveState(state) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* stockage indisponible : on garde l'état en mémoire */
  }
}

/** Efface toutes les données. */
export function clearState() {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    /* rien à faire */
  }
}
