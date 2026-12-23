// Runs the built Worker (dist/server/index.js) on Node with a file-backed SQLite
// database in place of D1. Usage: node scripts/serve.mjs
// Env: PORT (default 3040), HOST (default 127.0.0.1), DB_FILE (default data/cogito.db)
import { createServer } from "node:http";
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT ?? 3040);
const host = process.env.HOST ?? "127.0.0.1";
const file = process.env.DB_FILE ?? join(root, "data/cogito.db");

mkdirSync(dirname(file), { recursive: true });
const sql = new DatabaseSync(file);
sql.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
sql.exec("CREATE TABLE IF NOT EXISTS _migrations (tag TEXT PRIMARY KEY)");
const journal = JSON.parse(
  readFileSync(join(root, "drizzle/meta/_journal.json"), "utf8"),
);
for (const { tag } of journal.entries) {
  if (sql.prepare("SELECT 1 FROM _migrations WHERE tag = ?").get(tag)) continue;
  const text = readFileSync(join(root, "drizzle", tag + ".sql"), "utf8");
  sql.exec("BEGIN");
  try {
    for (const part of text.split("--> statement-breakpoint"))
      if (part.trim()) sql.exec(part);
    sql.prepare("INSERT INTO _migrations (tag) VALUES (?)").run(tag);
    sql.exec("COMMIT");
  } catch (e) {
    sql.exec("ROLLBACK");
    throw e;
  }
  console.log("Applied migration", tag);
}

// Minimal D1-compatible surface used by src/rooms.ts.
const DB = {
  prepare: (q) => ({
    bind: (...args) => ({
      first: async () => sql.prepare(q).get(...args) ?? null,
      run: async () => ({ meta: sql.prepare(q).run(...args) }),
    }),
  }),
};

const { default: worker } = await import(join(root, "dist/server/index.js"));

createServer(async (req, res) => {
  try {
    let body = "";
    if (req.method !== "GET" && req.method !== "HEAD") {
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 1024) {
          res.writeHead(413).end();
          return;
        }
      }
    }
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers))
      if (typeof v === "string") headers.set(k, v);
    // The rate limit keys on this header. Caddy (no trusted_proxies) replaces
    // X-Forwarded-For with the real client IP; never trust a client-sent value.
    const forwarded = req.headers["x-forwarded-for"];
    headers.set(
      "cf-connecting-ip",
      (typeof forwarded === "string" && forwarded.split(",").at(-1).trim()) ||
        req.socket.remoteAddress ||
        "unknown",
    );
    const proto = req.headers["x-forwarded-proto"] ?? "http";
    const reply = await worker.fetch(
      new Request(`${proto}://${req.headers.host}${req.url}`, {
        method: req.method,
        headers,
        body: body || undefined,
      }),
      { DB },
    );
    res.writeHead(reply.status, Object.fromEntries(reply.headers));
    res.end(Buffer.from(await reply.arrayBuffer()));
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(port, host, () =>
  console.log(`Cogito listening on http://${host}:${port}`),
);
