# IELTS Coach: Execution Plan and Tracker

Spec: `IELTS Coach Implementation Plan.md` (called **SPEC** below; `S:110-122` means lines 110 to 122).
This file says what to do, in which order, and what is finished.

## 1. How to run each session (saves tokens)

Start a **new session** (or `/clear`) for every task block, and paste:

> Read EXECUTION_PLAN.md sections 1 to 3 and the next unfinished task block. Read only the SPEC lines it names. Do that block, run its checks, tick its boxes, add a log line, commit, then stop.

Rules for the session:

1. One task block per session. Do not start the next one.
2. Never read the whole SPEC or the whole codebase. Open only the named lines and the files being changed.
3. Check with commands, not by re-reading files: `npm run typecheck && npm run lint && npm test`.
4. Do not print whole files in chat. Edit them; do not rewrite them.
5. No subagents. One code review at the end of each phase, on that phase's changes only.
6. If a block grows too big, stop, split it here into `a` and `b`, and commit the finished part.
7. Tick `[x]` only after its check passes. A blocked item stays `[ ]` with `BLOCKED: reason`.

Items marked **(YOU)** need your accounts, phone or book, so only you can do them.

## 2. Code rules (every task)

1. **Reuse first.** Look in `frontend/components/` before making a component. Anything used by two features moves there.
2. **Modals and selects** are used only through our wrappers `AppModal`, `ConfirmDialog` and `AppSelect`, built on shadcn. Features never import shadcn `Dialog` or `Select` directly.
3. **Separate files** for types, Zod schemas, constants, default values, forms, lists and columns. No type or schema declared inside a component file.
4. **Boundaries** follow SPEC S:87-100. `app/` stays thin: fetch and render.
5. Every action: validate with Zod, call service, `revalidatePath`, return `{ ok: true, data }` or `{ ok: false, errors }`.
6. Every list has loading, empty and error states. `"use client"` only where needed. Mobile first.

File layout for one feature (example: mistakes):

```text
shared/schemas/mistake.schema.ts      shared/types/mistake.types.ts
shared/constants/mistake.constants.ts
backend/models/Mistake.ts             backend/services/mistake.service.ts
backend/actions/mistake.actions.ts
frontend/features/mistakes/
  MistakeForm.tsx   MistakeTable.tsx   MistakeFilters.tsx   ReviewCard.tsx
  mistake.columns.tsx   mistake.defaults.ts   types.ts (component props only)
app/(app)/mistakes/                   page.tsx, loading.tsx, error.tsx
```

## 3. Gaps found in the SPEC, and how this plan handles them

| Gap | Handling |
| --- | --- |
| `@latest` may now install a newer Next.js than 16 | Use `create-next-app@16` |
| shadcn `form` may no longer be the recommended form component | Check at install; if so, use shadcn `field` with React Hook Form. The `FormFields` wrappers hide the difference |
| Import (Phase 4) saves writing, but the writing model is in Phase 5 | Build writing model, schema and create service in block 4.1 |
| Dashboard shows data from later phases | Build basic in 2.3, then extend in 3.5, 5.5 and 6.4 |
| Folder structure omits the Import screen | Add `app/(app)/import/` and `frontend/features/import/` |
| Export must not use models from `app/` | Add `export.service.ts`; the route calls it |
| Mistake wrong review "resets it" is not fully defined | Assumed: streak 0, status `new`, due tomorrow. Mastered items have no review date |
| "Copy previous day" is not fully defined | Assumed: copies title and tasks, with completed = false and actual minutes = 0 |
| The deployed app has no authentication | Keep the URL private (SPEC S:209) |

---

## 4. Progress

| Phase | Blocks | Status |
| --- | --- | --- |
| 1. Foundation | 1.1 to 1.6 | In progress (1.1 done; 1.2 code done, Atlas pending) |
| 2. Planner | 2.1 to 2.3 | Not started |
| 3. Mistakes and Vocabulary | 3.1 to 3.5 | Not started |
| 4. Import | 4.1 to 4.3 | Not started |
| 5. Writing and Scores | 5.1 to 5.5 | Not started |
| 6. Speaking and Analytics | 6.1 to 6.5 | Not started |
| 7. Polish | 7.1 to 7.3 | Not started |

## Phase 1: Foundation

### 1.1 Project setup — S:48-100, S:261-272
- [x] `npx create-next-app@16 ielts-personal-coach --ts --tailwind --eslint --app --src-dir` (app code lives in this subfolder; all `src/` paths are inside it)
- [x] `git init`; check `.env*` is ignored
- [x] `npx shadcn@latest init`; install the packages listed in SPEC S:267-268
- [x] Create `backend/`, `frontend/`, `shared/`; point `components.json` aliases at them
- [x] Add scripts `typecheck`, `test`; set up Vitest with path aliases
- [x] ESLint `no-restricted-imports` rules matching the boundary table
- [x] Write a short `CLAUDE.md` (under 30 lines) with section 2 rules and a pointer to this file
- Check: typecheck and lint pass; a deliberate wrong import fails lint

### 1.2 Database and shared base — S:104-108, S:139-144, S:206-208
- [ ] **(YOU)** Create the Atlas cluster; put `MONGODB_URI` in `.env.local`
- [x] Cached connection `backend/db/connect.ts` with `server-only`; add `.env.example`
- [x] `shared/types/action.types.ts` (`ActionResult`) and one `runAction` helper for all actions
- [x] `shared/utils/date.ts` (today and add days in `Asia/Dhaka`) with midnight tests
- [x] `shared/constants/`: skills, question types, reasons, statuses
- Check: unit tests pass; a test connection succeeds (passed on a local MongoDB; repeat on Atlas once the URI is set)

### 1.3 Reusable UI kit — S:216-220
- [ ] Add shadcn: button card input textarea label checkbox badge table dialog alert-dialog sheet select tabs popover calendar skeleton sonner progress chart, plus form or field
- [ ] `AppModal`, `ConfirmDialog`, `AppSelect`
- [ ] `FormFields`: TextField, TextareaField, NumberField, SelectField, DateField, TagListField; `SubmitButton`
- [ ] `PageHeader`, `EmptyState`, `ErrorState`, `ListSkeleton`
- [ ] `DataTable` (cards on mobile), `FilterBar`, `StatCard`
- Check: typecheck passes; one temporary demo page renders each, then delete it

### 1.4 Layout — S:218-219, S:239-241
- [ ] `(app)/layout.tsx`, `SidebarNav` (desktop), drawer (mobile), `Topbar`
- [ ] `app/page.tsx` redirects to `/dashboard`; placeholder pages for all routes, including import
- Check: navigation works at phone and desktop width

### 1.5 Settings — S:112, S:128, S:235
- [ ] Types, schema, model, service (`getSettings`), action (`updateSettings`)
- [ ] `SettingsForm` and page: name, target band 7.0, exam date, module
- Check: save, refresh, values remain; invalid input shows errors

### 1.6 Deploy — S:276
- [ ] **(YOU)** Create the Vercel project (root directory `ielts-personal-coach`), set `MONGODB_URI`, allow Vercel in Atlas network access (this usually means `0.0.0.0/0`, so use a strong database password)
- [ ] Deploy
- Phase done when: deployed, and settings save correctly there

## Phase 2: Planner

### 2.1 Planner backend — S:113, S:129
- [ ] Types, schema, `StudyDay` model (unique date)
- [ ] Services: `getToday`, `listDays`, `getDay`
- [ ] Actions: create, update, delete day; add task; toggle task; copy previous day
- Check: typecheck, lint; duplicate date returns a clean error

### 2.2 Planner screens — S:227
- [ ] Day list, day form in `AppModal`, `/planner/[id]`
- [ ] `TaskChecklist` with planned and actual minutes; delete via `ConfirmDialog`
- Check: create, edit, delete, refresh, mobile

### 2.3 Basic dashboard — S:135, S:226
- [ ] `getDashboardSummary`: greeting, `CountdownCard`, today's tasks, study days and hours
- Phase done when: you can add and complete today's tasks

## Phase 3: Mistakes and Vocabulary

### 3.1 Revision logic — S:146-158
- [ ] `shared/utils/revision.ts`: vocabulary intervals `[1,3,7,14,30]`
- [ ] Mistake review: next day, then 3, then 7, third correct = mastered, wrong = reset (`correctStreak`)
- [ ] Unit tests for every row, plus the Dhaka midnight case
- Check: tests pass

### 3.2 Mistakes backend — S:114, S:120-122, S:130
- [ ] Types, schema, model with `correctStreak` and both indexes
- [ ] Services `list` (filters), `getDue`, `getById`; actions create, update, delete, `reviewMistake`
- Check: typecheck, lint

### 3.3 Mistakes screens — S:228
- [ ] Table with skill, type and status filters; `MistakeForm` (new and `[id]`); review mode with `ReviewCard`
- Check: create, edit, delete, review, mobile

### 3.4 Vocabulary — S:115, S:122, S:131, S:229
- [ ] Types, schema, model (unique lowercase word, due index), service, actions incl. `reviewWord`
- [ ] List with search, add form, flashcard review: **I Remembered** / **Forgot** (reuse `ReviewCard`)
- Check: duplicate word handled; review changes the next date

### 3.5 Dashboard update
- [ ] Add revision due and recent mistakes
- Phase done when: due items appear and reschedule correctly

## Phase 4: Copy-paste import

### 4.1 Schemas and parsers — S:116, S:164-204
- [ ] Writing types, schema, model and `create` service (moved up from Phase 5); `shared/utils/wordCount.ts` with tests
- [ ] Import Zod schema for the mentor JSON shape
- [ ] JSON block finder, and line parser for `12 | True | Not Given`
- [ ] Mentor prompt in `shared/constants/mentorPrompt.ts`, copied exactly from S:183-203
- [ ] Unit tests: valid, broken and empty input
- Check: tests pass

### 4.2 Import backend — S:137, S:176
- [ ] `ImportDraft` model (source, rawText, status)
- [ ] `parsePaste`, `saveDraft`, `confirmImport`, `listDrafts`; duplicate warning (source + question + answer)
- Check: nothing reaches the main lists before confirm

### 4.3 Import screen — S:166-180, S:234
- [ ] One paste box, source `SelectField`, copy-prompt button
- [ ] `ImportPreview` (editable), confirm button, drafts list
- Phase done when: **(YOU)** paste one real ChatGPT reply and one practice-site result and both save

## Phase 5: Writing and Scores

### 5.1 Writing backend — S:132
- [ ] Services `list`, `getById`; actions `create`, `saveFeedback`, `saveRevision`, `delete`
- Check: typecheck, lint

### 5.2 Writing screens — S:230
- [ ] `useWordCount`, `useTimer`; `WordCountEditor` with live count and timer
- [ ] Feedback form; `CorrectionList`; original and revised side by side; band labelled **Estimated**
- Check: write, save, add feedback, revise, delete, mobile

### 5.3 Bands and tests backend — S:117, S:122, S:133, S:160-164
- [ ] **(YOU)** Give the raw-score table from your Cambridge book (Listening, Academic or General Reading)
- [ ] `shared/constants/bandTables.ts`; `shared/utils/band.ts` with rounding tests (.25 and .75 up), "Not enough data"
- [ ] Types, schema, `TestResult` model and index, service (list, trend), actions create, update, delete
- Check: tests pass

### 5.4 Tests screens — S:231
- [ ] Score entry with manual band override
- [ ] Reusable `ScoreLineChart` per skill; average and change from previous test

### 5.5 Dashboard update — S:226
- [ ] Latest writing feedback, estimated band vs 7.0, skill progress
- Phase done when: writing history and score trend are visible

## Phase 6: Speaking and Analytics

### 6.1 Speaking backend — S:118, S:134
- [ ] Types, schema, model, service, actions; question bank in `shared/constants/speakingQuestions.ts`
- Check: typecheck, lint

### 6.2 Speaking screen — S:232, S:237
- [ ] `CountdownTimer` for prep and speaking; `useRecorder` and `AudioRecorder` (play back in browser, never uploaded)
- [ ] Transcript, self-rating, feedback form; band labelled **Estimated**
- Check: record and play; audio is gone after leaving the page

### 6.3 Analytics — S:136, S:233
- [ ] Aggregations: mistakes by skill, question type and reason; unresolved; weekly study time; skill trends
- [ ] Charts, reusing the chart components
- Check: numbers match a few records counted by hand

### 6.4 Dashboard check
- [ ] Every item in SPEC S:226 is on the dashboard

### 6.5 Export — S:64, S:210
- [ ] `export.service.ts` (all collections), `/api/export`, export button in Settings
- [ ] **(YOU)** Download one backup and open it
- Phase done when: all MVP screens work

## Phase 7: Polish

### 7.1 Errors and states — S:220
- [ ] `loading.tsx`, `error.tsx`, `not-found.tsx`; every list has all three states; friendly database errors

### 7.2 Mobile pass
- [ ] Check every screen at 375 px; fix in the shared components first
- [ ] **(YOU)** Use it on your phone and list problems here

### 7.3 Final audit — S:18-20, S:280-283
- [ ] All unit test topics exist: revision, Dhaka midnight, band rounding, word count, import schema, paste parser
- [ ] Manual check per screen: create, edit, delete, refresh, mobile
- [ ] Every row of section 5 is ticked; nothing from "Not in MVP" was added
- [ ] Deploy; take a backup

## 5. Coverage check (nothing skipped)

| SPEC item | Block | Done |
| --- | --- | --- |
| Settings | 1.5 | [ ] |
| Dashboard | 2.3, 3.5, 5.5, 6.4 | [ ] |
| Daily Planner | 2.1, 2.2 | [ ] |
| Mistake Tracker | 3.2, 3.3 | [ ] |
| Vocabulary Revision | 3.4 | [ ] |
| Copy-paste import and mentor prompt | 4.1 to 4.3 | [ ] |
| Writing Feedback | 4.1, 5.1, 5.2 | [ ] |
| Reading/Listening Scores | 5.3, 5.4 | [ ] |
| Speaking Log | 6.1, 6.2 | [ ] |
| Analytics | 6.3 | [ ] |
| JSON backup | 6.5 | [ ] |
| Boundaries and `server-only` | 1.1, 1.2 | [x] |
| Unit tests | 1.2, 3.1, 4.1, 5.3, 7.3 | [ ] |
| Deploy | 1.6, 7.3 | [ ] |

Not part of the build: Daily Use (S:285-294) is your routine after Phase 3. "Later" (S:296-298) stays out.

## 6. Session log

One line per session: date, block, result, anything left open.

- 2026-12-29, 1.1: done (Next 16.5.3, shadcn base-nova on Base UI, Vitest 5; checks and build pass). shadcn `form` is empty, so 1.3 uses `field`. `@types/node` raised to 24 for Vitest. No tests yet.
- 2026-12-29, 1.2: code done; typecheck, lint and 12 tests pass; `connect.ts` checked against a local MongoDB. Open: **(YOU)** Atlas cluster and `MONGODB_URI` (needed by 1.5). `runAction` is in `backend/actions/run-action.ts`. SPEC has no question type list, so one was chosen in `mistake.constants.ts`.
