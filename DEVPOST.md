# Q05 (Devpost draft)

**Tagline:** Your exams, assignments and lab reports, planned hour by hour, so you can focus, take breaks and actually sleep.

**Category:** Wellbeing & Productivity · Ryze Hacks 2026

---

## Inspiration

Every exam season at SupNum (Nouakchott) looks the same. Python on Monday, English on Tuesday, Big Data on Wednesday and Communication on Thursday, while classes keep running and a lab report and an assignment are due at the end of the week. Most of us know *what* we have to do, but not *when*. So we start too late, cram the night before, sleep four hours and walk into the exam room exhausted.

We didn't want another to-do list. We wanted an assistant that **does the planning for us, down to the hour**, tells us **how** to study, and looks after us while we follow the plan.

## What it does

- **All your deadlines in one place:** exams (with chapters), assignments, lab reports and your weekly class timetable, in a "My deadlines" view with filters and countdowns.
- **A plan with real hours:** the planner decides what to do each day, then places each task on a precise time slot. It avoids your classes and exams (including the hour before) and keeps a 15-minute break between blocks. It never schedules anything after your bedtime and respects your daily limit, which you can set per weekday. The eve of every exam is a general review. Assignments get work sessions plus a final proofreading session before the due time. No new subject starts on an exam day.
- **A day timeline:** classes in grey, tasks in subject colours, breaks in pale green, in French, English or Arabic (right-to-left).
- **Reminders and alarms:** an installable, offline PWA. Six reminders can be switched on or off separately: next task, Pomodoro end, a break after 90 minutes of continuous study, bedtime, exam-morning wake-up, and an assignment due tomorrow. A one-tap **calendar export (.ics)** puts an alarm on every task, class and exam, so the phone rings even when the app is closed.
- **How to study, not just when:** a library of 8 evidence-based methods (Pomodoro, spaced repetition, active recall, Feynman, mind maps, interleaving, past papers, SQ3R). Each task gets a suggested method (programming → exercises, languages → spaced repetition, eve review → past papers + Feynman…), and you can change it.
- **Spaced repetition built into the plan:** finish a chapter and short recall sessions appear at D+1, D+3 and D+7, but only before the exam and only in free time.
- **Active recall:** write your own questions per chapter. The app asks them one by one ("I knew it" / "Review again"), and missed ones come back sooner.
- **Focus mode:** tap "Start" on any task to open the timer with that task and its method. The timer has adjustable work, break and long-break durations. It measures real time and offers to tick the task when you finish.
- **Stats that teach you something:** planned vs actual time per subject, time by method, hours per subject and your study streak.
- **Wellbeing first:** it tells you to stop when you hit your daily hours, and to go to sleep.

## How we built it

- **React 18 + Vite + Tailwind CSS**, mobile-first, built on a small design system: semantic colour tokens for light and dark mode, a type scale, and a dozen reusable components. Icons come from lucide (no emoji), and logical CSS properties let the same components work in LTR and RTL.
- **No backend:** everything lives in `localStorage`, with a versioned schema and a v1 → v2 migration, so early users kept their data.
- **A two-pass scheduler, written as pure, tested functions** (73 automated tests):
  1. *What:* minutes-based capacity planning. The item under the most "pressure" (remaining work ÷ capacity before its deadline) gets time first, protected by an Earliest-Deadline-First slack check so a closer deadline is never put at risk.
  2. *When:* free segments are computed from the study window minus classes, exams and the past. Tasks are placed first-fit with breaks, and a final session must end before the due time.
- **vite-plugin-pwa / Workbox** for offline use and installation. We also wrote an **RFC 5545 .ics generator** (line folding, escaping, weekly RRULEs, VALARMs) and a small reminder engine on top of the Notifications API.
- **Recharts** for statistics, lazy-loaded to keep the first screen light. The **Web Audio API** synthesises the sounds, so no audio files are needed.

## Challenges we ran into

- **Rules that fight each other.** "No new subject on an exam day" sounds simple, until you have an exam *every* day and an assignment due right after. The scheduler had to learn to start some work before the run of exams begins, and its feasibility check had to know about it too.
- **Turning a daily plan into real hours.** Classes, the hour before an exam, breaks and bedtime all reduce what fits in a day. We fed the real free time back into the daily capacity, so pass 2 almost never has to drop a task. When it does, the app says so honestly instead of silently overbooking you.
- **Being honest about web notifications.** Without a push server, a web app cannot guarantee a reminder when it's closed. Instead of pretending, we explain the limit in the UI and offer a calendar export with real alarms as the reliable path.
- **Real RTL:** the timeline, charts, switches and Arabic plurals all needed care.

## Accomplishments that we're proud of

- A planner that respects every rule and is **covered by 73 tests**: time-slot overlaps, bedtime, breaks, due times, spaced-repetition placement, .ics format, reminder times, data migration…
- Learning science is **built into the schedule** (spaced repetition, active recall), not just mentioned in a tips page.
- A fully **bilingual, accessible, offline-capable** app with no server and no account. Your data never leaves your phone.

## What we learned

- Scheduling gets hard quickly. Thinking in deadlines, supply and demand kept the algorithm simple and correct.
- Splitting "what" from "when" made both passes easier to reason about and to test.
- Wellbeing features work when they are specific and gentle. "You've done your 4 h, go to sleep" beats a generic warning.
- Honest limits build trust. The .ics export turned a technical weakness (no push server) into a feature that works on every phone.

## What's next for Q05

- **Push notifications** through a tiny serverless function, for reminders that arrive even when the app is closed.
- **Import the official SupNum timetable** (PDF or link) instead of typing it.
- **Even load balancing** when there is plenty of time, instead of front-loading.
- **Smarter estimates** that learn from planned vs actual time and adjust future chapter durations.
- **Study groups:** share a plan and revise the same chapter together.

## Built with

`react` · `vite` · `tailwindcss` · `recharts` · `vite-plugin-pwa` · `workbox` · `javascript` · `localstorage` · `notifications-api` · `icalendar` · `web-audio-api` · `github-pages`

## Try it out

- Q05 live demo: https://midos005.github.io/supnum-planner/
- Source code: https://github.com/midos005/supnum-planner (the repository keeps its original name)
