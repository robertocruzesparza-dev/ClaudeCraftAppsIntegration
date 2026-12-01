// Sandbox folders. Every Craft MCP server that supports it is started confined to folders CraftKit
// chooses: the apps' commands may read only inside the read roots and write only inside the write
// roots. This module decides those folders and translates them into each app's flags.

import { mkdirSync, existsSync, realpathSync } from "node:fs";
import { homedir, platform } from "node:os";
import { join, resolve, parse, sep, relative, isAbsolute } from "node:path";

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

export function computeRoots(cfg) {
  const notes = [];
  if (!existsSync(cfg.workspace)) {
    try {
      mkdirSync(cfg.workspace, { recursive: true });
      notes.push(`created the workspace ${cfg.workspace}`);
    } catch (e) {
      notes.push(`could not create the workspace ${cfg.workspace}: ${e.message}`);
    }
  }
  let project = null;
  if (cfg.useProjectDir) {
    const verdict = isSafeProjectDir(cfg.projectDir);
    if (verdict.ok) project = resolve(cfg.projectDir);
    else notes.push(`project folder ${cfg.projectDir} not granted: it ${verdict.why}`);
  }
  const primary = project || cfg.workspace;
  const write = unique([primary, cfg.workspace, ...cfg.writeRoots]).filter((p) => existsSync(p));
  const media = [];
  if (cfg.mediaFolders) {
    for (const name of ["Pictures", "Videos", "Movies", "Music"]) {
      const p = join(homedir(), name);
      if (existsSync(p)) media.push(p);
    }
  }
  const read = unique([...write, ...cfg.readRoots, ...media]).filter((p) => existsSync(p));
  return { primary, project, workspace: cfg.workspace, read, write, notes };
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
