# IELTS Personal Coach: Implementation Plan

| Item | Value |
| --- | --- |
| Owner / only user | Jubair |
| Goal | Prepare better for IELTS: track study, mistakes, revision and progress |
| Target band | 7.0 |
| Exam | April 2027 (exact date is set in Settings) |
| Plan date | 29 December 2026 |
| App type | One Next.js full-stack project, single user |

This is a preparation management system, not an exam platform. Lessons and feedback come from an AI mentor chat; this app stores them and brings them back for revision.

---

## 1. Scope

**In MVP:** Settings, Dashboard, Daily Planner, Mistake Tracker, Vocabulary Revision, Writing Feedback, Reading/Listening Scores, Speaking Log, Analytics, JSON backup.

**Not in MVP:** AI API, speech-to-text, audio upload or cloud storage, multi-user, subscriptions, gamification, authentication, Redux, Redis, queues, a separate Express server.

## 2. Tech Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict) |
| UI | Tailwind CSS + shadcn/ui |
| Database | MongoDB Atlas + Mongoose |
| Validation | Zod (shared by client and server) |
| Forms | React Hook Form + `@hookform/resolvers` |
| Charts | Recharts |
| Dates | date-fns + `@date-fns/tz` |
| Tests | Vitest (pure logic only) |
| Deploy | Vercel |

---

## 3. Architecture: Backend and Frontend Separation

One Next.js project with three layers plus a thin routing folder.

```text
UI (frontend) ──> Server Action (backend) ──> Service ──> Mongoose Model ──> MongoDB
Page (app)    ──> Service (read only)     ──> Mongoose Model ──> MongoDB
```

### 3.1 Folder structure

```text
src/
├── app/                        # ROUTING ONLY: fetch data, render a frontend view
│   ├── (app)/
│   │   ├── layout.tsx          # sidebar shell
│   │   ├── dashboard/page.tsx
│   │   ├── planner/            # page.tsx, [id]/page.tsx
│   │   ├── mistakes/           # page.tsx, new/, [id]/
│   │   ├── vocabulary/         # page.tsx, new/, review/
│   │   ├── writing/            # page.tsx, new/, [id]/
│   │   ├── tests/              # page.tsx, new/
│   │   ├── speaking/           # page.tsx, new/
│   │   ├── analytics/page.tsx
│   │   └── settings/page.tsx
│   ├── api/export/route.ts     # backup download
│   └── page.tsx                # redirect to /dashboard
│
├── backend/                    # SERVER ONLY
│   ├── db/connect.ts
│   ├── models/
│   ├── services/               # business logic and DB queries
│   └── actions/                # "use server": validate, call service
│
├── frontend/                   # UI ONLY
│   ├── components/ui/          # shadcn/ui components, EmptyState
│   ├── components/layout/      # Sidebar, Topbar
│   ├── features/               # dashboard, planner, mistakes, vocabulary,
│   │                           # writing, tests, speaking, analytics, settings
│   └── hooks/                  # useTimer, useRecorder, useWordCount
│
└── shared/                     # PURE CODE used by both sides
    ├── schemas/                # Zod schemas
    ├── types/                  # DTO types
    ├── constants/              # skills, question types, reasons, statuses
    └── utils/                  # date, revision, band
```

### 3.2 Boundary rules

| From | May import | Must not import |
| --- | --- | --- |
| `app/` | `frontend/`, `backend/services`, `shared/` | `backend/models`, `backend/db` |
| `frontend/` | `shared/`, `backend/actions` | `backend/services`, `models`, `db` |
| `backend/` | `shared/` | `frontend/` |
| `shared/` | `shared/` only | everything else |

Enforcement:

1. Add `import "server-only"` to every file in `db`, `models` and `services`.
2. Add ESLint `no-restricted-imports` rules that match the table above.
3. Services return plain DTOs (string IDs, ISO date strings), never Mongoose documents.

---

## 4. Backend Plan

### 4.1 Data models

All models use `timestamps: true`. Calendar dates are stored as `YYYY-MM-DD` strings in the `Asia/Dhaka` time zone.

| Model | Fields |
| --- | --- |
| `Settings` (one document) | name ("Jubair"), targetBand, examDate, module (academic / general) |
| `StudyDay` | date (unique), dayNumber, title, tasks[{title, skill, plannedMinutes, actualMinutes, completed}], notes |
| `Mistake` | skill, questionType, source, question, myAnswer, correctAnswer, **reasonCategory**, mistakeReason, lesson, status (new / reviewing / mastered), reviewDate |
| `Vocabulary` | word (unique, lowercase), banglaMeaning, englishMeaning, exampleSentence, synonyms[], collocations[], topic, dateLearned, stage, nextReviewDate, lastReviewedAt |
| `WritingSubmission` | taskType (task1 / task2), topic, question, originalText, revisedText, wordCount, minutes, estimatedBand, criteria{taskScore, coherence, lexical, grammar}, corrections[{original, corrected, explanation, errorType}], feedback, improvementGoals[] |
| `TestResult` | testDate, skill (reading / listening), book, testNumber, correctAnswers, totalQuestions (40), estimatedBand, minutes, difficultTypes[], notes |
| `SpeakingSession` | part (1 / 2 / 3), topic, question, seconds, transcript, selfRating, estimatedBand, feedback, grammarMistakes[], improvementGoals[] |

`reasonCategory` values: `vocabulary`, `time`, `misread`, `assumption`, `grammar`, `spelling`, `concept`, `other`, `unknown`. Analytics needs this to count vocabulary and time-management mistakes; free text alone cannot be grouped.

Indexes: `Mistake {status, reviewDate}`, `Mistake {skill, questionType}`, `Vocabulary {nextReviewDate}`, `TestResult {skill, testDate}`.

### 4.2 Services and actions

| Module | Actions (writes) | Service reads |
| --- | --- | --- |
| settings | updateSettings | getSettings |
| planner | create/update/delete day, add/toggle task, copy previous day | getToday, listDays, getDay |
| mistakes | create, update, delete, reviewMistake | list (filters), getDue, getById |
| vocabulary | create, update, delete, reviewWord | list, getDue |
| writing | create, saveFeedback, saveRevision, delete | list, getById |
| tests | create, update, delete | list, trend by skill |
| speaking | create, update, delete | list |
| dashboard | none | getDashboardSummary |
| analytics | none | mistake groups, skill trends, study time |
| import | parsePaste, saveDraft, confirmImport | listDrafts |

Every action follows the same steps:

```text
validate with Zod -> call service -> revalidatePath
-> return { ok: true, data } or { ok: false, errors }
```

### 4.3 Core logic (`shared/utils`)

**Vocabulary revision.** Intervals are `[1, 3, 7, 14, 30]` days.

| Event | New stage | Next review |
| --- | --- | --- |
| New word | 0 | today + 1 |
| Remembered | min(stage + 1, 4) | today + interval of new stage |
| Forgot | 0 | today + 1 |

A word is due when `nextReviewDate <= today`. "Today" is always calculated in `Asia/Dhaka`, because the server on Vercel runs in UTC.

**Mistake revision.** A new mistake is due next day. A correct review moves it to `reviewing` (due in 3 days, then 7). A third correct review in a row marks it `mastered`. A wrong review resets it. Store `correctStreak` on the model for this.

**Bands.**

- Reading and Listening: convert raw score using a table in `shared/constants/bandTables.ts`. Fill it from the answer key of your Cambridge book. Academic and General Reading differ. Allow a manual override.
- Writing and Speaking: store the mentor's estimate. Always label it **Estimated**.
- Overall estimate: average of the four latest skill bands, rounded to the nearest half band (.25 and .75 round up). Show "Not enough data" until all four exist.

### 4.4 Copy-paste import

One Import page with one large text box. It accepts feedback from ChatGPT and results from any practice site (Jumpinto and others). No API key is needed.

| What you paste | What the app does |
| --- | --- |
| ChatGPT reply containing JSON | Finds the JSON block, validates it with Zod, shows a preview |
| Answer lines such as `12 \| True \| Not Given` | Parses question number, my answer and correct answer into mistake rows |
| Any other text | Saves it unchanged as a draft, to convert or fill in later |

Every import has a **Source** field (ChatGPT, Jumpinto, Cambridge, other), an editable preview, and a confirm button. Nothing is saved to the main lists before you confirm. The app warns about duplicates (same source, question and answer). Drafts are stored in an `ImportDraft` model: source, rawText, status (pending / imported).

**For other sites, the easiest route:** copy your result from the site, paste it into ChatGPT below the prompt, then paste ChatGPT's JSON into the app. The app does not log in to or scrape any site.

**Mentor prompt** (the app has a "Copy prompt" button):

```text
Analyse my IELTS practice below. It may be my own work or a result copied from a practice site.
Reply with ONE JSON code block and nothing else, using this shape:
{
  "mistakes": [{"skill": "", "questionType": "", "source": "", "question": "", "myAnswer": "",
                "correctAnswer": "", "reasonCategory": "", "mistakeReason": "", "lesson": ""}],
  "vocabulary": [{"word": "", "banglaMeaning": "", "englishMeaning": "", "exampleSentence": "",
                  "synonyms": [], "collocations": [], "topic": ""}],
  "writing": null
}
skill: reading, listening, writing or speaking.
reasonCategory: vocabulary, time, misread, assumption, grammar, spelling, concept, other or unknown.
Do not invent anything. If something is missing, use "". If you cannot tell why I made
a mistake, use "unknown".
If I shared an essay, set "writing" to: {"taskType": "task1 or task2", "topic": "", "question": "",
"originalText": "", "revisedText": "", "estimatedBand": 0,
"criteria": {"taskScore": 0, "coherence": 0, "lexical": 0, "grammar": 0},
"corrections": [{"original": "", "corrected": "", "explanation": "", "errorType": ""}],
"feedback": "", "improvementGoals": []}

My practice:
<paste here>
```

### 4.5 Environment and backup

- Environment variable: `MONGODB_URI`.
- There is no authentication for now, so anyone who has the deployed URL can read, change and export your data. Keep the URL private, or run the app locally. Add a password before sharing the link.
- `/api/export` downloads all collections as JSON. Run it weekly, since the free Atlas tier has no automated backups.

---

## 5. Frontend Plan

### 5.1 Principles

- Server Components by default; `"use client"` only for forms, timers, charts and review cards.
- Mobile first. Sidebar on desktop, drawer on mobile.
- Every list has loading, empty and error states.

### 5.2 Screens

| Screen | Main content |
| --- | --- |
| Dashboard | "Hi Jubair", exam countdown, today's tasks, revision due, recent mistakes, latest writing feedback, study days and hours, estimated band vs 7.0, skill progress |
| Planner | Day list, task checklist, planned vs actual minutes |
| Mistakes | Table with skill, type and status filters; add/edit form; review mode |
| Vocabulary | Word list with search; add form; flashcard review with **I Remembered** / **Forgot** |
| Writing | Editor with live word count and timer; feedback form; original vs corrected side by side |
| Tests | Score entry; line chart per skill; average and change from previous test |
| Speaking | Small question bank; prep and speaking timers; record and play back in browser; self-assessment and feedback |
| Analytics | Mistakes by skill, question type and reason; unresolved mistakes; weekly study time |
| Import | One paste box, source selector, copy-prompt button, editable preview, drafts |
| Settings | Target band, exam date, module, export |

Speaking audio stays in the browser and is discarded when you leave the page.

### 5.3 Key client components

`SidebarNav`, `StatCard`, `CountdownCard`, `TaskChecklist`, `MistakeForm`, `ReviewCard`, `WordCountEditor`, `CorrectionList`, `ScoreLineChart`, `CountdownTimer`, `AudioRecorder`, `ImportPreview`.

---

## 6. Roadmap

Work in sessions of 45 to 60 minutes. Start using the app after Phase 3; do not wait for all features.

| Phase | Backend | Frontend | Done when |
| --- | --- | --- | --- |
| 1. Foundation | Project setup, DB connection, Settings, ESLint boundaries | App layout, sidebar, Settings page | Deployed on Vercel and settings save correctly |
| 2. Planner | StudyDay model, service, actions | Planner screens, basic dashboard | You can add and complete today's tasks |
| 3. Mistakes and Vocabulary | Both models, revision logic, unit tests | Forms, lists, review screens | Due items appear and reschedule correctly |
| 4. Copy-paste import | Import schema, line parser, ImportDraft model | Import page, copy-prompt button, drafts | ChatGPT feedback and other sites' results can be pasted and saved |
| 5. Writing and Scores | Both models, band utilities | Editor, comparison view, charts | Writing history and score trend are visible |
| 6. Speaking and Analytics | Speaking model, aggregations, export | Timers, recorder, analytics charts | All MVP screens work |
| 7. Polish | Error handling | Mobile pass, empty states | Comfortable to use on your phone |

The original draft allowed 4 days at 30 to 45 minutes each. That is too little for this scope, so it is split into phases. Study time comes first: if a phase slips, keep studying and continue later.

### Phase 1 checklist

```bash
npx create-next-app@latest ielts-personal-coach --ts --tailwind --eslint --app --src-dir
cd ielts-personal-coach
npx shadcn@latest init
npm install mongoose zod react-hook-form @hookform/resolvers recharts date-fns @date-fns/tz server-only
npm install -D vitest
```

1. Create the `backend/`, `frontend/` and `shared/` folders.
2. In `components.json`, point the aliases to the frontend layer (`ui`: `@/frontend/components/ui`, `components`: `@/frontend/components`, `utils`: `@/shared/utils/cn`, `hooks`: `@/frontend/hooks`), then add components with `npx shadcn@latest add button card input form table dialog sheet`.
3. Create a MongoDB Atlas cluster and set `.env.local`.
4. Build the cached database connection.
5. Build the layout and sidebar.
6. Deploy to Vercel.

---

## 7. Testing

- **Unit tests:** revision stages, due-date calculation around midnight in Dhaka, band rounding, word count, import schema, paste parser.
- **Manual check per phase:** create, edit, delete, refresh, mobile view.

## 8. Daily Use

| Time | Activity |
| --- | --- |
| 7:00 – 7:10 | Dashboard and due revision |
| 7:10 – 7:30 | Lesson with AI mentor |
| 7:30 – 8:00 | Reading or Listening practice |
| 8:00 – 8:30 | Writing or Speaking practice |
| 8:30 – 8:50 | Feedback and mistake analysis |
| 8:50 – 9:00 | Import feedback and tick tasks |

## 9. Later (not now)

AI writing analysis, speech-to-text, automatic daily plans, weakness-based recommendations, Telegram or email reminders, dark mode.
