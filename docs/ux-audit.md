# Neki UX audit

**Scope:** UI and interaction review of the current prototype, based on the implementation in `src/`, the product and UI specifications, and the supplied command-center screenshot. This is a heuristic review; it does not include moderated user research, assistive-technology testing, or measured contrast checks.

## Summary

Neki has a coherent visual system, clear module separation, and several strong trust cues: results expose their source, calculations are inspectable, errors are surfaced, and the delivery panel says a person retains final approval. The largest gap is that this is optimized for a confident desktop coordinator. People using a phone, assistive technology, low-vision settings, or the tool under time pressure may have trouble navigating, interpreting, or recovering from outcomes. Product language also sometimes presents demo or inferred information as live operational fact.

**Overall UX risk: high for real relief operations; moderate for a guided prototype demo.** This reflects the consequences of misreading an output, not a claim that the prototype is production-ready.

## Findings

### P1 — Live and real-time wording can imply current operational data

The shell labels the workspace “Karachi Ops · Live” and “6/6 ON”; the overview describes “Real-time” operations. The UI specification itself says these are static presentation elements, while the underlying prototype uses seeded/offline data and has no multi-user synchronization. A coordinator could mistake sample state for current branch or network status.

**Recommendation:** Replace these labels with a persistent “Demo data” or “Prototype” indicator when using seeded/offline state. If live status is later implemented, show a real timestamp, source, and stale/error state. Avoid “real-time” unless freshness is measured and communicated.

**Evidence:** `src/components/Shell.tsx` (LiveBadge and Network Status); `src/app/page.tsx` (overview subtitle); `docs/ui-ux-and-theme.md` (static presentation elements); `docs/product-requirements.md` (prototype and in-memory demo data).

### P1 — High-stakes status labels can turn uncertain signals into judgments

“Fraud Sentinel,” “Fraud & Duplicate Sentinel,” “Accept,” and “Reject” are visually prominent. The explanatory copy does state that people decide and verification is assistive, which helps, but the strongest labels can still bias reviewers or stigmatize a beneficiary before they read the supporting reasons. Similarity and photo evidence are signals, not proof of fraud or delivery.

**Recommendation:** Use neutral task language such as “Duplicate review” and outcomes such as “Likely match,” “Needs review,” or “Evidence mismatch.” Keep the current reasons and source visible beside the result. Make the human action explicit (for example, “Review case”) and avoid presenting a model confidence percentage as a measure of truth.

**Evidence:** `src/components/Shell.tsx` (navigation labels); `src/app/page.tsx` (module heading); `src/components/VerifyPanel.tsx` (verdict and confidence UI); `docs/product-requirements.md` (no automated fraud findings or final delivery approval).

### P1 — Dashboard density makes the primary task hard to find

The command center places all six full modules in one long two-column page, with the KPI strip above them. In the supplied screenshot, the intake and duplicate panels are visible first, but dispatch, rebalance, fairness, and verification require substantial scrolling. The mobile layout stacks every panel, increasing this cost. This serves exploration, but not a coordinator who arrives to complete one urgent job.

**Recommendation:** Make the overview a short summary with clear “Open module” actions and the most urgent queue items. Keep full forms on focused module pages. Provide a way to return to the overview without losing draft input, and preserve a direct URL for each module so links and reloads return users to their task.

**Evidence:** `src/app/page.tsx` (all panels rendered on the “all” tab; state-only navigation).

### P2 — Mobile navigation hides full task names and scroll affordance

On narrow screens, module names become labels such as “F1 Intake,” “F2 Sentinel,” and “F6 Verify” in a horizontally scrolling rail. Codes require memorization, “Sentinel” is vague, and a clipped rail may not tell users that more modules exist. The desktop sidebar provides full labels, so mobile users receive less context.

**Recommendation:** Use the full task name in the mobile navigation (allow two-line labels or a compact menu) and add a clear overflow cue or “More modules” control. Keep the active module name visible after navigation. Test at 320 CSS px and with enlarged text.

**Evidence:** `src/components/Shell.tsx` (`shortLabel` and mobile horizontal nav).

### P2 — Demo presets make the input experience faster but hide what is editable

Intake presents sample messages and voice recording/upload. The interface should help coordinators distinguish a machine-extracted value from confirmed information and correct errors before adding a request. The feature spec requires validation and confirmation; from the visible design, the action “Extract & Add to Queue” may imply a single irreversible step. Entered contact information also appears in example text and queue records, which can normalize exposing sensitive data on a shared screen.

**Recommendation:** Make extraction a review step: show each parsed field with confidence/source and inline correction before “Add request.” Clarify what happens to audio and phone numbers, minimize sensitive detail in queue previews, and include a confirmation/edit step before committing. Make sample data unmistakable and easy to reset.

**Evidence:** `src/components/IntakePanel.tsx` (sample messages, input, submit, queue); `docs/product-requirements.md` (validate extracted fields; production privacy controls are out of scope).

### P2 — Status and result changes may not be announced to screen readers

The shared error banner uses `role="alert"`, but loading, successful submission, extraction completion, and verification result updates need equivalent live announcements. Also, the verification mode switch uses tab roles; tabs need keyboard behavior and associated tab panels to work as tabs. If that behavior is absent, screen-reader and keyboard users can become stuck or miss the selected content.

**Recommendation:** Add polite live regions for progress and completion, move focus to an appropriate result heading after submission, and ensure errors include next steps. Either implement the complete tabs keyboard pattern (arrow keys, Home/End, panel relationships) or use a simpler radio/button group with selected state. Test keyboard-only and at least one screen reader.

**Evidence:** `src/components/ui.tsx` (error alert); `src/components/VerifyPanel.tsx` (mode tabs); `src/components/IntakePanel.tsx` (submission/result state).

### P2 — Small labels and color-coded visuals are difficult to scan

The dashboard relies on uppercase labels, small supporting text, tiny status pills, and colored bars for urgency, fairness, and verification. Labels accompany many colors, which is good, but very small text and dense comparisons make the page difficult for low-vision users, people with reduced contrast sensitivity, and hurried reviewers. Charts need plain-language summaries and values that remain understandable without color.

**Recommendation:** Increase secondary text and compact status text to comfortable sizes; check all text and control contrast in both themes. Add visible numeric labels and short explanations next to bars, and ensure every status has a text label. Allow larger text without clipping or forcing page-wide horizontal scrolling.

**Evidence:** `src/components/IntakePanel.tsx` (urgency meter); `src/components/VerifyPanel.tsx` (confidence ring and evidence bars); `src/components/OverviewStrip.tsx` (KPI cards); `src/app/globals.css` (theme tokens).

### P3 — Language support is described more broadly than the controls show

The intake copy emphasizes Urdu, Roman Urdu, and English, but the entry flow appears to infer language from a free-text message rather than offering a clear language choice or an explicit way to review a transcript. Urdu also requires right-to-left display, and mixed Urdu/English/phone numbers can render in confusing order if direction is not handled per field.

**Recommendation:** Show detected language as editable metadata, provide a transcript correction path for audio, and use `dir="auto"` for user-provided text with RTL-aware layout for Urdu. Validate labels and error messages with Urdu-speaking coordinators, including mixed-script content.

**Evidence:** `src/components/IntakePanel.tsx` (language samples and audio controls); `docs/ui-ux-and-theme.md` (localization guidance).

### P3 — Errors and recovery need evaluation in real workflows

The design system includes an error banner and the spec calls for preserving input after recoverable failures, but this review did not run the app through network, permission-denied, invalid-file, or partial-service failure states. Recording and photo flows are particularly sensitive to browser permissions and upload constraints.

**Recommendation:** Walk through each module’s empty, loading, success, validation, permission-denied, offline, and retry states on mobile and desktop. Tell users whether a failed action saved anything, preserve their draft, and provide a recovery action. Give uploads supported types and size limits before selection.

**Evidence:** `docs/ui-ux-and-theme.md` (expected async states); `docs/product-requirements.md` (error and recoverability acceptance criteria).

## What is working well

- The interface has a consistent component language and responsive shell.
- Module subtitles explain the task; most forms use visible labels.
- Provenance badges and raw JSON help technically minded reviewers inspect results.
- The UI includes reasons for duplicate and delivery outcomes, and explicitly says final delivery approval remains human-led.
- Reduced-motion and visible focus styles are part of the documented design direction.

## Suggested order of work

1. Clarify demo/live status and rename fraud/decision language to neutral review terms.
2. Reduce the command center to an overview and prioritize task completion in focused modules.
3. Improve intake review/correction and sensitive-data handling.
4. Complete keyboard and screen-reader behavior, then check contrast and text scaling.
5. Validate mobile, Urdu/RTL, and failure recovery with coordinators and assistive technology users.

## Limits

This audit is based on code and one supplied desktop screenshot. It does not establish WCAG conformance or usability for “all” users; that requires browser-based checks and feedback from people with varied access needs and coordinators doing real tasks.
