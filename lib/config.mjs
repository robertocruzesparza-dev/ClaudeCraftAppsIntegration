// CraftKit configuration: an optional JSON file plus environment variables.
//
// File: $CRAFTKIT_CONFIG, else ~/.craftkit/config.json. Every key is optional:
// {
//   "workspace": "~/CraftKit",            // shared read/write folder, created when missing
//   "readRoots": ["~/Pictures/refs"],      // extra folders the apps may read
//   "writeRoots": ["D:/renders"],          // extra folders the apps may write (multi-root apps only)
//   "mediaFolders": true,                  // also let the apps read ~/Pictures, ~/Videos and ~/Music
//   "useProjectDir": true,                 // grant the session's project folder (when it is a safe one)
//   "useClientRoots": true,                // take that folder from the MCP roots the client reports
//   "installRoots": ["D:/Apps"],           // extra folders to search for Craft apps
//   "author": "Claude",                    // WordCraft's name for tracked changes and comments
//   "callTimeoutSec": 600,                 // default time limit for one tool call
//   "apps": {
//     "lightcraft": { "cli": "D:/LightCraft/lightcraft-cli.exe", "extraArgs": ["--library", "D:/Photos/lib"] },
//     "mailcraft": { "disabled": true }
//   }
// }
//
// Environment (wins over the file):
//   CRAFTKIT_WORKSPACE, CRAFTKIT_READ_ROOTS, CRAFTKIT_WRITE_ROOTS (path lists, ; on Windows, : elsewhere),
//   CRAFTKIT_PROJECT_DIR, CRAFTKIT_NO_PROJECT_DIR=1, CRAFTKIT_NO_CLIENT_ROOTS=1, CRAFTKIT_NO_MEDIA_FOLDERS=1,
//   CRAFTKIT_APPS (comma list: only these apps), CRAFTKIT_DISABLE (comma list),
//   CRAFTKIT_<APP>_CLI (full path of one app's CLI, e.g. CRAFTKIT_ANICRAFT_CLI), CRAFTKIT_INSTALL_ROOT.

import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve, delimiter } from "node:path";

export function expandHome(p) {
  if (typeof p !== "string" || !p) return p;
  if (p === "~") return homedir();
  if (p.startsWith("~/") || p.startsWith("~\\")) return join(homedir(), p.slice(2));
  return p;
}

export function stateDir() {
  return process.env.CRAFTKIT_STATE_DIR ? resolve(expandHome(process.env.CRAFTKIT_STATE_DIR)) : join(homedir(), ".craftkit");
}

export function configPath() {
  return process.env.CRAFTKIT_CONFIG ? resolve(expandHome(process.env.CRAFTKIT_CONFIG)) : join(stateDir(), "config.json");
}

function splitList(v) {
  if (!v) return [];
  return v.split(delimiter).map((s) => s.trim()).filter(Boolean);
}

function splitComma(v) {
  if (!v) return [];
  return v.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}

let cached;

export function loadConfig({ reload = false } = {}) {
  if (cached && !reload) return cached;
  let file = {};
  const p = configPath();
  if (existsSync(p)) {
    try {
      file = readJsonFile(p);
    } catch (e) {
      file = { _error: `could not read ${p}: ${e.message}` };
    }
  }
  const env = process.env;
  const cfg = {
    path: p,
    error: file._error,
    workspace: resolve(expandHome(env.CRAFTKIT_WORKSPACE || file.workspace || join(homedir(), "CraftKit"))),
    readRoots: [...splitList(env.CRAFTKIT_READ_ROOTS), ...(file.readRoots || [])].map((x) => resolve(expandHome(x))),
    writeRoots: [...splitList(env.CRAFTKIT_WRITE_ROOTS), ...(file.writeRoots || [])].map((x) => resolve(expandHome(x))),
    mediaFolders: env.CRAFTKIT_NO_MEDIA_FOLDERS ? false : file.mediaFolders !== false,
    useProjectDir: env.CRAFTKIT_NO_PROJECT_DIR ? false : file.useProjectDir !== false,
    useClientRoots: env.CRAFTKIT_NO_CLIENT_ROOTS ? false : file.useClientRoots !== false,
    // Where the project folder can come from, after the client's MCP roots (see roots.mjs).
    projectDirEnv: ["CRAFTKIT_PROJECT_DIR", "CLAUDE_PROJECT_DIR"].filter((k) => env[k]).map((k) => ({ from: k, dir: expandHome(env[k]) })),
    cwd: process.cwd(),
    installRoots: [...splitList(env.CRAFTKIT_INSTALL_ROOT), ...(file.installRoots || [])].map((x) => resolve(expandHome(x))),
    author: env.CRAFTKIT_AUTHOR || file.author || "Claude",
    callTimeoutSec: Number(env.CRAFTKIT_CALL_TIMEOUT_SEC || file.callTimeoutSec || 600),
    only: splitComma(env.CRAFTKIT_APPS),
    disabled: splitComma(env.CRAFTKIT_DISABLE),
    apps: file.apps || {},
  };
  for (const [id, a] of Object.entries(cfg.apps)) if (a && a.disabled) cfg.disabled.push(id);
  cached = cfg;
  return cfg;
}

export function appSettings(cfg, id) {
  const a = (cfg.apps && cfg.apps[id]) || {};
  const envCli = process.env[`CRAFTKIT_${id.toUpperCase().replace(/-/g, "_")}_CLI`];
  return {
    cli: envCli ? resolve(expandHome(envCli)) : a.cli ? resolve(expandHome(a.cli)) : undefined,
    gui: a.gui ? resolve(expandHome(a.gui)) : undefined,
    extraArgs: Array.isArray(a.extraArgs) ? a.extraArgs.map(String) : [],
    env: a.env && typeof a.env === "object" ? a.env : {},
  };
}

export function isEnabled(cfg, id) {
  if (cfg.disabled.includes(id)) return false;
  if (cfg.only.length && !cfg.only.includes(id)) return false;
  return true;
}

// Read a JSON file written by any editor: Notepad and Windows PowerShell 5.1 save UTF-8 with a
// byte-order mark, which JSON.parse rejects.
export function readJsonFile(p) {
  return JSON.parse(readFileSync(p, "utf8").replace(/^﻿/, ""));
}
