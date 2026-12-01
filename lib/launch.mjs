// Builds the command lines that start each app's MCP server (headless or bridged to a live window)
// and starts desktop windows for live mode.

import { spawn } from "node:child_process";
import { createConnection } from "node:net";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { platform } from "node:os";
import { rootFlags } from "./roots.mjs";
import { appSettings, stateDir } from "./config.mjs";

export function headlessCommand(app, found, roots, cfg) {
  const s = appSettings(cfg, app.id);
  const args = ["mcp", ...app.headlessArgs, ...rootFlags(app, roots), ...extraFor(app, cfg), ...s.extraArgs];
  return { command: found.cli, args, env: s.env, cwd: roots.primary };
}

function extraFor(app, cfg) {
  if (app.id === "wordcraft") return ["--author", cfg.author];
  return [];
}

export function tokenFile(app) {
  const dir = join(stateDir(), "tokens");
  mkdirSync(dir, { recursive: true });
  return join(dir, `${app.id}.token`);
}

const sessionTokens = new Map();
export function envToken(app) {
  if (!sessionTokens.has(app.id)) sessionTokens.set(app.id, randomBytes(32).toString("hex"));
  return sessionTokens.get(app.id);
}

export function bridgeCommand(app, found, roots, cfg, port, host = "127.0.0.1") {
  if (!app.bridge) throw new Error(`${app.name}'s MCP server has no live mode`);
  const s = appSettings(cfg, app.id);
  const value = app.bridge.value === "port" ? String(port) : `${host}:${port}`;
  const env = { ...s.env };
  const tokenArgs = [];
  if (app.token?.kind === "file") tokenArgs.push(app.token.cliFlag, tokenFile(app));
  if (app.token?.kind === "env") env[app.token.name] = process.env[app.token.name] || envToken(app);
  const rootArgs = app.bridge.roots ? rootFlags(app, roots) : [];
  const extra = app.id === "wordcraft" ? [] : extraFor(app, cfg);
  const args =
    app.bridge.position === "before"
      ? [app.bridge.flag, value, "mcp", ...tokenArgs, ...rootArgs, ...extra]
      : ["mcp", app.bridge.flag, value, ...tokenArgs, ...rootArgs, ...extra];
  return { command: found.cli, args, env, cwd: roots.primary };
}

export function guiCommand(app, found, roots, port) {
  if (!found.gui) throw new Error(`could not find ${app.name}'s desktop app next to ${found.cli}`);
  const args = ["--control", String(port)];
  const env = {};
  if (app.guiRoots) {
    const readList = app.roots === "single" ? [roots.primary] : roots.read;
    for (const r of readList) args.push("--automation-read-root", r);
    const writeList = app.roots === "multi" ? roots.write : [roots.primary];
    for (const w of writeList) args.push("--automation-write-root", w);
  }
  if (app.token?.kind === "file") args.push(app.token.guiFlag, tokenFile(app));
  if (app.token?.kind === "env") env[app.token.name] = process.env[app.token.name] || envToken(app);
  if (platform() === "darwin" && found.gui.endsWith(".app")) {
    return { command: "open", args: ["-n", "-a", found.gui, "--args", ...args], env, cwd: roots.primary };
  }
  return { command: found.gui, args, env, cwd: roots.primary };
}

export function startDetached({ command, args, env, cwd }) {
  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, ...env },
    detached: true,
    stdio: "ignore",
    windowsHide: false,
  });
  child.unref();
  return child.pid;
}

export function portOpen(port, host = "127.0.0.1", timeoutMs = 800) {
  return new Promise((res) => {
    const sock = createConnection({ port, host });
    const done = (ok) => {
      sock.destroy();
      res(ok);
    };
    sock.setTimeout(timeoutMs, () => done(false));
    sock.on("connect", () => done(true));
    sock.on("error", () => done(false));
  });
}

export async function waitForPort(port, host = "127.0.0.1", totalMs = 45000) {
  const end = Date.now() + totalMs;
  while (Date.now() < end) {
    if (await portOpen(port, host)) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}
