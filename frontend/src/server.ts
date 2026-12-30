import { join } from "node:path";
const port = Number(Bun.argv[2] ?? Bun.env.FRONTEND_PORT ?? 3000);
const root = join(import.meta.dir, "..", "public");
Bun.serve({ port, async fetch(req) {
  const url = new URL(req.url);
  const filePath = url.pathname === "/" ? join(root, "index.html") : join(root, url.pathname.replace(/^\//, ""));
  const file = Bun.file(filePath);
  if (await file.exists()) return new Response(file);
  return new Response(Bun.file(join(root, "index.html")));
} });
console.log(`MetroMany frontend running at http://localhost:${port}`);
