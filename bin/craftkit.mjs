#!/usr/bin/env node
// CraftKit: connect Claude (or any MCP client) to the Craft creative apps.
//
//   craftkit mcp                 run the gateway MCP server on stdio (what Claude clients start)
//   craftkit direct <app>        run one app's own MCP server on stdio, with CraftKit's folders and flags
//   craftkit doctor [--deep]     what is installed, where, which folders are granted; --deep also starts each server
//   craftkit apps [--json]       the app table
//   craftkit roots               the folders the apps may read and write
//   craftkit sync [app…]         regenerate the skills' reference files from the installed apps
//   craftkit setup [--desktop] [--claude-code] [--direct] [--remove] [--dry-run] [--print]
//   craftkit pack-skills [dir]   zip each skill for upload to Claude Desktop / claude.ai
//   craftkit cli <app> <args…>   run an app's CLI with CraftKit's discovery (no folder checks)
//   craftkit live <app> [port]   open an app's window with a control port (for craft_live attach)

import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { existsSync } from "node:fs";
import { APPS, getApp, defaultPort } from "../lib/apps.mjs";
import { loadConfig } from "../lib/config.mjs";
import { computeRoots, effectiveRoots } from "../lib/roots.mjs";
import { discoverAll, cliVersion } from "../lib/discover.mjs";
import { headlessCommand, guiCommand, startDetached, waitForPort } from "../lib/launch.mjs";
import { ChildServer } from "../lib/jsonrpc.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [, , cmd, ...rest] = process.argv;

function entryFor(id) {
  const app = getApp(id);
  if (!app) {
    console.error(`unknown app "${id}". Apps: ${APPS.map((a) => a.id).join(", ")}`);
    process.exit(2);
  }
  const d = discoverAll().find((x) => x.app.id === app.id);
  if (!d.installed) {
    console.error(`${app.name} is not installed (set CRAFTKIT_${app.id.toUpperCase().replace(/-/g, "_")}_CLI to its CLI's path)`);
    process.exit(1);
  }
  return d;
}

async function main() {
  switch (cmd) {
    case "mcp": {
      const { Gateway } = await import("../lib/gateway.mjs");
      new Gateway().serve();
      return;
    }
    case "direct": {
      const d = entryFor(rest[0]);
      const cfg = loadConfig();
      const spec = headlessCommand(d.app, d, computeRoots(cfg), cfg);
      const child = spawn(spec.command, spec.args, { stdio: "inherit", cwd: spec.cwd, env: { ...process.env, ...spec.env }, windowsHide: true });
      child.on("exit", (code) => process.exit(code ?? 0));
      return;
    }
    case "apps": {
      const found = discoverAll();
      if (rest.includes("--json")) {
        console.log(JSON.stringify(found.map((d) => ({ id: d.app.id, name: d.app.name, installed: d.installed, enabled: d.enabled, cli: d.cli, gui: d.gui })), null, 2));
        return;
      }
      for (const d of found) console.log(`${d.installed ? "✓" : "·"} ${d.app.id.padEnd(15)} ${d.app.name.padEnd(15)} ${d.installed ? d.cli : "not installed"}${d.enabled ? "" : " (disabled)"}`);
      return;
    }
    case "roots": {
      const r = computeRoots(loadConfig());
      console.log(`primary: ${r.primary}\nwrite:   ${r.write.join("\n         ")}\nread:    ${r.read.join("\n         ")}`);
      if (r.notes.length) console.log(`notes:   ${r.notes.join("\n         ")}`);
      return;
    }
    case "doctor":
      return doctor(rest.includes("--deep"));
    case "sync": {
      const { syncAll } = await import("../lib/sync.mjs");
      const { skillsDir, rest: apps } = takeSkillsDir(rest);
      await syncAll({ outRoot: REPO, skillsDir, only: apps.filter((x) => !x.startsWith("-")) });
      return;
    }
    case "setup":
      return setup(rest);
    case "pack-skills": {
      const { packSkills } = await import("../lib/setup.mjs");
      const { skillsDir, rest: other } = takeSkillsDir(rest);
      console.log(`Packing skills from ${skillsDir}:`);
      const made = packSkills(skillsDir, other[0] ? resolve(other[0]) : join(REPO, "dist", "skills"));
      console.log(`${made.length} zips. Upload them in Claude Desktop or claude.ai: Settings › Capabilities › Skills.`);
      return;
    }
    case "cli": {
      const d = entryFor(rest[0]);
      const child = spawn(d.cli, rest.slice(1), { stdio: "inherit", windowsHide: true });
      child.on("exit", (code) => process.exit(code ?? 0));
      return;
    }
    case "live": {
      const d = entryFor(rest[0]);
      const port = Number(rest[1]) || defaultPort(d.app.id);
      const roots = computeRoots(loadConfig());
      const spec = guiCommand(d.app, d, roots, port);
      startDetached(spec);
      console.log(`Started ${d.app.name}: ${spec.command} ${spec.args.join(" ")}`);
      console.log((await waitForPort(port)) ? `Control port ${port} is open. In Claude: craft_live {app: "${d.app.id}", action: "open", port: ${port}, attach: true}` : `Port ${port} did not open within 45 s.`);
      return;
    }
    case undefined:
    case "help":
    case "--help":
    case "-h":
      console.log(readUsage());
      return;
    case "--version":
    case "-V": {
      const { VERSION } = await import("../lib/gateway.mjs");
      console.log(`craftkit ${VERSION}`);
      return;
    }
    default:
      console.error(`unknown command ${cmd}\n\n${readUsage()}`);
      process.exit(2);
  }
}

// Where the skills live: --skills-dir DIR, else CRAFTKIT_SKILLS_DIR, else ./skills in this
// checkout, else the Master_Skills layout (tools/craftkit next to "Creative Apps Skills").
function takeSkillsDir(args) {
  const rest = [...args];
  const i = rest.indexOf("--skills-dir");
  let dir = process.env.CRAFTKIT_SKILLS_DIR;
  if (i >= 0) {
    dir = rest[i + 1];
    rest.splice(i, 2);
  }
  if (!dir) {
    const own = join(REPO, "skills");
    const library = resolve(REPO, "..", "..", "Creative Apps Skills");
    dir = existsSync(own) || !existsSync(library) ? own : library;
  }
  return { skillsDir: resolve(dir), rest };
}

function readUsage() {
  return `craftkit — connect Claude to the Craft creative apps

  craftkit mcp                     gateway MCP server on stdio (register this with your Claude client)
  craftkit direct <app>            one app's own MCP server on stdio, with CraftKit's folders and flags
  craftkit doctor [--deep]         installed apps, versions, granted folders; --deep starts each server
  craftkit apps [--json]           the app table
  craftkit roots                   folders the apps may read and write
  craftkit sync [app…] [--skills-dir DIR]   regenerate the skills' references from the installed apps
  craftkit setup [--desktop] [--claude-code] [--direct] [--remove] [--dry-run] [--print]
  craftkit pack-skills [outDir] [--skills-dir DIR]   zip the skills for Claude Desktop / claude.ai upload
  craftkit cli <app> <args…>       run an app's CLI
  craftkit live <app> [port]       open an app window with a control port

Configuration: ~/.craftkit/config.json and CRAFTKIT_* variables (see docs/configuration.md).`;
}

async function doctor(deep) {
  const cfg = loadConfig();
  const roots = computeRoots(cfg);
  console.log(`CraftKit doctor · node ${process.version} · ${process.platform}`);
  console.log(`config: ${cfg.path}${cfg.error ? ` (ERROR: ${cfg.error})` : ""}`);
  console.log(`primary folder: ${roots.primary}`);
  console.log(`write folders:  ${roots.write.join(" ; ")}`);
  console.log(`read folders:   ${roots.read.join(" ; ")}`);
  for (const n of roots.notes) console.log(`note: ${n}`);
  console.log("");
  const found = discoverAll(cfg);
  let ok = 0;
  for (const d of found) {
    if (!d.installed) {
      console.log(`·  ${d.app.name.padEnd(15)} not installed${d.error ? ` (${d.error})` : ""}`);
      continue;
    }
    const v = await cliVersion(d.cli);
    let status = "";
    if (deep && d.enabled) {
      const child = new ChildServer({ ...headlessCommand(d.app, d, roots, cfg), name: d.app.name });
      const t0 = Date.now();
      try {
        await child.start();
        const tools = await child.request("tools/list", {}, 60000);
        status = ` · MCP ok, ${tools.tools.length} tools, ${Date.now() - t0} ms`;
        ok++;
      } catch (e) {
        status = ` · MCP FAILED: ${e.message.split("\n")[0]}`;
      } finally {
        child.stop();
      }
    }
    const sand = effectiveRoots(d.app, roots).confined ? "" : " · no sandbox flags";
    console.log(`✓  ${d.app.name.padEnd(15)} ${String(v || "?").padEnd(10)} ${d.cli}${d.enabled ? "" : " (disabled)"}${sand}${status}`);
  }
  if (deep) console.log(`\n${ok} of ${found.filter((d) => d.installed && d.enabled).length} servers answered.`);
}

async function setup(args) {
  const { setupDesktop, setupClaudeCode, genericSnippet, removeDesktop, removeGuardHook, runClaude } = await import("../lib/setup.mjs");
  const dryRun = args.includes("--dry-run");
  const direct = args.includes("--direct");
  if (args.includes("--remove")) {
    if (args.includes("--desktop")) removeDesktop({ dryRun });
    if (args.includes("--claude-code")) {
      for (const name of ["craftkit", ...APPS.map((a) => a.id)]) {
        if (dryRun) console.log(`Would run: claude mcp remove ${name} --scope ${args.includes("--project") ? "project" : "user"}`);
        else if (runClaude(["mcp", "remove", name, "--scope", args.includes("--project") ? "project" : "user"]).ok) console.log(`Removed the ${name} MCP server from Claude Code.`);
      }
      if (!args.includes("--project")) removeGuardHook({ dryRun });
    }
    return;
  }
  const any = args.some((a) => ["--desktop", "--claude-code", "--print"].includes(a));
  if (args.includes("--print") || !any) {
    console.log("MCP server entry for any client (Cursor, VS Code, Windsurf, Codex, Claude Desktop…):\n");
    console.log(genericSnippet(REPO));
    if (!any) console.log("\nRun with --desktop and/or --claude-code to register it, --direct to register each app separately.");
  }
  if (args.includes("--desktop")) setupDesktop(REPO, { direct, dryRun });
  if (args.includes("--claude-code")) setupClaudeCode(REPO, { direct, dryRun, scope: args.includes("--project") ? "project" : "user" });
}

main().catch((e) => {
  console.error(e.stack || e.message);
  process.exit(1);
});
