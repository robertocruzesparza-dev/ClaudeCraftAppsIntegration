#!/usr/bin/env node
// Drive the CraftKit gateway in-process from a JSON steps file: handy for trying workflows,
// writing skills and reproducing bugs.
//
//   node scripts/drive.mjs steps.json [--out DIR] [--full]
//
// steps.json: [{"tool": "craft_call", "args": {"app": "deckcraft", "tool": "new_presentation", "arguments": {}}}, …]
// A step may be shortened to {"app": "deckcraft", "call": "new_presentation", "arguments": {}}.
// Images in results are written to DIR (default ./drive-out) and their paths printed.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { Gateway } from "../lib/gateway.mjs";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const outIdx = args.indexOf("--out");
const out = resolve(outIdx >= 0 ? args[outIdx + 1] : "drive-out");
const full = args.includes("--full");
const max = full ? 1e9 : 1800;
mkdirSync(out, { recursive: true });

const steps = JSON.parse(readFileSync(file, "utf8"));
const gw = new Gateway();
let n = 0;
let failures = 0;
for (const raw of steps) {
  n++;
  const step = raw.call ? { tool: "craft_call", args: { app: raw.app, tool: raw.call, arguments: raw.arguments || {}, timeoutSec: raw.timeoutSec } } : raw;
  const label = step.tool === "craft_call" ? `${step.args.app}.${step.args.tool}` : `${step.tool} ${step.args?.app || ""}`;
  const t0 = Date.now();
  let res;
  try {
    res = await gw[step.tool](step.args || {});
  } catch (e) {
    res = { content: [{ type: "text", text: `THREW: ${e.message}` }], isError: true };
  }
  if (res.isError) failures++;
  console.log(`\n── ${n}. ${label} ${res.isError ? "✗ ERROR" : "✓"} (${Date.now() - t0} ms)`);
  let img = 0;
  for (const c of res.content || []) {
    if (c.type === "text") console.log(c.text.length > max ? `${c.text.slice(0, max)} …[${c.text.length - max} more]` : c.text);
    else if (c.type === "image") {
      const p = join(out, `${String(n).padStart(2, "0")}-${label.replace(/[^\w.-]+/g, "_")}-${img++}.${c.mimeType.split("/")[1] === "jpeg" ? "jpg" : c.mimeType.split("/")[1]}`);
      writeFileSync(p, Buffer.from(c.data, "base64"));
      console.log(`[image ${c.mimeType} → ${p}]`);
    } else console.log(`[${c.type}] ${JSON.stringify(c).slice(0, 300)}`);
  }
  if (raw.stopOnError && res.isError) break;
}
gw.stopAll();
console.log(`\n${n} steps, ${failures} errors`);
setTimeout(() => process.exit(failures ? 1 : 0), 500);
