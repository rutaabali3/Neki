# Engineering plan and delivery roadmap

This roadmap turns the current demonstration into a maintainable team handoff. It is a proposal, not a claim that these capabilities are already implemented.

## Current baseline

- Next.js App Router dashboard with six client-side module panels.
- Route handlers under `src/app/api` and deterministic domain modules under `src/lib`.
- Process-local store seeded with demonstration records.
- Optional Gemini REST calls and offline fallback paths.
- Vitest files cover several deterministic modules; this documentation change does not run the suite.
- No authentication, persistence adapter, monitoring, deployment automation, or public operational health endpoint is present.

## Delivery phases

### Phase 0 — Stabilize the demo

- Fix the F3 prompt so Gemini receives the submitted donor text.
- Replace static “Live” and “6/6 ON” claims with accurate configured/offline status or a real health state.
- Add body schemas, request-size limits, and consistent route error handling.
- Review env model defaults and document known provider/model requirements.
- Add a visible demo-data label and prohibit accidental personal-data entry.

### Phase 1 — Product and safety validation

- Review intake categories, urgency definitions, duplicate signals, fairness interpretation and food-safety assumptions with partner coordinators.
- Define pilot roles, approval boundaries, human review queue and escalation paths.
- Establish baseline measures and acceptance targets with users.
- Conduct accessibility, Urdu/Roman Urdu content, privacy and threat-model reviews.

### Phase 2 — Durable, controlled pilot

- Choose the database/auth provider and implement migrations plus a server-only persistence adapter.
- Add organization/branch access control, audit events, retention/deletion, secure media handling, and backups.
- Add operational health/readiness checks, logs that exclude sensitive content, error monitoring and recovery runbooks.
- Deploy to a restricted environment; use synthetic data first, then an approved limited pilot.

### Phase 3 — Operational quality

- Add real inventory transfer lifecycle, assignment tracking and reconciliation.
- Add reviewer feedback capture and measured thresholds for duplicate and evidence workflows.
- Add model evaluation datasets, prompt/version tracking, drift monitoring and fallback UX.
- Implement embeddings only after data, access, quality and evaluation requirements are defined.

## Team workstreams

| Workstream | Owner role | Deliverables |
| --- | --- | --- |
| Product and operations | Product lead + partner coordinator | Requirements, operating procedures, pilot success measures |
| Frontend | UI engineer | Responsive/accessibility fixes, explicit source/status, resilient forms |
| Backend | API engineer | Schemas, persistence, auth, rate limits, versioned API behavior |
| Data and AI | Data/ML engineer | Evaluation, prompt/version controls, embeddings only when justified |
| Security and privacy | Security/privacy reviewer | Threat model, retention, data flow approval, incident plan |
| Quality | QA engineer + domain reviewers | Unit/integration/accessibility tests and scenario validation |

## Definition of done for production-facing work

- Behavior and failure modes are documented and tested.
- Authorization is enforced server-side for each protected operation.
- Inputs and media have size, type and content constraints.
- Sensitive data is minimized, protected, excluded from routine logs and governed by retention/deletion rules.
- Important automated outputs show source, reasons, and a human review route.
- Monitoring and rollback/recovery instructions exist.
- UI copy matches actual system health and model availability.

## Risks and open questions

- Which organization owns and controls the data, and which branches may see which requests?
- What urgency rubric and duplicate-review process are operationally acceptable?
- Which safe-window rules and local food safety authorities should define dispatch handling?
- What population denominators and allocation units make fairness comparisons meaningful?
- What evidence is sufficient for delivery review, and who can override a result?
- What model, media retention and cross-border data policies are acceptable?
- Which deployment target, database and identity provider should the team support?

Resolve these with stakeholders before handling live beneficiary or donor information.
