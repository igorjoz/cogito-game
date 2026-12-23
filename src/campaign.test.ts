import { it, expect } from "vitest";
import { createGame, getLegalActions, applyAction } from "./engine";
import { generateMap } from "./map";
import { botTurn } from "./bot";
it("preserves mirrored routes and capitals for 500 maps", () => {
  const unique = new Set();
  for (let n = 1; n <= 500; n++) {
    const map = generateMap(n);
    expect(map).toHaveLength(121);
    expect(map).toBe([...map].reverse().join(""));
    for (let i = 1; i < 10; i++) expect(map[i * 12]).toMatch(/[.*]/);
    expect(map.split("w")).toHaveLength(7);
    unique.add(map);
  }
  expect(unique.size).toBeGreaterThan(490);
});
it("finishes simulated matches across all faction pairings", () => {
  const wins = Array(6).fill(0);
  for (const seed of [0, 53, 394, 768])
    for (let first = 0; first < 6; first++)
      for (let second = 0; second < 6; second++)
        if (first !== second) {
          let s = createGame({ first, second, seed });
          for (let i = 0; i < 24 && s.winner === null; i++) s = botTurn(s);
          expect(s.winner).not.toBeNull();
          expect(getLegalActions(s)).toEqual([]);
          expect(
            s.players.every((v) => v.pw >= 0 && v.stock.every((q) => q >= 0)),
          ).toBe(true);
          if (s.winner! >= 0) wins[s.players[s.winner!].f]++;
        }
  console.log("Zwycięstwa w 120 symulacjach", wins);
}, 40000);
it("a bot can win against a passing player", () => {
  let s = createGame({ first: 0, second: 4, bot: true });
  while (s.winner === null) {
    s = applyAction(s, { k: "end", i: -1, j: -1 });
    if (s.winner === null) s = botTurn(s);
  }
  expect(s.winner).toBe(1);
});
