// Unit tests: no Craft apps needed.  node --test test/unit.test.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, mkdirSync, writeFileSync, existsSync, utimesSync } from "node:fs";
import { tmpdir, homedir, platform } from "node:os";
import { join, parse, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { VERSION, REPO_SLUG } from "../lib/version.mjs";
import { Readable } from "node:stream";
import { APPS, APP_IDS, getApp, defaultPort } from "../lib/apps.mjs";
import { isSafeProjectDir, rootFlags, effectiveRoots, isInside } from "../lib/roots.mjs";
import { pathLikeArgs, TOOLS } from "../lib/gateway.mjs";
import { decide, classify } from "../lib/guard.mjs";
import { SYNC, schemaSummary, makeScrubber } from "../lib/sync.mjs";
import { zipDir, findDesktopConfig, desktopConfigPath } from "../lib/setup.mjs";
import { readJsonFile } from "../lib/config.mjs";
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
    const mcp = JSON.parse(readFileSync(join(repo, ".mcp.json"), "utf8"));
    assert.deepEqual(mcp.mcpServers.craftkit.args.slice(-1), ["mcp"]);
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
