import { expect, test } from "vitest";
import { botTurn } from "./bot";
import { botSequence, threats } from "./playback";
import {
  createGame,
  applyAction,
  getPlayerView,
  route,
  dist,
  getLegalActions,
} from "./engine";

function match() {
  return createGame({ first: 0, second: 3, bot: true });
}
test("every movement preview uses a walkable path and the engine cost", () => {
  const s = match();
  s.units[0].t = 0;
  for (const { i, j } of getLegalActions(s).filter((a) => a.k === "move")) {
    const { path, cost } = route(s, i, j)!;
    expect(path[0]).toBe(i);
    expect(path.at(-1)).toBe(j);
    expect(cost).toBeLessThanOrEqual(3);
    expect(
      path
        .slice(1)
        .every(
          (p, n) =>
            dist(p, path[n]) === 1 &&
            getPlayerView(s).view.includes(p) &&
            !"wm".includes(s.board[p]),
        ),
    ).toBe(true);
  }
  expect(route(s, 12, 108)).toBeUndefined();
});
test("skipping playback and playing all events give the same result, without bot vision", () => {
  const s = match();
  s.units[0].i = 59;
  s.units[1].i = 60;
  const state = applyAction(s, { k: "end", i: -1, j: -1 });
  const { result, steps } = botSequence(state);
  expect(steps.some((step) => step.action.k === "attack")).toBe(true);
  expect(result).toEqual(botTurn(state));
  expect(steps.every((step) => step.s.p === 0)).toBe(true);
  expect(steps[0].s).not.toBe(result);
});
test("hidden economy and units produce neither events nor threats", () => {
  const state = applyAction(match(), { k: "end", i: -1, j: -1 });
  expect(botSequence(state).steps).toEqual([]);
  expect(
    threats({ ...state, p: 0 }, -1).every((x) => !x.now && !x.possible),
  ).toBe(true);
});
test("range estimate ignores private enemy research and unknown land", () => {
  const s = match();
  s.units[1].i = 24;
  const first = threats(s, -1);
  expect(first[12].now).toBe(1);
  s.players[1].tech = [0, 1, 8, 15];
  s.board = [...s.board]
    .map((v, i) => (s.players[0].seen.includes(i) ? v : "w"))
    .join("");
  expect(threats(s, -1)).toEqual(first);
});
