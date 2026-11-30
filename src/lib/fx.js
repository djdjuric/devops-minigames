import { emitDuck } from "./duckBus.js";
import { play } from "./sound.js";
// One call per answer: a sound plus a CloudDuck reaction.
export function react(correct) {
  play(correct ? "correct" : "wrong");
  emitDuck(correct ? "correct" : "wrong");
}
export function celebrate(pct) {
  emitDuck(pct >= 90 ? "party" : pct >= 60 ? "happy" : "sad");
}
