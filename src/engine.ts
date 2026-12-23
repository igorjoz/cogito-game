import {
  types,
  terrain,
  tech,
  prerequisites,
  researchCosts,
  resourceAt,
} from "./data";
import { generateMap } from "./map";
export const cells = Array.from({ length: 121 }, (_, i) => i);
export const dist = (i: number, j: number) =>
  Math.max(
    Math.abs((i % 11) - (j % 11)),
    Math.abs(Math.floor(i / 11) - Math.floor(j / 11)),
  );
const near = (i: number) => cells.filter((j) => dist(i, j) === 1);
export type Unit = {
  id: number;
  p: number;
  i: number;
  t: number;
  h: number;
  moved: boolean;
  done: boolean;
};
export type Town = {
  i: number;
  p: number;
  level: number;
  xp: number;
  order: number;
  capital: boolean;
  grants: number[];
  sites: number[];
};
export type GameState = {
  seed: number;
  board: string;
  bot: boolean;
  players: {
    f: number;
    pw: number;
    stock: number[];
    tech: number[];
    seen: number[];
    memory: Record<number, number>;
  }[];
  units: Unit[];
  towns: Town[];
  mined: number[];
  turn: number;
  p: number;
  hold: number;
  bonus: boolean;
  studied: boolean;
  winner: number | null;
  // The player who gave up, if the match ended that way.
  resigned?: number;
  serial: number;
};
type Kind =
  | "move"
  | "attack"
  | "heal"
  | "take"
  | "mine"
  | "hire"
  | "study"
  | "end"
  | "build"
  | "grant"
  | "trade";
export type GameAction = { k: Kind; i: number; j: number };
const act = (k: Kind, i = -1, j = -1) => ({ k, i, j });
export const unit = (s: GameState, i: number) => s.units.find((u) => u.i === i);
export const town = (s: GameState, i: number) => s.towns.find((a) => a.i === i);
export const owner = (s: GameState, i: number) =>
  s.towns
    .filter((a) => a.p >= 0 && dist(i, a.i) <= 1)
    .sort((a, b) => a.order - b.order)[0];
const has = (s: GameState, p: number, t: number) =>
  s.players[p].tech.includes(t);
export const price = (s: GameState, t: number) =>
  researchCosts[t] - Number(!s.studied && s.players[s.p].f === 0);
export const mineCost = (s: GameState) => 2 - Number(has(s, s.p, 2));
export const buildCost = 2;
export const tradeValue = (s: GameState, r: number) =>
  1 + Number(has(s, s.p, 11)) + Number(s.players[s.p].f === 4 && r === 0);
export const hireCost = (s: GameState, t: number) =>
  types[t].c - Number((t === 1 || t === 2) && has(s, s.p, 12));
export const pendingGrant = (a: Town) => a.grants.length < a.level - 1;
export const built = (a: Town, t: number) =>
  a.sites.some((i) => resourceAt(i) === t);
export const revenue = (s: GameState, a: Town) => ({
  base:
    1 +
    a.level +
    Number(a.capital) +
    Number(a.capital && s.players[a.p].f === 5 && round(s) >= 4),
  automation: Number(has(s, a.p, 3)),
  grants: a.grants.filter((g) => g === 1).length,
  lab: built(a, 0) ? 1 + Number(has(s, a.p, 10)) : 0,
});
export const townIncome = (s: GameState, a: Town) =>
  Object.values(revenue(s, a)).reduce((sum, n) => sum + n, 0);
export const speed = (s: GameState, p: number, t: number) =>
  types[t].m +
  Number(t === 0 && has(s, p, 1)) +
  Number(t >= 3 && has(s, p, 15));
export const strength = (s: GameState, p: number, t: number) =>
  types[t].a + Number(t >= 3 && has(s, p, 14));
export function restoreGame(s: GameState) {
  s.seed ??= 0;
  s.bot ??= false;
  s.board ??= terrain;
  for (const player of s.players) player.stock ??= [0, 0];
  for (const a of s.towns) {
    a.sites ??= [];
    a.grants ??= [];
  }
  return s;
}
export const income = (s: GameState, p: number) =>
  s.towns.filter((a) => a.p === p).reduce((n, a) => n + townIncome(s, a), 0);
export const score = (s: GameState, p: number) =>
  s.towns.filter((a) => a.p === p).reduce((n, a) => n + 5 + 5 * a.level, 0) +
  4 * s.players[p].tech.length +
  (unit(s, 60)?.p === p ? 10 : 0);
export const hp = (s: GameState, u: Unit) =>
  types[u.t].h + (u.t >= 3 && has(s, u.p, 7) ? 3 : 0);
export const round = (s: GameState) => Math.floor(s.turn / 2) + 1;
export const visible = (s: GameState, p = s.p) =>
  cells.filter(
    (i) =>
      owner(s, i)?.p === p ||
      s.units.some(
        (u) =>
          u.p === p &&
          dist(u.i, i) <=
            2 + Number(s.players[p].f === 1) + Number(has(s, p, 9)),
      ),
  );
function remember(s: GameState) {
  s.players.forEach((v, p) => {
    const view = visible(s, p);
    v.seen = [...new Set([...v.seen, ...view])];
    for (const a of s.towns) if (view.includes(a.i)) v.memory[a.i] = a.p;
  });
}
export function getPlayerView(s: GameState, p = s.p) {
  const view = visible(s, p),
    v = s.players[p];
  return {
    view,
    seen: v.seen,
    units: s.units.filter((u) => view.includes(u.i)),
    towns: s.towns
      .filter((a) => v.seen.includes(a.i))
      .map((a) =>
        view.includes(a.i)
          ? a
          : {
              ...a,
              p: v.memory[a.i],
              level: 1,
              xp: 0,
              order: 0,
              sites: [],
              grants: [],
            },
      ),
  };
}
function spawn(s: GameState, p: number, i: number, t: number, done = true) {
  const u = { id: ++s.serial, p, i, t, h: 0, moved: false, done };
  u.h = hp(s, u);
  s.units.push(u);
}
export function createGame({
  first,
  second,
  seed = 0,
  bot = false,
}: {
  seed?: number;
  bot?: boolean;
  first: number;
  second: number;
}): GameState {
  const s: GameState = {
    seed,
    board: generateMap(seed),
    bot,
    players: [first, second].map((f) => ({
      f,
      pw: 5,
      stock: [0, 0],
      tech: [],
      seen: [],
      memory: {},
    })),
    units: [],
    towns: [12, 108, 16, 104, 56, 64].map((i, n) => ({
      i,
      p: n < 2 ? n : -1,
      level: 1,
      xp: 0,
      capital: n < 2,
      sites: [],
      grants: [],
      order: n,
    })),
    mined: [],
    p: 0,
    turn: 0,
    hold: 0,
    bonus: true,
    studied: false,
    winner: null,
    serial: 6,
  };
  spawn(s, 0, 12, 1, false);
  spawn(s, 1, 108, 1, false);
  remember(s);
  return s;
}
const pass = (s: GameState, p: number, i: number) =>
  s.board[i] !== "w" &&
  (s.board[i] !== "m" || has(s, p, 0)) &&
  !(town(s, i)?.capital && town(s, i)?.p !== p);
function moves(
  s: GameState,
  u: Unit,
  view: number[],
  parents?: Map<number, number>,
  costs?: Map<number, number>,
) {
  const cost = new Map([[u.i, 0]]),
    queue = [u.i];
  for (const i of queue)
    for (const j of near(i)) {
      if (!view.includes(j) || unit(s, j) || !pass(s, u.p, j)) continue;
      const n =
        cost.get(i)! +
        (u.t !== 4 &&
        (s.board[j] === "m" || (s.board[j] === "f" && !has(s, u.p, 8)))
          ? 2
          : 1);
      if (n <= speed(s, u.p, u.t) && n < (cost.get(j) ?? 99)) {
        cost.set(j, n);
        parents?.set(j, i);
        costs?.set(j, n);
        queue.push(j);
      }
    }
  cost.delete(u.i);
  return [...cost.keys()];
}
export function route(s: GameState, from: number, to: number) {
  const u = unit(s, from),
    parents = new Map<number, number>(),
    costs = new Map<number, number>();
  if (!u || !moves(s, u, visible(s, u.p), parents, costs).includes(to)) return;
  const path = [to];
  while (path[0] !== from) path.unshift(parents.get(path[0])!);
  return { path, cost: costs.get(to)! };
}
function damage(s: GameState, u: Unit, v: Unit, counter = false) {
  const defense =
    types[v.t].d +
    Number(has(s, v.p, 13) && owner(s, v.i)?.p === v.p) +
    Number(s.board[v.i] === "f") +
    Number(town(s, v.i)?.p === v.p && has(s, v.p, 5)) +
    Number(
      s.units.some((x) => x.t === 3 && x.p === v.p && dist(x.i, v.i) === 1),
    );
  const bonus =
    !counter && s.players[u.p].f === 3 && s.bonus && u.moved ? 2 : 0;
  return Math.max(
    1,
    Math.ceil(
      (strength(s, u.p, u.t) +
        bonus +
        2 * Number(u.t === 7 && v.h < hp(s, v)) -
        defense) /
        (counter ? 2 : 1),
    ),
  );
}
export function forecast(s: GameState, i: number, j: number) {
  const u = unit(s, i)!,
    v = unit(s, j)!,
    hit = damage(s, u, v);
  return [
    hit,
    hit < v.h && dist(i, j) <= types[v.t].r ? damage(s, v, u, true) : 0,
  ];
}
export function getLegalActions(s: GameState, p = s.p) {
  if (s.winner !== null || p !== s.p) return [];
  const list: GameAction[] = [act("end")],
    v = s.players[p],
    view = visible(s);
  for (const t of [0, 1]) if (v.stock[t] > 0) list.push(act("trade", t));
  for (const a of s.towns)
    if (a.p === p && pendingGrant(a))
      list.push(act("grant", a.i, 0), act("grant", a.i, 1));
  for (let t = 0; t < tech.length; t++)
    if (
      !has(s, p, t) &&
      prerequisites[t].every((id) => has(s, p, id)) &&
      v.pw >= price(s, t)
    )
      list.push(act("study", t));
  for (const i of cells) {
    const a = owner(s, i),
      r = resourceAt(i);
    if (
      a?.p === p &&
      s.mined.includes(i) &&
      !built(a, r) &&
      v.stock[r] > 0 &&
      v.pw >= buildCost
    )
      list.push(act("build", i));
    if (
      s.board[i] === "*" &&
      a?.p === p &&
      a.level < 3 &&
      !s.mined.includes(i) &&
      v.pw >= mineCost(s)
    )
      list.push(act("mine", i));
    if (town(s, i)?.p === p && !unit(s, i))
      for (const t of [0, 1, 2, 3 + v.f])
        if (v.pw >= hireCost(s, t) && (t < 2 || has(s, p, t === 2 ? 4 : 6)))
          list.push(act("hire", i, t));
  }
  for (const u of s.units.filter((u) => u.p === p && !u.done)) {
    const i = u.i,
      a = town(s, i);
    if (!u.moved) {
      if (a && !a.capital && a.p !== p) list.push(act("take", i));
      for (const j of moves(s, u, view)) list.push(act("move", i, j));
    }
    for (const v of s.units)
      if (view.includes(v.i) && dist(i, v.i) <= types[u.t].r && i !== v.i) {
        if (v.p !== p) list.push(act("attack", i, v.i));
        else if (u.t === 5 && v.h < hp(s, v)) list.push(act("heal", i, v.i));
      }
  }
  return list;
}
function finish(s: GameState) {
  for (const fn of [
    score,
    (s: GameState, p: number) => s.players[p].tech.length,
    (s: GameState, p: number) =>
      s.units.reduce((n, u) => n + (u.p === p ? u.h : 0), 0),
  ]) {
    const diff = fn(s, 0) - fn(s, 1);
    if (diff) {
      s.winner = diff > 0 ? 0 : 1;
      return;
    }
  }
  s.winner = -1;
}
export function resign(state: GameState, p: number) {
  if (state.winner !== null) throw Error("Mecz już się zakończył");
  if (p !== 0 && p !== 1) throw Error("Nieznany gracz");
  const s = structuredClone(state);
  s.winner = 1 - p;
  s.resigned = p;
  return s;
}
export function applyAction(state: GameState, { k, i, j }: GameAction) {
  if (!getLegalActions(state).some((a) => a.k === k && a.i === i && a.j === j))
    throw Error("Niedozwolona akcja");
  const s = structuredClone(state),
    p = s.p,
    v = s.players[p],
    u = unit(s, i)!,
    target = unit(s, j)!,
    before = unit(s, 60)?.id;
  switch (k) {
    case "grant":
      town(s, i)!.grants.push(j);
      if (j === 0) v.pw += 3;
      break;
    case "trade":
      v.stock[i]--;
      v.pw += tradeValue(s, i);
      break;
    case "build":
      owner(s, i)!.sites.push(i);
      v.pw -= buildCost;
      v.stock[resourceAt(i)]--;
      break;
    case "study":
      v.pw -= price(s, i);
      s.studied = true;
      v.tech.push(i);
      if (i === 7)
        s.units.filter((x) => x.p === p && x.t >= 3).forEach((x) => (x.h += 3));
      break;
    case "mine": {
      const a = owner(s, i)!;
      s.mined.push(i);
      v.pw -= mineCost(s);
      v.stock[resourceAt(i)]++;
      if (++a.xp === 2) {
        a.level++;
        a.xp = 0;
      }
      break;
    }
    case "take":
      Object.assign(town(s, i)!, { p, order: ++s.serial });
      u.done = true;
      break;
    case "hire":
      spawn(s, p, i, j);
      v.pw -= hireCost(s, j);
      break;
    case "move":
      u.i = j;
      u.moved = true;
      break;
    case "heal":
      target.h = Math.min(hp(s, target), target.h + 3);
      u.done = true;
      break;
    case "attack": {
      const [hit, ret] = forecast(s, i, j);
      target.h -= hit;
      u.h -= ret;
      u.done = true;
      if (u.moved) s.bonus = false;
      if (u.t === 6 && target.h > 0) {
        const dest =
          j +
          Math.sign((j % 11) - (i % 11)) +
          11 * Math.sign(Math.floor(j / 11) - Math.floor(i / 11));
        if (near(j).includes(dest) && !unit(s, dest) && pass(s, target.p, dest))
          target.i = dest;
      }
      s.units = s.units.filter((x) => x.h > 0);
      break;
    }
    case "end": {
      if (s.turn === 23) {
        finish(s);
        break;
      }
      s.turn++;
      s.p = 1 - p;
      s.studied = false;
      s.bonus = true;
      if (unit(s, 60)?.p === s.p && ++s.hold === 2) {
        s.winner = s.p;
        break;
      }
      if (s.turn >= 2) s.players[s.p].pw += income(s, s.p);
      for (const x of s.units)
        if (x.p === s.p) {
          x.done = x.moved = false;
          const a = owner(s, x.i);
          if (a?.p === x.p)
            x.h = Math.min(
              hp(s, x),
              x.h +
                2 * Number(s.players[x.p].f === 2) +
                2 * Number(built(a, 1)),
            );
        }
    }
  }
  if (unit(s, 60)?.id !== before) s.hold = 0;
  remember(s);
  return s;
}
