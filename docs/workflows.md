# User workflows and interaction states

These flows describe the current dashboard behavior and identify the human handoff points. UI navigation is tab state within one page; each panel calls the matching API route.

## Command Center

1. Open the dashboard at the overview tab.
2. Overview requests current intake, donor, rebalance, and fairness data in parallel.
3. Review active-request count, high-urgency count, donor offers, temperature status, shortfall change, and fairness summary.
4. Select a module from the sidebar or mobile pill bar to focus that panel.

The “Karachi Ops · Live” and “6/6 ON” shell indicators are currently static UI labels, not health checks.

## F1 — Record a need

1. Enter a text transcript or select/record audio through the intake controls.
2. Submit to `/api/intake`; the app extracts fields, validates them, stores the request in memory, and checks for similar requests.
3. Review the normalized need and any possible duplicate candidates.
4. Correct the request or continue according to the organization’s review process.

The current record is in memory only. Do not use this flow for real beneficiary data in an unapproved deployment.

## F2 — Review possible duplicates

1. Load the current request list.
2. Choose a request and run the duplicate analysis.
3. Review candidate score and reasons.
4. A human investigates context and decides how to proceed; the tool does not reject a request.

The SQL schema sketches vector storage, but current duplicate detection uses application code and does not use embeddings.

## F3 — Assess donor surplus

1. Enter an offer description with food/item, quantity, location and readiness.
2. Submit to `/api/dispatch` with optional ambient temperature.
3. Review offer, safe-hours estimate and dispatch assessment; prioritize offers nearing the end of their safe window.
4. A coordinator confirms details and arranges pickup outside the application.

When Gemini is unavailable, the offline parser receives the text. The online Gemini request currently omits the submitted text; fix that before relying on online offer extraction.

## F4 — Plan stock movement

1. Load current branch stock and demand or provide alternate rows to the API.
2. Run the optimizer.
3. Compare proposed moves and post-move shortfall with the baseline.
4. A branch coordinator checks transport, stock accuracy, and local constraints before executing any transfer outside the application.

The current interface calculates a plan; it does not reserve inventory or record an executed transfer.

## F5 — Audit equity

1. Load allocation and population rows.
2. Run the fairness report with the configured tolerance.
3. Inspect metrics and underserved localities; use the narrative only as a summary of the computed report.
4. A program manager investigates data quality, need severity, and contextual factors before changing allocation policy.

## F6 — Review delivery evidence

1. Enter item, quantity and locality for the delivery claim.
2. Choose a demo evidence preset or upload a photo.
3. Submit for validation and deterministic decision calculation.
4. Review evidence checklist, reasons, confidence and source.
5. Route uncertain or consequential cases to a human reviewer. The UI describes verification as assistive.

## Shared state and errors

- Panels load from route GET methods and submit to POST methods.
- Loading state should prevent accidental duplicate submissions and visibly indicate work.
- Validation errors should guide the user to correct input; network/server errors should allow a retry.
- Empty data should be distinguishable from failed loading.
- API state is not durable; refreshing the server or using another process can change or reset displayed data.
- Raw JSON inspection is available on results where implemented and is intended for demo/debug visibility.
