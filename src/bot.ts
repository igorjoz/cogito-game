import {
  applyAction,
  GameState,
  GameAction,
  getLegalActions,
  getPlayerView,
  dist,
  unit,
  forecast,
  round,
} from "./engine";
import { resourceAt } from "./data";
export function botTurn(
  state: GameState,
  observe?: (before: GameState, a: GameAction, after: GameState) => void,
) {
  let s = state;
  function commit(a: GameAction) {
    const before = s;
    s = applyAction(before, a);
    observe?.(before, a, s);
  }
  const p = s.p;
  // Rank only visible objectives and the actions the rules allow.
  for (let step = 0; step < 80 && s.winner === null; step++) {
    const view = getPlayerView(s),
      own = view.units.filter((u) => u.p === p),
      enemy = view.units.filter((u) => u.p !== p);
    const guard = own.some((u) => u.i === 60);
    const outposts = view.towns.filter((t) => !t.capital && t.p !== p);
    const priorities = [2, 3, 6, 4, 12, 14, 7, 0, 8, 1, 9, 11, 10, 5, 13, 15];
    const ranked = getLegalActions(s)
      .map((a) => {
        let value = 0;
        const { i, j, k } = a;
        switch (k) {
          case "attack": {
            const [hit, ret] = forecast(s, i, j);
            value =
              150 +
              hit -
              ret +
              (hit >= unit(s, j)!.h ? 20 : 0) +
              (j === 60 ? 40 : 0);
            break;
          }
          case "take":
            value = 144;
            break;
          case "heal":
            value = 130;
            break;
          case "grant":
            value = j === (round(s) < 9 ? 1 : 0) ? 110 : 0;
            break;
          case "move": {
            if (i === 60) break;
            const t = unit(s, i)!;
            const point = outposts
              .filter((t) => !own.some((x) => x.i === t.i))
              .sort((a, b) => dist(i, a.i) - dist(i, b.i))[0];
            const target =
              point &&
              (guard || t.t === 0 || dist(point.i, i) < dist(i, 60) - 1)
                ? point.i
                : 60;
            const progress = dist(i, target) - dist(j, target);
            const engage = enemy.some((e) => dist(j, e.i) <= 1);
            value =
              j === 60
                ? 125
                : j === target
                  ? 110
                  : progress >= 0
                    ? 55 + progress * 4 + (engage ? 10 : 0) - dist(j, 60) * 0.4
                    : 0;
            break;
          }
          case "mine":
            value = s.players[p].tech.includes(2) ? 42 : 24;
            break;
          case "build":
            value = resourceAt(i) === 0 && round(s) < 10 ? 41 : 11;
            break;
          case "study":
            value = 37 - priorities.indexOf(i);
            break;
          case "trade":
            value = 4;
            break;
          case "hire":
            value =
              own.length < 4
                ? j >= 3
                  ? 50
                  : j === 1
                    ? 48
                    : j === 2
                      ? 47
                      : own.length < 2
                        ? 45
                        : 13
                : 9;
            break;
          case "end":
            value = 1;
        }
        return { a, value };
      })
      .sort((a, b) => b.value - a.value);
    if (ranked[0].a.k === "end") break;
    commit(ranked[0].a);
  }
  if (s.winner === null) commit({ k: "end", i: -1, j: -1 });
  return s;
}
