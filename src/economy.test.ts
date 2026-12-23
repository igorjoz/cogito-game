import { expect, it } from "vitest";
import {
  applyAction,
  GameState,
  createGame,
  GameAction,
  income,
  restoreGame,
  unit,
  speed,
  strength,
  hireCost,
  visible,
  dist,
  cells,
} from "./engine";
import { resourceAt, terrain } from "./data";
function act(s: GameState, k: GameAction["k"], i = -1, j = -1) {
  return applyAction(s, { k, i, j });
}
function setup() {
  const s = createGame({ first: 0, second: 1 });
  s.players[0].pw = 100;
  return s;
}
it("balances deposits around each town", () => {
  for (const a of setup().towns)
    for (const r of [0, 1])
      expect(
        cells.filter(
          (i) =>
            dist(i, a.i) === 1 && terrain[i] === "*" && resourceAt(i) === r,
        ),
      ).toHaveLength(2);
});
it("requires resources and awards each upgrade exactly once", () => {
  let s = act(act(setup(), "mine", 0), "mine", 2);
  expect(s.players[0].stock).toEqual([1, 1]);
  s = act(s, "grant", 12, 1);
  expect(income(s, 0)).toEqual(5);
  expect(() => act(s, "grant", 12, 0)).toThrow();
  s = act(act(s, "build", 0), "build", 2);
  expect(income(s, 0)).toBe(6);
  expect(s.players[0].stock).toEqual([0, 0]);
  s.units[0].h = 4;
  s = act(act(s, "end"), "end");
  expect(unit(s, 12)?.h).toBe(6);
  s = act(act(s, "mine", 11), "mine", 22);
  expect(() => act(s, "build", 11)).toThrow();
  expect(act(s, "grant", 12, 0).players[0].pw).toBe(s.players[0].pw + 3);
});
it("blocks skipped discoveries, upgrades labs and consumes stock once", () => {
  let s = act(act(setup(), "study", 2), "study", 3);
  expect(() => act(s, "study", 10)).toThrow();
  s = act(act(s, "study", 11), "study", 10);
  s = act(act(s, "mine", 0), "build", 0);
  expect(income(s, 0)).toBe(6);
  s = act(s, "mine", 2);
  const t = act(s, "trade", 1);
  expect(t.players[0].pw).toBe(s.players[0].pw + 2);
  expect(() => act(t, "trade", 1)).toThrow();
});
it("applies advanced branches", () => {
  let s = setup();
  const before = visible(s).length;
  for (const i of [0, 1, 8, 9, 4, 5, 12, 13, 6, 7, 14, 15])
    s = act(s, "study", i);
  expect(visible(s).length).toBeGreaterThan(before);
  expect(speed(s, 0, 3)).toBe(3);
  expect(strength(s, 0, 3)).toBe(5);
  expect(hireCost(s, 2)).toBe(3);
});
it("restores 0.2 matches and leaves current saves intact", () => {
  const legacy = JSON.parse(
    JSON.stringify(setup(), (k, v) =>
      ["stock", "sites", "grants"].includes(k) ? undefined : v,
    ),
  );
  expect(restoreGame(legacy).players[0].stock).toEqual([0, 0]);
  expect(restoreGame(act(legacy, "mine", 0)).players[0].stock).toEqual([1, 0]);
});
