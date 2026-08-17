# Architecture

## Boundary

The core owns decision state, validation, scoring, and recursion. It does not own analytics collection, model prompting, storefront changes, media generation, publishing, payments, or messaging.

```text
external sources            deterministic core             action adapters
---------------            ------------------             ---------------
analytics       -> Signal  validate -> score -> propose  -> site experiment
storefront      -> Signal  preserve lineage             -> product draft
research        -> Signal  enforce constraints          -> research request
human review    -> Outcome require approval             -> no automatic action
```

An adapter may translate external data into a `Signal` or execute an approved `Experiment`. Keeping adapters outside the core prevents a vendor response or model output from silently becoming authority.

## State

- **Signal** records a measured or reviewed observation, its source, and confidence.
- **Hypothesis** makes a falsifiable claim tied to signals and a target metric.
- **Experiment** describes a bounded test and its budget/status.
- **Outcome** records a metric, baseline, sample, cost, and observation time.
- **Lineage** records why a cycle selected its next experiment.

The runtime validator rejects dangling references and out-of-range confidence/risk values before scoring.

## Scoring

The initial score is deliberately transparent:

| Component | Weight | Meaning |
| --- | ---: | --- |
| Evidence confidence | 30% | Confidence of supporting signals |
| Observed outcome | 25% | Directional lift, tempered by sample size |
| Information opportunity | 20% | Value of reducing current uncertainty |
| Feasibility | 15% | Estimated cost relative to the allowed budget |
| Safety | 10% | Inverse of stated risk |

These weights are policy, not truth. Future versions should version scoring policies and compare their recommendations against realized outcomes.

## Recursion

`advanceCycle` validates the state, ranks hypotheses, creates one proposed experiment for the top hypothesis, increments the cycle, and appends lineage. It returns a new state and never mutates the input.

The proposed experiment remains `proposed`. A delivery adapter must require explicit approval before changing external state.

## Next useful increments

1. Versioned scoring policies and replay against historical cycles.
2. Adapter contracts for PostHog/analytics, Fourthwall/storefront, and curated trend research.
3. Persistent event storage with append-only lineage.
4. A human review queue with approve, revise, reject, and reason capture.
5. Model-assisted hypothesis generation behind a schema-validated adapter.
6. Privacy thresholds that reject customer-level or undersized audience data.
