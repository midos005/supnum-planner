# SupNum Planner

> Your exam revisions, planned for you. Built for **Ryze Hacks 2026**, category *Wellbeing & Productivity*.

SupNum Planner is a mobile-first web app that turns a stressful exam week into a calm, day-by-day plan. You enter your exams and the chapters to review. The app generates a realistic revision schedule, tracks your progress, keeps you focused with a Pomodoro timer and reminds you to rest. It works in **French and Arabic** (full RTL).

<p align="center">
  <img src="docs/screenshots/today.png" width="230" alt="Today view" />
  <img src="docs/screenshots/planning.png" width="230" alt="Planning view" />
  <img src="docs/screenshots/today-ar.png" width="230" alt="Today view in Arabic (RTL)" />
</p>

## The problem

During exams, students at SupNum (and everywhere else) juggle several assignments, lab reports and deadlines at the same time. Nobody tells them how to split their revision time, so they panic, revise the night before and sleep badly. The result is more stress and worse grades.

## The solution

SupNum Planner does the planning for you:

1. You enter your first name, then your exams: subject, date, time, difficulty (1 to 3) and the list of chapters.
2. The app **automatically generates a revision plan** from today until your last exam.
3. Each day you open **Today**, tick off your tasks and watch your progress grow, with gentle encouragement and wellbeing reminders.

## Features

| Feature | Details |
|---|---|
| 🧭 **Onboarding** | First name, then add exams (subject, date, time, difficulty 1–3, chapters) |
| 🧠 **Automatic planning** | Spreads the chapters between today and each exam. Harder subjects get more time per chapter. **The day before each exam is a general review** of that subject. **Max N hours per day** (adjustable, 4 h by default). **No new subject on an exam day.** Shows a warning if there isn't enough time. |
| ✅ **Today view** | Today's tasks with checkboxes, a daily progress bar, a global progress bar and an encouraging message |
| 📅 **Planning view** | Every day with its tasks; exam days are highlighted in red |
| ⏳ **Countdowns** | One card per exam (`J-3 · Python · lundi 9:00`), turning orange when 2 days or fewer remain |
| 🍅 **Pomodoro timer** | 25 min work / 5 min break, sessions counted per day, end-of-session chime (unlocked by the first click) |
| 🌿 **Wellbeing** | Break and sleep reminder when you go over your daily hours (or study late at night), plus a tip of the day |
| 📊 **Statistics** | Hours revised per subject (Recharts bar chart), day streak, total hours, Pomodoros |
| 🌍 **French / Arabic** | One-tap language switch; the whole UI flips to RTL. Fonts: Inter + Noto Naskh Arabic |
| 🎬 **Demo data** | "Load an example" fills the app with a real L3 SupNum exam week (Python Monday, English Tuesday, Big Data Wednesday, Communication Thursday, 09:00) |
| 🔄 **Re-planning** | Missed tasks? One tap re-plans the remaining work from today and keeps what you already did |
| 🗑️ **Reset** | Clears all data after an in-app confirmation dialog (no `confirm()`) |

**Design:** calm and motivating (indigo + green), rounded cards, light animations (disabled with `prefers-reduced-motion`), mobile-first, automatic dark mode.
**Accessibility:** WCAG-friendly contrast, 44 px+ touch targets, real checkboxes and radios, visible keyboard focus, an accessible dialog (focus trap, Esc), `aria-live` announcements, a text alternative for the chart and a skip link.

## How the planning algorithm works

The scheduler (`src/lib/scheduler.js`) is a pure function, covered by tests (`npm test`):

- Time is counted in 30-minute units. A chapter takes 1 h / 1 h 30 / 2 h and the general review takes 1 h / 1 h 30 / 2 h, depending on difficulty.
- The **general reviews** are reserved first, on the eve of each exam.
- Each chapter must be finished by the day before the eve. Day by day, the app gives time to the subject under the most **pressure** (remaining hours ÷ time left before its deadline). An **Earliest-Deadline-First slack check** makes sure no closer exam is ever put at risk.
- On an exam day, no subject that hasn't been started yet can begin. Subjects that would otherwise be blocked by a run of consecutive exam days are started earlier.
- The app avoids leaving tiny 30-minute fragments when the following days still have enough room.
- Anything that cannot fit is reported, with a suggestion to raise the daily maximum.

## Tech stack

- **React 18** + **Vite 5**
- **Tailwind CSS 3** (dark mode via `prefers-color-scheme`, logical properties for RTL)
- **Recharts** (lazy-loaded with the Stats view)
- **No backend.** Everything is stored in `localStorage`, and every access is wrapped in `try/catch` so the app still works in private mode.
- Web Audio API for the chime (no audio files)
- Deploys to **GitHub Pages** with `gh-pages`

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # scheduler tests
npm run build      # production build in dist/
```

To test on your phone on the same Wi-Fi network: `npm run dev -- --host`.

## Deploy to GitHub Pages

`vite.config.js` uses `base: './'` (relative paths), so the build works whatever the repository name is.

```bash
git init && git add . && git commit -m "SupNum Planner"
git branch -M main
git remote add origin https://github.com/midos005/supnum-planner.git
git push -u origin main
npm run deploy     # builds, then pushes dist/ to the gh-pages branch
```

Then in **Settings → Pages**, choose the `gh-pages` branch. The app will be available at `https://midos005.github.io/supnum-planner/`.

## Project structure

```
src/
  App.jsx                 # global state, actions, tab navigation
  main.jsx, index.css
  lib/
    scheduler.js          # planning algorithm (pure, tested)
    dates.js              # date helpers & Intl formatting (fr / ar)
    storage.js            # localStorage with try/catch
    stats.js              # progress, hours per subject, streak
    sampleData.js         # L3 SupNum demo week
    sound.js, colors.js
  i18n/                   # translations (fr, ar) + context (sets dir="rtl")
  hooks/                  # usePomodoro, useToday, usePrefersDark
  components/             # Header, BottomNav, TaskItem, CountdownCard, ExamForm, ConfirmDialog…
  views/                  # Onboarding, Today, Planning, Exams, Focus, Stats, Settings
scripts/test-scheduler.mjs
```

## Screenshots

| Onboarding | Today | Planning | Exams |
|---|---|---|---|
| ![](docs/screenshots/onboarding.png) | ![](docs/screenshots/today.png) | ![](docs/screenshots/planning.png) | ![](docs/screenshots/exams.png) |

| Pomodoro | Stats (dark mode) | Arabic (RTL) |
|---|---|---|
| ![](docs/screenshots/focus.png) | ![](docs/screenshots/stats-dark.png) | ![](docs/screenshots/today-ar.png) |

_Add your own screenshots or a demo GIF to `docs/screenshots/` before submitting._

## License

MIT
