import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname, sep } from "node:path";

// Inventory of hand-written source only. Generated specs, build output, and
// lockfiles are excluded on purpose: the count is a report, not a CI gate.
const root = process.cwd();
const roots = ["src", "prisma", "tests", "e2e", "scripts"];
const included = new Set([".ts", ".tsx", ".js", ".mjs", ".css", ".prisma", ".py"]);
let total = 0;
let files = 0;
const groups = {};
function walk(directory) {
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path);
    else if (included.has(extname(name))) {
      const content = readFileSync(path, "utf8");
      const lines = content === "" ? 0 : content.replace(/\n$/, "").split("\n").length;
      total += lines;
      files++;
      const group = path.slice(root.length + 1).split(sep)[0] || "root";
      groups[group] = (groups[group] || 0) + lines;
    }
  }
}
for (const dir of roots) { const full = join(root, dir); if (existsSync(full)) walk(full); }
console.log(`Gatherly source inventory: ${total.toLocaleString()} lines across ${files} files`);
for (const [group, lines] of Object.entries(groups).sort((a, b) => b[1] - a[1])) {
  console.log(`${group.padEnd(18)} ${lines.toLocaleString().padStart(8)}`);
}
