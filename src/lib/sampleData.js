/**
 * Exemple réel pour la démo : semaine L3 SupNum.
 * - Examens : Python lundi, Anglais mardi, Big Data mercredi, Communication jeudi (09:00, 2 h).
 * - 1 devoir (exercices Indexation & SEO) et 1 rapport de TP (SOA : SOAP / WSDL).
 * - L'emploi du temps des cours de la semaine (créneaux récurrents).
 * Les dates sont calculées à partir d'aujourd'hui (le lundi qui suit, avec au
 * moins 3 jours de préparation) pour que la démo marche n'importe quel jour.
 */

import { nextWeekday, addDays } from './dates.js'

const chapters = (list) => list.map((title, i) => ({ id: `c${i}`, title }))

/** Prénom d'exemple pour la démo (« Bonjour Mohamed ! »), écrit selon la langue. */
export const SAMPLE_NAME = { fr: 'Mohamed', en: 'Mohamed', ar: 'محمد' }

export function buildSampleItems(today) {
  const monday = nextWeekday(today, 1, 3)
  return [
    {
      id: 'demo-python',
      type: 'exam',
      subject: 'Python',
      date: monday,
      time: '09:00',
      duration: 2,
      difficulty: 3,
      chapters: chapters(['Listes, tuples et dictionnaires', 'Fichiers et exceptions', 'POO : classes et héritage']),
    },
    {
      id: 'demo-anglais',
      type: 'exam',
      subject: 'Anglais',
      date: addDays(monday, 1),
      time: '09:00',
      duration: 2,
      difficulty: 1,
      chapters: chapters(['Unit 5 – Describing charts', 'Unit 6 – Vocabulary & writing']),
    },
    {
      id: 'demo-bigdata',
      type: 'exam',
      subject: 'Big Data',
      date: addDays(monday, 2),
      time: '09:00',
      duration: 2,
      difficulty: 2,
      chapters: chapters(['Ch. 1 – Les 5V et l’écosystème', 'Ch. 2 – Hadoop et MapReduce', 'NoSQL et MongoDB']),
    },
    {
      id: 'demo-communication',
      type: 'exam',
      subject: 'Communication',
      date: addDays(monday, 3),
      time: '09:00',
      duration: 2,
      difficulty: 1,
      chapters: chapters(['Prise de parole en public', 'Rédiger un rapport professionnel']),
    },
    {
      id: 'demo-devoir-seo',
      type: 'assignment',
      title: 'Exercices référencement (SEO)',
      subject: 'Indexation et SEO',
      date: addDays(monday, 5),
      time: '18:00',
      hours: 3,
      difficulty: 2,
    },
    {
      id: 'demo-tp-soa',
      type: 'lab',
      title: 'Rapport TP1 SOAP / WSDL',
      subject: 'Architecture SOA',
      date: addDays(monday, 7),
      time: '12:00',
      hours: 4,
      difficulty: 2,
    },
    // Emploi du temps (jour de semaine : 0 = dimanche … 6 = samedi)
    { id: 'demo-cours-1', type: 'class', subject: 'Architecture SOA', weekday: 1, start: '14:00', end: '16:00', room: 'Salle 12' },
    { id: 'demo-cours-2', type: 'class', subject: 'Indexation et SEO', weekday: 2, start: '14:00', end: '16:00', room: 'Labo 3' },
    { id: 'demo-cours-3', type: 'class', subject: 'Entrepreneuriat', weekday: 3, start: '15:00', end: '17:00', room: 'Amphi B' },
    { id: 'demo-cours-4', type: 'class', subject: 'UX/UI (Figma)', weekday: 4, start: '14:00', end: '16:00', room: 'Labo 1' },
    { id: 'demo-cours-5', type: 'class', subject: 'Architecture SOA', weekday: 5, start: '08:00', end: '10:00', room: 'Labo 2' },
    { id: 'demo-cours-6', type: 'class', subject: 'Indexation et SEO', weekday: 5, start: '10:15', end: '12:15', room: 'Salle 12' },
    { id: 'demo-cours-7', type: 'class', subject: 'Entrepreneuriat', weekday: 6, start: '09:00', end: '11:00', room: 'Amphi B' },
  ]
}
