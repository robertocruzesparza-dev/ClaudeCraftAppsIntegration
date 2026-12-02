// Gateway protocol test: starts `craftkit mcp` as a real MCP client would and talks JSON-RPC to it.
// App-specific checks run only for apps installed on this machine.  node --test test/gateway.test.mjs

import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir, platform } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { LineReader } from "../lib/jsonrpc.mjs";
import { discoverAll } from "../lib/discover.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const project = mkdtempSync(join(tmpdir(), "craftkit-gw-"));
const installed = new Set(discoverAll().filter((d) => d.installed).map((d) => d.app.id));

const child = spawn(process.execPath, [join(REPO, "bin", "craftkit.mjs"), "mcp"], {
  cwd: project,
  env: { ...process.env, CRAFTKIT_PROJECT_DIR: project, CRAFTKIT_NO_MEDIA_FOLDERS: "1" },
  stdio: ["pipe", "pipe", "inherit"],
});
const reader = new LineReader(child.stdout);
const pending = new Map();
let nextId = 1;
reader.on("message", (m) => {
  const p = pending.get(m.id);
  if (p) {
    pending.delete(m.id);
    p(m);
  }
});
function rpc(method, params = {}, timeout = 120000) {
  const id = nextId++;
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error(`${method} timed out`)), timeout);
    pending.set(id, (m) => {
      clearTimeout(t);
      res(m);
    });
  });
}
const call = async (name, args) => (await rpc("tools/call", { name, arguments: args })).result;
const textOf = (r) => r.content.filter((c) => c.type === "text").map((c) => c.text).join("\n");

after(() => {
  child.stdin.end();
  setTimeout(() => child.kill(), 1000).unref();
});

test("initialize and list tools", async () => {
  const init = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } });
  assert.equal(init.result.serverInfo.name, "craftkit");
  assert.equal(init.result.protocolVersion, "2025-06-18");
  assert.match(init.result.instructions, /craft_apps/);
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  const tools = await rpc("tools/list");
  assert.deepEqual(
    tools.result.tools.map((t) => t.name).sort(),
    ["craft_apps", "craft_call", "craft_cli", "craft_live", "craft_prompt", "craft_resources", "craft_session", "craft_tools", "craft_view"],
  );
  const bad = await rpc("no/such/method");
  assert.equal(bad.error.code, -32601);
});

test("craft_apps reports installed apps and folders", async () => {
  const r = await call("craft_apps", { versions: false });
  assert.ok(!r.isError);
  assert.match(textOf(r), new RegExp(`${installed.size} Craft apps ready`));
  assert.match(textOf(r), /Primary folder/);
});

test("unknown app and missing tool name fail cleanly", async () => {
  const r = await call("craft_call", { app: "nosuchcraft", tool: "x" });
  assert.equal(r.isError, true);
  assert.match(textOf(r), /unknown app/);
  const r2 = await call("craft_call", { app: "deckcraft" });
  assert.equal(r2.isError, true);
});

test("craft_cli refuses paths outside the granted folders", async () => {
  const anyApp = [...installed][0];
  if (!anyApp) return;
  const outside = platform() === "win32" ? "C:/Windows/win.ini" : "/etc/hosts";
  const r = await call("craft_cli", { app: anyApp, args: ["info", outside] });
  assert.equal(r.isError, true);
  assert.match(textOf(r), /outside the granted folders/);
  const r2 = await call("craft_cli", { app: anyApp, args: ["mcp"] });
  assert.equal(r2.isError, true);
});

test("DeckCraft round trip through the gateway", { skip: !installed.has("deckcraft") }, async () => {
  const t = await call("craft_tools", { app: "deckcraft", filter: "render", schemas: true });
  assert.match(textOf(t), /render_slide/);
  assert.ok(!(await call("craft_call", { app: "deckcraft", tool: "new_presentation", arguments: { theme: "Harbor" } })).isError);
  const slide = await call("craft_call", { app: "deckcraft", tool: "add_slide", arguments: { layout: "title", title: "Gateway test" } });
  assert.ok(!slide.isError, textOf(slide));
  const img = await call("craft_call", { app: "deckcraft", tool: "render_slide", arguments: { scale: 0.3 } });
  assert.ok(img.content.some((c) => c.type === "image" && c.mimeType === "image/png" && c.data.length > 1000));
  const out = join(project, "gw.pdf").split("\\").join("/");
  const ex = await call("craft_call", { app: "deckcraft", tool: "export", arguments: { path: out } });
  assert.ok(!ex.isError, textOf(ex));
  const status = await call("craft_session", { app: "deckcraft", action: "status" });
  assert.match(textOf(status), /headless/);
  const stopped = await call("craft_session", { app: "deckcraft", action: "stop" });
  assert.match(textOf(stopped), /stopped/);
});

test("a gateway started in a system folder takes the project folder from the client's roots", async () => {
  // How the Claude desktop app on Windows starts MCP servers: cwd C:\Windows\System32, no CLAUDE_PROJECT_DIR.
  const systemDir = platform() === "win32" ? join(process.env.SystemRoot || "C:\\Windows", "System32") : "/usr/bin";
  const env = { ...process.env, CRAFTKIT_NO_MEDIA_FOLDERS: "1", CRAFTKIT_WORKSPACE: mkdtempSync(join(tmpdir(), "craftkit-gw-ws-")) };
  delete env.CRAFTKIT_PROJECT_DIR;
  delete env.CLAUDE_PROJECT_DIR;
  const gw = spawn(process.execPath, [join(REPO, "bin", "craftkit.mjs"), "mcp"], { cwd: systemDir, env, stdio: ["pipe", "pipe", "inherit"] });
  const send = (o) => gw.stdin.write(JSON.stringify(o) + "\n");
  const waiting = new Map();
  let rootsAsked = 0;
  new LineReader(gw.stdout).on("message", (m) => {
    if (m.method === "roots/list") {
      rootsAsked++;
      send({ jsonrpc: "2.0", id: m.id, result: { roots: [{ uri: pathToFileURL(project).href, name: "project" }] } });
    } else waiting.get(m.id)?.(m);
  });
  const ask = (id, method, params) => new Promise((res) => waiting.set(id, res) && send({ jsonrpc: "2.0", id, method, params }));
  try {
    await ask(1, "initialize", { protocolVersion: "2025-06-18", capabilities: { roots: { listChanged: true } }, clientInfo: { name: "test", version: "0" } });
    send({ jsonrpc: "2.0", method: "notifications/initialized" });
    const r = (await ask(2, "tools/call", { name: "craft_apps", arguments: { versions: false } })).result;
    const primary = textOf(r).match(/^Primary folder[^:]*: (.*)$/m)[1].trim();
    assert.equal(resolve(primary).toLowerCase(), resolve(project).toLowerCase());
    assert.match(textOf(r), /from the client's MCP roots/);
    assert.equal(rootsAsked, 1);
  } finally {
    gw.stdin.end();
    setTimeout(() => gw.kill(), 1000).unref();
  }
});

test("craft_view returns an exported image", { skip: !installed.has("vectorcraft") }, async () => {
  const png = join(project, "v.png").split("\\").join("/");
  await call("craft_call", { app: "vectorcraft", tool: "command_run", arguments: { id: "file.new", params: { width: 64, height: 64 } } });
  await call("craft_call", { app: "vectorcraft", tool: "draw_shape", arguments: { shape: "ellipse", x: 8, y: 8, width: 48, height: 48, fill: "#FF0000" } });
  const ex = await call("craft_call", { app: "vectorcraft", tool: "export", arguments: { path: png } });
  assert.ok(!ex.isError, textOf(ex));
  const v = await call("craft_view", { path: png });
  assert.ok(v.content.some((c) => c.type === "image"));
});
