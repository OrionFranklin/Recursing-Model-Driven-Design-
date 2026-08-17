import { assertDesignState } from "./model.js";

const clamp = (value, minimum = 0, maximum = 1) =>
  Math.min(maximum, Math.max(minimum, value));

const average = (values, fallback) =>
  values.length === 0
    ? fallback
    : values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * @typedef {object} HypothesisScore
 * @property {string} hypothesisId
 * @property {number} score
 * @property {number} evidenceConfidence
 * @property {number} observedLift
 * @property {number} informationGain
 * @property {number} costPenalty
 * @property {number} riskPenalty
 * @property {string} rationale
 */

/**
 * Score a hypothesis transparently on a 0-100 scale.
 * @param {import('./model.js').DesignState} state
 * @param {import('./model.js').Hypothesis} hypothesis
 * @returns {HypothesisScore}
 */
export function scoreHypothesis(state, hypothesis) {
  assertDesignState(state);

  const signals = state.signals.filter((signal) =>
    hypothesis.signalIds.includes(signal.id),
  );
  const evidenceConfidence = average(
    signals.map((signal) => signal.confidence),
    hypothesis.confidence,
  );

  const experimentIds = new Set(
    state.experiments
      .filter((experiment) => experiment.hypothesisId === hypothesis.id)
      .map((experiment) => experiment.id),
  );
  const relevantOutcomes = state.outcomes.filter(
    (outcome) =>
      experimentIds.has(outcome.experimentId) &&
      outcome.metric === hypothesis.targetMetric,
  );

  const observedLift = average(
    relevantOutcomes.map((outcome) => {
      const denominator = Math.max(Math.abs(outcome.baseline), Number.EPSILON);
      const rawLift = (outcome.value - outcome.baseline) / denominator;
      const directedLift =
        hypothesis.expectedDirection === "decrease" ? -rawLift : rawLift;
      const sampleStrength = clamp(outcome.sampleSize / 100);
      return clamp(directedLift, -1, 1) * sampleStrength;
    }),
    0,
  );

  const outcomeEvidence = (observedLift + 1) / 2;
  const informationGain = 1 - hypothesis.confidence;
  const maxBudget = state.constraints.maxExperimentBudget;
  const costPenalty =
    maxBudget === 0
      ? Number(hypothesis.estimatedCost > 0)
      : clamp(hypothesis.estimatedCost / maxBudget);
  const riskPenalty = hypothesis.risk;

  const rawScore =
    0.3 * evidenceConfidence +
    0.25 * outcomeEvidence +
    0.2 * informationGain +
    0.15 * (1 - costPenalty) +
    0.1 * (1 - riskPenalty);
  const score = Math.round(rawScore * 1000) / 10;

  const outcomePhrase =
    relevantOutcomes.length === 0
      ? "no measured outcome yet"
      : `${(observedLift * 100).toFixed(1)}% directed lift after sample weighting`;
  const rationale = [
    `${Math.round(evidenceConfidence * 100)}% evidence confidence`,
    outcomePhrase,
    `${Math.round(informationGain * 100)}% information opportunity`,
    `${Math.round(costPenalty * 100)}% budget load`,
    `${Math.round(riskPenalty * 100)}% risk`,
  ].join("; ");

  return {
    hypothesisId: hypothesis.id,
    score,
    evidenceConfidence,
    observedLift,
    informationGain,
    costPenalty,
    riskPenalty,
    rationale,
  };
}

/**
 * @param {import('./model.js').DesignState} state
 * @returns {HypothesisScore[]}
 */
export function rankHypotheses(state) {
  assertDesignState(state);
  return state.hypotheses
    .map((hypothesis) => scoreHypothesis(state, hypothesis))
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.hypothesisId.localeCompare(right.hypothesisId),
    );
}
