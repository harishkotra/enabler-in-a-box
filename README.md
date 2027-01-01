# Enabler-in-a-Box

A card-step SDK + hosted card form for TAP enablers (VGS, Basis Theory, Turnkey). Includes TRID registration, agent enrollment, and sandbox mode with test cards, plus a **live interactive demo UI** so you can see the whole flow in a browser.



https://github.com/user-attachments/assets/fb8c3436-8a3f-4228-97c3-a3f9a69fcc6c

<img width="2912" height="2426" alt="screencapture-127-0-0-1-3000-demo-2026-12-02-23_24_21" src="https://github.com/user-attachments/assets/b568210f-5675-406a-9c63-c99221079e2e" />


The problem it solves: Visa CLI's "Build with an enabler" docs are conceptual. Partners still have to read VGS, Basis Theory, and Turnkey docs separately, and there is no hosted card-step UI or reference SDK to copy. Enabler-in-a-Box is a small, runnable reference implementation that makes "run your own card step" concrete — with a browser demo, a JSON API, and clean TypeScript service layer you can fork.

> **Status:** MVP / reference implementation. State is in-memory (no database required). Not production-ready — see [Roadmap](#roadmap--ideas-for-contributors) for what a real deployment would need.

---

## Table of contents

- [Enabler-in-a-Box](#enabler-in-a-box)
  - [Table of contents](#table-of-contents)
  - [Quick start](#quick-start)
    - [Production build](#production-build)
    - [Environment variables](#environment-variables)
  - [Interactive demo](#interactive-demo)
  - [Architecture](#architecture)
  - [Project structure](#project-structure)
  - [Technologies](#technologies)
  - [API reference](#api-reference)
    - [Example requests](#example-requests)
  - [Code walkthrough](#code-walkthrough)
    - [Entry point — `src/index.ts`](#entry-point--srcindexts)
    - [Serving the demo + a route — `src/server.ts`](#serving-the-demo--a-route--srcserverts)
    - [Service layer — `src/services/enabler.ts`](#service-layer--srcservicesenablerts)
    - [Shared types — `src/types.ts`](#shared-types--srctypests)
    - [Demo UI — `demo/index.html`](#demo-ui--demoindexhtml)
  - [Supported enablers](#supported-enablers)
  - [Sandbox](#sandbox)
  - [Docker](#docker)
  - [Testing \& quality checks](#testing--quality-checks)
  - [Forking \& contributing](#forking--contributing)
  - [Roadmap \& ideas for contributors](#roadmap--ideas-for-contributors)
  - [Links](#links)

---

## Quick start

Requirements: **Node.js 22+** and npm. Dependencies are already installed in this folder; otherwise run `npm install`.

```bash
cd enabler-in-a-box
npm run dev          # tsx watch src/index.ts — hot reload
```

The API server starts on `http://localhost:3000`:

```bash
curl http://localhost:3000/health
# {"status":"ok","timestamp":"...","version":"0.1.0"}
```

> **Port note:** if port 3000 is already in use, set `PORT` to a free one:
> `PORT=3100 npm run dev`

### Production build

```bash
npm run build        # tsc → dist/
npm start            # node dist/index.js
```

### Environment variables

Copy `.env.example` to `.env` if you want to override defaults:

```env
PORT=3000
NODE_ENV=development
```

`DATABASE_URL` is also read in `src/db.ts`, but that module is **not imported anywhere** — this MVP needs no database. All state lives in memory.

---

## Interactive demo

A polished, Apple-style browser page that calls the real API and shows the live JSON responses — ideal for screenshots, screen recordings, and demos of an otherwise UI-less backend.

```bash
PORT=3100 npm run dev   # pick a free port
```

Open **http://127.0.0.1:3100/demo** (or `http://localhost:3000/demo` if 3000 is free). The page:

1. Detects API health on load (`GET /health` → green "API healthy" badge).
2. Lets you pick an enabler (VGS / Basis Theory / Turnkey).
3. Pre-fills the sandbox test card `4111 1111 1111 1111`.
4. Walks the full flow with a step tracker:
   - **Create card-step session** → `POST /card-step/sessions`
   - **Enter card → verify** → `PUT /card-step/sessions/:id`
   - **TRID registered** → `POST /trids`
   - **Agent enrolled** → `POST /enrollments`
5. Shows every response as formatted JSON with HTTP status codes.
6. Has a **"▶ Run full flow automatically"** button and quick buttons for `/enablers`, `/sandbox`, `/trids`, `/enrollments`.

![Demo UI](demo/screenshot.png)

The demo is plain HTML/CSS/JS in `demo/index.html` — no framework or build step. It is served by the same Hono process via `serveStatic`, so there is no CORS config and no second server to run.

---

## Architecture

```
┌────────────────────┐        fetch() JSON         ┌──────────────────────────────┐
│  Browser (demo UI) │ ───────────────────────────► │  Hono app (src/server.ts)    │
│  demo/index.html   │ ◄─────────────────────────── │  REST routes + serveStatic   │
└────────────────────┘        JSON responses        └──────────────┬───────────────┘
                                                                   │ imports
                                                                   ▼
                                                    ┌──────────────────────────────┐
                                                    │ Service layer                │
                                                    │ src/services/enabler.ts      │
                                                    │ in-memory Maps, business      │
                                                    │ logic, sandbox constants      │
                                                    └──────────────────────────────┘
                                                                   │
                                                                   ▼
                                                    ┌──────────────────────────────┐
                                                    │ Types (src/types.ts)         │
                                                    │ EnablerType, CardStepSession, │
                                                    │ TridRegistration, Enrollment  │
                                                    └──────────────────────────────┘
```

Request flow for the full demo flow:

```
Browser                Hono routes                   Service layer (Maps)
   │                        │                              │
   │── POST /card-step/sessions ─►                         │
   │                        │── createCardStepSession() ───►│  sessions.set(id, …)
   │◄── { session } ────────│◄─────────────────────────────│
   │── PUT /card-step/sessions/:id ─►                      │
   │                        │── updateCardStepSession() ───►│  cardLast4, status
   │── POST /trids ────────►│── registerTrid() ────────────►│  trids.set(id, …)
   │── POST /enrollments ──►│── enrollAgent() ─────────────►│  enrollments.set(id, …)
```

Design notes:

- **Routes are thin.** `src/server.ts` parses the request and delegates to functions in `src/services/enabler.ts`.
- **Services are pure-ish TypeScript** over three `Map`s — easy to unit test and easy to swap for a database later.
- **Types are shared** between routes and services via `src/types.ts`.
- **`src/db.ts` is unused scaffolding** for a future Postgres/Drizzle persistence layer. Delete it or wire it in — see [Roadmap](#roadmap--ideas-for-contributors).
- **The demo is static** and served from the same origin, so `fetch` needs no proxy.

---

## Project structure

```
enabler-in-a-box/
├── .env.example          # PORT / NODE_ENV template
├── .gitignore            # ignores node_modules, dist, .env, logs, OS junk
├── Dockerfile            # multi-stage Node 22 build → slim runtime
├── README.md             # this file
├── BLOG.md               # developer write-up
├── LINKEDIN_POST.md      # <300-char LinkedIn copy
├── X_THREAD.md           # 2-tweet X thread
├── PLAN.md               # original build plan
├── package.json          # scripts + dependencies
├── tsconfig.json         # strict TS, NodeNext, ESM
├── demo/
│   ├── index.html        # interactive Apple-style showcase UI
│   └── screenshot.png    # ready-to-use showcase screenshot
├── dist/                 # generated by npm run build (git-ignored)
└── src/
    ├── index.ts          # entry: serve() app on PORT
    ├── server.ts         # Hono routes + static demo serving
    ├── db.ts             # unused Postgres/Drizzle scaffold
    ├── types.ts          # shared TypeScript interfaces
    └── services/
        └── enabler.ts    # business logic, in-memory Maps, sandbox config
```

---

## Technologies

| Layer | Choice | Why |
|-------|--------|-----|
| Runtime | **Node.js 22** | Latest LTS at build time; native `crypto.randomUUID` |
| Language | **TypeScript 5.5** (strict, NodeNext, ESM) | Type-safe service layer, compiled to `dist/` |
| HTTP framework | **Hono 4** | Small, fast, typed; runs on Node via adapter |
| Node adapter | **@hono/node-server** | `serve()` + `serveStatic()` for the demo |
| Validation | **Zod 3** | Available for request-body validation (future use) |
| Logging | **pino + pino-pretty** | Structured logging (available, not yet wired in) |
| Persistence scaffold | **Drizzle ORM + postgres.js** | Present in `src/db.ts`, intentionally unused in MVP |
| Dev tooling | **tsx** (watch), **Vitest**, **ESLint**, **drizzle-kit** | Hot reload, tests, lint, migrations |
| Demo UI | **Vanilla HTML/CSS/JS** | Zero build step; Apple-style solid surfaces, `backdrop-filter`, press feedback, reduced-motion support |
| Packaging | **Docker (multi-stage)** | `node:22-alpine` build → slim runtime |

---

## API reference

All responses are JSON. Base URL defaults to `http://localhost:3000`.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check — `{ status, timestamp, version }` |
| `GET` | `/enablers` | List supported enabler keys |
| `GET` | `/enablers/:type` | Enabler metadata (docs URL, card model, PCI scope) |
| `GET` | `/sandbox` | Sandbox config (test card, test code, test TRID) |
| `POST` | `/card-step/sessions` | Create a card-step session (body: `{ enablerType }`) |
| `GET` | `/card-step/sessions/:id` | Get a session |
| `PUT` | `/card-step/sessions/:id` | Update a session (simulate card entry) |
| `POST` | `/trids` | Register a TRID (body: `{ enablerType, companyName }`) |
| `GET` | `/trids` | List TRIDs |
| `GET` | `/trids/:id` | Get a TRID |
| `POST` | `/enrollments` | Enroll an agent (body: `{ trid, agentName }`) |
| `GET` | `/enrollments` | List enrollments |
| `GET` | `/enrollments/:id` | Get an enrollment |
| `GET` | `/demo` | Interactive demo UI (static HTML) |

### Example requests

```bash
# Create a session
curl -X POST http://localhost:3000/card-step/sessions \
  -H 'Content-Type: application/json' \
  -d '{"enablerType":"vgs"}'

# Simulate card entry (use the id from the previous response)
curl -X PUT http://localhost:3000/card-step/sessions/<id> \
  -H 'Content-Type: application/json' \
  -d '{"status":"card_entered","cardLast4":"1111"}'

# Register a TRID and enroll an agent
curl -X POST http://localhost:3000/trids \
  -H 'Content-Type: application/json' \
  -d '{"enablerType":"vgs","companyName":"Demo Marketplace Inc."}'

curl -X POST http://localhost:3000/enrollments \
  -H 'Content-Type: application/json' \
  -d '{"trid":"40010092347","agentName":"Demo Shopping Agent"}'
```

Example response from `POST /enrollments`:

```json
{
  "enrollment": {
    "id": "d5dd8e7e-...",
    "trid": "40010092347",
    "agentName": "Demo Shopping Agent",
    "keyid": "5e0972df-...",
    "status": "enrolled",
    "createdAt": "2026-12-02T17:23:06.102Z"
  }
}
```

---

## Code walkthrough

### Entry point — `src/index.ts`

```ts
import { serve } from '@hono/node-server'
import app from './server.js'

const PORT = Number(process.env.PORT) || 3000

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`Enabler-in-a-Box listening on :${info.port}`)
})
```

### Serving the demo + a route — `src/server.ts`

```ts
import { Hono } from 'hono'
import { serveStatic } from '@hono/node-server/serve-static'
import type { Context } from 'hono'
import { createCardStepSession, /* … */ } from './services/enabler.js'

const app = new Hono()

// Static demo UI (showcase page) — served from ./demo
app.use('/demo/*', serveStatic({ root: './' }))
app.get('/demo', serveStatic({ path: './demo/index.html' }))

app.get('/health', (c: Context) =>
  c.json({ status: 'ok', timestamp: new Date().toISOString(), version: '0.1.0' })
)

app.post('/card-step/sessions', async (c: Context) => {
  const body = await c.req.json()
  const enablerType = body.enablerType || 'vgs'
  const session = createCardStepSession(enablerType)
  return c.json({ session }, 201)
})

export default app
```

### Service layer — `src/services/enabler.ts`

```ts
const sessions = new Map<string, CardStepSession>()
const trids = new Map<string, TridRegistration>()
const enrollments = new Map<string, AgentEnrollment>()

export function createCardStepSession(enablerType: string): CardStepSession {
  const session: CardStepSession = {
    id: crypto.randomUUID(),
    enablerType: enablerType as any,
    status: 'created',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  sessions.set(session.id, session)
  return session
}

export function updateCardStepSession(
  id: string,
  updates: Partial<CardStepSession>
): CardStepSession | null {
  const session = sessions.get(id)
  if (!session) return null
  Object.assign(session, updates, { updatedAt: new Date().toISOString() })
  sessions.set(id, session)
  return session
}
```

### Shared types — `src/types.ts`

```ts
export type EnablerType = 'vgs' | 'basis-theory' | 'turnkey'

export interface CardStepSession {
  id: string
  enablerType: EnablerType
  status: 'created' | 'card_entered' | 'verified' | 'failed'
  cardLast4?: string
  trid?: string
  agentId?: string
  createdAt: string
  updatedAt: string
}
```

### Demo UI — `demo/index.html`

The demo uses `fetch` against the API base URL shown on the page. A representative call:

```js
async function call(method, path, body) {
  const res = await fetch(base() + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  setResp(method + ' ' + path, res.status, data, !res.ok)
  return { ok: res.ok, data }
}
```

Styling highlights: solid layered surfaces (no gradients), a translucent sticky header via `backdrop-filter`, iOS system colors, size-specific type tracking, instant `:active` press feedback, and `@media (prefers-reduced-motion|prefers-reduced-transparency|prefers-contrast)` support.

---

## Supported enablers

| Enabler | Card model | PCI scope | Docs |
|---------|-----------|-----------|------|
| VGS | Hosted fields (VGS Collect) | SAQ A | https://www.verygoodsecurity.com/docs |
| Basis Theory | Elements (React components) | SAQ A | https://developers.basistheory.com |
| Turnkey | Embedded wallet | SAQ A-EP | https://docs.turnkey.com |

`getEnablerInfo(type)` returns docs URL, card model, PCI scope, supported cards, and the sandbox test card for each.

---

## Sandbox

```
Test card:    4111 1111 1111 1111
Test code:    123456
Sandbox TRID: 40010092347
```

These constants live in `SANDBOX` in `src/services/enabler.ts` and are exposed by `GET /sandbox`. No real card data is ever stored — the service only keeps a `cardLast4` on a session.

---

## Docker

```bash
docker build -t enabler-in-a-box .
docker run -p 3000:3000 enabler-in-a-box
# demo → http://localhost:3000/demo
```

The Dockerfile is multi-stage: `node:22-alpine` builds with `npm ci && npm run build`, then a slim runtime stage copies `dist/` and installs production dependencies only.

---

## Testing & quality checks

```bash
npm run build   # tsc — passes
npm run lint    # eslint src --ext .ts
npm test        # vitest run — currently exits 1: no test files yet
```

`npm test` failing with "No test files found" is expected in the MVP — see [Roadmap](#roadmap--ideas-for-contributors) for the first tests worth adding.

---

## Forking & contributing

1. **Fork** the repository on GitHub, then clone your fork:
   ```bash
   git clone https://github.com/<your-user>/enabler-in-a-box.git
   cd enabler-in-a-box
   ```
2. **Install & run:**
   ```bash
   npm install
   PORT=3100 npm run dev
   ```
3. **Create a branch:** `git checkout -b feature/my-change`.
4. **Make a change.** Good starting points:
   - Add a Vitest test file under `src/` or `tests/` (e.g. `enabler.test.ts`) so `npm test` passes.
   - Wire Zod validation into a route body.
   - Add a new endpoint or improve the demo UI.
5. **Verify:** `npm run build && npm run lint && npm test`.
6. **Commit & push:** `git commit -am "Add …" && git push origin feature/my-change`.
7. **Open a pull request** describing what changed and how you tested it.

Conventions: keep `src/server.ts` routes thin, put logic in `src/services/`, extend `src/types.ts` for new shapes, and update the README/API table when adding endpoints. The demo is plain HTML/CSS/JS — keep it dependency-free.

---

## Roadmap & ideas for contributors

- [ ] **Vitest coverage** for the service layer (sessions, TRIDs, enrollments) so `npm test` passes.
- [ ] **Request validation** with the already-installed Zod — reject bad `enablerType`, missing fields.
- [ ] **Persistence**: actually import `src/db.ts` and replace `Map`s with Drizzle tables; add `drizzle-kit` migrations.
- [ ] **Real enabler adapters**: implement actual VGS Collect / Basis Theory Elements / Turnkey SDK calls behind the current simulated session flow.
- [ ] **Webhook / callback flow** for card verification results.
- [ ] **Auth** on the API (API keys or OAuth) before any real deployment.
- [ ] **Structured logging** — wire up the already-installed pino.
- [ ] **Rate limiting & idempotency keys** for session creation.
- [ ] **Full flow state machine**: move sessions from `card_entered` → `verified` → link `trid` and `agentId`.
- [ ] **Demo UI polish**: dark/light toggle, copy-as-cURL buttons, keyboard navigation, viewport metadata.
- [ ] **CI**: GitHub Actions running build, lint, and tests on PRs.

---

## Links

- [Visa CLI Docs](https://app.visacli.sh/docs)
- [Build with an enabler](https://app.visacli.sh/docs/build-with-an-enabler.md)
- [Your Visa card](https://app.visacli.sh/docs/your-visa-card.md)
- [Keys and directories](https://app.visacli.sh/docs/keys-and-directories.md)

---

Built by [Harish Kotra](https://harishkotra.me) · [Checkout my other builds](https://dailybuild.xyz)

## License

MITNC-1.1: MIT-style terms plus a No Capture clause.

Use, copy, modify, merge, publish, distribute and sell this freely, commercial use included.

It is not OSI open source. A lab that trains on public knowledge and then restricts public
research, or VIP-gates frontier models to a hand-picked few, is excluded from the license
until that conduct has been cured publicly for 30 consecutive days.

See [LICENSE](LICENSE) for the full text.
