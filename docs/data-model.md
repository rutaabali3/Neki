# Data model and persistence

## Runtime records

TypeScript interfaces in `src/lib/types.ts` define the current application shapes.

| Entity | Key fields | Relationships/use |
| --- | --- | --- |
| `NeedRequest` | `id`, `rawText`, `needType`, `locality`, `urgency`, `household`, `lang`, optional `contact`, `branch`, `createdAt` | Intake output, duplicate review and dashboard request counts |
| `DonorOffer` | `id`, `item`, `servings`, `locality`, `readyAt`, `donor` | Donor dispatch assessment |
| `StockRow` | `branch`, `item`, `qty` | Rebalance supply input |
| `DemandRow` | `branch`, `item`, `need` | Rebalance demand input |
| `Allocation` | `locality`, `population`, `allocated` | Fairness report input |
| Verification claim/evidence | `item`, `quantity`, `locality`; evidence match flags, ratio and notes | Verification request/decision; not currently persisted |

All records are held in module-level arrays in `src/lib/store.ts`, initialized with sample Karachi data. The functions return shallow copies of arrays and append requests/offers. There is no update/delete workflow, durable storage, database connection, or cross-process synchronization.

## Proposed SQL model

`db/schema.sql` is a design artifact for Postgres/Supabase. It defines `need_requests`, `request_embeddings`, `donor_offers`, `branch_stock`, `branch_demand`, `allocations`, and `deliveries`, plus a pgvector extension/index. These tables are not migrations and are not used by runtime code.

Notable differences from runtime types:

- SQL stores `contact_hash`; the runtime demo shape has an optional raw `contact` string.
- SQL `donor_offers` includes `safe_until` and `status`; runtime offer rows contain `readyAt` and calculate assessments on request.
- SQL has `deliveries`; runtime verification returns a result but does not persist it.
- The embedding table uses vector(768), but no current code produces or queries embeddings.

## Data lifecycle (current)

1. Module initialization creates seed rows in memory.
2. GET handlers return current rows and derived results.
3. POST intake and dispatch append records to arrays.
4. Rebalance, fairness and verification calculate responses; their submitted data/results are not persisted.
5. Process restart clears mutations and restores seed data.

## Production design questions

Before connecting a database, define stable IDs, branch and locality reference data, ownership and access scope, contact hashing/key management, consent and lawful purpose, data retention/deletion, media storage and expiry, audit events, concurrency/transaction rules, and migration strategy. Add constraints for units and ranges, indexes for real query patterns, and a tenant/organization boundary if multiple groups share a deployment. Never expose a database service-role credential in `NEXT_PUBLIC_*` variables.

## Suggested migration sequence

1. Specify domain invariants and versioned schema migrations.
2. Build a server-only persistence adapter with the same domain-facing functions as the in-memory store.
3. Add authorization checks before reads and writes.
4. Store minimal contact identifiers as keyed hashes; keep raw contact out of logs and analytics.
5. Add deletion/retention jobs and auditable record changes.
6. Add media storage with access controls and expiry; avoid placing raw image bytes in application logs.
7. Only then implement embedding generation and pgvector recall, retaining deterministic duplicate signals and human review.
