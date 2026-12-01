// Find the Craft apps installed on this computer: Windows, macOS and Linux.
//
// Order of precedence for each app:
//   1. CRAFTKIT_<APP>_CLI or "apps.<id>.cli" in the config file
//   2. the install roots from the config file / CRAFTKIT_INSTALL_ROOT
//   3. the platform's usual install folders
//   4. the PATH

import { existsSync, statSync } from "node:fs";
import { homedir, platform } from "node:os";
import { join, dirname, delimiter, basename } from "node:path";
import { execFile } from "node:child_process";
import { APPS } from "./apps.mjs";
import { appSettings, isEnabled, loadConfig } from "./config.mjs";

const OS = platform();
const EXE = OS === "win32" ? ".exe" : "";

function isFile(p) {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
}

function onPath(name) {
  for (const dir of (process.env.PATH || "").split(delimiter)) {
    if (!dir) continue;
    const p = join(dir, name + EXE);
    if (isFile(p)) return p;
  }
  return undefined;
}

function candidateDirs(app, cfg) {
  const out = [];
  const add = (base, rel) => base && out.push(join(base, rel));
  for (const root of cfg.installRoots) {
    for (const d of app.winDirs) add(root, d);
    add(root, app.name);
    add(root, app.id);
    add(root, join(app.macApp, "Contents", "MacOS"));
  }
  if (OS === "win32") {
    const e = process.env;
    const bases = [e.ProgramFiles, e.ProgramW6432, e["ProgramFiles(x86)"], e.LOCALAPPDATA && join(e.LOCALAPPDATA, "Programs")];
    for (const b of bases) for (const d of app.winDirs) add(b, d);
  } else if (OS === "darwin") {
    for (const base of ["/Applications", join(homedir(), "Applications"), "/Applications/ArtCraft", join(homedir(), "Applications", "ArtCraft")]) {
      add(base, join(app.macApp, "Contents", "MacOS"));
    }
  } else {
    for (const base of ["/opt", "/usr/lib", "/usr/local/lib", join(homedir(), ".local", "lib"), join(homedir(), ".local", "opt")]) {
      add(base, app.id);
      add(base, join("artcraft", app.id));
      add(base, app.name);
    }
    out.push(join(homedir(), ".local", "bin"), "/usr/local/bin", "/usr/bin");
  }
  return out;
}

export function findApp(app, cfg = loadConfig()) {
  const s = appSettings(cfg, app.id);
  if (s.cli) return isFile(s.cli) ? { cli: s.cli, gui: s.gui || sibling(s.cli, app), source: "configured" } : { error: `configured CLI not found: ${s.cli}` };
  for (const dir of candidateDirs(app, cfg)) {
    const cli = join(dir, app.bin + EXE);
    if (isFile(cli)) return { cli, gui: s.gui || sibling(cli, app), source: "install folder" };
  }
  const p = onPath(app.bin);
  if (p) return { cli: p, gui: s.gui || sibling(p, app), source: "PATH" };
  return null;
}

function sibling(cli, app) {
  const g = join(dirname(cli), app.gui + EXE);
  if (isFile(g)) return g;
  if (OS === "darwin") {
    for (const base of ["/Applications", join(homedir(), "Applications")]) {
      const bundle = join(base, app.macApp);
      if (existsSync(bundle)) return bundle; // launched with `open -a`
    }
  }
  return undefined;
}

// All apps, installed or not, with their paths. Fast: only checks the filesystem.
export function discoverAll(cfg = loadConfig()) {
  return APPS.map((app) => {
    const enabled = isEnabled(cfg, app.id);
    const found = findApp(app, cfg);
    return {
      app,
      enabled,
      installed: !!(found && found.cli),
      cli: found?.cli,
      gui: found?.gui,
      source: found?.source,
      error: found?.error,
    };
  });
}

export function cliVersion(cli, timeoutMs = 10000) {
  return new Promise((res) => {
    execFile(cli, ["--version"], { timeout: timeoutMs, windowsHide: true }, (err, stdout, stderr) => {
      const text = `${stdout || ""}${stderr || ""}`.trim().split(/\r?\n/)[0] || "";
      const m = text.match(/(\d+\.\d+\.\d+(?:[-+.][\w.]+)?)/);
      res(m ? m[1] : err ? null : text || null);
    });
  });
}

export function displayName(p) {
  return p ? basename(p) : "";
}
