import { bugSnippets } from "../data/bugs.js";
import { iamScenarios } from "../data/iam.js";
import { incidents } from "../data/incidents.js";
import { k8sLevels } from "../data/k8sLevels.js";
import { matcherPairs } from "../data/matcher.js";
import { quizQuestions } from "../data/quiz.js";
import { sgLevels } from "../data/sgLevels.js";
import { shellLevels } from "../data/shellLevels.js";
import { sample, shuffle } from "./util.js";

export function openerRun(pool, count, rng = Math.random) {
  if (pool.length === 0) return [];
  return [pool[0], ...sample(pool.slice(1), Math.min(count, pool.length) - 1, rng)];
}

function draw(pool, count, rng) {
  return sample(pool, Math.min(count, pool.length), rng);
}

export function buildK8sRun(rng = Math.random) {
  return openerRun(k8sLevels, 6, rng).map((level) => ({
    ...level,
    steps: level.steps.map((step) => ({ ...step, actions: shuffle(step.actions, rng) })),
  }));
}

export function buildSgRun(rng = Math.random) {
  return openerRun(sgLevels, 6, rng);
}

export function buildShellRun(rng = Math.random) {
  return openerRun(shellLevels, 6, rng);
}

export function buildIncidentRun(rng = Math.random) {
  return draw(incidents, 4, rng).map((incident) => ({
    ...incident,
    steps: incident.steps.map((step) => ({ ...step, options: shuffle(step.options, rng) })),
  }));
}

export function buildBugRun(rng = Math.random) {
  return draw(bugSnippets, 10, rng);
}

export function buildIamRun(rng = Math.random) {
  return draw(iamScenarios, 10, rng);
}

export function buildQuizRun(rng = Math.random) {
  return draw(quizQuestions, 10, rng).map((item) => ({
    ...item,
    options: shuffle([item.correct, ...item.wrong], rng),
  }));
}

export function buildMatcherRun(rng = Math.random) {
  return draw(matcherPairs, 8, rng);
}
