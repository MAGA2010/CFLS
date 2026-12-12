# Admin console — Issue #3 / role C

Vue 3 + TypeScript + Vite admin console for the Chengdu Foreign Languages School International Division content workflow.

This is a **browser-only client**. The API is the single authority for identity, roles, state transitions, revisions, inquiries and audit records. The console only:

- shows routes and buttons that are appropriate for the current role/state;
- keeps the user's input and explains server errors;
- never decides authorization locally and never writes directly to the database.

All demo data is synthetic. No real student, parent, teacher or school material belongs in this workspace.

## Current status

Implemented on branch `feat/c-admin-console`:

- session restore/login/logout, role-aware navigation, 401/403/404 pages;
- content list with type/category/status filters, pagination and role-aware actions;
- draft editor with cascade columns, counters, plain-text preview, field errors and save/leave guards;
- submit / approve / reject / publish / unpublish workflow, revision history, published-id dialog;
- version-conflict dialog with three explicit choices — copy my draft, load latest, later;
- read-only synthetic inquiry list and detail drawer; read-only audit list;
- contract-generated TypeScript types, 70 unit/component tests, 3 end-to-end tests and an admin CI workflow.

Verified locally:

| Check | Command | Result |
| --- | --- | --- |
| Lint | `pnpm --filter @cfls/admin lint` | passed, 0 warnings / 0 errors |
| Typecheck | `pnpm --filter @cfls/admin typecheck` | passed (app program + e2e program) |
| Unit tests | `pnpm --filter @cfls/admin test` | 70 passed / 7 files |
| End-to-end | `pnpm --filter @cfls/admin test:e2e` | 3 passed / 1 file, real API on loopback |
| Build | `pnpm --filter @cfls/admin build` | passed |
| Type generation | `pnpm --filter @cfls/admin generate:types` | no diff against committed generated file |
| Live browser walkthrough | real API + PGlite memory DB + seeded synthetic accounts | login → create → submit → review → publish → public visibility → revisions → reject → conflict → inquiries → audit → 403 → 1366/1920 all observed |

Still open:

- a non-developer rehearsal of the operations manual (CX-601) has not been performed;
- sprint-two pages 9–14 (dashboard, content blocks, assets, activities, column permissions, keyword search) are **not implemented** — the contract has no endpoints for them yet. No placeholder buttons were added for them;
- no production deployment, real PostgreSQL acceptance run, or WeChat-client validation is claimed.

CI status for this branch: [Admin CI](https://github.com/MAGA2010/CFLS/actions/runs/48937356399) — install, generated-type diff, lint, typecheck, unit tests, end-to-end suite and build all pass on `ubuntu-latest` with Node 22.

## Prerequisites

- Node.js `>=22`
- pnpm `11.25.0` (the repo pins it in `packageManager`)
- the CFLS API running at `http://127.0.0.1:3000` with CORS trusting the admin origin
- Chrome/Edge, latest two major versions; minimum layout width 1366px

Use the exact host `127.0.0.1`, not `localhost`. The API checks `Origin` exactly; `http://localhost:5173` and `http://127.0.0.1:5173` are different origins.

## Quick start

From the repository root (`_任务规划`):

```bash
corepack pnpm@11.25.0 install --frozen-lockfile
cp apps/admin/.env.example apps/admin/.env
```

Terminal 1 — start the API according to `apps/api/README.md`:

```bash
corepack pnpm@11.25.0 --filter @cfls/api dev
```

Terminal 2 — start the admin console:

```bash
corepack pnpm@11.25.0 --filter @cfls/admin dev
```

Open <http://127.0.0.1:5173>. Sign in with a seeded synthetic account supplied by the team lead. Do not commit passwords or `.env` files.

### If port 5173 is already in use

`vite.config.ts` uses `strictPort: true`, so Vite will fail rather than silently pick another port. During local verification, port 5173 was occupied, so the console was started on 5175:

```bash
corepack pnpm@11.25.0 --filter @cfls/admin dev -- --port 5175 --strictPort
```

The API must then trust that exact origin, for example:

```bash
CORS_ORIGIN=http://127.0.0.1:5175 corepack pnpm@11.25.0 --filter @cfls/api dev
```

Set `VITE_API_BASE_URL` in `apps/admin/.env` if the API is not at `http://127.0.0.1:3000`.

## Commands

Run from the repository root:

| Command | Purpose |
| --- | --- |
| `corepack pnpm@11.25.0 --filter @cfls/admin dev` | Vite dev server on `127.0.0.1:5173` |
| `corepack pnpm@11.25.0 --filter @cfls/admin typecheck` | strict `vue-tsc` check |
| `corepack pnpm@11.25.0 --filter @cfls/admin lint` | oxlint correctness + suspicious rules |
| `corepack pnpm@11.25.0 --filter @cfls/admin test` | Vitest + jsdom component/unit suite |
| `corepack pnpm@11.25.0 --filter @cfls/admin test:e2e` | end-to-end suite; boots the real API on `127.0.0.1:3411` |
| `corepack pnpm@11.25.0 --filter @cfls/admin build` | typecheck then production bundle |
| `corepack pnpm@11.25.0 --filter @cfls/admin preview` | preview the built bundle |
| `corepack pnpm@11.25.0 --filter @cfls/admin generate:types` | regenerate API types from `packages/contracts/openapi.yaml` |

CI (`.github/workflows/admin-ci.yml`) runs the generated-type diff check, lint, typecheck, unit tests, the end-to-end suite and build for changes under `apps/admin`, the OpenAPI contract, lockfiles or the workflow itself.

## Tests

Two suites, two jobs:

- **Unit/component** (`test/*.test.ts`, jsdom, mocked API module): status × role button matrix, form validation, conflict dialog, error dispatch for 401/403/409/429/500, keyboard behaviour.
- **End-to-end** (`test/e2e/`, `vitest.e2e.config.ts`): the real API is booted inside the test on `127.0.0.1:3411` with the real migrations and a PGlite memory database, then the real app is mounted through `src/bootstrap.ts` — the same entry point `main.ts` uses — and driven through the DOM.

The end-to-end suite covers:

1. the demo path: login → create draft → submit → switch account → approve → publish → public endpoint visible → withdraw → public endpoint gone → revision history;
2. a real `409 VERSION_CONFLICT` produced by a second writer, including “keep my edit” and “load latest”;
3. role guards (an editor cannot open `/audit`) and a server-side session revocation, which must return to `/login?redirect=…` and come back after signing in again.

What is real: the Fastify app, RBAC, CSRF double-submit, the state machine, the database and its migrations, HTTP over loopback, the Vue app, the router guards and the request client. What is simulated: the browser's cookie jar — jsdom has no cookie store for `fetch` and Node's `fetch` ignores `credentials: 'include'`, so `test/e2e/harness.ts` keeps the jar and replays cookies the way a browser would. The suite does not replace a manual pass in Chrome/Edge; it replaces “nobody ran the flow”.

## Source layout

```text
apps/admin/
├── src/
│   ├── api/
│   │   ├── client.ts          # single HTTP exit; envelope, CSRF, timeout, ApiError
│   │   ├── generated.ts       # generated from packages/contracts/openapi.yaml
│   │   ├── index.ts           # endpoint functions
│   │   └── types.ts           # application-facing aliases and nullable-field fixes
│   ├── components/            # tags, dialogs, toast, table wrappers, icons
│   ├── layouts/AppLayout.vue  # sidebar + top bar; nested route shell
│   ├── lib/                   # dictionaries, action matrix, error copy, formatters
│   ├── pages/                 # login, contents, inquiries, audit, 403, 404
│   ├── router/                # route table, session restore, role guards
│   ├── stores/                # session, UI, static dictionaries
│   ├── bootstrap.ts           # app wiring shared by main.ts and the e2e suite
│   └── main.ts / App.vue
├── test/                      # 70 unit/component tests
│   └── e2e/                   # real-API workflow suite (harness + 3 tests)
├── tools/generate-types.mjs   # OpenAPI pathItem flattener + openapi-typescript
├── .env.example
└── README.md
```

## Routes and roles

Guards are presentation-level; the API repeats every check.

| Route | Roles | Purpose |
| --- | --- | --- |
| `/login` | guest | password login; redirects authenticated users to `/contents` |
| `/contents` | editor, reviewer, admin | filtered content list |
| `/contents/new` | editor, admin | create a draft |
| `/contents/:id` | editor, reviewer, admin | detail; editing only for the author/admin on a draft, reviewer is read-only |
| `/contents/:id/history` | editor, reviewer, admin | revision history, newest version first |
| `/inquiries` | admissions, admin | read-only synthetic inquiry list/drawer |
| `/audit` | admin | read-only audit list |
| `/403`, `/404` | public | permission and unknown-route pages |

A reviewer can open `/contents/:id` read-only because the reviewer must read the body before approving. This is a deliberate deviation from the original “reviewer never enters the editor” wording; no edit/save control is exposed to reviewers.

## Workflow matrix

`src/lib/actions.ts` is the single source of truth for visible transition buttons.

| Status | Role/ownership condition | Visible actions |
| --- | --- | --- |
| `draft` | author editor, or admin | 送审 |
| `pending_review` | reviewer/admin who is not the author | 通过, 驳回 |
| `approved` | reviewer/admin who is not the author | 发布 |
| `published` | reviewer/admin who is not the author | 下架 |
| any other case | — | none |

State flow: `draft → pending_review → approved → published`; `reject` and `unpublish` return to `draft`. Each transition is written by the API with a revision snapshot and an audit event in the same transaction.

## Requests and errors

`src/api/client.ts` is the only HTTP exit:

- `credentials: 'include'` for the HttpOnly session cookie;
- writes send `X-CSRF-Token`; the value is the first segment of the readable `cfls_csrf` cookie after reload;
- responses are unwrapped from `{ data, meta?, requestId }`;
- 15s timeout, no automatic retry (a retried write could repeat a transition);
- errors become `ApiError` and are rendered from `error.code`, never from message text.

Important codes handled centrally: `UNAUTHENTICATED`, `AUTH_FAILED`, `FORBIDDEN`, `SELF_REVIEW_FORBIDDEN`, `CSRF_INVALID`, `VERSION_CONFLICT`, `INVALID_TRANSITION`, `IDEMPOTENCY_CONFLICT`, `VALIDATION_FAILED`, `RATE_LIMITED`, `NOT_FOUND`, `NETWORK_ERROR` and `>=500` with request id.

A `409 VERSION_CONFLICT` never silently overwrites. The dialog offers “copy my draft”, “load latest” (with a second confirm) and “later”; local input stays intact until the user chooses.

## Contract and data notes

- API types are generated; regenerate after changing `packages/contracts/openapi.yaml`.
- `tools/generate-types.mjs` flattens `components.pathItems` references before generation, otherwise `openapi-typescript` emits duplicate operation identifiers.
- `ContentType`, `ContentStatus`, `Role`, the 25 columns and the student-union column mirror `docs/系统架构与数据契约.md` §8 and `apps/api/src/constants.ts`. See `docs/栏目映射.md`.
- `AdminContent.publishedAt` is typed `string | null` in `src/api/types.ts`: unpublished content really returns `null`, while the current contract marks it as a required string. This is recorded as a contract gap rather than hidden in the UI.
- Preview uses Vue text interpolation only; HTML/script is escaped and never executed.
- Inquiry bodies are never put in URLs, stores, logs or error reports.

## Manual and evidence

- School-facing walkthrough: `docs/后台操作手册.md`
- Column mapping: `docs/栏目映射.md`
- Screenshots from the live browser verification: `docs/assets/admin/*.png`

The screenshots contain synthetic values only. The live verification used a real API process with a PGlite in-memory database and seeded accounts; it was a test harness, not a production PostgreSQL deployment.
