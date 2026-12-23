import {
  applyAction,
  createGame,
  getLegalActions,
  getPlayerView,
  GameState,
  GameAction,
  forecast,
  resign,
} from "./engine";
import { factions } from "./data";
type Row = {
  code: string;
  host: string;
  guest: string | null;
  version: number;
  expires: number;
  state: string;
};
type Stmt = {
  bind: (...args: (string | number | null)[]) => Stmt;
  first: () => Promise<Row | null>;
  run: () => Promise<{ meta: { changes: number } }>;
};
export type Database = { prepare: (query: string) => Stmt };
export type Session = { code: string; token: string };
export type Reply = Session & {
  version: number;
  // 0 for the host, 1 for the guest.
  seat: number;
  phase: "wait" | "turn" | "finished" | "lobby";
  game?: GameState;
  actions?: GameAction[];
  hits?: Record<string, number[]>;
};
const send = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const invalid = (error: string, status = 400) => send({ error }, status);
const busy = () =>
  Response.json(
    { error: "Za dużo żądań. Odczekaj chwilę i spróbuj ponownie." },
    {
      status: 429,
      headers: { "Cache-Control": "no-store", "Retry-After": "60" },
    },
  );
const expires = () => Date.now() + 86400000;
// A room nobody joined is dropped sooner, so abandoned lobbies free their slot.
const lobbyExpires = () => Date.now() + 3600000;
const limits = new Map<string, number[]>();
// Sliding-window limit per client and bucket, kept in memory.
export function limited(
  key: string,
  max: number,
  windowMs: number,
  now = Date.now(),
) {
  const recent = (limits.get(key) ?? []).filter((t) => t > now - windowMs);
  const blocked = recent.length >= max;
  if (!blocked) recent.push(now);
  limits.set(key, recent);
  if (limits.size > 5000)
    for (const [k, list] of limits)
      if (!list.length || list[list.length - 1] <= now - 3600000)
        limits.delete(k);
  return blocked;
}
// What player `me` may see: their own view of the board, with `p` set to `me`
// so the client draws it from their side, also during the opponent's turn.
function mask(s: GameState, me: number): GameState {
  const v = getPlayerView(s, me);
  return {
    ...s,
    p: me,
    units: v.units,
    towns: v.towns,
    mined: s.mined.filter((i) => v.view.includes(i)),
    seed: 0,
    board: [...s.board].map((t, i) => (v.seen.includes(i) ? t : ".")).join(""),
    players: s.players.map((a, p) =>
      p === me
        ? a
        : { ...a, stock: [0, 0], pw: 0, tech: [], seen: [], memory: {} },
    ),
  };
}
function snapshot(row: Row, token: string): Reply {
  const { code, version } = row,
    seat = token === row.host ? 0 : 1,
    base = { code, token, version, seat };
  if (!row.guest) return { ...base, phase: "lobby" };
  const s = JSON.parse(row.state) as GameState;
  if (s.winner !== null) return { ...base, phase: "finished", game: s };
  if (s.p !== seat) return { ...base, phase: "wait", game: mask(s, seat) };
  const actions = getLegalActions(s),
    hits: Record<string, number[]> = {};
  for (const a of actions)
    if (a.k === "attack") hits[a.i + "-" + a.j] = forecast(s, a.i, a.j);
  return { ...base, phase: "turn", game: mask(s, seat), actions, hits };
}
export async function roomApi(req: Request, db: Database) {
  if (
    req.method !== "POST" ||
    req.headers.get("content-type") !== "application/json"
  )
    return invalid("Wymagany JSON", 405);
  if (
    req.headers.get("origin") &&
    req.headers.get("origin") !== new URL(req.url).origin
  )
    return invalid("Niedozwolone źródło", 403);
  // serve.mjs sets this header from the proxy; on Cloudflare it is the client IP.
  const client = req.headers.get("cf-connecting-ip") || "local";
  if (limited("all:" + client, 240, 60000)) return busy();
  if (Number(req.headers.get("content-length")) > 1024)
    return invalid("Za duże żądanie", 413);
  const raw = await req.text();
  if (raw.length > 1024) return invalid("Za duże żądanie", 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return invalid("Błędne dane");
  }
  if (!body || typeof body !== "object") return invalid("Błędne dane");
  const { op, code, token, f, random, move, version } = body;
  if (["create", "join"].includes(op) && (!Number.isInteger(f) || !factions[f]))
    return invalid("Wybierz lud");
  if (op === "create") {
    if (limited("create:" + client, 8, 600000)) return busy();
    await db
      .prepare("DELETE FROM rooms WHERE expires <= ?")
      .bind(Date.now())
      .run();
    const row: Row = {
      code: crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase(),
      host: crypto.randomUUID(),
      guest: null,
      version: 0,
      expires: lobbyExpires(),
      state: JSON.stringify({
        first: f,
        seed: random === true ? 1 + Math.floor(Math.random() * 999999) : 0,
      }),
    };
    const result = await db
      .prepare(
        "INSERT INTO rooms (code,host,version,expires,state) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM rooms)<2000",
      )
      .bind(row.code, row.host, 0, row.expires, row.state)
      .run();
    if (!result.meta.changes) return invalid("Brak wolnych pokoi", 503);
    return send(snapshot(row, row.host));
  }
  if (typeof code !== "string" || !/^([A-F0-9]{10})$/.test(code))
    return invalid("Kod musi mieć 10 znaków");
  const row = await db
    .prepare("SELECT * FROM rooms WHERE code=? AND expires>?")
    .bind(code, Date.now())
    .first();
  if (!row) return invalid("Pokój nie istnieje lub wygasł", 404);
  let key = token;
  if (op === "join") {
    if (row.guest) return invalid("Pokój zajęty", 409);
    const cfg = JSON.parse(row.state);
    if (cfg.first === f)
      return invalid("Gospodarz wybrał ten lud. Wybierz inny.");
    key = row.guest = crypto.randomUUID();
    row.state = JSON.stringify(createGame({ ...cfg, second: f }));
  } else {
    if (
      typeof token !== "string" ||
      (token !== row.host && token !== row.guest)
    )
      return invalid("Brak dostępu do pokoju", 403);
    if (op === "poll") return send(snapshot(row, token));
    if (!row.guest) return invalid("Rywal jeszcze nie dołączył", 409);
    const s = JSON.parse(row.state) as GameState;
    if (s.winner !== null) return invalid("Mecz już się zakończył", 409);
    if (op === "resign")
      // Allowed in either player's turn, so no version check.
      row.state = JSON.stringify(resign(s, token === row.host ? 0 : 1));
    else {
      if (op !== "move" || !move || version !== row.version)
        return invalid("Odśwież stan pokoju", 409);
      if ((s.p === 0 ? row.host : row.guest) !== token)
        return invalid("Trwa tura przeciwnika", 403);
      try {
        row.state = JSON.stringify(applyAction(s, move));
      } catch {
        return invalid("Niedozwolona akcja");
      }
    }
  }
  const result = await db
    .prepare(
      "UPDATE rooms SET guest=?,state=?,expires=?,version=version+1 WHERE code=? AND version=?",
    )
    .bind(row.guest, row.state, expires(), code, row.version)
    .run();
  if (!result.meta.changes)
    return invalid("Stan pokoju się zmienił. Odśwież grę.", 409);
  row.version++;
  return send(snapshot(row, key));
}
