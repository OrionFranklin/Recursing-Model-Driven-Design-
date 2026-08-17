const DIRECTIONS = new Set(["increase", "decrease"]);
const EXPERIMENT_STATUSES = new Set([
  "proposed",
  "approved",
  "running",
  "completed",
  "cancelled",
]);

/**
 * @typedef {object} Signal
 * @property {string} id
 * @property {string} source
 * @property {string} observedAt
 * @property {string} dimension
 * @property {number} value
 * @property {number} confidence
 * @property {string} evidence
 */

/**
 * @typedef {object} Hypothesis
 * @property {string} id
 * @property {string} statement
 * @property {string} targetMetric
 * @property {'increase'|'decrease'} expectedDirection
 * @property {string[]} signalIds
 * @property {number} confidence
 * @property {number} risk
 * @property {number} estimatedCost
 */

/**
 * @typedef {object} Experiment
 * @property {string} id
 * @property {string} hypothesisId
 * @property {string} variant
 * @property {string} audience
 * @property {string} channel
 * @property {number} budget
 * @property {'proposed'|'approved'|'running'|'completed'|'cancelled'} status
 */

/**
 * @typedef {object} Outcome
 * @property {string} experimentId
 * @property {string} metric
 * @property {number} value
 * @property {number} baseline
 * @property {number} sampleSize
 * @property {number} cost
 * @property {string} observedAt
 */

/**
 * @typedef {object} LineageEntry
 * @property {number} cycle
 * @property {string} at
 * @property {string} hypothesisId
 * @property {string} experimentId
 * @property {number} score
 * @property {string} reason
 */

/**
 * @typedef {object} DesignState
 * @property {number} cycle
 * @property {{name: string, metric: string}} objective
 * @property {{maxExperimentBudget: number, requiresHumanApproval: boolean}} constraints
 * @property {Signal[]} signals
 * @property {Hypothesis[]} hypotheses
 * @property {Experiment[]} experiments
 * @property {Outcome[]} outcomes
 * @property {LineageEntry[]} lineage
 */

function assertObject(value, path) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(`${path} must be an object`);
  }
}

function assertString(value, path) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${path} must be a non-empty string`);
  }
}

function assertFiniteNumber(value, path) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${path} must be a finite number`);
  }
}

function assertUnit(value, path) {
  assertFiniteNumber(value, path);
  if (value < 0 || value > 1) {
    throw new RangeError(`${path} must be between 0 and 1`);
  }
}

function assertArray(value, path) {
  if (!Array.isArray(value)) {
    throw new TypeError(`${path} must be an array`);
  }
}

/**
 * Validate a state at the engine boundary. This intentionally rejects partial
 * objects so missing evidence cannot silently become a recommendation.
 * @param {unknown} candidate
 * @returns {asserts candidate is DesignState}
 */
export function assertDesignState(candidate) {
  assertObject(candidate, "state");
  const state = /** @type {Record<string, unknown>} */ (candidate);

  assertFiniteNumber(state.cycle, "state.cycle");
  if (!Number.isInteger(state.cycle) || state.cycle < 0) {
    throw new RangeError("state.cycle must be a non-negative integer");
  }

  assertObject(state.objective, "state.objective");
  assertString(state.objective.name, "state.objective.name");
  assertString(state.objective.metric, "state.objective.metric");

  assertObject(state.constraints, "state.constraints");
  assertFiniteNumber(
    state.constraints.maxExperimentBudget,
    "state.constraints.maxExperimentBudget",
  );
  if (state.constraints.maxExperimentBudget < 0) {
    throw new RangeError("state.constraints.maxExperimentBudget cannot be negative");
  }
  if (typeof state.constraints.requiresHumanApproval !== "boolean") {
    throw new TypeError("state.constraints.requiresHumanApproval must be boolean");
  }

  for (const key of ["signals", "hypotheses", "experiments", "outcomes", "lineage"]) {
    assertArray(state[key], `state.${key}`);
  }

  const signalIds = new Set();
  for (const [index, raw] of state.signals.entries()) {
    const path = `state.signals[${index}]`;
    assertObject(raw, path);
    assertString(raw.id, `${path}.id`);
    assertString(raw.source, `${path}.source`);
    assertString(raw.observedAt, `${path}.observedAt`);
    assertString(raw.dimension, `${path}.dimension`);
    assertFiniteNumber(raw.value, `${path}.value`);
    assertUnit(raw.confidence, `${path}.confidence`);
    assertString(raw.evidence, `${path}.evidence`);
    if (signalIds.has(raw.id)) throw new Error(`duplicate signal id: ${raw.id}`);
    signalIds.add(raw.id);
  }

  const hypothesisIds = new Set();
  for (const [index, raw] of state.hypotheses.entries()) {
    const path = `state.hypotheses[${index}]`;
    assertObject(raw, path);
    assertString(raw.id, `${path}.id`);
    assertString(raw.statement, `${path}.statement`);
    assertString(raw.targetMetric, `${path}.targetMetric`);
    if (!DIRECTIONS.has(raw.expectedDirection)) {
      throw new RangeError(`${path}.expectedDirection must be increase or decrease`);
    }
    assertArray(raw.signalIds, `${path}.signalIds`);
    for (const signalId of raw.signalIds) {
      assertString(signalId, `${path}.signalIds[]`);
      if (!signalIds.has(signalId)) {
        throw new Error(`${path} references unknown signal: ${signalId}`);
      }
    }
    assertUnit(raw.confidence, `${path}.confidence`);
    assertUnit(raw.risk, `${path}.risk`);
    assertFiniteNumber(raw.estimatedCost, `${path}.estimatedCost`);
    if (raw.estimatedCost < 0) {
      throw new RangeError(`${path}.estimatedCost cannot be negative`);
    }
    if (hypothesisIds.has(raw.id)) throw new Error(`duplicate hypothesis id: ${raw.id}`);
    hypothesisIds.add(raw.id);
  }

  const experimentIds = new Set();
  for (const [index, raw] of state.experiments.entries()) {
    const path = `state.experiments[${index}]`;
    assertObject(raw, path);
    assertString(raw.id, `${path}.id`);
    assertString(raw.hypothesisId, `${path}.hypothesisId`);
    if (!hypothesisIds.has(raw.hypothesisId)) {
      throw new Error(`${path} references unknown hypothesis: ${raw.hypothesisId}`);
    }
    for (const key of ["variant", "audience", "channel"]) {
      assertString(raw[key], `${path}.${key}`);
    }
    assertFiniteNumber(raw.budget, `${path}.budget`);
    if (raw.budget < 0) throw new RangeError(`${path}.budget cannot be negative`);
    if (!EXPERIMENT_STATUSES.has(raw.status)) {
      throw new RangeError(`${path}.status is not recognized`);
    }
    if (experimentIds.has(raw.id)) throw new Error(`duplicate experiment id: ${raw.id}`);
    experimentIds.add(raw.id);
  }

  for (const [index, raw] of state.outcomes.entries()) {
    const path = `state.outcomes[${index}]`;
    assertObject(raw, path);
    assertString(raw.experimentId, `${path}.experimentId`);
    if (!experimentIds.has(raw.experimentId)) {
      throw new Error(`${path} references unknown experiment: ${raw.experimentId}`);
    }
    assertString(raw.metric, `${path}.metric`);
    for (const key of ["value", "baseline", "sampleSize", "cost"]) {
      assertFiniteNumber(raw[key], `${path}.${key}`);
    }
    if (raw.sampleSize < 0 || raw.cost < 0) {
      throw new RangeError(`${path} sampleSize and cost cannot be negative`);
    }
    assertString(raw.observedAt, `${path}.observedAt`);
  }
}
