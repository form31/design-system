import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
const { PNG } = createRequire(process.cwd() + "/x.js")("playwright-core/lib/utilsBundle");
for (const f of readdirSync(process.argv[2], { recursive: true }).filter((n) => n.endsWith("-actual.png"))) {
  const a = PNG.sync.read(readFileSync(`${process.argv[2]}/${f}`));
  const e = PNG.sync.read(readFileSync(`${process.argv[2]}/${f.replace("-actual", "-expected")}`));
  const cells = {}; let far = 0, n = 0, sample = [];
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) {
    const i = (y * a.width + x) * 4, d = Math.max(...[0, 1, 2].map((c) => Math.abs(a.data[i + c] - e.data[i + c])));
    if (d > 40) { n++; if (d > 120) far++; const k = `${Math.floor(x / 100) * 50},${Math.floor(y / 48) * 24}`; cells[k] = (cells[k] || 0) + 1; if (sample.length < 6) sample.push([x / 2, y / 2, [...a.data.slice(i, i + 3)], [...e.data.slice(i, i + 3)]]); }
  }
  console.log("WHERE", f, a.width, a.height, n, far, JSON.stringify(Object.entries(cells).sort((p, q) => q[1] - p[1]).slice(0, 14)), JSON.stringify(sample));
}
