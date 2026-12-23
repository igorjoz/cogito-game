import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
export const rooms = sqliteTable(
  "rooms",
  {
    code: text("code").primaryKey(),
    host: text("host").notNull(),
    guest: text("guest"),
    version: integer("version").notNull(),
    expires: integer("expires").notNull(),
    state: text("state").notNull(),
  },
  (t) => [index("expiry").on(t.expires)],
);
