// End-to-end: replay one tested recipe per installed Craft app through the gateway, in-process.
// Every step must succeed (or fail exactly as expected), images must come back where the recipe
// says so, and the files it names must exist afterwards.
//
//   node --test test/e2e/e2e.test.mjs            all installed apps
//   CRAFTKIT_E2E_APPS=deckcraft,pdfcraft node --test test/e2e/e2e.test.mjs

import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const HERE = dirname(fileURLToPath(import.meta.url));
const recipes = JSON.parse(readFileSync(join(HERE, "recipes.json"), "utf8"));
delete recipes._comment;

// A private project folder and config, set before the gateway reads its configuration.
const project = mkdtempSync(join(tmpdir(), "craftkit-e2e-"));
const OUT = project.split("\\").join("/");
const cfgPath = join(project, "craftkit-config.json");
writeFileSync(cfgPath, JSON.stringify({ mediaFolders: false, apps: { mailcraft: { extraArgs: ["--sample"] } } }));
process.env.CRAFTKIT_CONFIG = cfgPath;
process.env.CRAFTKIT_PROJECT_DIR = project;
process.env.CRAFTKIT_WORKSPACE = join(project, "workspace");

const { Gateway } = await import("../../lib/gateway.mjs");
const gw = new Gateway();
after(() => gw.stopAll());

// ---- fixtures -------------------------------------------------------------------------------

function crc32(buf) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
}
function png(width, height) {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const rows = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 3);
    for (let x = 0; x < width; x++) {
      row[1 + x * 3] = (x * 255) / width;
      row[2 + x * 3] = (y * 255) / height;
      row[3 + x * 3] = 128;
    }
    rows.push(row);
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(Buffer.concat(rows))), chunk("IEND", Buffer.alloc(0))]);
}
function pdf(text) {
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    null,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  const stream = `BT /F1 24 Tf 40 100 Td (${text}) Tj ET`;
  objs[3] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  let out = "%PDF-1.4\n";
  const offsets = [];
  objs.forEach((o, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}
writeFileSync(join(project, "fixture.png"), png(320, 200));
writeFileSync(join(project, "fixture.pdf"), pdf("Hello CraftKit"));
const vars = { OUT, FIXTURE_PNG: `${OUT}/fixture.png`, FIXTURE_PDF: `${OUT}/fixture.pdf` };

// ---- runner ---------------------------------------------------------------------------------

function subst(v, scope) {
  if (typeof v === "string") {
    const whole = /^\$\{(\w+)\}$/.exec(v);
    if (whole && whole[1] in scope) return scope[whole[1]];
    return v.replace(/\$\{(\w+)\}/g, (m, k) => (k in scope ? String(scope[k]) : m));
  }
  if (Array.isArray(v)) return v.map((x) => subst(x, scope));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, subst(x, scope)]));
  return v;
}

const textOf = (r) => (r.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
const only = (process.env.CRAFTKIT_E2E_APPS || "").split(",").map((s) => s.trim()).filter(Boolean);
const installed = new Set(gw.installed().map((d) => d.app.id));

for (const [app, steps] of Object.entries(recipes)) {
  const skip = only.length && !only.includes(app) ? "not selected" : !installed.has(app) ? "not installed" : false;
  test(`${app} recipe`, { skip, timeout: 600000 }, async () => {
    const scope = { ...vars };
    for (const [i, raw] of steps.entries()) {
      const step = subst(raw, scope);
      const label = `${app} step ${i + 1} (${step.call || `cli ${step.cli?.[0]}`})`;
      const res = step.cli
        ? await gw.craft_cli({ app, args: step.cli, timeoutSec: 300 })
        : await gw.craft_call({ app, tool: step.call, arguments: step.arguments || {}, timeoutSec: 300 });
      const txt = textOf(res);
      if (step.expectError) {
        assert.equal(res.isError, true, `${label} should fail`);
        assert.match(txt, new RegExp(step.expectError), label);
        continue;
      }
      assert.ok(!res.isError, `${label} failed: ${txt.slice(0, 800)}`);
      if (step.image) assert.ok(res.content.some((c) => c.type === "image" && c.data?.length > 200), `${label} returned no image`);
      if (step.expect) assert.ok(txt.includes(step.expect), `${label}: expected "${step.expect}" in ${txt.slice(0, 300)}`);
      if (step.capture) {
        let parsed;
        try {
          parsed = JSON.parse(txt.replace(/^[^{[]*/, ""));
        } catch {
          parsed = {};
        }
        for (const [name, field] of Object.entries(step.capture)) {
          assert.ok(parsed[field] !== undefined, `${label}: no "${field}" to capture in ${txt.slice(0, 200)}`);
          scope[name] = parsed[field];
        }
      }
      if (step.file) {
        const p = join(project, step.file);
        assert.ok(existsSync(p), `${label}: ${step.file} was not written`);
        if (statSync(p).isFile()) assert.ok(statSync(p).size > 0, `${label}: ${step.file} is empty`);
      }
    }
    gw.stopSession(app);
  });
}
