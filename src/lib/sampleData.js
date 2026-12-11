/**
 * Exemple réel pour la démo : semaine de devoirs L3 SupNum
 * (Python lundi, Anglais mardi, Big Data mercredi, Communication jeudi, à 9:00).
 * Les dates sont calculées à partir d'aujourd'hui (le lundi qui suit, avec au
 * moins 3 jours de préparation) pour que la démo marche n'importe quel jour.
 */

import { nextWeekday, addDays } from './dates.js'

export function buildSampleExams(today) {
  const monday = nextWeekday(today, 1, 3)
  return [
    {
      id: 'demo-python',
      subject: 'Python',
      date: monday,
      time: '09:00',
      difficulty: 3,
      chapters: ['Listes, tuples et dictionnaires', 'Fichiers et exceptions', 'POO : classes et héritage'],
    },
    {
      id: 'demo-anglais',
      subject: 'Anglais',
      date: addDays(monday, 1),
      time: '09:00',
      difficulty: 1,
      chapters: ['Unit 5 – Describing charts', 'Unit 6 – Vocabulary & writing'],
    },
    {
      id: 'demo-bigdata',
      subject: 'Big Data',
      date: addDays(monday, 2),
      time: '09:00',
      difficulty: 2,
      chapters: ['Ch. 1 – Les 5V et l’écosystème', 'Ch. 2 – Hadoop et MapReduce', 'NoSQL et MongoDB'],
    },
    {
      id: 'demo-communication',
      subject: 'Communication',
      date: addDays(monday, 3),
      time: '09:00',
      difficulty: 1,
      chapters: ['Prise de parole en public', 'Rédiger un rapport professionnel'],
    },
  ]
}
