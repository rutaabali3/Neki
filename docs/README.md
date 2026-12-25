# Neki documentation

This documentation is reverse-engineered from the current repository. When docs and code disagree, code describes current behavior; record the discrepancy and update both as part of implementation work. Product requirements and roadmap entries distinguish proposed work from implemented behavior.

## Product and design

- [Product requirements](product-requirements.md) — users, goals, scope, requirements and acceptance checklist
- [UI, UX and theme](ui-ux-and-theme.md) — navigation, layout, tokens, states and accessibility guidance
- [User workflows](workflows.md) — module journeys, loading/error handling and human handoffs
- [Module specifications](modules.md) — per-module UI, API, output and current limits

## Engineering reference

- [Architecture and operations](architecture.md) — system boundaries, source map, configuration and run instructions
- [HTTP API reference](api.md) — route methods, request shapes and response behavior
- [Domain rules](domain-rules.md) — deterministic calculations, model boundaries and trust treatment
- [Data model](data-model.md) — runtime entities, schema reference and persistence lifecycle

## Planning

- [Engineering plan](engineering-plan.md) — delivery phases, workstreams, definition of done and open decisions

## Keeping docs current

Update the relevant product/design docs when user flows or visible behavior changes. Update API, domain and data docs with route/schema changes. Keep the roadmap clearly labeled as proposed work. Include a known limitation when behavior could affect a coordinator’s interpretation or action.
