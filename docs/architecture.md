# Architecture and operations

## System overview

Neki is a single Next.js App Router application. The browser dashboard calls route handlers under `/api`; those handlers use shared domain modules, validate model outputs at the boundary, and read or write the in-memory store.

```text
Browser dashboard (src/components, src/app/page.tsx)
                │ HTTP / JSON
                ▼
Route handlers (src/app/api/*)
        ├── Zod input/output checks (src/lib/schemas.ts)
        ├── Deterministic domain logic (src/lib/*)
        ├── Optional Gemini REST client (src/lib/gemini.ts)
        └── Process-local demo store (src/lib/store.ts)
```

The domain algorithms are designed to remain usable without a model. Gemini can extract structured intake and donor data, interpret verification images, and narrate rebalancing or fairness results. Zod checks structured extraction/evidence before it reaches the domain logic. Rebalancing, fairness metrics, dispatch assessment, duplicate scoring, and verification decisions are computed in application code.

## Source map

| Path | Responsibility |
| --- | --- |
| `src/app/page.tsx` | Dashboard module navigation and layout composition |
| `src/components/` | Intake, duplicate, dispatch, rebalancing, fairness, verification, and shared UI panels |
| `src/app/api/` | JSON route handlers for the six modules |
| `src/lib/types.ts` | Shared domain records and enums |
| `src/lib/schemas.ts` | Zod boundary schemas and Gemini response schemas |
| `src/lib/store.ts` | Seed data and process-local CRUD helpers |
| `src/lib/offline.ts` | Lightweight no-key extraction fallbacks |
| `src/lib/gemini.ts` | Gemini REST integration |
| `src/lib/dedupe.ts`, `dispatch.ts`, `optimizer.ts`, `fairness.ts`, `verify.ts` | Deterministic domain calculations |
| `db/schema.sql` | Optional Postgres/Supabase schema reference; not wired into runtime |
| `tests/` | Unit tests for domain behavior and route-related logic |

## Request lifecycle

1. A dashboard panel sends JSON to its route handler.
2. The handler selects supplied data or demo store data.
3. Where model assistance is enabled, a server-side Gemini request may extract or describe information. A missing key or offline flag activates supported fallback behavior.
4. Structured model output is validated with Zod before use.
5. Deterministic domain code calculates the result and the route returns JSON.

Model failure behavior is route-specific. Intake and donor extraction fall back when Gemini is unavailable. Verification returns conservative offline evidence when no model is available. Fairness and rebalancing return deterministic calculations and can add model narration. Other unexpected Gemini errors may surface as server errors; they are not universally converted to offline results.

## Configuration

Copy `.env.example` to `.env.local`. These variables are read by the server:

| Variable | Description |
| --- | --- |
| `GEMINI_API_KEY` | Enables calls to Google's Gemini API |
| `GEMINI_MODEL` | Default generation model ID |
| `GEMINI_MODEL_PRO` | Reserved/configurable heavier model setting; current routes do not select it explicitly |
| `GEMINI_EMBEDDING_MODEL` | Reserved for a future embedding-backed duplicate recall stage |
| `GEMINI_OFFLINE` | Set to `1` to force offline behavior |
| `NEXT_PUBLIC_SUPABASE_URL` | Placeholder for a future persistence integration |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Placeholder for a future persistence integration |

Do not expose API keys in client-side code or commit `.env.local`.

## Data and deployment limits

`src/lib/store.ts` uses module-level arrays. This is suitable for local demonstrations only: records are lost on restart, concurrent instances have separate data, and mutations are not durable. `db/schema.sql` sketches tables and a pgvector index, but no database client, migrations, embedding generation, or persistence adapter is present.

Before operational use, add durable storage, authentication and role-based access, input and upload size limits, rate limiting, retention and deletion workflows, secure media handling, and auditable human review. Treat AI extraction and image interpretation as uncertain inputs. Verify consequential decisions with people and domain-specific safeguards.

## Development

Use `npm ci` for a clean dependency install. Run `npm run dev` for local development, `npm run lint` for static checks, `npm test` for the Vitest suite, and `npm run build` for a production build. Set `GEMINI_OFFLINE=1` when you need predictable offline behavior.
