# AGX Backend (TypeScript)

TypeScript/Node.js backend API for eXp Realty's **AGX** platform. This service
will eventually replace a Python service and grow to use the
[Vercel AI SDK](https://sdk.vercel.ai) and
[LangGraph](https://langchain-ai.github.io/langgraphjs/).

> **Status: skeleton.** This repository is a runnable scaffold only. No product
> or business logic is implemented yet — every place real logic will plug in is
> marked with a `// TODO(seam):` comment (see [Where the seams are](#where-the-seams-are)).

## Stack

- **TypeScript** (strict), native **ESM** (`"type": "module"`, NodeNext), target `es2022`
- **Express 4** HTTP framework
- **zod** for runtime validation (config + request bodies)
- **winston** + **datadog-winston** logging
- **pg** for Postgres, **jsonwebtoken** + **jwks-rsa** for auth
- **ai** (Vercel AI SDK) and **@langchain/langgraph** — wired as seams only
- **Vitest** for tests; build with `tsc` → `dist/`; dev runs via `tsx watch`

## Getting started

```bash
nvm use                 # Node 22 (see .nvmrc)
npm install
cp .env.example .env     # then fill in the required values
npm run dev              # boots with tsx watch; Ctrl-C shuts down gracefully
```

`GET /health` returns `200` with no auth required.

## Scripts

| Script                  | Description                                |
| ----------------------- | ------------------------------------------ |
| `npm run dev`           | Run with `tsx watch` (hot reload)          |
| `npm run build`         | Compile to `dist/`                         |
| `npm start`             | Run the compiled server (`dist/server.js`) |
| `npm run typecheck`     | `tsc --noEmit`                             |
| `npm test`              | Run Vitest (single pass)                   |
| `npm run test:watch`    | Run Vitest in watch mode                   |
| `npm run test:coverage` | Run Vitest with coverage (90% threshold)   |
| `npm run lint`          | ESLint (flat config)                       |
| `npm run format`        | Prettier write                             |

## Configuration

All environment access is centralized in `src/common/config.ts` and validated
with zod **once at boot**. Missing or invalid variables throw immediately with
the aggregated issues — there are no empty-string fallbacks. See `.env.example`
for the full list. No other file reads `process.env`.

## Architecture

The app is wired by hand in an explicit composition root — **no DI library**.

```
server.ts        bootstrap: build container, listen, graceful shutdown (SIGTERM/SIGINT)
  └─ container.ts  composition root: config → clients → services → controllers → routers
       └─ app.ts     buildApp(deps): base middleware → module routers → 404 → error middleware
```

- **`common/`** — cross-cutting infrastructure: `config`, `logger`, `errors`,
  `response` (the uniform envelope), `asyncHandler`, `errorMiddleware`, and the
  dual-auth `authMiddleware`.
- **`lib/`** — shared clients/seams: `db/postgres` (lazy pg pool), `ai/provider`
  (Vercel AI SDK), `graph/exampleGraph` (LangGraph `StateGraph`).
- **`modules/`** — feature modules; the only structure. Each is a self-contained
  folder exporting a factory that returns an Express `Router`.

### The module pattern

Every feature is a folder under `src/modules/` with one concern per file:

```
modules/<feature>/
  <feature>Route.ts        # factory: create<Feature>Module(deps) → Router
  <feature>Controller.ts   # HTTP boundary; validates input, throws CustomError
  <feature>Service.ts      # business logic; deps injected via constructor
  interfaces/I<Feature>Service.ts
```

`example/` is a full vertical slice demonstrating the pattern (auth-protected,
zod-validated, canned data). `health/` is the minimal unauthenticated case.
`chat/` shows the SSE streaming shape.

### Conventions

- `camelCase.ts` filenames, `PascalCase` classes, interfaces prefixed `I`.
- Controllers **throw** `CustomError`; only the terminal error middleware formats
  responses. Wrap async handlers in `asyncHandler` so rejections reach `next`.
- Every response uses the envelope `{ message, statusCode, success, data? }` via
  `generateSuccessResponse` / `generateErrorResponse`.

### Auth (dual contract)

`authMiddleware` (applied per-route; health is exempt) accepts **either**:

1. A service-to-service shared secret in the `orchestrator_security_token`
   header (compared to config) → `req.auth = { provider: "internal" }`.
2. A Bearer JWT in `Authorization`, whose signature is verified against a cached
   JWKS (`jwks-rsa`) and whose expiry is validated → `req.auth` carries the
   verified claims (`provider: "okta"`).

## Endpoints

| Method | Path               | Auth | Notes                                |
| ------ | ------------------ | ---- | ------------------------------------ |
| GET    | `/health`          | none | Liveness probe → `{ status: "ok" }`  |
| GET    | `/v1/examples`     | yes  | List canned examples                 |
| GET    | `/v1/examples/:id` | yes  | Fetch one (404 demo)                 |
| POST   | `/v1/examples`     | yes  | Create (zod-validated, echoes input) |
| POST   | `/v1/chat/stream`  | yes  | SSE stream of placeholder tokens     |

## Where the seams are

Each marks where real functionality plugs in next. **Do not** expect these to do
anything yet.

| Seam                       | File                                                               | What goes here                                                             |
| -------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| AI provider / model wiring | `src/lib/ai/provider.ts`                                           | Construct a real Vercel AI SDK `LanguageModel` from `AI_PROVIDER_API_KEY`. |
| LangGraph node logic       | `src/lib/graph/exampleGraph.ts`                                    | Replace `todoNode` pass-through with real graph logic.                     |
| Postgres queries           | `src/lib/db/postgres.ts` + `src/modules/example/exampleService.ts` | Swap canned data for real SQL via `db.query`.                              |
| Okta issuer/audience       | `src/common/authMiddleware.ts`                                     | Set Okta-specific `audience`/issuer in `jwt.verify`.                       |
| Chat streaming backend     | `src/modules/chat/chatController.ts`                               | Replace the stub generator with `streamText` and/or the LangGraph graph.   |

## Notes

- `@exprealtytech/claude-standards` is declared as an **optional** dependency
  (org-wide compliance/coding standards). Install failures (e.g. no SSH access)
  are non-fatal by design.
- The project is native **ESM** (`"type": "module"`). All relative imports use
  explicit `.js` extensions (NodeNext resolution), and `vitest.config.ts` /
  `eslint.config.js` are loaded as ES modules.
- Vitest runs ESM natively, so `jose` (the ESM-only package pulled in
  transitively by `jwks-rsa`) needs no stub — the old Jest workaround and
  `ts-node` dev dependency are gone.
- `test:coverage` enforces a 90% threshold (CLAUDE.md mandate). As a skeleton,
  current coverage is below that — `npm test` (no coverage) is the gate that
  passes today.
