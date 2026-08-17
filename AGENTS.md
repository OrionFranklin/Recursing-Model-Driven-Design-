# Project guidance

## Product principles

- Keep every recommendation traceable to evidence and constraints.
- Prefer small, falsifiable experiments over broad strategy claims.
- Keep the decision engine deterministic. Put model calls and vendor APIs behind adapters.
- Require human approval before spending, publishing, production, customer contact, or destructive actions.
- Preserve cycle lineage; never silently rewrite prior evidence or outcomes.
- Treat trend data as a signal with provenance and confidence, not as truth.

## Engineering principles

- Keep the core dependency-free until a dependency has a demonstrated benefit.
- Use ECMAScript modules and Node.js 20 or newer.
- Add tests for changes to validation, scoring, or recursion behavior.
- Keep example data fictional or aggregated; do not commit customer-level data or credentials.
