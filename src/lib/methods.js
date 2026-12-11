/**
 * Méthodes d'apprentissage : identifiants, suggestion automatique par tâche,
 * et méthode effective (suggérée ou choisie par l'étudiant).
 * Les textes (nom, explication, quand l'utiliser, étapes) sont dans translations.js.
 */

export const METHOD_IDS = ['pomodoro', 'spaced', 'recall', 'feynman', 'mindmap', 'interleaving', 'practice', 'sq3r']

/** Icône (jeu lucide, voir components/Icon.jsx) de chaque méthode. */
export const METHOD_ICON = {
  pomodoro: 'pomodoro', spaced: 'spaced', recall: 'question', feynman: 'feynman',
  mindmap: 'mindmap', interleaving: 'interleaving', practice: 'practice', sq3r: 'sq3r',
}

// Matières reconnues (français, anglais, arabe), insensible à la casse.
const LANG_RE = /(langue|anglais|english|fran[cç]ais|arabe|espagnol|allemand|vocab|toeic|ielts|إنجليزي|انجليزي|فرنسي|لغة)/i
const PRACTICE_RE = /(math|alg[eè]bre|analyse|proba|stat|physique|chimie|python|java|c\+\+|programm|algo|sql|code|r[ée]seau|compil|syst[eè]me|رياضيات|برمجة|فيزياء)/i
const READING_RE = /(communication|droit|histoire|[ée]conomie|gestion|management|entrepreneur|philo|sociologie|marketing|قانون|تاريخ|اقتصاد|تواصل)/i

/**
 * Méthode suggérée pour une tâche.
 * - révision générale → annales / exercices (+ Feynman)
 * - séance de rappel → répétition espacée (+ active recall)
 * - devoir / TP → Pomodoro
 * - chapitre : langue → répétition espacée ; maths / programmation → exercices ;
 *   matière de lecture → SQ3R ; sinon active recall
 * @returns {{ primary: string, secondary: string|null }}
 */
export function suggestMethod(task) {
  if (task.kind === 'review') return { primary: 'practice', secondary: 'feynman' }
  if (task.kind === 'recall') return { primary: 'spaced', secondary: 'recall' }
  if (task.kind === 'work' || task.kind === 'final') return { primary: 'pomodoro', secondary: null }
  const s = task.subject || ''
  if (LANG_RE.test(s)) return { primary: 'spaced', secondary: null }
  if (PRACTICE_RE.test(s)) return { primary: 'practice', secondary: null }
  if (READING_RE.test(s)) return { primary: 'sq3r', secondary: null }
  return { primary: 'recall', secondary: null }
}

/** Clé de la méthode choisie : par morceau de travail (survit aux replanifications). */
export function methodKey(task) {
  return `${task.itemId}:${task.pieceId}`
}

/** Méthode effective d'une tâche (choix de l'étudiant, sinon suggestion). */
export function methodOf(task, overrides = {}) {
  return overrides[methodKey(task)] || suggestMethod(task).primary
}
