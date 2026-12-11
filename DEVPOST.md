# SupNum Planner (Devpost draft)

**Tagline:** Your exam revisions, planned for you, so you can focus, stay calm and sleep.

**Category:** Wellbeing & Productivity · Ryze Hacks 2026

---

## Inspiration

Every exam season at SupNum (Nouakchott) looks the same. In a single week we have a Python exam on Monday, English on Tuesday, Big Data on Wednesday and Communication on Thursday, on top of lab reports and assignments due the same days. Most of us know *what* we have to study, but not *how to split it*. So we start too late, cram the night before, sleep four hours and walk into the exam room exhausted.

We didn't want another to-do list. We wanted an app that **does the planning for you** and then looks after you while you follow it.

## What it does

SupNum Planner turns a list of exams into a calm, day-by-day revision plan:

- **Onboarding in under a minute:** your first name, then each exam (subject, date, time, difficulty 1–3, chapters).
- **Automatic schedule:** chapters are spread between today and each exam. Harder subjects get more time. The **day before every exam is a general review**, you never go over your **daily hour limit** (4 h by default, adjustable), and **no new subject starts on an exam day**.
- **Today view:** your tasks with checkboxes, daily and overall progress bars, and an encouraging message that changes as you go.
- **Planning view:** the whole week at a glance, with exam days in red.
- **Countdowns:** `J-3 · Python · lundi 9:00` cards that turn orange two days before.
- **Pomodoro timer:** 25/5 sessions, a daily counter and a soft chime at the end.
- **Wellbeing:** if you go past your daily hours (or study after 11 pm), the app tells you to take a break and get 7–8 hours of sleep. There is also a tip of the day.
- **Stats:** hours revised per subject (bar chart) and your streak of consecutive study days.
- **French and Arabic,** with full right-to-left layout, because many Mauritanian students are more comfortable in Arabic.
- **Missed a day?** One tap re-plans the remaining chapters from today without losing what you already did.
- **"Load an example"** fills the app with our real L3 SupNum exam week for an instant demo.

## How we built it

- **React 18 + Vite** for a fast single-page app, styled with **Tailwind CSS**. It's mobile-first, with automatic dark mode and logical CSS properties so the same components work in LTR and RTL.
- **No backend:** all data lives in `localStorage` (wrapped in `try/catch`), so the app works offline and nothing personal leaves the phone.
- **Recharts** for the statistics, lazy-loaded so the first screen stays light.
- **Web Audio API** to synthesise the Pomodoro chime, so there are no audio files to load.
- **The scheduler** is a pure JavaScript function with its own test suite. It works in 30-minute units and reserves the eve-of-exam reviews first. It then fills each day with the subject under the most "pressure" (remaining work ÷ time left), protected by an Earliest-Deadline-First slack check so a closer exam is never put at risk.
- Deployed as a static site on **GitHub Pages**.

## Challenges we ran into

- **Rules that fight each other.** "No new subject on an exam day" is easy to say, but when you have an exam *every* day from Monday to Thursday, a naive scheduler can never start the Thursday subject. We had to teach the algorithm to start some subjects *before* the run of exams begins.
- **Feasibility vs. comfort.** A greedy "most urgent first" approach left some chapters unplanned even when there was enough time. Adding a deadline slack check fixed that. Then we had to stop the plan from producing ugly 30-minute fragments without breaking feasibility again.
- **Real RTL support,** not just `dir="rtl"`. Margins, icons, the chart axis and the mix of Latin and Arabic fonts all needed attention. Arabic plurals ("يومان", "3 أيام", "11 يومًا") needed attention too.
- **Browser audio policies:** sound only plays after a user gesture, so we unlock the audio context on the "Start" click.

## Accomplishments that we're proud of

- A scheduler that respects every rule and is **covered by automated tests** across different start days and edge cases (not enough time, exam today, re-planning).
- A fully **bilingual, accessible** interface: real checkboxes, keyboard navigation, focus-trapped dialogs, screen-reader text for the chart, 44 px touch targets and good contrast in both light and dark mode.
- The app takes care of the student, not just the tasks: it tells you to stop and sleep.

## What we learned

- Scheduling problems get hard quickly. Thinking in terms of deadlines, supply and demand (EDF scheduling) gave us a simple way to stay correct.
- Designing for RTL from the start (logical properties like `ms-`/`me-`, `start`/`end`) costs very little. Retro-fitting it costs a lot.
- Wellbeing features need to be gentle and specific to be useful. "You've done your 4 h, go to sleep" works better than a generic warning.

## What's next for SupNum Planner

- **Even load balancing:** spread the work more evenly when there is plenty of time, instead of front-loading.
- **Import the official SupNum exam timetable** (PDF or link) instead of typing it.
- **Installable PWA** with offline support and push notifications for the next task and bedtime.
- **Study groups:** share a plan with classmates and revise the same chapter together.
- **Smarter estimates:** learn how long each student really takes per chapter and adjust the plan.
- **Optional sync** across phone and laptop.

## Built with

`react` · `vite` · `tailwindcss` · `recharts` · `javascript` · `localstorage` · `web-audio-api` · `github-pages`

## Try it out

- Live demo: `https://midos005.github.io/supnum-planner/`
- Source code: `https://github.com/midos005/supnum-planner`
