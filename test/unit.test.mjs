// Unit tests: no Craft apps needed.  node --test test/unit.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, mkdirSync, writeFileSync, existsSync, readdirSync, utimesSync } from "node:fs";
import { tmpdir, homedir, platform } from "node:os";
import { join, parse, resolve, dirname, basename } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { VERSION, REPO_SLUG } from "../lib/version.mjs";
import { Readable, PassThrough } from "node:stream";
import { APPS, APP_IDS, getApp, defaultPort } from "../lib/apps.mjs";
import { isSafeProjectDir, rootFlags, effectiveRoots, isInside, computeRoots, pickProjectDirs, rootUriToPath } from "../lib/roots.mjs";
import { pathLikeArgs, TOOLS, Gateway } from "../lib/gateway.mjs";
import { decide, classify } from "../lib/guard.mjs";
import { SYNC, schemaSummary, makeScrubber } from "../lib/sync.mjs";
import { zipDir, findDesktopConfig, desktopConfigPath, setupDesktop, removeDesktop, setupGuardHook, removeGuardHook, setupClaudeCode, guardHookEntry, claudeSettingsPath } from "../lib/setup.mjs";
import { readJsonFile, loadConfig } from "../lib/config.mjs";
import { LineReader } from "../lib/jsonrpc.mjs";
import { headlessCommand, bridgeCommand } from "../lib/launch.mjs";

const roots = {
  primary: resolve("/work/proj"),
  workspace: resolve("/home/u/CraftKit"),
  read: [resolve("/work/proj"), resolve("/home/u/CraftKit"), resolve("/home/u/Pictures")],
  write: [resolve("/work/proj"), resolve("/home/u/CraftKit")],
};

test("adapter table is complete and consistent", () => {
  assert.equal(APPS.length, 19);
  assert.equal(new Set(APP_IDS).size, 19);
  const styles = new Set(["multi", "multi-read", "single", "allow-path", "files", "none"]);
  for (const a of APPS) {
    for (const k of ["id", "name", "category", "mirrors", "summary", "bin", "gui", "macApp", "docs"]) assert.ok(a[k], `${a.id}.${k}`);
    assert.ok(Array.isArray(a.winDirs) && a.winDirs.length, `${a.id}.winDirs`);
    assert.ok(styles.has(a.roots), `${a.id}.roots`);
    assert.ok(Array.isArray(a.headlessArgs));
    assert.ok(SYNC[a.id], `sync spec for ${a.id}`);
    if (a.bridge) assert.ok(["port", "host:port"].includes(a.bridge.value));
    if (!a.bridge) assert.equal(a.live, false, `${a.id} without a bridge cannot have live mode`);
  }
  assert.equal(getApp("PhotoCraft").id, "photocraft");
  assert.equal(getApp("craft anything").id, "craft-anything");
  assert.equal(getApp("nope"), undefined);
  assert.notEqual(defaultPort("anicraft"), defaultPort("deckcraft"));
});

test("versions agree and manifests parse", () => {
  const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const pkg = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"));
  assert.equal(pkg.version, VERSION, "lib/version.mjs matches package.json");
  const pluginPath = join(repo, ".claude-plugin", "plugin.json");
  if (existsSync(pluginPath)) {
    const plugin = JSON.parse(readFileSync(pluginPath, "utf8"));
    const market = JSON.parse(readFileSync(join(repo, ".claude-plugin", "marketplace.json"), "utf8"));
    assert.equal(plugin.version, VERSION);
    assert.equal(market.plugins[0].version, VERSION);
    assert.equal(market.plugins[0].name, plugin.name);
    assert.ok(plugin.repository.endsWith(REPO_SLUG), "plugin.json points at the public repository");
    // The plugin's server lives in plugin.json. A root .mcp.json would also load as a project server
    // in any session opened in this repo, where ${CLAUDE_PLUGIN_ROOT} is unset, and hide the user's own one.
    assert.deepEqual(plugin.mcpServers.craftkit.args, ["${CLAUDE_PLUGIN_ROOT}/bin/craftkit.mjs", "mcp"]);
    assert.ok(!existsSync(join(repo, ".mcp.json")), "no root .mcp.json");
  }
});

test("project folder safety", () => {
  assert.equal(isSafeProjectDir(parse(process.cwd()).root).ok, false, "filesystem root");
  assert.equal(isSafeProjectDir(homedir()).ok, false, "home itself");
  assert.equal(isSafeProjectDir(join(tmpdir(), "does-not-exist-craftkit")).ok, false, "missing");
  const d = mkdtempSync(join(tmpdir(), "ck-"));
  assert.equal(isSafeProjectDir(d).ok, true);
  if (platform() === "win32" && process.env.ProgramFiles) assert.equal(isSafeProjectDir(process.env.ProgramFiles).ok, false, "Program Files");
});

// A folder that exists and is never granted: what the Claude desktop app on Windows starts MCP servers in.
const SYSTEM_DIR = platform() === "win32" ? join(process.env.SystemRoot || "C:\\Windows", "System32") : "/usr/bin";
const fileUri = (p) => pathToFileURL(p).href;

function sourcesCfg(over = {}) {
  return { useProjectDir: true, useClientRoots: true, projectDirEnv: [], cwd: SYSTEM_DIR, workspace: mkdtempSync(join(tmpdir(), "ckws-")), readRoots: [], writeRoots: [], mediaFolders: false, ...over };
}

test("project folder sources: client roots, then env, then a safe working folder", () => {
  const [a, b, c] = ["cka-", "ckb-", "ckc-"].map((x) => mkdtempSync(join(tmpdir(), x)));
  const env = [{ from: "CRAFTKIT_PROJECT_DIR", dir: b }];
  const same = (x, y) => assert.equal(resolve(x).toLowerCase(), resolve(y).toLowerCase());

  let r = computeRoots(sourcesCfg({ projectDirEnv: env, cwd: c }), { clientRoots: [{ uri: fileUri(a), name: "proj" }] });
  same(r.primary, a);
  assert.equal(r.projectSource, "the client's MCP roots");
  assert.ok(r.write.some((p) => resolve(p) === resolve(a)), "the root is writable");

  r = computeRoots(sourcesCfg({ projectDirEnv: env, cwd: c }));
  same(r.primary, b);
  assert.equal(r.projectSource, "CRAFTKIT_PROJECT_DIR");

  r = computeRoots(sourcesCfg({ projectDirEnv: [{ from: "CRAFTKIT_PROJECT_DIR", dir: b }, { from: "CLAUDE_PROJECT_DIR", dir: a }] }));
  same(r.primary, b);

  r = computeRoots(sourcesCfg({ cwd: c }));
  same(r.primary, c);
  assert.equal(r.projectSource, "the server's working folder");

  // Started in a system folder with nothing else to go on: the workspace, and a note saying why.
  const cfg = sourcesCfg();
  r = computeRoots(cfg);
  assert.equal(r.project, null);
  assert.equal(r.primary, cfg.workspace);
  assert.match(r.notes.join(" "), /not granted: it is inside the system folder/);

  // An empty or unsafe client root list falls through to the next source.
  same(computeRoots(sourcesCfg({ projectDirEnv: env }), { clientRoots: [] }).primary, b);
  r = computeRoots(sourcesCfg({ projectDirEnv: env }), { clientRoots: [{ uri: fileUri(parse(a).root) }, { uri: fileUri(homedir()) }] });
  same(r.primary, b);
  assert.match(r.notes.join(" "), /from the client's MCP roots\) not granted: it is a filesystem root/);
  assert.match(r.notes.join(" "), /is the home folder itself/);

  // An unsafe env folder falls through to a safe working folder.
  same(computeRoots(sourcesCfg({ projectDirEnv: [{ from: "CRAFTKIT_PROJECT_DIR", dir: homedir() }], cwd: c })).primary, c);

  // Several safe client roots: all granted, the first is primary.
  r = computeRoots(sourcesCfg(), { clientRoots: [{ uri: fileUri(a) }, { uri: "https://example.com/repo" }, { uri: fileUri(c) }] });
  same(r.primary, a);
  assert.equal(r.projectDirs.length, 2);
  assert.ok(r.write.some((p) => resolve(p) === resolve(c)));
  assert.match(r.notes.join(" "), /https:\/\/example.com\/repo skipped/);

  // Switches.
  same(computeRoots(sourcesCfg({ useClientRoots: false, projectDirEnv: env }), { clientRoots: [{ uri: fileUri(a) }] }).primary, b);
  const off = sourcesCfg({ useProjectDir: false, projectDirEnv: env, cwd: c });
  assert.equal(computeRoots(off, { clientRoots: [{ uri: fileUri(a) }] }).primary, off.workspace);
  assert.deepEqual(pickProjectDirs(off, [{ uri: fileUri(a) }]).dirs, []);
});

test("MCP root URIs become local paths", () => {
  const d = mkdtempSync(join(tmpdir(), "ckuri-"));
  assert.equal(resolve(rootUriToPath({ uri: fileUri(d) })), resolve(d));
  assert.equal(resolve(rootUriToPath(fileUri(d))), resolve(d));
  assert.equal(rootUriToPath({ uri: "https://example.com" }), null);
  assert.equal(rootUriToPath({ uri: "file://server-only-bad-%" }), null);
  assert.equal(rootUriToPath({}), null);
});

// A fake MCP client talking to an in-process gateway over streams.
function fakeClient({ capabilities = { roots: { listChanged: true } }, answerRoots, rootsTimeoutMs = 2000, cfg: over = {}, clientName = "fake" }) {
  const cfg = { ...loadConfig(), ...sourcesCfg(), ...over };
  const gw = new Gateway({ cfg, rootsTimeoutMs });
  const toServer = new PassThrough();
  const fromServer = new PassThrough();
  gw.serve(toServer, fromServer);
  const send = (o) => toServer.write(JSON.stringify(o) + "\n");
  const pending = new Map();
  const rootsAsked = [];
  let nextId = 1;
  new LineReader(fromServer).on("message", (m) => {
    if (m.method === "roots/list") {
      rootsAsked.push(m.id);
      const reply = answerRoots?.();
      if (reply) send({ jsonrpc: "2.0", id: m.id, ...reply });
      return;
    }
    const p = pending.get(m.id);
    if (p) {
      pending.delete(m.id);
      p(m);
    }
  });
  const rpc = (method, params = {}) =>
    new Promise((res) => {
      const id = nextId++;
      pending.set(id, res);
      send({ jsonrpc: "2.0", id, method, params });
    });
  const apps = async () => (await rpc("tools/call", { name: "craft_apps", arguments: { versions: false } })).result.content[0].text;
  const init = () => rpc("initialize", { protocolVersion: "2025-06-18", capabilities, clientInfo: { name: clientName, version: "0" } });
  return { gw, cfg, send, rpc, apps, init, rootsAsked, notify: (method) => send({ jsonrpc: "2.0", method }) };
}

const primaryOf = (text) => text.match(/^Primary folder[^:]*: (.*)$/m)[1].trim();

test("gateway takes the project folder from the client's roots and follows list_changed", async () => {
  const [a, b] = ["ckr1-", "ckr2-"].map((x) => mkdtempSync(join(tmpdir(), x)));
  let current = a;
  const c = fakeClient({ answerRoots: () => ({ result: { roots: [{ uri: fileUri(current), name: "proj" }] } }) });
  const init = await c.init();
  assert.match(init.result.instructions, /the session's project folder \(from your MCP roots\)/);
  c.notify("notifications/initialized");
  let text = await c.apps();
  assert.equal(resolve(primaryOf(text)), resolve(a));
  assert.match(text, /Project folder \(from the client's MCP roots\)/);
  assert.equal(c.rootsAsked.length, 1);
  current = b;
  c.notify("notifications/roots/list_changed");
  text = await c.apps();
  assert.equal(resolve(primaryOf(text)), resolve(b));
  assert.equal(c.rootsAsked.length, 2);
});

test("gateway asks for roots before the first tool call even without notifications/initialized", async () => {
  const a = mkdtempSync(join(tmpdir(), "ckr3-"));
  const c = fakeClient({ answerRoots: () => ({ result: { roots: [{ uri: fileUri(a) }] } }) });
  await c.init();
  assert.equal(resolve(primaryOf(await c.apps())), resolve(a));
});

test("gateway falls back when the client has no roots, refuses, or never answers", async () => {
  const b = mkdtempSync(join(tmpdir(), "ckr4-"));
  const env = [{ from: "CLAUDE_PROJECT_DIR", dir: b }];

  const none = fakeClient({ capabilities: {}, cfg: { projectDirEnv: env } });
  await none.init();
  none.notify("notifications/initialized");
  assert.equal(resolve(primaryOf(await none.apps())), resolve(b));
  assert.equal(none.rootsAsked.length, 0, "no roots/list for a client without the roots capability");

  const refuses = fakeClient({ answerRoots: () => ({ error: { code: -32601, message: "Method not found" } }), cfg: { projectDirEnv: env } });
  await refuses.init();
  refuses.notify("notifications/initialized");
  let text = await refuses.apps();
  assert.equal(resolve(primaryOf(text)), resolve(b));
  assert.match(text, /Could not read the client's MCP roots: Method not found/);

  const silent = fakeClient({ answerRoots: () => null, rootsTimeoutMs: 150 });
  await silent.init();
  silent.notify("notifications/initialized");
  text = await silent.apps();
  assert.equal(primaryOf(text), silent.cfg.workspace);
  assert.match(text, /roots\/list got no answer/);
  assert.match(text, /No project folder granted/);
  assert.equal(silent.rootsAsked.length, 1, "a client that never answers is asked once, not on every call");
  await silent.apps();
  assert.equal(silent.rootsAsked.length, 1);
});

test("isInside", () => {
  assert.ok(isInside(resolve("/a/b/c.txt"), resolve("/a/b")));
  assert.ok(isInside(resolve("/a/b"), resolve("/a/b")));
  assert.ok(!isInside(resolve("/a/bc"), resolve("/a/b")));
  assert.ok(!isInside(resolve("/a/b/../x"), resolve("/a/b")));
});

test("root flags follow each app's style", () => {
  const f = (id) => rootFlags(getApp(id), roots);
  const count = (args, flag) => args.filter((x) => x === flag).length;
  assert.equal(count(f("deckcraft"), "--automation-read-root"), 3);
  assert.equal(count(f("deckcraft"), "--automation-write-root"), 2);
  assert.equal(count(f("photocraft"), "--automation-read-root"), 3);
  assert.equal(count(f("photocraft"), "--automation-write-root"), 1);
  assert.deepEqual(f("pdfcraft"), ["--automation-read-root", roots.primary, "--automation-write-root", roots.primary]);
  assert.equal(count(f("solidcraft"), "--allow-path"), 2);
  assert.deepEqual(f("mailcraft"), ["--files", roots.primary]);
  assert.deepEqual(f("filmcraft"), []);
  assert.equal(effectiveRoots(getApp("gridcraft"), roots).confined, false);
  // MaterialCraft and TextureCraft resolve relative paths against their one write root.
  assert.equal(count(f("materialcraft"), "--automation-write-root"), 1);
  assert.equal(count(f("texturecraft"), "--automation-write-root"), 1);
});

test("headless and bridge command lines", () => {
  const cfg = { author: "Claude", apps: {} };
  const found = { cli: "/x/app-cli" };
  const h = headlessCommand(getApp("figcraft"), found, roots, cfg);
  assert.equal(h.args[0], "mcp");
  assert.ok(h.args.includes("--headless"));
  assert.equal(h.cwd, roots.primary);
  const w = headlessCommand(getApp("wordcraft"), found, roots, cfg);
  assert.deepEqual(w.args.slice(-2), ["--author", "Claude"]);
  const film = bridgeCommand(getApp("filmcraft"), found, roots, cfg, 47816);
  assert.deepEqual(film.args.slice(0, 3), ["--bridge", "127.0.0.1:47816", "mcp"], "FilmCraft takes --bridge before mcp");
  assert.match(film.env.FILMCRAFT_CONTROL_TOKEN, /^[0-9a-f]{64}$/);
  const deck = bridgeCommand(getApp("deckcraft"), found, roots, cfg, 47812);
  assert.deepEqual(deck.args, ["mcp", "--connect", "47812"]);
  const ani = bridgeCommand(getApp("anicraft"), found, roots, cfg, 47810);
  assert.ok(ani.args.includes("--automation-write-root"), "AniCraft needs its roots in bridge mode too");
  assert.throws(() => bridgeCommand(getApp("pdfcraft"), found, roots, cfg, 1));
});

test("path-like CLI arguments", () => {
  assert.deepEqual(pathLikeArgs(["convert", "in.docx", "out/report.pdf"]), ["in.docx", "out/report.pdf"]);
  assert.deepEqual(pathLikeArgs(["--out=C:/x/y.png", "--page", "1"]), ["C:/x/y.png"]);
  assert.deepEqual(pathLikeArgs(["render", "light.exposure=0.5"]), []);
  assert.deepEqual(pathLikeArgs(["eval", "=SUM(A1:A3)"]), []);
  assert.deepEqual(pathLikeArgs(["https://example.com/a.png"]), []);
  assert.deepEqual(pathLikeArgs(["{\"a\":1}"]), []);
});

test("gateway lists nine tools with schemas", () => {
  assert.equal(TOOLS.length, 9);
  for (const t of TOOLS) {
    assert.match(t.name, /^craft_[a-z]+$/);
    assert.equal(t.inputSchema.type, "object");
    assert.ok(t.description.length > 40);
  }
});

test("guard: classify tool names", () => {
  assert.deepEqual(classify("mcp__plugin_craftkit_craftkit__craft_call", { app: "deckcraft", tool: "export", arguments: { path: "x" } }), { app: "deckcraft", tool: "export", args: { path: "x" }, kind: "call" });
  assert.equal(classify("mcp__craftkit__craft_cli", { app: "pdfcraft", args: ["info"] }).kind, "cli");
  assert.equal(classify("mcp__craftkit__craft_apps", {}), null);
  assert.equal(classify("mcp__anicraft__anicraft_run", {}).app, "anicraft");
  assert.equal(classify("Bash", {}), null);
});

test("guard: asks before confirm, email sends and outside paths", () => {
  const T = "mcp__craftkit__craft_call";
  assert.match(decide(T, { app: "anicraft", tool: "anicraft_run", arguments: { command: "file.new", params: { confirm: true } } }, roots), /confirm/);
  assert.equal(decide(T, { app: "anicraft", tool: "anicraft_run", arguments: { command: "file.new", params: {} } }, roots), null);
  assert.match(decide(T, { app: "mailcraft", tool: "send_message", arguments: { to: "a@b.c" } }, roots), /send/);
  assert.match(decide(T, { app: "mailcraft", tool: "execute", arguments: { command: "compose.send", params: {} } }, roots), /send/);
  assert.equal(decide(T, { app: "mailcraft", tool: "list_messages", arguments: {} }, roots), null);
  const outside = platform() === "win32" ? "C:/Windows/System32/x.mp4" : "/etc/x.mp4";
  assert.match(decide(T, { app: "filmcraft", tool: "media_import", arguments: { paths: [outside] } }, roots), /outside/);
  assert.equal(decide(T, { app: "filmcraft", tool: "media_import", arguments: { paths: [join(roots.primary, "a.mp4")] } }, roots), null);
  assert.equal(decide(T, { app: "deckcraft", tool: "open_presentation", arguments: { path: outside } }, roots), null, "confined apps enforce their own roots");
  assert.match(decide("mcp__craftkit__craft_cli", { app: "pdfcraft", args: ["info", outside] }, roots), /outside/);
});

test("schema summary", () => {
  const s = schemaSummary({ type: "object", required: ["path"], properties: { path: { type: "string", description: "Where" }, mode: { enum: ["a", "b"] }, n: { type: "array", items: { type: "number" } } } });
  assert.match(s, /`path` \(required\): string — Where/);
  assert.match(s, /`mode`: "a"\|"b"/);
  assert.match(s, /`n`: number\[\]/);
});

test("sync scrubs this computer's folders from generated text", () => {
  const home = homedir();
  const proj = join(home, "work", "proj");
  const scrub = makeScrubber({ read: [proj], write: [proj] });
  const escaped = JSON.stringify(join(home, "Pictures"));
  assert.equal(scrub(`roots: ${proj}`), "roots: <granted folder>");
  assert.equal(scrub(`file ${join(proj, "a.png")}`), `file <granted folder>${join("x", "a.png").slice(1)}`);
  assert.ok(!scrub(escaped).includes(parse(home).base), "JSON-escaped home path");
  assert.ok(!scrub(home.split("\\").join("/") + "/AppData/x").includes(parse(home).base), "forward-slash home path");
  // POSIX and Windows paths, whatever OS runs the test.
  const posix = makeScrubber({ read: ["/home/runner/work/proj"], write: [] });
  assert.equal(posix("roots: /home/runner/work/proj"), "roots: <granted folder>");
  assert.equal(posix('"/home/runner/work/proj/a.png"'), '"<granted folder>/a.png"');
  const win = makeScrubber({ read: ["C:\\work\\proj"], write: [] });
  assert.equal(win("at C:\\work\\proj\\x"), "at <granted folder>\\x");
  assert.equal(win("roots: \\\\?\\C:\\work\\proj"), "roots: <granted folder>");
});

test("JSON files with a byte-order mark still parse", () => {
  const d = mkdtempSync(join(tmpdir(), "ckbom-"));
  const p = join(d, "claude_desktop_config.json");
  writeFileSync(p, "﻿" + JSON.stringify({ mcpServers: { existing: { command: "x" } } }));
  assert.deepEqual(readJsonFile(p).mcpServers.existing, { command: "x" });
});

// ---- Claude Desktop config location ------------------------------------------------------------

// A fake Windows profile: LOCALAPPDATA and APPDATA point into a temp folder, so every Claude Desktop
// layout can be built on any OS. `files` and `dirs` are paths relative to that folder.
function fakeWindowsProfile({ files = [], dirs = [] } = {}) {
  const root = mkdtempSync(join(tmpdir(), "ckdesk-"));
  const env = { LOCALAPPDATA: join(root, "Local"), APPDATA: join(root, "Roaming") };
  mkdirSync(env.LOCALAPPDATA, { recursive: true });
  mkdirSync(env.APPDATA, { recursive: true });
  for (const d of dirs) mkdirSync(join(root, d), { recursive: true });
  for (const f of files) {
    mkdirSync(dirname(join(root, f)), { recursive: true });
    writeFileSync(join(root, f), "{}");
  }
  const at = (rel) => join(root, rel);
  return { root, env, at, find: () => findDesktopConfig({ os: "win32", env, home: join(root, "home") }) };
}

const CFG = "claude_desktop_config.json";
const STORE = (id) => join("Local", "Claude-Data", `claude_${id}`);
const LEGACY = (id) => join("Local", "Packages", `Claude_${id}`, "LocalCache", "Roaming", "Claude");
const INSTALLER = join("Roaming", "Claude");

test("Claude Desktop config on Windows: nothing installed yet uses %APPDATA%\\Claude", () => {
  const p = fakeWindowsProfile();
  assert.deepEqual(p.find(), { path: p.at(join(INSTALLER, CFG)), source: "appdata" });
});

test("Claude Desktop config on Windows: installer build", () => {
  const p = fakeWindowsProfile({ files: [join(INSTALLER, CFG)], dirs: [join("Local", "Packages", "Microsoft.Something_8wekyb3d8bbwe")] });
  const r = p.find();
  assert.equal(r.path, p.at(join(INSTALLER, CFG)));
  assert.equal(r.source, "appdata");
  assert.equal(r.note, undefined);
});

test("Claude Desktop config on Windows: Store build (Claude-Data) beats a stale %APPDATA% file", () => {
  const p = fakeWindowsProfile({ files: [join(STORE("pzs8sxrjxfjjc"), CFG), join(INSTALLER, CFG), join(LEGACY("pzs8sxrjxfjjc"), CFG)] });
  const r = p.find();
  assert.equal(r.path, p.at(join(STORE("pzs8sxrjxfjjc"), CFG)));
  assert.equal(r.source, "store");
});

test("Claude Desktop config on Windows: older Store build (Packages\\…\\LocalCache)", () => {
  const p = fakeWindowsProfile({ files: [join(LEGACY("pzs8sxrjxfjjc"), CFG), join(INSTALLER, CFG)], dirs: [STORE("pzs8sxrjxfjjc")] });
  const r = p.find();
  assert.equal(r.path, p.at(join(LEGACY("pzs8sxrjxfjjc"), CFG)));
  assert.equal(r.source, "store-legacy");
});

test("Claude Desktop config on Windows: several Store configs pick the newest and say so", () => {
  const p = fakeWindowsProfile({ files: [join(STORE("aaaa"), CFG), join(STORE("bbbb"), CFG), join(STORE("cccc"), CFG)] });
  const old = new Date("2026-01-01T00:00:00Z");
  utimesSync(p.at(join(STORE("aaaa"), CFG)), old, old);
  utimesSync(p.at(join(STORE("bbbb"), CFG)), new Date("2026-11-30T00:00:00Z"), new Date("2026-11-30T00:00:00Z"));
  utimesSync(p.at(join(STORE("cccc"), CFG)), old, old);
  const r = p.find();
  assert.equal(r.path, p.at(join(STORE("bbbb"), CFG)));
  assert.match(r.note, /Found 3 .*most recently modified/);
  assert.ok(r.note.includes(p.at(join(STORE("aaaa"), CFG))) && r.note.includes(p.at(join(STORE("cccc"), CFG))));
  const logged = [];
  assert.equal(desktopConfigPath({ os: "win32", env: p.env, log: (m) => logged.push(m) }), r.path);
  assert.deepEqual(logged, [r.note]);
});

test("Claude Desktop config on Windows: Store folder without a config yet gets the new file", () => {
  const p = fakeWindowsProfile({ dirs: [STORE("pzs8sxrjxfjjc"), join("Local", "Claude-Data", "not-claude"), LEGACY("pzs8sxrjxfjjc")] });
  writeFileSync(p.at(join("Local", "Claude-Data", "README.txt")), "x");
  assert.deepEqual(p.find(), { path: p.at(join(STORE("pzs8sxrjxfjjc"), CFG)), source: "store", note: undefined });
  // An existing installer config still wins over an empty Store folder.
  mkdirSync(p.at(INSTALLER), { recursive: true });
  writeFileSync(p.at(join(INSTALLER, CFG)), "{}");
  assert.equal(p.find().path, p.at(join(INSTALLER, CFG)));
});

test("Claude Desktop config on Windows: only the older Store folder exists", () => {
  const p = fakeWindowsProfile({ dirs: [LEGACY("pzs8sxrjxfjjc")] });
  assert.equal(p.find().path, p.at(join(LEGACY("pzs8sxrjxfjjc"), CFG)));
  assert.equal(p.find().source, "store-legacy");
});

test("Claude Desktop config on Windows: missing LOCALAPPDATA/APPDATA fall back to the home folder", () => {
  const home = mkdtempSync(join(tmpdir(), "ckhome-"));
  mkdirSync(join(home, "AppData", "Local", "Claude-Data", "claude_x"), { recursive: true });
  writeFileSync(join(home, "AppData", "Local", "Claude-Data", "claude_x", CFG), "{}");
  assert.equal(findDesktopConfig({ os: "win32", env: {}, home }).path, join(home, "AppData", "Local", "Claude-Data", "claude_x", CFG));
  assert.equal(findDesktopConfig({ os: "win32", env: {}, home: join(home, "none") }).path, join(home, "none", "AppData", "Roaming", "Claude", CFG));
});

test("Claude Desktop config on macOS and Linux is unchanged", () => {
  assert.equal(findDesktopConfig({ os: "darwin", env: {}, home: "/Users/u" }).path, join("/Users/u", "Library", "Application Support", "Claude", CFG));
  assert.equal(findDesktopConfig({ os: "linux", env: {}, home: "/home/u" }).path, join("/home/u", ".config", "Claude", CFG));
  assert.equal(findDesktopConfig({ os: "linux", env: { XDG_CONFIG_HOME: "/xdg" }, home: "/home/u" }).path, join("/xdg", "Claude", CFG));
});

// ---- setup --desktop and Claude Code's settings ----------------------------------------------

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const backupsOf = (p) => readdirSync(dirname(p)).filter((n) => n.startsWith(`${basename(p)}.craftkit-backup-`));

// A Store-build profile with a desktop config, and (claude: true) a Claude Code folder in `home`.
function desktopProfile({ servers = {}, settings, claude = true } = {}) {
  const p = fakeWindowsProfile({ dirs: [STORE("pzs8sxrjxfjjc")] });
  const config = p.at(join(STORE("pzs8sxrjxfjjc"), CFG));
  writeFileSync(config, JSON.stringify({ mcpServers: servers, preferences: { keep: true } }, null, 2));
  const home = p.at("home");
  if (claude) mkdirSync(join(home, ".claude"), { recursive: true });
  const settingsPath = join(home, ".claude", "settings.json");
  if (settings !== undefined) writeFileSync(settingsPath, typeof settings === "string" ? settings : JSON.stringify(settings, null, 2));
  const logs = [];
  const opts = { os: "win32", env: p.env, home, log: (m) => logs.push(m) };
  return { ...p, config, home, settingsPath, logs, opts };
}

test("setup --desktop registers craftkit-desktop without a project folder and denies it in Claude Code", () => {
  const d = desktopProfile({ servers: { rea: { command: "x" } }, settings: { permissions: { deny: ["Bash(rm -rf *)"] }, hooks: { Stop: [] } } });
  setupDesktop(REPO_ROOT, d.opts);
  const cfg = readJson(d.config);
  assert.deepEqual(Object.keys(cfg.mcpServers).sort(), ["craftkit-desktop", "rea"]);
  const e = cfg.mcpServers["craftkit-desktop"];
  assert.equal(e.command, process.execPath);
  assert.deepEqual(e.args, [join(REPO_ROOT, "bin", "craftkit.mjs"), "mcp"]);
  assert.deepEqual(e.env, { CRAFTKIT_NO_PROJECT_DIR: "1" });
  assert.deepEqual(cfg.preferences, { keep: true });
  const s = readJson(d.settingsPath);
  assert.deepEqual(s.permissions.deny, ["Bash(rm -rf *)", "mcp__craftkit-desktop"]);
  assert.deepEqual(s.hooks, { Stop: [] });
  assert.match(d.logs.join("\n"), /Quit Claude Desktop completely/);
  assert.equal(backupsOf(d.config).length, 1);
  assert.equal(backupsOf(d.settingsPath).length, 1);

  // A second run changes nothing in Claude Code's settings.
  setupDesktop(REPO_ROOT, d.opts);
  assert.deepEqual(readJson(d.settingsPath).permissions.deny, ["Bash(rm -rf *)", "mcp__craftkit-desktop"]);
  assert.equal(backupsOf(d.settingsPath).length, 1);
});

test("setup --desktop replaces an older craftkit entry and leaves other servers alone", () => {
  const old = { command: "node", args: ["C:\\old\\bin\\craftkit.mjs", "mcp"] };
  const theirs = { command: "node", args: ["C:\\somewhere\\else.mjs"] };
  const d = desktopProfile({ servers: { craftkit: old, photocraft: { command: "node", args: ["C:\\old\\bin\\craftkit.mjs", "direct", "photocraft"] }, mytool: theirs }, settings: {} });
  setupDesktop(REPO_ROOT, d.opts);
  const names = Object.keys(readJson(d.config).mcpServers).sort();
  assert.deepEqual(names, ["craftkit-desktop", "mytool"]);
  assert.match(d.logs.join("\n"), /Removed the older entries craftkit, photocraft/);

  // A server of the user's own that happens to be called craftkit, but is not CraftKit, stays.
  const d2 = desktopProfile({ servers: { craftkit: theirs } });
  setupDesktop(REPO_ROOT, d2.opts);
  assert.deepEqual(Object.keys(readJson(d2.config).mcpServers).sort(), ["craftkit", "craftkit-desktop"]);
});

test("setup --desktop --direct and back: per-app desktop entries and their deny rules follow the mode", () => {
  const d = desktopProfile({ settings: { permissions: { allow: ["Read"] } } });
  setupDesktop(REPO_ROOT, { ...d.opts, direct: true });
  let servers = readJson(d.config).mcpServers;
  assert.deepEqual(Object.keys(servers).sort(), APP_IDS.map((id) => `${id}-desktop`).sort());
  assert.deepEqual(servers["photocraft-desktop"].args.slice(1), ["direct", "photocraft"]);
  assert.deepEqual(servers["photocraft-desktop"].env, { CRAFTKIT_NO_PROJECT_DIR: "1" });
  assert.equal(readJson(d.settingsPath).permissions.deny.length, APP_IDS.length);

  setupDesktop(REPO_ROOT, d.opts);
  servers = readJson(d.config).mcpServers;
  assert.deepEqual(Object.keys(servers), ["craftkit-desktop"]);
  assert.deepEqual(readJson(d.settingsPath).permissions, { allow: ["Read"], deny: ["mcp__craftkit-desktop"] });
});

test("setup --desktop without Claude Code leaves its settings alone and says how to add the rule later", () => {
  const d = desktopProfile({ claude: false });
  setupDesktop(REPO_ROOT, d.opts);
  assert.ok(readJson(d.config).mcpServers["craftkit-desktop"]);
  assert.equal(existsSync(join(d.home, ".claude")), false);
  assert.match(d.logs.join("\n"), /Claude Code is not set up here.*run setup --desktop again/);
});

test("setup --desktop leaves a broken Claude Code settings file unchanged", () => {
  const d = desktopProfile({ settings: "{ not json" });
  setupDesktop(REPO_ROOT, d.opts);
  assert.ok(readJson(d.config).mcpServers["craftkit-desktop"]);
  assert.equal(readFileSync(d.settingsPath, "utf8"), "{ not json");
  assert.match(d.logs.join("\n"), /not valid JSON.*left it unchanged/);
});

test("setup --desktop --dry-run writes nothing", () => {
  const d = desktopProfile({ servers: { craftkit: { command: "node", args: ["/x/bin/craftkit.mjs", "mcp"] } }, settings: {} });
  const before = [readFileSync(d.config, "utf8"), readFileSync(d.settingsPath, "utf8")];
  setupDesktop(REPO_ROOT, { ...d.opts, dryRun: true });
  assert.deepEqual([readFileSync(d.config, "utf8"), readFileSync(d.settingsPath, "utf8")], before);
  const log = d.logs.join("\n");
  assert.match(log, /Would write .*claude_desktop_config\.json/);
  assert.match(log, /Would remove the older entries craftkit/);
  assert.match(log, /Would add mcp__craftkit-desktop to permissions\.deny/);
});

test("setup --desktop --remove takes out every CraftKit entry and only CraftKit's deny rules", () => {
  const d = desktopProfile({ servers: { rea: { command: "x" } }, settings: { permissions: { deny: ["Bash(rm -rf *)"] } } });
  setupDesktop(REPO_ROOT, d.opts);
  const cfg = readJson(d.config);
  cfg.mcpServers.craftkit = { command: "node", args: ["/old/bin/craftkit.mjs", "mcp"] };
  writeFileSync(d.config, JSON.stringify(cfg));
  assert.equal(removeDesktop(d.opts), true);
  assert.deepEqual(Object.keys(readJson(d.config).mcpServers), ["rea"]);
  assert.deepEqual(readJson(d.settingsPath).permissions, { deny: ["Bash(rm -rf *)"] });
  assert.equal(removeDesktop(d.opts), false);
});

test("guard hook: setup adds it once, replaces an older copy, keeps other hooks; remove takes only it out", () => {
  const home = mkdtempSync(join(tmpdir(), "ckhook-"));
  const settingsPath = claudeSettingsPath({ env: {}, home });
  const other = { matcher: "Bash|PowerShell", hooks: [{ type: "command", command: "node guard-bash.mjs" }] };
  const olderGuard = { matcher: "mcp__.*craftkit.*__craft_(call|cli)|old", hooks: [{ type: "command", command: 'node "C:/Projects/craftkit/hooks/guard.mjs"', timeout: 10 }] };
  mkdirSync(dirname(settingsPath), { recursive: true });
  writeFileSync(settingsPath, JSON.stringify({ hooks: { PreToolUse: [other, olderGuard] } }));
  const logs = [];
  const opts = { env: {}, home, log: (m) => logs.push(m) };

  setupGuardHook(REPO_ROOT, opts);
  const want = guardHookEntry(REPO_ROOT);
  assert.deepEqual(readJson(settingsPath).hooks.PreToolUse, [other, want]);
  assert.equal(want.matcher, readJson(join(REPO_ROOT, "hooks", "hooks.json")).hooks.PreToolUse[0].matcher);
  assert.ok(!want.hooks[0].command.includes("\\"), "forward slashes only, so bash and cmd both read the command");
  assert.match(guardHookEntry(REPO_ROOT, { os: "win32" }).hooks[0].command, /^node ".+\/hooks\/guard\.mjs"$/);
  assert.match(guardHookEntry(REPO_ROOT, { os: "darwin" }).hooks[0].command, /^".+" ".+\/hooks\/guard\.mjs"$/);

  setupGuardHook(REPO_ROOT, opts);
  assert.deepEqual(readJson(settingsPath).hooks.PreToolUse, [other, want]);
  assert.match(logs.at(-1), /already in/);

  removeGuardHook(opts);
  assert.deepEqual(readJson(settingsPath).hooks.PreToolUse, [other]);

  // With no settings file yet, setup creates one.
  const fresh = mkdtempSync(join(tmpdir(), "ckhook2-"));
  setupGuardHook(REPO_ROOT, { env: {}, home: fresh, log: () => {} });
  assert.deepEqual(readJson(claudeSettingsPath({ env: {}, home: fresh })).hooks.PreToolUse, [want]);
  assert.equal(claudeSettingsPath({ env: { CLAUDE_CONFIG_DIR: "/cfg" }, home: fresh }), join("/cfg", "settings.json"));
});

test("setup --claude-code replaces an existing server and adds the guard hook only for user scope", () => {
  const home = mkdtempSync(join(tmpdir(), "ckcc-"));
  const calls = [];
  let exists = true;
  const run = (args) => {
    calls.push(args.slice(0, 3).join(" "));
    if (args[1] === "add" && exists) {
      exists = false;
      return { ok: false, error: "MCP server craftkit already exists in user config" };
    }
    return { ok: true };
  };
  setupClaudeCode(REPO_ROOT, { env: {}, home, log: () => {}, run });
  assert.deepEqual(calls, ["mcp add craftkit", "mcp remove craftkit", "mcp add craftkit"]);
  assert.equal(readJson(claudeSettingsPath({ env: {}, home })).hooks.PreToolUse.length, 1);

  const home2 = mkdtempSync(join(tmpdir(), "ckcc2-"));
  setupClaudeCode(REPO_ROOT, { scope: "project", env: {}, home: home2, log: () => {}, run: () => ({ ok: true }) });
  assert.equal(existsSync(claudeSettingsPath({ env: {}, home: home2 })), false);

  // No hook when the server could not be registered (no claude command).
  const home3 = mkdtempSync(join(tmpdir(), "ckcc3-"));
  setupClaudeCode(REPO_ROOT, { env: {}, home: home3, log: () => {}, run: () => ({ ok: false, error: "the claude command was not found" }) });
  assert.equal(existsSync(claudeSettingsPath({ env: {}, home: home3 })), false);
});

test("craft_apps flags several project folders from a non-Claude Code client, and says when no guard hook runs", async () => {
  const [a, b] = ["ckmr1-", "ckmr2-"].map((x) => mkdtempSync(join(tmpdir(), x)));
  const c = fakeClient({ answerRoots: () => ({ result: { roots: [{ uri: fileUri(a) }, { uri: fileUri(b) }] } }) });
  await c.init();
  c.notify("notifications/initialized");
  const text = await c.apps();
  assert.match(text, /Several project folders came from one client \(2\).*craftkit-desktop/);
  if (/unconfined/.test(text)) assert.match(text, /unconfined \(no guard hook in this client\)/);
  assert.doesNotMatch(text, /guard hook checks paths/);

  const cc = fakeClient({ clientName: "claude-code", answerRoots: () => ({ result: { roots: [{ uri: fileUri(a) }, { uri: fileUri(b) }] } }) });
  await cc.init();
  cc.notify("notifications/initialized");
  const ccText = await cc.apps();
  assert.doesNotMatch(ccText, /Several project folders came from one client/);
  if (/unconfined/.test(ccText)) assert.match(ccText, /unconfined \(guard hook checks paths\)/);
});

test("zip writer makes a readable archive", () => {
  const d = mkdtempSync(join(tmpdir(), "ckzip-"));
  mkdirSync(join(d, "src", "references"), { recursive: true });
  writeFileSync(join(d, "src", "SKILL.md"), "---\nname: x\n---\nhello");
  writeFileSync(join(d, "src", "references", "a.md"), "a".repeat(5000));
  const out = join(d, "x.zip");
  assert.equal(zipDir(join(d, "src"), out, "x"), 2);
  const buf = readFileSync(out);
  assert.equal(buf.readUInt32LE(0), 0x04034b50);
  assert.equal(buf.readUInt32LE(buf.length - 22), 0x06054b50);
  assert.equal(buf.readUInt16LE(buf.length - 22 + 10), 2);
  assert.ok(buf.includes(Buffer.from("x/references/a.md")));
});

test("line reader splits JSON messages and skips garbage", async () => {
  const stream = Readable.from(['{"a":1}\n{"b"', ':2}\r\nnot json\n\n{"c":3}\n']);
  const r = new LineReader(stream);
  const got = [];
  let garbage = 0;
  r.on("message", (m) => got.push(m));
  r.on("garbage", () => garbage++);
  await new Promise((res) => r.on("end", res));
  assert.deepEqual(got, [{ a: 1 }, { b: 2 }, { c: 3 }]);
  assert.equal(garbage, 1);
});
