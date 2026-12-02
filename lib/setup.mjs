// `craftkit setup`: register CraftKit with Claude clients, and `craftkit pack-skills`: zip the skills
// for clients that take uploaded skills (Claude Desktop and claude.ai: Settings › Capabilities › Skills).

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, copyFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { homedir, platform } from "node:os";
import { join, dirname, relative, resolve } from "node:path";
import { deflateRawSync } from "node:zlib";
import { APPS } from "./apps.mjs";
import { readJsonFile } from "./config.mjs";

const DESKTOP_CONFIG = "claude_desktop_config.json";

// Where Claude Desktop reads claude_desktop_config.json.
//
// On Windows the Microsoft Store (MSIX) build does not read %APPDATA%\Claude. Current Store builds
// keep their data in %LOCALAPPDATA%\Claude-Data\claude_<package id>\, older ones in the package's
// redirected folder %LOCALAPPDATA%\Packages\Claude_<package id>\LocalCache\Roaming\Claude\. So the
// lookup takes, in order: an existing config in Claude-Data, an existing one under Packages, an
// existing %APPDATA%\Claude config (the installer build); with no config file anywhere, a Store data
// folder that exists (the file is created there), and last %APPDATA%\Claude. When one step finds
// several files or folders, the most recently modified wins and `note` names it. install.ps1
// checks the same folders to decide whether Claude Desktop is installed.
//
// os, env and home are parameters so the tests can fake each layout on any OS.
export function findDesktopConfig({ os = platform(), env = process.env, home = homedir() } = {}) {
  if (os === "darwin") return { path: join(home, "Library", "Application Support", "Claude", DESKTOP_CONFIG), source: "default" };
  if (os !== "win32") return { path: join(env.XDG_CONFIG_HOME || join(home, ".config"), "Claude", DESKTOP_CONFIG), source: "default" };

  const local = env.LOCALAPPDATA || join(home, "AppData", "Local");
  const roaming = env.APPDATA || join(home, "AppData", "Roaming");
  const store = claudeFolders(join(local, "Claude-Data"), []);
  const legacy = claudeFolders(join(local, "Packages"), ["LocalCache", "Roaming", "Claude"]);
  const installer = join(roaming, "Claude", DESKTOP_CONFIG);
  const configsIn = (dirs) => dirs.map((d) => join(d, DESKTOP_CONFIG)).filter(isFile);

  const steps = [
    { source: "store", what: "Claude Desktop configs from the Microsoft Store app", found: configsIn(store) },
    { source: "store-legacy", what: "Claude Desktop configs from the Microsoft Store app (Packages folder)", found: configsIn(legacy) },
    { source: "appdata", what: "", found: [installer].filter(isFile) },
    { source: "store", what: "Microsoft Store data folders for Claude Desktop", found: store, folders: true },
    { source: "store-legacy", what: "Microsoft Store data folders for Claude Desktop (Packages folder)", found: legacy, folders: true },
  ];
  for (const { source, what, found, folders } of steps) {
    if (!found.length) continue;
    const [chosen, ...others] = byNewest(found);
    const path = folders ? join(chosen, DESKTOP_CONFIG) : chosen;
    const note = others.length ? `Found ${found.length} ${what}; using the most recently modified: ${path} (also found: ${others.join(", ")})` : undefined;
    return { path, source, note };
  }
  return { path: installer, source: "appdata" };
}

// The path alone; `log` gets the note when the lookup had to choose between several Store configs.
export function desktopConfigPath({ log, ...opts } = {}) {
  const found = findDesktopConfig(opts);
  if (found.note && log) log(found.note);
  return found.path;
}

// Subfolders of `parent` named Claude_* (any case), each joined with `sub`, that exist.
function claudeFolders(parent, sub) {
  let names;
  try {
    names = readdirSync(parent);
  } catch {
    return [];
  }
  return names.filter((n) => /^claude_/i.test(n)).map((n) => join(parent, n, ...sub)).filter(isDir);
}

function isFile(p) {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
}

function isDir(p) {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}

// Newest first; equal times fall back to name order, so the choice is stable.
function byNewest(paths) {
  const mtime = (p) => {
    try {
      return statSync(p).mtimeMs;
    } catch {
      return 0;
    }
  };
  return paths.map((p) => [p, mtime(p)]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([p]) => p);
}

// absolute: register the full path of the Node (or Bun) running this script. Desktop apps on macOS
// and Linux do not inherit the shell's PATH, so "node" alone often fails there (Homebrew, nvm, fnm).
export function serverEntry(repoRoot, sub = ["mcp"], { absolute = false } = {}) {
  const command = absolute || !/node(\.exe)?$/i.test(process.execPath) ? process.execPath : "node";
  return { command, args: [join(repoRoot, "bin", "craftkit.mjs"), ...sub] };
}

// ---- Claude Desktop --------------------------------------------------------------------------
//
// The Claude desktop app starts one copy of each server in its config and also hands that copy to
// every session in its Code tab, under the same name. A desktop entry called `craftkit` therefore
// answers in place of the copy Claude Code starts for each session, and the app reports the folder
// of every open session to it as MCP roots: with two projects open, both work in the first one's
// folder and each can write into the other's. So the desktop entry has its own name,
// `craftkit-desktop` (`<app>-desktop` with --direct), never takes a project folder
// (CRAFTKIT_NO_PROJECT_DIR=1, so it works in ~/CraftKit), and Claude Code's settings deny it, so
// Code sessions keep their own copy and their own folder. Chat and Cowork use the desktop entry.

export const DESKTOP_SUFFIX = "-desktop";
const DESKTOP_ENV = { CRAFTKIT_NO_PROJECT_DIR: "1" };

export function desktopServerNames({ direct = false } = {}) {
  return direct ? APPS.map((a) => `${a.id}${DESKTOP_SUFFIX}`) : [`craftkit${DESKTOP_SUFFIX}`];
}

const allDesktopNames = () => [...desktopServerNames(), ...desktopServerNames({ direct: true })];

// A CraftKit entry in the desktop config, under a current name or an older one (`craftkit`, `<app>`).
function isOurDesktopEntry(name, entry) {
  const args = Array.isArray(entry?.args) ? entry.args.join(" ") : "";
  if (!/craftkit\.mjs/.test(args)) return false;
  const base = name.endsWith(DESKTOP_SUFFIX) ? name.slice(0, -DESKTOP_SUFFIX.length) : name;
  return base === "craftkit" || APPS.some((a) => a.id === base);
}

function readDesktopConfig(p) {
  if (!existsSync(p)) return {};
  try {
    return readJsonFile(p);
  } catch (e) {
    throw new Error(`${p} is not valid JSON (${e.message}); fix it first, nothing was changed`);
  }
}

const RESTART = "Quit Claude Desktop completely and start it again to load the change (Windows: right-click its tray icon › Quit, because closing the window leaves it running; macOS: Claude › Quit).";

export function setupDesktop(repoRoot, { direct = false, dryRun = false, log = console.log, os, env = process.env, home = homedir() } = {}) {
  const p = desktopConfigPath({ log, os, env, home });
  const cfg = readDesktopConfig(p);
  cfg.mcpServers = cfg.mcpServers || {};
  const entries = Object.fromEntries(
    desktopServerNames({ direct }).map((name) => {
      const sub = direct ? ["direct", name.slice(0, -DESKTOP_SUFFIX.length)] : ["mcp"];
      return [name, { ...serverEntry(repoRoot, sub, { absolute: true }), env: { ...DESKTOP_ENV } }];
    }),
  );
  const names = Object.keys(entries);
  const old = Object.keys(cfg.mcpServers).filter((k) => isOurDesktopEntry(k, cfg.mcpServers[k]));
  const replaced = old.filter((k) => !names.includes(k));
  for (const k of old) delete cfg.mcpServers[k];
  Object.assign(cfg.mcpServers, entries);
  if (dryRun) {
    log(`Would write ${p}:\n${JSON.stringify({ mcpServers: entries }, null, 2)}`);
    if (replaced.length) log(`Would remove the older entries ${replaced.join(", ")} from it.`);
  } else {
    mkdirSync(dirname(p), { recursive: true });
    if (existsSync(p)) {
      const backup = `${p}.craftkit-backup-${Date.now()}`;
      copyFileSync(p, backup);
      log(`Backed up ${p} to ${backup}`);
    }
    writeFileSync(p, JSON.stringify(cfg, null, 2) + "\n");
    log(`Registered ${names.join(", ")} in ${p} for the desktop app's Chat and Cowork. It works in the CraftKit workspace (~/CraftKit) and never takes a project folder.`);
    if (replaced.length) log(`Removed the older entries ${replaced.join(", ")}: under those names the desktop app's copy answered in place of Claude Code's own copy in the Code tab.`);
  }
  const d = syncCodeDenies({ add: names, drop: allDesktopNames() }, { dryRun, log, env, home });
  if (d.skipped) log(`Claude Code is not set up here (no ${dirname(d.path)}). If you install it later, run setup --desktop again so its sessions skip the desktop copy.`);
  else if (d.changed) log(`${dryRun ? "Would add" : "Added"} ${names.map((n) => `mcp__${n}`).join(", ")} to permissions.deny in ${d.path}, so Claude Code sessions (the Code tab included) use their own copy, which gets the session's project folder.`);
  if (!dryRun) log(RESTART);
  return p;
}

// Take CraftKit's entries (current and older names) out of Claude Desktop's config, and its deny rules
// out of Claude Code's settings.
export function removeDesktop({ dryRun = false, log = console.log, os, env = process.env, home = homedir() } = {}) {
  const p = desktopConfigPath({ log, os, env, home });
  let removed = false;
  if (!existsSync(p)) log(`No Claude Desktop config at ${p}; nothing to remove there.`);
  else {
    const cfg = readDesktopConfig(p);
    const servers = cfg.mcpServers || {};
    const ours = Object.keys(servers).filter((k) => isOurDesktopEntry(k, servers[k]));
    if (!ours.length) log("No CraftKit entries in the Claude Desktop config.");
    else if (dryRun) {
      log(`Would remove ${ours.join(", ")} from ${p}`);
      removed = true;
    } else {
      copyFileSync(p, `${p}.craftkit-backup-${Date.now()}`);
      for (const k of ours) delete servers[k];
      writeFileSync(p, JSON.stringify(cfg, null, 2) + "\n");
      log(`Removed ${ours.join(", ")} from ${p}. ${RESTART}`);
      removed = true;
    }
  }
  const d = syncCodeDenies({ drop: allDesktopNames() }, { dryRun, log, env, home });
  if (d.changed) log(`${dryRun ? "Would remove" : "Removed"} the deny rules for CraftKit's desktop entries from ${d.path}.`);
  return removed;
}

// ---- Claude Code's user settings -------------------------------------------------------------

export function claudeSettingsPath({ env = process.env, home = homedir() } = {}) {
  return join(env.CLAUDE_CONFIG_DIR || join(home, ".claude"), "settings.json");
}

// Change Claude Code's user settings with fn(settings), which returns true when it changed them.
// The file is backed up before it is rewritten; one that is not valid JSON is left alone.
// requireDir: do nothing when Claude Code's folder does not exist (Claude Code is not installed).
function editClaudeSettings(fn, { dryRun = false, log = console.log, env = process.env, home = homedir(), requireDir = true } = {}) {
  const p = claudeSettingsPath({ env, home });
  if (requireDir && !existsSync(dirname(p))) return { path: p, skipped: true };
  let s = {};
  if (existsSync(p)) {
    try {
      s = readJsonFile(p);
    } catch (e) {
      log(`${p} is not valid JSON (${e.message}); left it unchanged.`);
      return { path: p, error: true };
    }
  }
  if (!fn(s)) return { path: p, changed: false };
  if (!dryRun) {
    if (existsSync(p)) copyFileSync(p, `${p}.craftkit-backup-${Date.now()}`);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, JSON.stringify(s, null, 2) + "\n");
  }
  return { path: p, changed: true };
}

// Add `mcp__<name>` deny rules for the names in `add`, and drop CraftKit's other ones listed in `drop`.
function syncCodeDenies({ add = [], drop = [] }, opts) {
  const addRules = add.map((n) => `mcp__${n}`);
  const dropRules = drop.map((n) => `mcp__${n}`).filter((r) => !addRules.includes(r));
  return editClaudeSettings((s) => {
    const before = Array.isArray(s.permissions?.deny) ? s.permissions.deny : [];
    const deny = before.filter((r) => !dropRules.includes(r));
    for (const r of addRules) if (!deny.includes(r)) deny.push(r);
    if (JSON.stringify(deny) === JSON.stringify(before)) return false;
    s.permissions = s.permissions && typeof s.permissions === "object" ? s.permissions : {};
    if (deny.length) s.permissions.deny = deny;
    else delete s.permissions.deny;
    if (!Object.keys(s.permissions).length) delete s.permissions;
    return true;
  }, opts);
}

// The guard hook (hooks/guard.mjs) asks before overwrites, email sends and paths outside the granted
// folders. The plugin registers it, but the Claude desktop app's Code tab does not load plugins
// installed with the claude command, so setup --claude-code puts it in Claude Code's user settings too.
// On Windows the command starts with plain `node` (Windows apps inherit PATH, and a command that
// starts with a quoted path can lose its quotes under cmd.exe); macOS and Linux get the full path to
// Node, because desktop apps there do not inherit the shell's PATH.
export function guardHookEntry(repoRoot, { os = platform() } = {}) {
  const plugin = readJsonFile(join(repoRoot, "hooks", "hooks.json"));
  const matcher = plugin.hooks.PreToolUse[0].matcher;
  const fwd = (p) => p.split("\\").join("/");
  const node = os === "win32" ? "node" : `"${fwd(serverEntry(repoRoot, [], { absolute: true }).command)}"`;
  return { matcher, hooks: [{ type: "command", command: `${node} "${fwd(join(repoRoot, "hooks", "guard.mjs"))}"`, timeout: 10 }] };
}

const isGuardEntry = (e) => /craft_\(call\|cli\)/.test(e?.matcher || "") && (e?.hooks || []).some((h) => /hooks[\\/]guard\.mjs/.test(h?.command || ""));

export function setupGuardHook(repoRoot, { dryRun = false, log = console.log, env = process.env, home = homedir() } = {}) {
  const entry = guardHookEntry(repoRoot);
  const r = editClaudeSettings(
    (s) => {
      const pre = Array.isArray(s.hooks?.PreToolUse) ? s.hooks.PreToolUse : [];
      const ours = pre.filter(isGuardEntry);
      if (ours.length === 1 && JSON.stringify(ours[0]) === JSON.stringify(entry)) return false;
      const next = [];
      let placed = false;
      for (const e of pre) {
        if (!isGuardEntry(e)) next.push(e);
        else if (!placed) {
          next.push(entry);
          placed = true;
        }
      }
      if (!placed) next.push(entry);
      s.hooks = s.hooks && typeof s.hooks === "object" ? s.hooks : {};
      s.hooks.PreToolUse = next;
      return true;
    },
    { dryRun, log, env, home, requireDir: false },
  );
  if (r.changed) log(`${dryRun ? "Would add" : "Added"} CraftKit's guard hook to ${r.path} (PreToolUse), so it also runs in the Claude desktop app's Code tab, which does not load the plugin's hooks.`);
  else if (!r.error) log(`CraftKit's guard hook is already in ${r.path}.`);
  return r;
}

export function removeGuardHook({ dryRun = false, log = console.log, env = process.env, home = homedir() } = {}) {
  const r = editClaudeSettings(
    (s) => {
      const pre = Array.isArray(s.hooks?.PreToolUse) ? s.hooks.PreToolUse : [];
      const next = pre.filter((e) => !isGuardEntry(e));
      if (next.length === pre.length) return false;
      if (next.length) s.hooks.PreToolUse = next;
      else delete s.hooks.PreToolUse;
      if (!Object.keys(s.hooks).length) delete s.hooks;
      return true;
    },
    { dryRun, log, env, home },
  );
  if (r.changed) log(`${dryRun ? "Would remove" : "Removed"} CraftKit's guard hook from ${r.path}.`);
  return r;
}

// ---- Claude Code -----------------------------------------------------------------------------

export function setupClaudeCode(repoRoot, { scope = "user", direct = false, dryRun = false, log = console.log, env = process.env, home = homedir(), run = runClaude } = {}) {
  const entries = direct ? APPS.map((a) => [a.id, serverEntry(repoRoot, ["direct", a.id], { absolute: true })]) : [["craftkit", serverEntry(repoRoot, ["mcp"], { absolute: true })]];
  let added = 0;
  for (const [name, entry] of entries) {
    // `claude mcp add NAME -- COMMAND ARGS…` needs no JSON, so no shell quoting can break it.
    const args = ["mcp", "add", name, "--scope", scope, "--", entry.command, ...entry.args];
    if (dryRun) {
      log(`Would run: claude ${args.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(" ")}`);
      added++;
      continue;
    }
    let r = run(args);
    // On a second run the server is already there and `mcp add` refuses: replace it, so the path stays current.
    if (!r.ok && /already exists/i.test(r.error || "")) {
      run(["mcp", "remove", name, "--scope", scope]);
      r = run(args);
    }
    if (r.ok) added++;
    log(r.ok ? `claude mcp add ${name} (scope ${scope}): ok` : `claude mcp add ${name} failed: ${r.error}`);
  }
  if (!added) return;
  if (scope === "user") setupGuardHook(repoRoot, { dryRun, log, env, home });
  else log("The guard hook goes in user settings only; with --project, install the plugin for it (README: Install).");
  log("Each Claude Code session starts its own copy, with that session's folder. The plugin (README: Install) adds the skills and slash commands in terminal sessions.");
}

// Run the Claude Code CLI without a shell. On Windows an npm install provides claude.cmd, which
// needs cmd.exe; then each argument is quoted for it.
export function runClaude(args) {
  try {
    execFileSync("claude", args, { stdio: "pipe", windowsHide: true });
    return { ok: true };
  } catch (e) {
    if (e.code !== "ENOENT" || platform() !== "win32") return { ok: false, error: String(e.stderr || e.message).trim() };
  }
  try {
    const quoted = args.map((a) => `"${String(a).replace(/"/g, '\\"')}"`);
    execFileSync("claude.cmd", quoted, { stdio: "pipe", shell: true, windowsHide: true });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.code === "ENOENT" ? "the claude command was not found (install Claude Code first)" : String(e.stderr || e.message).trim() };
  }
}

export function genericSnippet(repoRoot) {
  return JSON.stringify({ mcpServers: { craftkit: serverEntry(repoRoot) } }, null, 2);
}

// ---- a tiny zip writer (deflate), so packing skills needs no extra tools ---------------------

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
}

function walk(dir, base = dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, base, out);
    else out.push({ abs: p, rel: relative(base, p).split("\\").join("/") });
  }
  return out;
}

export function zipDir(srcDir, outFile, prefix) {
  const files = walk(srcDir);
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const data = readFileSync(f.abs);
    const comp = deflateRawSync(data, { level: 9 });
    const name = Buffer.from(prefix ? `${prefix}/${f.rel}` : f.rel, "utf8");
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(0, 10);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, name, comp);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(8, 10);
    cen.writeUInt32LE(0, 12);
    cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(comp.length, 20);
    cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(name.length, 28);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, name);
    offset += 30 + name.length + comp.length;
  }
  const cenBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cenBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, Buffer.concat([...chunks, cenBuf, end]));
  return files.length;
}

// skillsDir: the folder holding one subfolder per skill (each with SKILL.md).
export function packSkills(skillsDir, outDir, log = console.log) {
  const made = [];
  for (const name of readdirSync(skillsDir)) {
    const dir = join(skillsDir, name);
    if (!existsSync(join(dir, "SKILL.md"))) continue;
    const out = resolve(outDir, `${name}.zip`);
    const n = zipDir(dir, out, name);
    made.push(out);
    log(`  ${name}.zip (${n} files)`);
  }
  return made;
}
