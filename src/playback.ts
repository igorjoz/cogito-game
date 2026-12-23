import { botTurn } from "./bot";
import {
  GameAction,
  GameState,
  getPlayerView,
  route,
  unit,
  dist,
  cells,
} from "./engine";
import { types } from "./data";

export type Step = {
  s: GameState;
  action: GameAction;
  path?: number[];
  label: string;
  focus: number;
};
export function botSequence(state: GameState) {
  const steps: Step[] = [];
  const result = botTurn(state, (before, a, after) => {
    const prev = getPlayerView(before, 0),
      next = getPlayerView(after, 0);
    const seen = (i: number) => prev.view.includes(i);
    let action = { ...a },
      focus = a.i,
      path: number[] | undefined,
      label = "";
    switch (a.k) {
      case "move": {
        const start = seen(a.i),
          end = next.view.includes(a.j);
        if (!start && !end) return;
        const full = route(before, a.i, a.j)?.path ?? [];
        // Never draw a line across unseen terrain.
        if (start && end && full.every(seen)) path = full;
        else action.i = action.j = end ? a.j : a.i;
        focus = action.j;
        label = end ? "Przemarsz rywala" : "Jednostka znika z pola widzenia";
        break;
      }
      case "attack":
      case "heal":
        if (!seen(a.j) && !seen(a.i)) return;
        if (!seen(a.i)) action.i = -1;
        if (!seen(a.j)) action.j = -1;
        focus = action.j >= 0 ? action.j : action.i;
        label = a.k === "attack" ? "Atak na Twoją jednostkę" : "Leczenie";
        break;
      case "mine":
      case "build":
      case "hire":
      case "take":
        if (!seen(a.i)) return;
        label = {
          mine: "Wydobycie",
          build: "Budowa",
          hire: "Rekrutacja",
          take: "Przejęcie akademii",
        }[a.k];
        break;
      case "end": {
        const healed = next.units.find(
          (u) => u.p === 0 && u.h > (unit(before, u.i)?.h ?? u.h),
        );
        if (!healed) return;
        focus = healed.i;
        label = "Regeneracja Twoich jednostek";
        break;
      }
      default:
        return;
    }
    steps.push({ s: { ...after, p: 0 }, action, path, label, focus });
  });
  return { steps, result };
}

// Estimate from public base stats, known land and visible blockers only.
export function threats(s: GameState, selected: number) {
  const v = getPlayerView(s),
    enemy = v.units.filter((u) => u.p !== s.p);
  const counts = cells.map(() => ({ now: 0, possible: 0 }));
  for (const u of enemy.some((u) => u.i === selected)
    ? enemy.filter((u) => u.i === selected)
    : enemy) {
    const { m, r } = types[u.t];
    const reach = new Map([[u.i, 0]]);
    for (let level = 0; level < m; level++)
      for (const [i, c] of reach) {
        if (c !== level) continue;
        for (const j of v.seen) {
          if (
            dist(i, j) !== 1 ||
            s.board[j] === "w" ||
            v.units.some((x) => x.i === j) ||
            v.towns.some((t) => t.i === j && t.capital && t.p === s.p)
          )
            continue;
          const n = c + (u.t !== 4 && "fm".includes(s.board[j]) ? 2 : 1);
          if (n <= m && n < (reach.get(j) ?? Infinity)) reach.set(j, n);
        }
      }
    for (const i of v.seen) {
      if (i === u.i) continue;
      if (dist(i, u.i) <= r) counts[i].now++;
      else if ([...reach.keys()].some((j) => dist(i, j) <= r))
        counts[i].possible++;
    }
  }
  return counts;
}
