import { assertDesignState } from "./model.js";
import { rankHypotheses } from "./scoring.js";

/**
 * @typedef {object} NextMove
 * @property {import('./model.js').Hypothesis} hypothesis
 * @property {import('./model.js').Experiment} experiment
 * @property {import('./scoring.js').HypothesisScore} evaluation
 * @property {boolean} approvalRequired
 */

/**
 * Advance one decision cycle and propose a single, bounded experiment.
 * The input is never mutated and no external action is performed.
 * @param {import('./model.js').DesignState} state
 * @param {{at?: string}} [options]
 * @returns {{state: import('./model.js').DesignState, nextMove: NextMove}}
 */
export function advanceCycle(state, options = {}) {
  assertDesignState(state);
  if (state.hypotheses.length === 0) {
    throw new Error("at least one hypothesis is required to advance a cycle");
  }

  const at = options.at ?? new Date().toISOString();
  const ranked = rankHypotheses(state);
  const evaluation = ranked[0];
  const hypothesis = state.hypotheses.find(
    (candidate) => candidate.id === evaluation.hypothesisId,
  );
  const nextCycle = state.cycle + 1;
  const experimentId = `${hypothesis.id}-cycle-${nextCycle}`;

  if (state.experiments.some((experiment) => experiment.id === experimentId)) {
    throw new Error(`experiment already exists for the next cycle: ${experimentId}`);
  }

  const experiment = {
    id: experimentId,
    hypothesisId: hypothesis.id,
    variant: `Bounded test of: ${hypothesis.statement}`,
    audience: "smallest representative audience",
    channel: "configured delivery adapter",
    budget: Math.min(
      hypothesis.estimatedCost,
      state.constraints.maxExperimentBudget,
    ),
    status: "proposed",
  };

  const nextState = structuredClone(state);
  nextState.cycle = nextCycle;
  nextState.experiments.push(experiment);
  nextState.lineage.push({
    cycle: nextCycle,
    at,
    hypothesisId: hypothesis.id,
    experimentId,
    score: evaluation.score,
    reason: evaluation.rationale,
  });

  assertDesignState(nextState);

  return {
    state: nextState,
    nextMove: {
      hypothesis,
      experiment,
      evaluation,
      approvalRequired: state.constraints.requiresHumanApproval,
    },
  };
}
