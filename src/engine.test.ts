import { describe, it, expect } from "vitest";
import {
  applyAction,
  createGame,
  GameAction,
  GameState,
  getLegalActions,
  getPlayerView,
  unit,
  owner,
  score,
  income,
  forecast,
  hp,
  dist,
  cells,
} from "./engine";
import { terrain } from "./data";
const game = (first = 0, second = 1) => createGame({ first, second });
function play(s: GameState, k: GameAction["k"], i = -1, j = -1) {
  return applyAction(s, { k, i, j });
}
const next = (s: GameState) => play(s, "end");
describe("Cogito", () => {
  it("supports six pairs and 24 turns without mutating state", () => {
    for (let first = 0; first < 4; first++)
      for (let second = first + 1; second < 4; second++) {
        let s = game(first, second);
        for (let i = 0; i < 24; i++) {
          expect(s.p).toBe(i % 2);
          s = next(s);
        }
        expect(s.winner).toBe(-1);
        expect(getLegalActions(s)).toEqual([]);
      }
  });
  it("map, visibility and movement", () => {
    const s = game();
    expect(terrain).toHaveLength(121);
    expect([...terrain].reverse().join("")).toBe(terrain);
    for (const a of s.towns)
      expect(
        cells.filter((i) => terrain[i] === "*" && dist(i, a.i) === 1),
      ).toHaveLength(4);
    expect(getPlayerView(s).units).toHaveLength(1);
    expect(getPlayerView(s, 1).view.length).toBeGreaterThan(
      getPlayerView(s).view.length,
    );
    expect(() => play(s, "move", 12, 60)).toThrow();
    const moved = play(s, "move", 12, 24);
    expect(unit(s, 12)).toBeDefined();
    expect(() => play(moved, "move", 24, 36)).toThrow();
    expect(unit(play(moved, "hire", 12, 1), 12)?.done).toBe(true);
  });
  it("income and upgrades", () => {
    let s = play(play(game(), "mine", 0), "mine", 2);
    expect(income(s, 0)).toBe(4);
    expect(s.players[0].pw).toBe(1);
    s = next(next(s));
    expect(s.players[0].pw).toBe(5);
    s = play(s, "study", 0);
    expect(s.players[0].pw).toBe(2);
    expect(score(s, 0)).toBe(19);
    expect(() => play(s, "study", 0)).toThrow();
  });
  it("capture takes a turn", () => {
    let s = game();
    s.units[0].i = 15;
    s = play(s, "move", 15, 16);
    expect(() => play(s, "take", 16)).toThrow();
    s = play(next(next(s)), "take", 16);
    expect(owner(s, 17)?.p).toBe(0);
  });
  it("hold for two full rounds or lose control", () => {
    let s = game();
    s.units[0].i = 48;
    s = play(s, "move", 48, 60);
    s = next(next(s));
    expect(s.hold).toBe(1);
    expect(play(s, "move", 60, 59).hold).toBe(0);
    expect(next(next(s)).winner).toBe(0);
  });
  it("momentum, ranged knockback, healing and support", () => {
    const s = game(3, 2);
    Object.assign(s.units[0], { i: 59, moved: true, t: 6, h: 8 });
    s.units[1].i = 60;
    s.hold = 1;
    expect(forecast(s, 59, 60)).toEqual([5, 3]);
    const hit = play(s, "attack", 59, 60);
    expect(hit.hold).toBe(0);
    expect(unit(hit, 61)?.h).toBe(5);
    s.units.push({ ...s.units[0], id: 33, i: 61, p: 1, t: 3 });
    expect(forecast(s, 59, 60)[0]).toBe(4);
    const b = game(2, 1);
    b.units[0].h = 3;
    b.units.push({ ...b.units[0], id: 3, t: 5, i: 11 });
    const healed = next(next(play(b, "heal", 11, 12)));
    expect(healed.units[0].h).toBe(8);
  });
  it("expedition and breakthrough", () => {
    let s = game(1, 2);
    s.players[0].pw = 30;
    s.units[0].i = 24;
    s = play(play(s, "study", 6), "hire", 12, 4);
    s = next(next(play(s, "study", 7)));
    expect(hp(s, unit(s, 12)!)).toBe(12);
    expect(play(s, "move", 12, 15).units.at(-1)?.i).toBe(15);
  });
  it("score resolution", () => {
    const s = game();
    s.turn = 23;
    expect(next(play(s, "study", 2)).winner).toBe(0);
  });
});
