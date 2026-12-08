import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { generateIcons } from "./pwa-icons.mjs";
import { renderWorker } from "./service-worker.mjs";
await generateIcons("out");
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const result = [];
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) result.push(...(await walk(p)));
    else result.push(p);
  }
  return result;
}
const files = (await walk("out"))
  .filter(
    (p) =>
      p.startsWith("out/_next/static/") ||
      [
        "out/index.html",
        "out/icon.svg",
        "out/manifest.webmanifest",
        "out/icon-192.png",
        "out/icon-512.png",
        "out/icon-maskable.png",
        "out/apple-touch-icon.png",
      ].includes(p),
  )
  .sort();
const hash = createHash("sha256");
for (const file of files) {
  hash.update(file);
  hash.update(await readFile(file));
}
const urls = files.map((p) =>
  p === "out/index.html" ? "/" : "/" + p.slice(4).replaceAll("\\", "/"),
);
const cache = "lexora-shell-" + hash.digest("hex").slice(0, 16);
await writeFile("out/sw.js", renderWorker(cache, urls));
console.log("Offline shell:", cache, urls.length, "assets");
