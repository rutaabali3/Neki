# Module specifications

This is a reverse-engineered module inventory. It summarizes visible UI, API boundaries, output and operational limits from the current source. Exact formulas remain in `src/lib` and tests.

## F1 — Voice-to-Need Intake

**User goal:** Capture a structured beneficiary request from a text transcript or voice note.

**UI:** Intake panel provides a text/transcript path and voice capture controls, shows urgency in the request result, and reports suspected duplicates after submission. Overview counts requests and high-urgency records.

**API:** `GET /api/intake` lists requests. `POST /api/intake` accepts `text` or `audioBase64`, optional `audioMimeType` and `branch`; returns source, request and duplicate candidates.

**Core output:** `NeedRequest` with category, locality, urgency, household, language, optional contact, branch and timestamp.

**Limits:** In-memory storage; offline parser is a demo stub; audio payloads have no route-level size cap in current code; audio-only records use a placeholder raw text.

## F2 — Fraud & Duplicate Sentinel

**User goal:** Give an intake coordinator explainable signals for similar requests.

**UI:** Select a stored request, run analysis, inspect candidate scores and reasons.

**API:** `GET /api/dedupe` lists requests. `POST /api/dedupe` accepts an ID or request object and optional threshold (default 0.62).

**Core output:** Ranked candidate records with similarity score and reason strings.

**Limits:** Heuristic review aid only; no automated rejection. Current route uses stored records and deterministic matching; no embedding integration is active.

## F3 — Expiry-Aware Donor Dispatch

**User goal:** Estimate whether an offer can be picked up within a safe window.

**UI:** Offer text form, ambient temperature parameter, offer list and assessment/status display.

**API:** `GET /api/dispatch` returns offers assessed at 32°C. `POST /api/dispatch` accepts `text` and optional `ambientTempC`.

**Core output:** Offer with ready timestamp, effective safe hours, and assessment from `src/lib/dispatch.ts`.

**Limits:** The POST Gemini call currently omits offer text from its prompt; offline parsing uses it. The estimate is a prototype and not food-safety certification.

## F4 — Inventory Rebalancer

**User goal:** See whether moving excess stock can reduce unmet demand.

**UI:** Displays stock/demand context, transfer plan and shortfall comparison, with optional explanatory narrative.

**API:** GET uses seed arrays. POST accepts optional stock, demand and unit cost (default 1).

**Core output:** Transfer moves, pre/post shortfall, baseline shortfall, narrative.

**Limits:** No reservation, inventory update, route/logistics constraints, or transfer execution is implemented.

## F5 — Equity & Fairness Audit

**User goal:** Identify allocation concentration and underserved localities.

**UI:** Displays fairness state, summary metrics and underserved results/narrative.

**API:** GET audits demo allocations. POST accepts optional allocations and tolerance ratio (default 0.25).

**Core output:** Fairness report from `src/lib/fairness.ts`, including Gini, per-capita gaps, underserved localities and a fair flag.

**Limits:** Metrics reflect provided input and rule choices, not every need or access dimension; narrative is supplemental.

## F6 — Delivery Verification

**User goal:** Review evidence against an item/quantity/locality claim.

**UI:** Claim fields; preset evidence or photo upload/preview; verdict, source, confidence ring, evidence checklist, reasons and raw JSON toggle.

**API:** POST `/api/verify` accepts a claim and optional evidence or base64 image plus MIME type.

**Core output:** Validated evidence and deterministic accept/review/reject decision from `src/lib/verify.ts`.

**Limits:** No persistence of claim or verification; visual evidence is uncertain; human review remains necessary.

## Shared UI behavior

The page defaults to “all” and composes overview plus all panels. Selecting a module renders only that panel, with an “All modules” button. `refreshKey` currently refreshes overview after intake submission. Module calls and loading state are owned by each panel; navigation selection is not reflected in the URL.
