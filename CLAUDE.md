# IELTS Coach

Plan and tracker: `EXECUTION_PLAN.md`. Spec: `IELTS Coach Implementation Plan.md`.
App code is in `ielts-personal-coach/` (see its `AGENTS.md` before writing Next.js code).
Checks, run there: `npm run typecheck && npm run lint && npm test`.

## Code rules

1. Reuse first: look in `frontend/components/` before making a component. Used by two features means it moves there.
2. Modals and selects only through `AppModal`, `ConfirmDialog`, `AppSelect` (built on shadcn). Features never import shadcn `Dialog` or `Select`.
3. Separate files for types, Zod schemas, constants, defaults, forms, lists and columns. No type or schema inside a component file.
4. Layers: `app/` thin (fetch and render); `frontend/` UI, reaches backend only via `backend/actions`; `backend/` server only; `shared/` pure.
5. Actions: validate with Zod, call service, `revalidatePath`, return `{ ok: true, data }` or `{ ok: false, errors }`.
6. Lists have loading, empty and error states. `"use client"` only where needed. Mobile first.
