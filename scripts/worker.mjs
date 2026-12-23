import {
  readFileSync,
  readdirSync,
  mkdirSync,
  writeFileSync,
  existsSync,
  copyFileSync,
} from "node:fs";
import { build } from "vite";
const files = {};
const types = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  svg: "image/svg+xml",
  woff: "font/woff",
  woff2: "font/woff2",
};
for (const path of readdirSync("dist", { recursive: true })) {
  if (path.startsWith("server") || path.startsWith(".")) continue;
  const type = types[path.split(".").at(-1)];
  if (type)
    files["/" + path.replaceAll("\\", "/")] = [
      type,
      readFileSync("dist/" + path, "base64"),
    ];
}
mkdirSync("dist/server", { recursive: true });
const entry = `import {roomApi} from "/src/rooms.ts";
const files=${JSON.stringify(files)};
export default {async fetch(request,env){
const path=new URL(request.url).pathname
if(path==="/api/rooms")return roomApi(request,env.DB)
const file=files[path==="/"?"/index.html":path]
if(!file)return new Response("404",{status:404})
return new Response(Uint8Array.from(atob(file[1]),c=>c.charCodeAt(0)),{headers:{"Content-Type":file[0],"X-Content-Type-Options":"nosniff","Cache-Control":path.startsWith("/assets/")?"public, max-age=31536000, immutable":"no-cache"}})
}}`;
await build({
  configFile: false,
  publicDir: false,
  plugins: [
    {
      name: "cogito-worker",
      resolveId(id) {
        if (id === "cogito-worker") return "\0cogito-worker";
      },
      load(id) {
        if (id === "\0cogito-worker") return entry;
      },
    },
  ],
  build: {
    target: "es2022",
    outDir: "dist/server",
    lib: { entry: "cogito-worker", formats: ["es"], fileName: () => "index.js" },
    rollupOptions: { input: "cogito-worker" },
  },
});
if (existsSync(".openai/hosting.json")) {
  mkdirSync("dist/.openai", { recursive: true });
  copyFileSync(".openai/hosting.json", "dist/.openai/hosting.json");
}
