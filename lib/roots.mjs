// Sandbox folders. Every Craft MCP server that supports it is started confined to folders CraftKit
// chooses: the apps' commands may read only inside the read roots and write only inside the write
// roots. This module decides those folders and translates them into each app's flags.

import { mkdirSync, existsSync, realpathSync } from "node:fs";
import { homedir, platform } from "node:os";
import { join, resolve, parse, sep, relative, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const IS_WIN = platform() === "win32";

function norm(p) {
  let r = resolve(p);
  try {
    r = realpathSync.native(r);
  } catch {
    /* keep the resolved path when it does not exist yet */
  }
  return IS_WIN ? r.toLowerCase() : r;
}

export function isInside(child, parent) {
  const c = norm(child);
  const p = norm(parent);
  if (c === p) return true;
  const rel = relative(p, c);
  return !!rel && !rel.startsWith("..") && !isAbsolute(rel);
}

function systemDirs() {
  if (IS_WIN) {
    const e = process.env;
    return [e.SystemRoot || "C:\\Windows", e.ProgramFiles, e["ProgramFiles(x86)"], e.ProgramW6432, e.ProgramData]
      .filter(Boolean);
  }
  // Only folders that hold the system or installed programs. macOS keeps temp and user data under
  // /private/var, and Linux projects often live in /var/www or /opt, so those stay allowed.
  if (platform() === "darwin") return ["/System", "/Library", "/Applications", "/usr", "/bin", "/sbin", "/etc", "/private/etc", "/private/var/db", "/opt/homebrew", "/cores"];
  return ["/usr", "/bin", "/sbin", "/etc", "/proc", "/sys", "/dev", "/boot", "/lib", "/lib64", "/snap", "/var/lib", "/var/log", "/var/cache"];
}

// A project folder is granted only when it is a real working folder: not a drive or filesystem root,
// not the home folder itself, not a system or program folder.
export function isSafeProjectDir(dir) {
  if (!dir) return { ok: false, why: "no folder" };
  const abs = resolve(dir);
  if (!existsSync(abs)) return { ok: false, why: "does not exist" };
  const { root } = parse(abs);
  if (norm(abs) === norm(root)) return { ok: false, why: "is a filesystem root" };
  if (norm(abs) === norm(homedir())) return { ok: false, why: "is the home folder itself" };
  for (const s of systemDirs()) if (isInside(abs, s)) return { ok: false, why: `is inside the system folder ${s}` };
  return { ok: true };
}

function unique(list) {
  const seen = new Set();
  const out = [];
  for (const p of list) {
    if (!p) continue;
    const k = norm(p);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(resolve(p));
  }
  return out;
}

// One MCP root ({ uri: "file:///…", name }) as a local path, or null when it is not a file URI.
export function rootUriToPath(root) {
  const uri = typeof root === "string" ? root : root?.uri;
  if (typeof uri !== "string" || !/^file:/i.test(uri)) return null;
  try {
    return fileURLToPath(uri);
  } catch {
    return null;
  }
}

// Which project folders to grant, from the best source that offers a safe one:
//   1. the MCP roots the client reports (roots/list), unless useClientRoots is off;
//   2. CRAFTKIT_PROJECT_DIR, then CLAUDE_PROJECT_DIR;
//   3. the folder the server was started in, when it is a safe one. Some clients (the Claude
//      desktop app on Windows) start MCP servers in C:\Windows\System32, which never qualifies.
// clientRoots is undefined when the client has not reported roots (or does not support them).
export function pickProjectDirs(cfg, clientRoots) {
  const notes = [];
  if (!cfg.useProjectDir) return { dirs: [], source: null, notes };
  const tiers = [];
  if (cfg.useClientRoots !== false && Array.isArray(clientRoots)) {
    const dirs = [];
    for (const r of clientRoots) {
      const p = rootUriToPath(r);
      if (p) dirs.push(p);
      else notes.push(`client root ${typeof r === "string" ? r : r?.uri} skipped: not a local file:// folder`);
    }
    tiers.push({ source: "the client's MCP roots", dirs });
  }
  for (const e of cfg.projectDirEnv || []) tiers.push({ source: e.from, dirs: [e.dir] });
  if (cfg.cwd) tiers.push({ source: "the server's working folder", dirs: [cfg.cwd] });
  for (const t of tiers) {
    const ok = [];
    for (const d of t.dirs) {
      const verdict = isSafeProjectDir(d);
      if (verdict.ok) ok.push(d);
      else notes.push(`project folder ${d} (from ${t.source}) not granted: it ${verdict.why}`);
    }
    if (ok.length) return { dirs: unique(ok), source: t.source, notes };
  }
  return { dirs: [], source: null, notes };
}

// clientRoots: the client's MCP roots, when it reported them (see pickProjectDirs).
export function computeRoots(cfg, { clientRoots } = {}) {
  const notes = [];
  if (!existsSync(cfg.workspace)) {
    try {
      mkdirSync(cfg.workspace, { recursive: true });
      notes.push(`created the workspace ${cfg.workspace}`);
    } catch (e) {
      notes.push(`could not create the workspace ${cfg.workspace}: ${e.message}`);
    }
  }
  const picked = pickProjectDirs(cfg, clientRoots);
  notes.push(...picked.notes);
  const project = picked.dirs[0] || null;
  const primary = project || cfg.workspace;
  const write = unique([primary, ...picked.dirs, cfg.workspace, ...cfg.writeRoots]).filter((p) => existsSync(p));
  const media = [];
  if (cfg.mediaFolders) {
    for (const name of ["Pictures", "Videos", "Movies", "Music"]) {
      const p = join(homedir(), name);
      if (existsSync(p)) media.push(p);
    }
  }
  const read = unique([...write, ...cfg.readRoots, ...media]).filter((p) => existsSync(p));
  return { primary, project, projectDirs: picked.dirs, projectSource: picked.source, workspace: cfg.workspace, read, write, notes };
}

// The flags for one app's MCP server, in headless mode.
export function rootFlags(app, roots) {
  const r = (p) => ["--automation-read-root", p];
  const w = (p) => ["--automation-write-root", p];
  switch (app.roots) {
    case "multi":
      return [...roots.read.flatMap(r), ...roots.write.flatMap(w)];
    case "multi-read":
      return [...roots.read.flatMap(r), ...w(roots.primary)];
    case "single":
      return [...r(roots.primary), ...w(roots.primary)];
    case "allow-path":
      return [...roots.write.flatMap((p) => ["--allow-path", p])];
    case "files":
      return ["--files", roots.primary];
    default:
      return [];
  }
}

// The folders an app can actually reach, for reporting and for the guard hook.
export function effectiveRoots(app, roots) {
  switch (app.roots) {
    case "multi":
      return { read: roots.read, write: roots.write, confined: true };
    case "multi-read":
      return { read: roots.read, write: [roots.primary], confined: true };
    case "single":
      return { read: [roots.primary], write: [roots.primary], confined: true };
    case "allow-path":
      return { read: roots.write, write: roots.write, confined: true };
    case "files":
      return { read: [roots.primary], write: [roots.primary], confined: true };
    default:
      return { read: roots.read, write: roots.write, confined: false };
  }
}

export function insideAny(p, list) {
  return list.some((root) => isInside(p, root));
}

export { sep };
