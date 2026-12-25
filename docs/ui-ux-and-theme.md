# UI, UX, and theme specification

This spec records the interface currently implemented in `src/components`, `src/app/page.tsx`, and `src/app/globals.css`. It also sets guidance for extending that interface consistently.

## Interface model

- **Desktop (large breakpoint):** persistent 264 px left sidebar, brand/status at top, six module navigation buttons, network status card at the bottom, and a centered workspace up to 1440 px.
- **Mobile and tablet:** sticky top header with brand/status and a horizontally scrollable pill navigation bar. Module panels stack vertically.
- **Command Center:** overview metrics followed by a two-column panel grid at extra-large widths; all module panels are composed into one dashboard.
- **Focused module:** one panel centered in a maximum-width content column with an “All modules” return control.
- **Module navigation:** local React state, not URL routing. Reloading returns to the overview.

## Brand and visual direction

The visual language is calm civic operations software: neutral surfaces, emerald as the primary brand/action color, and small status accents. The brand mark combines a droplet outline and pulse line; the wordmark is “Neki” with the descriptor “Civic Welfare Intel.” Avoid treating the animated “Karachi Ops · Live” or “6/6 ON” labels as verified infrastructure health; they are currently static presentation elements.

## Theme tokens

Defined in `src/app/globals.css` and mapped into Tailwind through `@theme inline`:

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | `#f8faf9` | `#0a0f0d` | Page canvas |
| `foreground` | `#0f1b16` | `#e9f1ed` | Main text |
| `card` | `#ffffff` | `#111916` | Panels and navigation surfaces |
| `card-muted` | `#f2f6f4` | `#15201c` | Secondary surface |
| `border` | `#e5ebe7` | `#1f2e28` | Default separators |
| `border-strong` | `#cdd8d1` | `#2d423a` | Hover/emphasis border |
| `muted` | `#566960` | `#8aa096` | Supporting text |
| `accent` | `#059669` | `#10b981` | Primary action and selected navigation |
| `accent-hover` | `#047857` | `#34d399` | Hover state |
| `accent-soft` | `#ecfdf5` | translucent emerald | Selected/soft emphasis |

Dark theme follows `prefers-color-scheme`; there is no in-app theme toggle. Semantic status palettes use emerald (success/ready), amber (attention/review), rose (error/reject), sky (provided data), and zinc (neutral).

## Typography and layout

- Geist Sans is the primary UI face; Geist Mono is used for compact technical values and JSON.
- Headings use tight tracking and semibold weight. Supporting text uses muted color and compact line height.
- Panels use rounded 2xl corners, thin borders, restrained shadows, a separated header, and consistent interior padding.
- Buttons and badges are compact, rounded, and color-coded. Keep status text alongside color so meaning is not color-only.
- Keep form labels visible; placeholders are examples, not substitutes for labels.

## Components and state patterns

- `Shell`: responsive navigation, brand, and page frame.
- `PanelCard`: shared section title/subtitle/badge container.
- `StatusBadge` and `SourceBadge`: semantic state and provenance display.
- `ErrorBanner`: announced error region (`role="alert"`).
- `RawJsonToggle`: collapsible formatted result and copy action.
- `OverviewStrip`: derived operational KPI cards from intake, dispatch, rebalance, and fairness GET endpoints.
- Panels own their loading, error, form and result states. Preserve entered values after recoverable failures.

Expected asynchronous states: initial load, submitting/loading, success/result, empty state where applicable, and actionable error. Avoid showing stale result data as if it belongs to newly submitted input.

## Motion and accessibility

Panel entrance and live-dot pulse animations are brief and subtle. `prefers-reduced-motion: reduce` disables them and smooth scrolling. Global `:focus-visible` uses the accent outline. Maintain keyboard access, meaningful button names, clear focus order, sufficient contrast, labels for icon-only controls, and accessible announcements for results and failures. The current implementation should receive a full accessibility audit before a pilot.

## Responsive behavior

- Preserve all module navigation on narrow screens through horizontal scrolling.
- Keep buttons and form controls usable without hover.
- Collapse dashboard columns to one column until the extra-large breakpoint.
- Avoid fixed-width content that causes horizontal page scrolling; the mobile navigation rail itself may scroll horizontally.
- Ensure evidence preview and tables wrap or scroll within their panel, not the full viewport.

## Content guidance

Use direct operational labels and short descriptions. Explain units (°C, hours, people, servings, per-capita rates). Distinguish an AI/model source from offline or user-provided evidence. Use “possible duplicate,” “review,” and “evidence” wording; do not imply verified fraud or certainty beyond the returned data. Any future localization should account for Urdu script direction and mixed Roman Urdu/English content.
