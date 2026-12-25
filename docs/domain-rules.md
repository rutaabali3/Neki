# Domain rules and decision boundaries

This document separates deterministic application behavior from model assistance. The source of truth for implementation is `src/lib/`; update this document when formulas or thresholds change.

## F1 — Need extraction

The extraction schema accepts a need category (`food`, `water`, `shelter`, `medicine`, `ration`, `other`), non-empty locality, integer urgency 1–5, integer household 1–100, language (`ur`, `roman-ur`, `en`), and optional contact string. The model or offline parser proposes fields; Zod validates shape. The route preserves typed text as `rawText`, or stores `[voice note]` for audio-only input. This is not identity or eligibility validation.

## F2 — Similarity review

`findDuplicates` in `src/lib/dedupe.ts` ranks candidate requests and returns reason strings. The API default threshold is 0.62. The score is a heuristic signal and does not establish fraud, identity, or intent. Current demo requests are held in process memory. No embedding generation or pgvector query is wired into runtime despite the future schema reference.

## F3 — Safe-window assessment

`src/lib/dispatch.ts` owns effective safe-hour calculations and the assessment. The route uses 32°C as the default for GET and POST; POST allows a supplied ambient temperature. Offer readiness is derived from `readyInHours`. Food safety estimates in a prototype are not a substitute for local food-safety guidance, temperature records, or coordinator confirmation.

The online route currently fails to include submitted offer text in the Gemini prompt. Offline extraction does receive the text. This discrepancy is documented as a defect and must be fixed before using the online path.

## F4 — Rebalance

`rebalance(stock, demand, unitCost)` in `src/lib/optimizer.ts` produces a transfer result. `baselineShortfall` provides the do-nothing comparison. The UI/API reports a proposed plan; it does not execute transfers, reserve quantities, or reconcile actual branch stock. Verify physical inventory and transport constraints before action.

## F5 — Fairness

`auditFairness(allocations, toleranceRatio)` in `src/lib/fairness.ts` calculates Gini concentration, per-capita gaps, underserved localities and a fair flag. POST defaults tolerance ratio to 0.25. The narrative is optional; the report is calculated in code. Metrics depend on population and allocation input quality and do not capture every equity factor, such as need severity, accessibility, delivery reliability, or within-locality variation.

## F6 — Verification

`decideVerification` in `src/lib/verify.ts` applies deterministic logic to validated evidence: item match, quantity ratio (schema range 0–2), and location match. The UI signals an 80% quantity reference. Evidence may be provided directly, extracted from an image by Gemini, or conservatively synthesized offline if none is supplied. A photo cannot establish all delivery facts. Keep reviewer oversight for low-confidence or disputed cases.

## Trust boundaries

| Input/result | Trust treatment |
| --- | --- |
| Text, media and caller-provided evidence | Untrusted user input; validate and bound before production use |
| Model structured output | Untrusted; schema validation is required before domain logic |
| Similarity score | Review signal only |
| Optimizer plan | Recommendation pending physical and operational checks |
| Fairness metrics | Computed summary dependent on data quality and policy choices |
| Vision evidence and confidence | Assistive estimate, not ground truth |
| In-memory demo records | Temporary and process-local; not an audit record |

## Changes that require coordinated review

Changes to urgency scale, duplicate threshold, food-safety assumptions, fairness tolerance, quantity threshold, confidence handling, or model prompts can change outcomes. Update the implementation, tests, API docs, UI copy, and this rulebook together. Do not silently move a human decision into automatic rejection or approval.
