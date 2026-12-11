<p align="center"><img src="public/logo.svg" width="96" alt="Q05 logo" /></p>

# Q05

> **Q05**: the Q is a clock whose green hand reaches out of the dial, for time under control. Your exams, assignments and lab reports, planned hour by hour, with reminders, proven study methods and a focus timer. Built for **Ryze Hacks 2026**, category *Wellbeing & Productivity*.

**Live demo of Q05:** https://midos005.github.io/supnum-planner/ (installable PWA, works offline). The address keeps the repository's original name, `supnum-planner`.

Q05 is a mobile-first web app that turns a stressful exam period into a calm, realistic plan. You enter your exams (with chapters), assignments, lab reports and weekly class timetable. The app builds a **time-slotted schedule** that avoids your classes, keeps breaks and respects your bedtime. It suggests **how** to study each task, reminds you when to start, rest and sleep, and measures the time you actually spend. It works in **French, English and Arabic**, with a full right-to-left layout for Arabic.

<p align="center">
  <img src="docs/screenshots/q05/onboarding-1-fr-light.png" width="200" alt="Welcome screen with the 3D Q05 clock" />
  <img src="docs/screenshots/q05/today-fr-light.png" width="200" alt="Today view with the day timeline" />
  <img src="docs/screenshots/q05/stats-fr-dark.png" width="200" alt="Statistics with the 3D study towers (dark mode)" />
  <img src="docs/screenshots/q05/today-ar-dark.png" width="200" alt="Today view in Arabic (RTL, dark mode)" />
</p>

## The problem

During exams, students juggle exams, assignments, lab reports and still-running classes, often all in the same week. Nobody tells them how to split their time, so they panic, cram the night before, sleep badly and walk into the exam exhausted.

## The solution

1. **Tell the app what's coming:** exams (date, time, difficulty, chapters), assignments and lab reports (due date and time, estimated hours) and your class timetable.
2. **Get a real plan:** every task lands on a precise time slot between your classes, with breaks, before your bedtime.
3. **Follow it calmly:** tick off tasks, start a focus session on any task with the suggested study method, and let the app remind you to start, take breaks and sleep.

## Features

| Area | What it does |
|---|---|
| 🗂️ **Deadlines** | Four item types: **exam**, **assignment**, **lab report** and **class** (weekly time slots). A "My deadlines" view with type filters, countdowns and the class timetable. The form adapts its fields to the type. |
| 🧠 **Automatic planning** | Spreads the work between today and each deadline, with more time for harder subjects. **The eve of each exam is a general review.** Assignments and labs are split into sessions of up to 2 h, plus a **final proofreading session** on the last possible day, which ends before the due time. **Max hours per day**, adjustable per weekday. **Nothing new starts on an exam day.** |
| ⏰ **Precise time slots** | Study window (default 08:00–22:00) and bedtime (default 23:00). Each task gets a `start`–`end` that avoids classes (plus a gap after each class, 15 min by default, adjustable 0–30), the **lunch break** (12:30–14:00 by default, can be moved or turned off) and exams (including the hour before), with a 15-min break between blocks, never after bedtime and never in the past. Shown as a **day timeline**: classes in grey, tasks in subject colours, breaks and lunch in pale green. |
| 🔔 **Reminders & alarms** | Installable **PWA** that works offline. Notifications are requested **only after an explicit tap**. Six reminders you can switch on or off separately: next task (X min before), Pomodoro end, break after 90 min of continuous study, bedtime, exam-morning wake-up, and an assignment/lab due tomorrow. Optional sound. **Export to calendar (.ics)** with an alarm (VALARM) on every event, so your phone rings even when the app is closed. |
| 📚 **Study methods** | A library of 8 methods (Pomodoro, spaced repetition, active recall, Feynman, mind map, interleaving, practice/past papers, SQ3R), each with when to use it and its steps. Every task gets a **suggested method** based on its type and subject, and you can change it. |
| 🔁 **Spaced repetition** | When a chapter is fully ticked, the app adds short recall sessions (15–20 min) at **D+1, D+3 and D+7**. It only does so before the exam, within the day's remaining capacity and in a free slot. They never replace other work. |
| ❓ **Active recall** | Write your own questions for each chapter. During a recall session, they are asked one by one: "I knew it" / "Review again". Missed questions come back sooner (Leitner boxes). |
| 🍅 **Focus** | Pomodoro with adjustable durations (work, short break, long break every N sessions). **"Start" on any task** opens Focus with the task and its method, measures the **real time spent**, and offers to tick the task when you're done. |
| 📊 **Statistics** | Hours per subject, **planned vs actual time** per subject, split **by method**, day streak, total hours and Pomodoros (Recharts). |
| 🌿 **Wellbeing** | A break and sleep reminder when you exceed your daily hours or study late, plus a tip of the day. |
| 🌍 **French / Arabic** | One-tap switch, full RTL (including the timeline and charts), Inter + Noto Naskh Arabic fonts. |
| 🎬 **Demo data** | "Load an example" fills a real L3 SupNum week: 4 exams (Python, English, Big Data, Communication), 1 assignment, 1 lab report and the class timetable. |

## Design system

- **Look:** calm, flat surfaces with thin borders. Soft shadows appear only on floating elements (bottom bar, sheets, toasts).
- **Colour:** primary teal `#0F766E`, plus success, warning and danger roles. All colours are semantic tokens (CSS variables) with separate light and dark values, checked against WCAG AA. Each subject gets its own colour, with a light-mode and a dark-mode variant.
- **Type:** Plus Jakarta Sans for Latin text and Noto Sans Arabic for Arabic. The scale is display / title / heading / body / caption in `rem`, one step larger in Arabic with a 1.75 line height. Times and counters use tabular figures.
- **Icons:** one set (lucide-react, 1.75 stroke, 16/20/24 px). Icons are `aria-hidden` when decorative and labelled when they carry meaning. Directional icons are mirrored in Arabic. The UI contains no emoji.
- **Components (`src/ui/`):** Button, Card, Badge, Chip, Input, Select, Toggle, Segmented, Sheet (a bottom sheet on mobile), EmptyState, Skeleton, Toast with Undo, ProgressBar and ProgressRing.
- **Motion:** 150–250 ms ease-out on ticking a task, finishing a day, switching tabs and opening a sheet. Everything is disabled with `prefers-reduced-motion`. Ticking a task also triggers a short vibration (`navigator.vibrate`) where supported.
- **Navigation:** 4 tabs plus a central **Add** button. **More** groups Deadlines, Stats and Settings. Safe areas (notch, home bar) are respected. On desktop, the app is a centred column with a maximum width.
**Accessibility:** real checkboxes, radios and switches, with labels on every input. Keyboard focus is always visible, touch targets are at least 44 px, and dialogs trap focus and close with Esc. `aria-live` announcements and screen-reader text alternatives for every chart are included too.

## How the planner works

The scheduler is made of pure functions with **73 automated tests** (`npm test`).

**Pass 1: what to do each day** (`src/lib/scheduler.js`)
- Everything is counted in minutes, and work chunks are multiples of 30 min. A chapter takes 1 h, 1 h 30 or 2 h depending on difficulty, and so does the exam-eve review. Assignments and labs use your estimate.
- Fixed sessions are reserved first: the exam-eve review and the assignment/lab final session.
- Each day, the item under the most **pressure** gets time first (remaining work ÷ capacity left before its deadline). An **Earliest-Deadline-First slack check** makes sure no closer deadline is ever put at risk.
- Daily capacity is the smaller of two values: your maximum for that weekday, and the time that is actually free (classes and the gap after them, the lunch break, exams, bedtime and breaks taken into account).
- On an exam day, no item that hasn't been started yet can begin. Items that would otherwise be blocked by a run of exam days are started earlier.

**Pass 2: when** (`src/lib/slots.js`)
- Free segments are computed from the study window, minus classes and exams (from 1 h before), and minus the past for today.
- Tasks are placed first-fit, longest first, with a 15-min break between blocks. A final session on the due day must end 30 min before the due time.
- A task that fits nowhere is **reported as unplanned**, never shortened or moved past bedtime.

**Spaced repetition** (`src/lib/recall.js`) only uses capacity left over after the main plan.

## Notifications: honest limits

This is a static app with **no push server**, so reminders inside the app are scheduled on the device:
- They are scheduled with `setTimeout` and shown through the service worker. They only fire when the app is **open, or installed and recently used**. Mobile browsers may suspend background pages.
- [Notification Triggers](https://developer.chrome.com/docs/web-platform/notification-triggers) are used if the browser supports them. Most browsers don't today.
- **For reliable alarms**, use **Settings → Export to my calendar (.ics)**. Every task, class, exam and due date gets an alarm, and the phone's calendar app rings even when Q05 is closed.

## Tech stack

- **React 18** + **Vite 5**, **Tailwind CSS 3** (dark mode via `prefers-color-scheme`, logical properties for RTL)
- **Recharts** (lazy-loaded with the Stats view)
- **vite-plugin-pwa** (Workbox, build-time only): manifest, offline precache, font caching
- **No backend.** Everything is stored in `localStorage` (versioned: v1 data is migrated to v2 without losing exams or ticked tasks), and every access is wrapped in `try/catch`.
- Web Audio API for sounds, Notifications API, and an RFC 5545 `.ics` generator
- Deployed on **GitHub Pages** with `gh-pages`

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173  (phone on the same Wi-Fi: npm run dev -- --host)
npm test           # 73 tests: planner, time slots, reminders, .ics, methods, migration
npm run build      # production build + service worker in dist/
npm run preview    # test the PWA / offline mode locally
```

## Deploy to GitHub Pages

`vite.config.js` uses `base: './'`, so the build works whatever the repository name is.

```bash
npm run deploy     # builds, then pushes dist/ to the gh-pages branch
```

In **Settings → Pages**, select the `gh-pages` branch. The app is served at `https://<user>.github.io/<repository>/` (here `https://midos005.github.io/supnum-planner/`); paths are relative, so the repository name does not matter.

## Project structure

```
src/
  App.jsx                   # global state, actions, navigation, Pomodoro, reminders
  lib/
    scheduler.js            # pass 1: what to do each day (pure, tested)
    slots.js                # pass 2: precise time slots, breaks, bedtime
    recall.js               # spaced repetition sessions + Leitner questions
    methods.js              # study methods & suggestions
    reminders.js, notify.js # reminder computation + notifications
    ics.js                  # calendar export with alarms
    pomodoro.js, stats.js   # timer phases, statistics
    storage.js              # localStorage v2 + v1 migration
    dates.js, time.js, sampleData.js, sound.js, colors.js
  i18n/                     # FR / AR translations, RTL
  hooks/                    # usePomodoro, useReminders, useInstallPrompt, useToday…
  ui/                       # design-system components (Button, Card, Sheet, Toast…)
  components/               # Icon (lucide), ItemForm, DayTimeline, TaskItem, BottomNav, QuestionsDialog…
  views/                    # Onboarding, Today, Planning, Deadlines, Focus, Stats, Settings, More
public/                     # icons, sw-notify.js (notification clicks)
scripts/test-scheduler.mjs  # test suite
```

## Screenshots

| Welcome (3D) | Today | Planning (week) | Statistics (3D) |
|---|---|---|---|
| ![](docs/screenshots/q05/onboarding-1-fr-light.png) | ![](docs/screenshots/q05/today-fr-light.png) | ![](docs/screenshots/q05/planning-fr-light.png) | ![](docs/screenshots/q05/stats-fr-light.png) |

| Welcome, dark (AR) | Today, dark (AR) | Focus | Day complete | Reduced motion (SVG fallback) |
|---|---|---|---|---|
| ![](docs/screenshots/q05/onboarding-1-ar-dark.png) | ![](docs/screenshots/q05/today-ar-dark.png) | ![](docs/screenshots/q05/focus-fr-dark.png) | ![](docs/screenshots/q05/celebration-fr-light.png) | ![](docs/screenshots/q05-static/onboarding-1-fr-dark.png) |

Demo flow with the sample data (390×844): the welcome screen, then Today and Planning after **See an example**, including the lunch break.

| Welcome | Today | Planning | Welcome (AR, dark) | Today (AR, dark) | Planning (AR, dark) |
|---|---|---|---|---|---|
| ![](docs/screenshots/demo/welcome-fr-light.png) | ![](docs/screenshots/demo/today-fr-light.png) | ![](docs/screenshots/demo/planning-fr-light.png) | ![](docs/screenshots/demo/welcome-ar-dark.png) | ![](docs/screenshots/demo/today-ar-dark.png) | ![](docs/screenshots/demo/planning-ar-dark.png) |

All demo captures (light/dark, FR/AR) are in [`docs/screenshots/demo/`](docs/screenshots/demo); regenerate them with `node scripts/screenshots-demo.mjs docs/screenshots/demo http://localhost:5173/` while `npm run dev` is running.

Every view in light/dark mode and in French, English and Arabic: [`docs/screenshots/q05/`](docs/screenshots/q05) (3D scenes running) and [`docs/screenshots/q05-static/`](docs/screenshots/q05-static) (with *reduce motion*, static SVG fallbacks). Earlier UIs: [`after/`](docs/screenshots/after), [`before/`](docs/screenshots/before). To regenerate them, run `node scripts/screenshots.mjs docs/screenshots/q05 http://localhost:5173/ --motion` while `npm run dev` is running (uses `playwright-core` with a local Chromium-based browser; `--motion` turns on animations and software WebGL).

## 3D and performance

Three.js (via `@react-three/fiber` and `@react-three/drei`) is used in exactly three decorative places: the welcome screen, the end-of-day celebration and the statistics towers. It is never loaded on the work screens (Today, Planning, forms, Focus).

- Loaded lazily in a separate chunk: the first screen ships **101.5 kB** of gzipped JS (99.5 kB before Q05); the 3D chunk (221.5 kB gzipped) is only fetched when a 3D scene comes into view.
- Static SVG fallback when WebGL is missing or *reduce motion* is on; `aria-hidden`, and every number shown in 3D is also shown as text.
- `dpr` capped at 1.5, `frameloop="demand"` when idle, rendering paused off-screen or when the tab is hidden, no real-time shadows.

## License

MIT
