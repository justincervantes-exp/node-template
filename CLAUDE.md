# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

TypeScript/Node.js backend for eXp Realty's **AGX** platform — currently a **runnable skeleton only**. No product or business logic exists yet. Every place real logic plugs in is marked `// TODO(seam):`. It will grow to use the Vercel AI SDK (`ai`) and LangGraph (`@langchain/langgraph`), which are wired as inert seams today.

## Commands

```bash
npm run dev          # tsx watch (hot reload); Ctrl-C shuts down gracefully
npm run build        # tsc → dist/
npm start            # run compiled dist/server.js
npm run typecheck    # tsc --noEmit
npm test             # Vitest (single pass) — this is the gate that passes today
npm run test:watch   # Vitest watch mode
npm run test:coverage # Vitest + 90% threshold (currently below it; see below)
npm run lint         # ESLint (flat config, eslint.config.js)
npm run format       # Prettier write
```

Run a single test file: `npx vitest run tests/example.test.ts`. Filter by name: `npx vitest run -t "rejects invalid input"`.

Node 22+ is required (`nvm use` reads `.nvmrc`).

This project is native **ESM** (`"type": "module"`, NodeNext). All relative imports must include explicit `.js` extensions (e.g. `import { x } from "./foo.js"`) even though the source is `.ts` — TypeScript resolves them to the sibling `.ts`/compiled `.js`.

## Architecture

The app is wired **by hand in an explicit composition root — there is no DI library**. The boot chain:

```
server.ts     bootstrap: build container, listen, graceful shutdown (SIGTERM/SIGINT, 10s drain)
  └─ container.ts  composition root: config → shared clients → services → app
       └─ app.ts     buildApp(deps): base middleware → module routers → 404 → error middleware
```

`buildContainer(config?)` and `buildApp(deps)` both accept their inputs explicitly so tests inject without globals. `app.ts` never calls `listen()` — `server.ts` owns the lifecycle.

Three top-level source areas:
- **`common/`** — cross-cutting infra: `config`, `logger`, `errors`, `response`, `asyncHandler`, `errorMiddleware`, `authMiddleware`.
- **`lib/`** — shared clients and the AI seams: `db/postgres` (lazy pg pool), `ai/provider` (Vercel AI SDK), `graph/exampleGraph` (LangGraph `StateGraph`).
- **`modules/`** — feature modules; the only product structure.

### Module pattern

Each feature is a self-contained folder exporting a factory that returns an Express `Router`, one concern per file:

```
modules/<feature>/
  <feature>Route.ts        # factory create<Feature>Module(deps) → Router
  <feature>Controller.ts   # HTTP boundary: validates input, throws CustomError
  <feature>Service.ts      # business logic; deps injected via constructor
  interfaces/I<Feature>Service.ts
```

Copy `example/` (full vertical slice: auth-protected, zod-validated) when adding a feature. `health/` is the minimal unauthenticated case; `chat/` shows the SSE streaming shape.

## Conventions that span files (get these right)

- **Errors are thrown, never formatted inline.** Controllers/services `throw new CustomError(message, statusCode, ErrorCode, details?)`. The terminal `errorMiddleware` (registered **last** in `app.ts`) is the only place that turns errors into responses. Wrap every async handler in `asyncHandler` so rejections reach `next`.
- **Every response uses the envelope** `{ message, statusCode, success, data? }` built via `generateSuccessResponse` / `generateErrorResponse` — never hand-roll response JSON.
- **All `process.env` access lives in `src/common/config.ts`.** It is zod-validated **once at boot**; missing/invalid required vars throw immediately with aggregated issues (no empty-string fallbacks). Add new config by extending `configSchema` there and `.env.example` — do not read `process.env` elsewhere.
- **Naming:** `camelCase.ts` filenames, `PascalCase` classes, interfaces prefixed `I`.

### Dual auth contract

`authMiddleware` is applied per-route (health is exempt) and accepts **either**:
1. The `orchestrator_security_token` header compared to config → `req.auth = { provider: "internal" }` (service-to-service).
2. A Bearer JWT verified against a cached JWKS (`jwks-rsa`, RS256) → `req.auth = { provider: "okta", subject, claims }`.

## Testing

Vitest (`vitest.config.ts`, `globals: true`) + supertest, driving the real `buildApp` graph. `tests/setup.ts` sets every required config var to safe values so `buildContainer()` boots with no DB/network (the pg pool is lazy). Vitest runs ESM natively, so `jose` (ESM-only, via `jwks-rsa`) needs no stub — the old Jest workaround is gone. Coverage (v8 provider) excludes `server.ts` and `lib/**` (boot/seam files). The 90% threshold is mandated but only enforced under `test:coverage`; as a skeleton it does not yet pass, so `npm test` is the working gate.

## Org standards (compliance)

`@exprealtytech/claude-standards` is an **optional** dependency (install failures are non-fatal by design) installed under `node_modules/@exprealtytech/claude-standards/`. Its `CLAUDE.md` carries org-wide mandates that apply here:
- **TDD is mandatory** for any code with logic/behavior — invoke the `/tdd` skill (red→green→refactor) before writing implementation.
- Honor `@PII` / `@SENSITIVE` / `@SOX` / `@READONLY` annotations: never log PII, never modify SOX fields without an audit log entry, always parameterize queries, never skip auth.
- Load topic files from that package (`standards/api-standards.md`, `compliance/pii-handling.md`, etc.) when a task warrants it.
