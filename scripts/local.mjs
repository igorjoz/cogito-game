import { readFileSync } from "node:fs";
export async function createLocalDB() {
  const { DatabaseSync } = await import("node:sqlite");
  const sql = new DatabaseSync(":memory:");
  sql.exec(readFileSync("drizzle/0000_fixed_vertigo.sql", "utf8"));
  return {
    prepare: (q) => ({
      bind: (...args) => ({
        first: async () => sql.prepare(q).get(...args),
        run: async () => ({ meta: sql.prepare(q).run(...args) }),
      }),
    }),
  };
}
export const localRooms = {
  name: "cogito-rooms",
  async configureServer(server) {
    const db = await createLocalDB();
    server.middlewares.use("/api/rooms", async (req, res) => {
      try {
        let body = "";
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 1024) {
            res.writeHead(413);
            res.end();
            return;
          }
        }
        const { roomApi } = await server.ssrLoadModule("/src/rooms.ts");
        const reply = await roomApi(
          new Request("http://" + req.headers.host + "/api/rooms", {
            method: req.method,
            headers: req.headers,
            body: body || undefined,
          }),
          db,
        );
        res.writeHead(reply.status, Object.fromEntries(reply.headers));
        res.end(await reply.text());
      } catch {
        res.writeHead(500);
        res.end();
      }
    });
  },
};
