# Product requirements

## Product summary

Neki is a relief coordination workspace prototype for a Karachi welfare network. It brings six operational tasks into one dashboard: intake, duplicate review, perishable donor dispatch, inventory transfer planning, allocation equity review, and delivery evidence review. It is built to demonstrate a coordinated workflow and transparent calculations, not to serve as a production case-management system yet.

## Problem

Relief teams can receive multilingual requests, donor offers, and branch inventory updates through disconnected channels. They need a shared way to structure incoming information, identify possible duplicate claims, time-sensitive food, stock imbalances, allocation gaps, and delivery evidence. Neki explores how structured AI assistance can help coordinators while leaving explicit calculations and consequential decisions reviewable.

## Users and jobs

| User | Primary job | Needs |
| --- | --- | --- |
| Intake coordinator | Record a beneficiary need from text or voice | Fast entry, understandable extracted fields, duplicate warning |
| Branch coordinator | Review local demand and available stock | Clear shortfall and proposed transfer quantities |
| Donor/dispatch coordinator | Assess a surplus offer | Pickup deadline, current readiness and temperature context |
| Program manager | Inspect whether allocations are balanced | Comparable per-capita metrics and underserved localities |
| Delivery reviewer | Check evidence against a delivery claim | Evidence checklist, reasons, confidence, human review path |

Roles are product concepts only. The current application has no accounts or role enforcement.

## Goals

1. Keep the six related relief tasks accessible from one responsive workspace.
2. Convert unstructured intake and donor text into typed records when possible.
3. Keep core scoring and decision rules deterministic and inspectable.
4. Show the data source and expose result JSON for demo/debugging.
5. Allow the prototype to run without external services using seeded data and offline fallbacks.

## Out of scope for this prototype

- Real beneficiary onboarding, identity proofing, or eligibility policy
- Durable multi-user case management or branch synchronization
- Payment, stock movement execution, donor messaging, or delivery tracking
- A production-grade multilingual speech-to-text pipeline
- Automated fraud findings or final delivery approval
- Production privacy, security, compliance, and operational readiness

## Functional requirements

### F1 — Voice-to-Need intake

- Accept typed text or base64 audio and an optional branch.
- Extract category, locality, urgency (1–5), household size, language and optional contact.
- Validate extracted fields before storing the request.
- Return the created request, extraction source, and duplicate candidates.
- Show a confirmation and warnings in the UI without automatically blocking a request.

### F2 — Duplicate and fraud sentinel

- Inspect existing requests and rank likely duplicates with a configurable threshold.
- Show match score and reasons to support human review.
- Preserve the distinction between a similarity signal and a fraud determination.

### F3 — Donor dispatch

- Accept a donor offer description and optional ambient temperature.
- Return normalized item, servings, locality, readiness, safe-window estimate, and assessment.
- Present expiration urgency clearly so coordinators can prioritize pickup.

### F4 — Inventory rebalance

- Accept branch/item stock and demand rows or use demo rows.
- Calculate proposed transfers, pre/post shortfall, and a no-action baseline.
- Optionally provide a short natural-language explanation of the computed moves.

### F5 — Fairness audit

- Accept locality population and allocations or use demo rows.
- Calculate fairness metrics and identify underserved localities using a tolerance.
- Explain the report in plain language without delegating the metric calculation to a model.

### F6 — Delivery verification

- Accept a delivery claim and either structured evidence, an image, or no evidence.
- Validate evidence shape and compute an explainable decision with reasons and confidence.
- Label model-derived evidence as assistive and communicate human oversight.

## Nonfunctional requirements and current status

| Area | Current behavior | Production requirement |
| --- | --- | --- |
| Availability | Single app process; external model optional | Durable storage, monitored service health, recovery plan |
| Privacy | Seed/demo data; request contact may be returned | Data minimization, access rules, encryption, retention/deletion |
| Security | No auth, rate limits, or upload limits | Identity, authorization, abuse controls, input/media validation |
| Explainability | Duplicate reasons, metric outputs, and verification reasons are returned | Versioned rules, audit events, reviewer attribution |
| Accessibility | Semantic sections, labels and focus styles are present; verify full flows | Keyboard and screen-reader audit, contrast and language review |
| Performance | Small in-memory demo data | Defined service targets and load tests against real workloads |

## Success measures for a future pilot

Measure intake completion time, correction rate for extracted fields, duplicate-warning precision from reviewer labels, time from donor offer to pickup assignment, reduction in unmet stock demand after accepted transfers, underserved population coverage, and rate of verification cases escalated to humans. Establish baselines with partner teams before setting targets. Do not use model confidence as a standalone success measure.

## Acceptance checklist

- A coordinator can navigate to each of the six modules on desktop and mobile.
- Every module describes what its output means and where it came from.
- Input validation and service errors are visible and recoverable.
- Duplicate warnings and verification outcomes do not silently take irreversible action.
- The project can run with `GEMINI_OFFLINE=1` and demo data.
- Real data is not used until production privacy and security controls are implemented.
