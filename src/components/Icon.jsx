/**
 * Icônes : jeu unique lucide-react (trait 1,75, tailles 16 / 20 / 24).
 * - Décoratives par défaut (aria-hidden) ; passer `label` quand l'icône porte du sens.
 * - Les icônes directionnelles (chevrons, « suivant », annuler) sont retournées en arabe.
 */
import {
  Sun, CalendarDays, ClipboardList, Timer, ChartColumn, Settings, Plus, Check, X, Pencil, Trash2,
  RefreshCw, Play, Pause, SkipForward, Flame, Moon, Lightbulb, TriangleAlert, Sparkles, Globe, Bell,
  Ellipsis, FileText, FlaskConical, GraduationCap, RotateCcw, FileCheck2, Brain, BookOpen, Laptop,
  Coffee, ChevronRight, ChevronLeft, ChevronDown, ChevronUp, Clock, Download, Smartphone, Undo2,
  CalendarCheck, Inbox, Hourglass, CircleCheck, GripVertical, ArrowUp, ArrowDown, MapPin, Volume2,
  Leaf, Info, CalendarClock, ListChecks, Target, BedDouble, Droplets, PartyPopper, Wand2, Repeat,
  MessageCircleQuestion, Presentation, Network, Shuffle, PenLine, Square, Utensils, WifiOff,
} from 'lucide-react'

const ICONS = {
  // navigation
  today: Sun, planning: CalendarDays, exams: ClipboardList, focus: Timer, stats: ChartColumn,
  settings: Settings, more: Ellipsis, plus: Plus,
  // actions
  check: Check, close: X, edit: Pencil, trash: Trash2, refresh: RefreshCw, play: Play, pause: Pause,
  skip: SkipForward, undo: Undo2, download: Download, grip: GripVertical, up: ArrowUp, down: ArrowDown,
  'chevron-right': ChevronRight, 'chevron-left': ChevronLeft, 'chevron-down': ChevronDown, 'chevron-up': ChevronUp,
  // types d'éléments et de tâches
  exam: ClipboardList, assignment: FileText, lab: FlaskConical, class: GraduationCap,
  review: RotateCcw, final: FileCheck2, recall: Brain, chapter: BookOpen, work: Laptop,
  // méthodes d'apprentissage
  pomodoro: Timer, spaced: Repeat, question: MessageCircleQuestion, feynman: Presentation,
  mindmap: Network, interleaving: Shuffle, practice: PenLine, sq3r: BookOpen,
  // états, bien-être, divers
  flame: Flame, moon: Moon, bulb: Lightbulb, alert: TriangleAlert, sparkles: Sparkles, globe: Globe,
  bell: Bell, coffee: Coffee, meal: Utensils, 'wifi-off': WifiOff, clock: Clock, phone: Smartphone, 'calendar-check': CalendarCheck,
  'calendar-clock': CalendarClock, inbox: Inbox, hourglass: Hourglass, 'circle-check': CircleCheck,
  pin: MapPin, volume: Volume2, leaf: Leaf, info: Info, list: ListChecks, target: Target, bed: BedDouble,
  water: Droplets, party: PartyPopper, wand: Wand2, square: Square,
}

/** Icônes à retourner en RTL (elles indiquent un sens de lecture). */
const DIRECTIONAL = new Set(['chevron-right', 'chevron-left', 'skip', 'undo'])

export default function Icon({ name, size = 20, className = '', label, strokeWidth = 1.75 }) {
  const C = ICONS[name] || Square
  const flip = DIRECTIONAL.has(name) ? ' rtl:-scale-x-100' : ''
  return (
    <C
      size={size}
      strokeWidth={strokeWidth}
      className={`shrink-0${flip} ${className}`}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      focusable="false"
    />
  )
}
