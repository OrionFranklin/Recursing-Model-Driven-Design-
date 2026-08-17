# Recursing Model-Driven Design

Recursing Model-Driven Design (RMDD) is a small, auditable decision engine for product and experience design. It turns observed signals into explicit hypotheses, proposes bounded experiments, measures their outcomes, and feeds that evidence into the next design cycle.

It is intentionally not an autonomous publishing or spending system. RMDD recommends the next move; a person approves anything that changes a live product, spends money, or contacts customers.

## The loop

```text
signals -> hypotheses -> experiments -> outcomes
   ^                                      |
   +----------- next design cycle <-------+
```

Each cycle retains its lineage. A recommendation can always be traced to the signals, assumptions, measurements, costs, and constraints that produced it.

## What is included

- A dependency-free Node.js engine with explicit data contracts and runtime validation.
- Transparent hypothesis scoring using evidence, measured lift, information gain, cost, and risk.
- A deterministic recursion step that proposes one bounded next experiment.
- A WZYRD example showing how audience, storefront, and visual-language signals can enter the loop.
- Tests and continuous integration.

## Run it

Requires Node.js 20 or newer.

```bash
npm run demo
npm test
```

The demo reads `examples/wzyrd-cycle.json`, evaluates its hypotheses, and prints the recommended next experiment. It does not write files or call external services.

You can also evaluate another state file:

```bash
node src/cli.js path/to/design-state.json
```

## Core idea

“Model-driven” means the objective, evidence, assumptions, constraints, and success metric are represented as data rather than buried in a prompt. “Recursing” means measured outcomes become evidence for the next bounded decision.

Trend services, analytics platforms, storefronts, interviews, and models can all supply signals. None of them is treated as an authority. Confidence, provenance, and human approval remain explicit.

See [the architecture notes](docs/architecture.md) for the boundaries and extension points.
