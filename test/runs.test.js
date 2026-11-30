import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildBugRun,
  buildIamRun,
  buildIncidentRun,
  buildK8sRun,
  buildMatcherRun,
  buildQuizRun,
  buildSgRun,
  buildShellRun,
  openerRun,
} from "../src/lib/runs.js";
import { seededRandom } from "../src/lib/util.js";
import { generateRounds } from "../src/lib/cidrRounds.js";
import { bugSnippets } from "../src/data/bugs.js";
import { iamScenarios } from "../src/data/iam.js";
import { incidents } from "../src/data/incidents.js";
import { k8sLevels } from "../src/data/k8sLevels.js";
import { matcherPairs } from "../src/data/matcher.js";
import { quizQuestions } from "../src/data/quiz.js";
import { sgLevels } from "../src/data/sgLevels.js";
import { shellLevels } from "../src/data/shellLevels.js";

const iamKey = (s) => `${s.request.action} ${s.request.resource} ${s.explain}`;

const builders = [
  { name: "k8s", build: buildK8sRun, pool: k8sLevels, count: 6, key: (l) => l.id },
  { name: "sg", build: buildSgRun, pool: sgLevels, count: 6, key: (l) => l.id },
  { name: "shell", build: buildShellRun, pool: shellLevels, count: 6, key: (l) => l.id },
  { name: "incident", build: buildIncidentRun, pool: incidents, count: 4, key: (i) => i.id },
  { name: "bugs", build: buildBugRun, pool: bugSnippets, count: 10, key: (b) => b.title },
  { name: "iam", build: buildIamRun, pool: iamScenarios, count: 10, key: iamKey },
  { name: "quiz", build: buildQuizRun, pool: quizQuestions, count: 10, key: (q) => q.q },
  { name: "matcher", build: buildMatcherRun, pool: matcherPairs, count: 8, key: (p) => p.term },
];

test("seededRandom is deterministic and stays in [0, 1)", () => {
  const a = seededRandom(5);
  const b = seededRandom(5);
  for (let i = 0; i < 50; i++) {
    const value = a();
    assert.equal(value, b());
    assert.ok(value >= 0 && value < 1);
  }
  assert.notEqual(seededRandom(1)(), seededRandom(2)());
});

test("openerRun keeps the first entry and handles small pools", () => {
  const pool = ["a", "b", "c"];
  const run = openerRun(pool, 6, seededRandom(3));
  assert.equal(run[0], "a");
  assert.equal(run.length, 3);
  assert.deepEqual([...run].sort(), pool);
  assert.deepEqual(openerRun([], 6), []);
});

for (const { name, build, pool, count, key } of builders) {
  test(`${name} run has the expected length and no duplicates`, () => {
    for (let seed = 1; seed <= 20; seed++) {
      const run = build(seededRandom(seed));
      assert.equal(run.length, Math.min(count, pool.length));
      const keys = run.map(key);
      assert.equal(new Set(keys).size, keys.length, `${name} seed ${seed} has duplicates`);
    }
  });
  test(`${name} run differs between seeds 1 and 2`, () => {
    const first = build(seededRandom(1));
    const second = build(seededRandom(2));
    const signature = (run) =>
      JSON.stringify(run.map((item) => [key(item), item.options, item.steps?.map((s) => (s.actions ?? s.options).map((o) => o.id ?? o.text))]));
    assert.notEqual(signature(first), signature(second));
  });
}

test("simulation runs always open with the current first level", () => {
  for (let seed = 1; seed <= 20; seed++) {
    assert.equal(buildK8sRun(seededRandom(seed))[0].id, "rollout");
    assert.equal(buildSgRun(seededRandom(seed))[0].id, "https");
    assert.equal(buildShellRun(seededRandom(seed))[0].id, "missing-env");
  }
});

test("shuffled k8s steps and incident steps keep exactly one good choice", () => {
  for (let seed = 1; seed <= 20; seed++) {
    for (const level of buildK8sRun(seededRandom(seed))) {
      for (const step of level.steps) {
        assert.equal(step.actions.filter((a) => a.good).length, 1, `${level.id}/${step.id}`);
      }
    }
    for (const incident of buildIncidentRun(seededRandom(seed))) {
      for (const step of incident.steps) {
        assert.equal(step.options.filter((o) => o.good).length, 1, incident.id);
      }
    }
  }
});

test("quiz options contain the correct answer and every wrong answer", () => {
  for (const question of buildQuizRun(seededRandom(7))) {
    assert.deepEqual([...question.options].sort(), [question.correct, ...question.wrong].sort());
  }
});

test("builders never mutate the imported data", () => {
  const before = JSON.stringify([k8sLevels, incidents, quizQuestions]);
  for (let seed = 1; seed <= 5; seed++) {
    buildK8sRun(seededRandom(seed));
    buildIncidentRun(seededRandom(seed));
    buildQuizRun(seededRandom(seed));
  }
  assert.equal(JSON.stringify([k8sLevels, incidents, quizQuestions]), before);
});

test("generated CIDR rounds vary their kind order across seeds", () => {
  const orders = new Set();
  for (let seed = 1; seed <= 10; seed++) {
    orders.add(
      generateRounds(9, seededRandom(seed))
        .map((round) => round.kind)
        .join(","),
    );
  }
  assert.ok(orders.size >= 2);
});
