import { readFile } from "node:fs/promises";
import process from "node:process";
import { advanceCycle, assertDesignState, rankHypotheses } from "./index.js";

const inputPath = process.argv[2];

if (!inputPath) {
  console.error("Usage: node src/cli.js <design-state.json>");
  process.exitCode = 1;
} else {
  try {
    const state = JSON.parse(await readFile(inputPath, "utf8"));
    assertDesignState(state);
    const ranked = rankHypotheses(state);
    const { nextMove } = advanceCycle(state);

    console.log(`Objective: ${state.objective.name}`);
    console.log(`Current cycle: ${state.cycle}`);
    console.log("\nRanked hypotheses:");
    for (const evaluation of ranked) {
      console.log(
        `  ${evaluation.score.toFixed(1)}  ${evaluation.hypothesisId}  ${evaluation.rationale}`,
      );
    }

    console.log("\nRecommended next move:");
    console.log(`  ${nextMove.hypothesis.statement}`);
    console.log(`  Experiment: ${nextMove.experiment.id}`);
    console.log(`  Budget ceiling: $${nextMove.experiment.budget.toFixed(2)}`);
    console.log(
      `  Human approval: ${nextMove.approvalRequired ? "required" : "not required"}`,
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
