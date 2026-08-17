import assert from "node:assert/strict";
import test from "node:test";
import { advanceCycle, assertDesignState, rankHypotheses } from "../src/index.js";

function fixture() {
  return {
    cycle: 2,
    objective: { name: "Learn safely", metric: "conversion_rate" },
    constraints: { maxExperimentBudget: 100, requiresHumanApproval: true },
    signals: [
      {
        id: "signal-a",
        source: "test",
        observedAt: "2026-08-17T00:00:00.000Z",
        dimension: "interest",
        value: 0.7,
        confidence: 0.8,
        evidence: "Aggregated test evidence",
      },
    ],
    hypotheses: [
      {
        id: "positive",
        statement: "The bounded change improves conversion",
        targetMetric: "conversion_rate",
        expectedDirection: "increase",
        signalIds: ["signal-a"],
        confidence: 0.6,
        risk: 0.1,
        estimatedCost: 20,
      },
      {
        id: "expensive",
        statement: "The expensive change improves conversion",
        targetMetric: "conversion_rate",
        expectedDirection: "increase",
        signalIds: ["signal-a"],
        confidence: 0.6,
        risk: 0.9,
        estimatedCost: 100,
      },
    ],
    experiments: [
      {
        id: "experiment-positive",
        hypothesisId: "positive",
        variant: "A",
        audience: "test audience",
        channel: "test channel",
        budget: 20,
        status: "completed",
      },
      {
        id: "experiment-expensive",
        hypothesisId: "expensive",
        variant: "B",
        audience: "test audience",
        channel: "test channel",
        budget: 100,
        status: "completed",
      },
    ],
    outcomes: [
      {
        experimentId: "experiment-positive",
        metric: "conversion_rate",
        value: 0.15,
        baseline: 0.1,
        sampleSize: 100,
        cost: 20,
        observedAt: "2026-08-17T01:00:00.000Z",
      },
      {
        experimentId: "experiment-expensive",
        metric: "conversion_rate",
        value: 0.15,
        baseline: 0.1,
        sampleSize: 100,
        cost: 100,
        observedAt: "2026-08-17T01:00:00.000Z",
      },
    ],
    lineage: [],
  };
}

test("positive evidence ranks above an equal but costly and risky idea", () => {
  const ranked = rankHypotheses(fixture());
  assert.equal(ranked[0].hypothesisId, "positive");
  assert.ok(ranked[0].score > ranked[1].score);
});

test("advancing creates a human-gated proposal and preserves the input", () => {
  const state = fixture();
  const before = structuredClone(state);
  const result = advanceCycle(state, { at: "2026-08-17T02:00:00.000Z" });

  assert.deepEqual(state, before);
  assert.equal(result.state.cycle, 3);
  assert.equal(result.nextMove.approvalRequired, true);
  assert.equal(result.nextMove.experiment.status, "proposed");
  assert.equal(result.nextMove.experiment.budget, 20);
  assert.equal(result.state.lineage.length, 1);
  assert.equal(result.state.lineage[0].experimentId, "positive-cycle-3");
});

test("invalid confidence is rejected at the boundary", () => {
  const state = fixture();
  state.signals[0].confidence = 1.1;
  assert.throws(() => assertDesignState(state), /between 0 and 1/);
});

test("unknown signal references are rejected", () => {
  const state = fixture();
  state.hypotheses[0].signalIds = ["missing"];
  assert.throws(() => assertDesignState(state), /unknown signal/);
});
