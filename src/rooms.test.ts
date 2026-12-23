import { it, expect } from "vitest";
import { roomApi, limited, type Reply } from "./rooms";
// @ts-expect-error: plain JS helper shared with the dev server.
import { createLocalDB } from "../scripts/local.mjs";

const db = await createLocalDB();
async function call(body: object, ip = "10.0.0.1") {
  const r = await roomApi(
    new Request("http://test/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": ip },
      body: JSON.stringify(body),
    }),
    db,
  );
  return {
    status: r.status,
    body: (await r.json()) as Reply & { error?: string },
  };
}
async function room(ip: string) {
  const host = (await call({ op: "create", f: 0 }, ip)).body;
  const guest = (await call({ op: "join", f: 5, code: host.code }, ip)).body;
  return { host, guest, code: host.code };
}

it("limits room creation per client", async () => {
  for (let n = 0; n < 8; n++)
    expect((await call({ op: "create", f: 0 }, "10.0.0.9")).status).toBe(200);
  const blocked = await call({ op: "create", f: 0 }, "10.0.0.9");
  expect(blocked.status).toBe(429);
  expect(blocked.body.error).toMatch(/Za dużo/);
  expect((await call({ op: "create", f: 0 }, "10.0.0.10")).status).toBe(200);
});

it("limits requests in a sliding window", () => {
  for (let n = 0; n < 3; n++) expect(limited("t", 3, 1000, n)).toBe(false);
  expect(limited("t", 3, 1000, 999)).toBe(true);
  expect(limited("t", 3, 1000, 1001)).toBe(false);
});

it("shows the waiting player their own side of the board", async () => {
  const { guest } = await room("10.0.0.2");
  expect(guest.phase).toBe("wait");
  expect(guest.seat).toBe(1);
  const s = guest.game!;
  expect(s.p).toBe(1);
  expect(s.units.every((u) => u.p === 1)).toBe(true);
  expect(s.players[0]).toMatchObject({ pw: 0, tech: [], seen: [] });
  expect(s.players[1].seen.length).toBeGreaterThan(0);
  expect(s.board).toMatch(/\./);
  expect(guest.actions).toBeUndefined();
});

it("lets either player resign at any time", async () => {
  const { host, guest, code } = await room("10.0.0.3");
  // The guest gives up during the host's turn.
  const done = await call(
    { op: "resign", code, token: guest.token },
    "10.0.0.3",
  );
  expect(done.body.phase).toBe("finished");
  expect(done.body.game).toMatchObject({ winner: 0, resigned: 1 });
  const seen = await call({ op: "poll", code, token: host.token }, "10.0.0.3");
  expect(seen.body.game?.winner).toBe(0);
  const again = await call(
    { op: "resign", code, token: host.token },
    "10.0.0.3",
  );
  expect(again.status).toBe(409);
  const outsider = await call({ op: "resign", code, token: "x" }, "10.0.0.3");
  expect(outsider.status).toBe(403);
});

it("does not resign a room nobody joined", async () => {
  const host = (await call({ op: "create", f: 0 }, "10.0.0.4")).body;
  const r = await call(
    { op: "resign", code: host.code, token: host.token },
    "10.0.0.4",
  );
  expect(r.status).toBe(409);
});
