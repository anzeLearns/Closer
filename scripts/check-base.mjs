import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const html = readFileSync("dist/index.html", "utf8");
const paths = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(
  (match) => match[1],
);
assert(paths.length >= 3, "Expected JS, CSS and favicon assets");
for (const path of paths)
  assert(path.startsWith("/Closer/"), `Invalid Pages asset path: ${path}`);
assert(readdirSync("dist/assets").some((file) => file.endsWith(".js")));
console.log("Verified dist/index.html and all asset references use /Closer/.");
