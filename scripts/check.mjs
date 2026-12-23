import server from "../dist/server/index.js";
import { createLocalDB } from "./local.mjs";
import assert from "node:assert/strict";
const env = { DB: await createLocalDB() };
const url = "https://example.test/";
const get = (path) => server.fetch(new Request(url + path), env);
const page = await (await get("")).text();
assert.match(page, /Cogito/);
for (const m of page.matchAll(/(?:src|href)="\/(.*?)"/g)) {
  const r = await get(m[1]);
  assert.equal(r.status, 200);
  assert.ok((await r.arrayBuffer()).byteLength);
}
async function call(body, status = 200) {
  const r = await server.fetch(
    new Request(url + "api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
    env,
  );
  assert.equal(r.status, status);
  return r.json();
}
const host = await call({ op: "create", f: 2, random: true });
const code = host.code;
const guest = await call({ op: "join", f: 1, code });
assert.equal(guest.phase, "wait");
assert.equal(guest.game.p, 1);
assert.ok(guest.game.units.every((u) => u.p === 1));
await call({ op: "poll", code, token: "invalid" }, 403);
let session = await call({ op: "poll", code, token: host.token });
assert.equal(session.game.units.length, 1);
assert.equal(session.game.players[1].seen.length, 0);
const end = {
  op: "move",
  code,
  version: session.version,
  token: host.token,
  move: { k: "end", i: -1, j: -1 },
};
await call({ ...end, token: guest.token }, 403);
await call({ ...end, move: { k: "mine", i: 108, j: -1 } }, 400);
let next = await call(end);
assert.equal(next.phase, "wait");
await call(end, 409);
for (let n = 1; n < 24; n++) {
  next = await call({
    ...end,
    version: next.version,
    token: n % 2 ? guest.token : host.token,
  });
}
assert.equal(next.phase, "finished");
assert.equal(next.game.winner, -1);
console.log("Worker OK: assets, room, views, validation, 24 turns");
