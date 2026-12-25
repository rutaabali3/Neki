# Neki

Neki is a Karachi relief coordination dashboard for organizing beneficiary requests, donor food offers, branch inventory, allocation equity, and delivery checks. Its six modules combine deterministic algorithms with optional Gemini extraction and narration. The application includes seeded demo data and can run without external services.

> **Demo status:** The current store is process-local memory. Data resets when the server restarts and is not shared across server instances. The SQL schema is a persistence design reference; the application does not yet connect to Supabase. Verification is assistive and must not be treated as proof on its own.

## What it does

- **Voice-to-Need Intake:** Accepts typed requests or base64 audio, extracts a structured need, and shows possible duplicates.
- **Duplicate & Fraud Sentinel:** Ranks similar requests and gives explainable match reasons. Candidates are warnings, not automatic rejections.
- **Expiry-Aware Donor Dispatch:** Parses surplus offers and calculates a temperature-adjusted safe pickup window.
- **Inventory Rebalancer:** Suggests transfers from surplus branches to branches with unmet demand and reports the baseline shortfall.
- **Equity & Fairness Audit:** Calculates allocation fairness metrics, including Gini concentration and per-capita gaps.
- **Delivery Verification:** Evaluates supplied evidence or a photo and returns a deterministic decision. Low-confidence cases should go to a person.

## Requirements

- Node.js 20 or newer and npm
- Optional: a Google Gemini API key for model-assisted extraction, image/audio interpretation, and narrative summaries

## Run locally

```bash
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You can use the dashboard in offline mode without configuring an API key. The offline intake and donor parsers are lightweight demo fallbacks, not production language understanding.

To use Gemini, set `GEMINI_API_KEY` in `.env.local`. Keep this file local and never commit it. `GEMINI_OFFLINE=1` forces offline behavior. Model IDs are configurable; confirm that the selected model supports the requested input and structured output before using it.

## Project commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |

## Documentation

- [Documentation index](docs/README.md)
- [Product requirements](docs/product-requirements.md)
- [UI, UX, and theme specification](docs/ui-ux-and-theme.md)
- [User workflows](docs/workflows.md)
- [Module specifications](docs/modules.md)
- [Architecture and operations](docs/architecture.md)
- [HTTP API reference](docs/api.md)
- [Domain rules](docs/domain-rules.md)
- [Data model](docs/data-model.md)
- [Engineering plan and roadmap](docs/engineering-plan.md)
- [Database schema](db/schema.sql)

## Technology

Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Zod validation, and Vitest. API route handlers live under `src/app/api`; domain logic is in `src/lib`; dashboard panels are in `src/components`.

## Security and privacy notes

The demo stores request details in process memory and includes seeded example data. Avoid entering real beneficiary personal information in an unreviewed deployment. Contact values are currently returned as part of request records; production persistence should hash contact identifiers as described in the SQL schema and apply access controls, retention rules, and consent practices. Gemini requests send supplied text or media to Google's API when enabled. Review that data flow and applicable policies before using real data.

The current API routes are a prototype and do not implement authentication, authorization, rate limiting, or durable audit logging. Add those controls before exposing the application to public or operational use.
