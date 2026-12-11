// Score the ant identifier on eval/testset.json (labelled iNaturalist photos).
//
//   node eval/run-eval.mjs                       # estimate only, makes no API calls
//   node eval/run-eval.mjs --yes                 # run baseline (photo only)
//   node eval/run-eval.mjs --yes --context       # + date and place
//   node eval/run-eval.mjs --yes --references    # + labelled example photos
//   node eval/run-eval.mjs --yes --limit 3       # 3 photos per species (quick check)
//
// Needs ANTHROPIC_API_KEY in .env. Each run writes eval/results/<setup>-<time>.json.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import { identifyPhoto, IdentifyError } from "../server/identify.js";

try {
  process.loadEnvFile();
} catch {
  /* no .env */
}

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const val = (f, d) => (args.includes(f) ? Number(args[args.indexOf(f) + 1]) : d);
const useContext = flag("--context");
const useReferences = flag("--references");
const perSpecies = val("--limit", Infinity);
const concurrency = val("--concurrency", 3);
const setup = ["baseline", useContext && "context", useReferences && "references"].filter(Boolean).join("+");

const all = JSON.parse(fs.readFileSync(path.join(here, "testset.json"), "utf8"));
const seen = {};
const items = all.filter((t) => (seen[t.species_key] = (seen[t.species_key] || 0) + 1) <= perSpecies);

// Rough cost: Opus 5.5 at $4 / $20 per million input / output tokens.
// ~1,600 input tokens per photo + ~1,200 for the prompt, ~1,500 output tokens
// (thinking included); references add ~30k tokens, cached after the first call.
const inTok = 2800 + (useReferences ? 3000 : 0); // cached reads ≈ 10% of 30k
const estimate = items.length * ((inTok * 4 + 1500 * 20) / 1e6) + (useReferences ? (30000 * 5) / 1e6 : 0);
console.log(`Setup: ${setup} · ${items.length} photos · estimated cost about $${estimate.toFixed(2)}`);
if (!flag("--yes")) {
  console.log("Add --yes to run it.");
  process.exit(0);
}
if (!process.env.ANTHROPIC_API_KEY) {
  console.error("ANTHROPIC_API_KEY is missing from .env");
  process.exit(1);
}

const client = new Anthropic();
const rows = [];
let next = 0;
let spentIn = 0;
let spentOut = 0;

async function worker() {
  while (next < items.length) {
    const t = items[next++];
    const row = { ...t };
    try {
      const { result, usage } = await identifyPhoto(
        client,
        { url: t.photo_url },
        { context: { date: t.observed_on, lat: t.lat, lng: t.lng }, useContext, useReferences },
      );
      row.predicted_key = result.species_key;
      row.predicted_status = result.status;
      row.confidence = result.confidence;
      row.features = result.key_features;
      spentIn += (usage.input_tokens || 0) + (usage.cache_creation_input_tokens || 0) * 1.25 + (usage.cache_read_input_tokens || 0) * 0.1;
      spentOut += usage.output_tokens || 0;
    } catch (e) {
      row.error = e instanceof IdentifyError ? e.code : e.message;
    }
    rows.push(row);
    const ok = row.predicted_key === t.species_key ? "✓" : "✗";
    console.log(`${String(rows.length).padStart(3)}/${items.length} ${ok} ${t.species_key.padEnd(18)} → ${row.predicted_key || row.error} (${row.confidence || "-"})`);
  }
}
await Promise.all(Array.from({ length: concurrency }, worker));

// ---------- Scores ----------
const done = rows.filter((r) => !r.error);
const pct = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : "-");
const speciesRight = done.filter((r) => r.predicted_key === r.species_key).length;
const statusRight = done.filter((r) => r.predicted_status === r.status).length;
const unsure = done.filter((r) => r.predicted_status === "unknown").length;
const invasiveAsNative = done.filter((r) => r.status === "invasive" && r.predicted_status === "native").length;
const high = done.filter((r) => r.confidence === "high");
const highRight = high.filter((r) => r.predicted_key === r.species_key).length;

console.log(`\n=== ${setup} ===`);
console.log(`Species right:            ${speciesRight}/${done.length} (${pct(speciesRight, done.length)})`);
console.log(`Native/invasive right:    ${statusRight}/${done.length} (${pct(statusRight, done.length)})`);
console.log(`Said "unsure":            ${unsure} (${pct(unsure, done.length)})`);
console.log(`Invasive called native:   ${invasiveAsNative}  ← the costly mistake (someone adopts an invasive nest)`);
console.log(`"High confidence" right:  ${highRight}/${high.length} (${pct(highRight, high.length)})`);
console.log(`Errors:                   ${rows.length - done.length}`);

console.log("\nPer species (right / total):");
for (const key of [...new Set(items.map((t) => t.species_key))]) {
  const r = done.filter((x) => x.species_key === key);
  const wrong = r.filter((x) => x.predicted_key !== key).map((x) => x.predicted_key);
  console.log(`  ${key.padEnd(18)} ${r.filter((x) => x.predicted_key === key).length}/${r.length}${wrong.length ? `  mistaken for: ${wrong.join(", ")}` : ""}`);
}
const cost = (spentIn * 4 + spentOut * 20) / 1e6;
console.log(`\nApprox. cost of this run: $${cost.toFixed(2)}`);

const outDir = path.join(here, "results");
fs.mkdirSync(outDir, { recursive: true });
const file = path.join(outDir, `${setup}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
fs.writeFileSync(file, JSON.stringify({ setup, cost, rows }, null, 1));
console.log(`Saved ${path.relative(process.cwd(), file)}`);
