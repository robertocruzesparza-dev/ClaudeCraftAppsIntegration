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

export function setupDesktop(repoRoot, { direct = false, dryRun = false, log = console.log } = {}) {
  const p = desktopConfigPath({ log });
  let cfg = {};
  if (existsSync(p)) {
    try {
      cfg = readJsonFile(p);
    } catch (e) {
      throw new Error(`${p} is not valid JSON (${e.message}); fix it first, nothing was changed`);
    }
  }
  cfg.mcpServers = cfg.mcpServers || {};
  const entries = direct ? Object.fromEntries(APPS.map((a) => [a.id, serverEntry(repoRoot, ["direct", a.id], { absolute: true })])) : { craftkit: serverEntry(repoRoot, ["mcp"], { absolute: true }) };
  Object.assign(cfg.mcpServers, entries);
  if (dryRun) {
    log(`Would write ${p}:\n${JSON.stringify({ mcpServers: entries }, null, 2)}`);
    return p;
  }
  mkdirSync(dirname(p), { recursive: true });
  if (existsSync(p)) {
    const backup = `${p}.craftkit-backup-${Date.now()}`;
    copyFileSync(p, backup);
    log(`Backed up ${p} to ${backup}`);
  }
  writeFileSync(p, JSON.stringify(cfg, null, 2) + "\n");
  log(`Registered ${Object.keys(entries).join(", ")} in ${p}. Restart Claude Desktop to load it.`);
  return p;
}

// Take CraftKit's entries (the gateway, and per-app ones from --direct) out of Claude Desktop's config.
export function removeDesktop({ dryRun = false, log = console.log } = {}) {
  const p = desktopConfigPath({ log });
  if (!existsSync(p)) {
    log(`No Claude Desktop config at ${p}; nothing to remove.`);
    return false;
  }
  let cfg;
  try {
    cfg = readJsonFile(p);
  } catch (e) {
    throw new Error(`${p} is not valid JSON (${e.message}); fix it first, nothing was changed`);
  }
  const servers = cfg.mcpServers || {};
  const ours = Object.keys(servers).filter((k) => {
    const args = (servers[k].args || []).join(" ");
    return /craftkit\.mjs/.test(args) && (k === "craftkit" || APPS.some((a) => a.id === k));
  });
  if (!ours.length) {
    log("No CraftKit entries in the Claude Desktop config.");
    return false;
  }
  if (dryRun) {
    log(`Would remove ${ours.join(", ")} from ${p}`);
    return true;
  }
  copyFileSync(p, `${p}.craftkit-backup-${Date.now()}`);
  for (const k of ours) delete servers[k];
  writeFileSync(p, JSON.stringify(cfg, null, 2) + "\n");
  log(`Removed ${ours.join(", ")} from ${p}. Restart Claude Desktop.`);
  return true;
}

export function setupClaudeCode(repoRoot, { scope = "user", direct = false, dryRun = false, log = console.log } = {}) {
  const entries = direct ? APPS.map((a) => [a.id, serverEntry(repoRoot, ["direct", a.id], { absolute: true })]) : [["craftkit", serverEntry(repoRoot, ["mcp"], { absolute: true })]];
  for (const [name, entry] of entries) {
    // `claude mcp add NAME -- COMMAND ARGS…` needs no JSON, so no shell quoting can break it.
    const args = ["mcp", "add", name, "--scope", scope, "--", entry.command, ...entry.args];
    if (dryRun) {
      log(`Would run: claude ${args.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(" ")}`);
      continue;
    }
    const r = runClaude(args);
    log(r.ok ? `claude mcp add ${name} (scope ${scope}): ok` : `claude mcp add ${name} failed: ${r.error}`);
  }
  log("For the skills and hooks too, install CraftKit as a plugin instead (README: Install).");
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
