// The CraftKit gateway: one MCP server that fronts every Craft app's own MCP server.
//
// Why a gateway: the 19 Craft servers together list roughly 90,000 tokens of tool schemas and would
// start 19 processes in every session. The gateway lists nine small tools instead and starts an
// app's server only when Claude first uses that app, then keeps it running so the open document
// survives between calls. Every app tool stays reachable through craft_call with its exact schema
// (craft_tools shows it).

import { execFile } from "node:child_process";
import { readFileSync, statSync, existsSync, mkdirSync, appendFileSync } from "node:fs";
import { resolve, extname, join, isAbsolute } from "node:path";
import { APPS, APP_IDS, getApp, defaultPort } from "./apps.mjs";
import { loadConfig } from "./config.mjs";
import { computeRoots, effectiveRoots, insideAny } from "./roots.mjs";
import { discoverAll, cliVersion } from "./discover.mjs";
import { headlessCommand, bridgeCommand, guiCommand, startDetached, portOpen, waitForPort } from "./launch.mjs";
import { ChildServer, LineReader, PROTOCOL_VERSIONS, DEFAULT_PROTOCOL } from "./jsonrpc.mjs";

import { VERSION } from "./version.mjs";
export { VERSION };

const IMAGE_TYPES = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp" };
const BLOCKED_CLI = new Set(["mcp", "serve", "denoise-serve", "setup", "uninstall", "app", "send", "ui", "plugin", "connect", "ai", "chat", "rebuild"]);
const MAX_TEXT = 80000;

const text = (t) => ({ type: "text", text: t });
const fail = (t) => ({ content: [text(t)], isError: true });
const truncate = (s, n = MAX_TEXT) => (s.length > n ? `${s.slice(0, n)}\n… [${s.length - n} more characters cut]` : s);

function appEnum() {
  return { type: "string", enum: APP_IDS, description: "Craft app id, e.g. photocraft, vectorcraft, deckcraft (craft_apps lists them)" };
}

export const TOOLS = [
  {
    name: "craft_apps",
    title: "List Craft apps",
    description:
      "List the Craft creative apps on this computer: id, version, what each is for (and the pro app it mirrors), whether its server is running (headless or live), and the folders the apps may read and write. Start here.",
    inputSchema: { type: "object", properties: { versions: { type: "boolean", description: "Ask each app for its version (default true)" } } },
    annotations: { readOnlyHint: true },
  },
  {
    name: "craft_tools",
    title: "List one app's tools",
    description:
      "Start an app's MCP server if needed and list its tools with their input schemas, plus the server's own usage instructions. Use filter to narrow (matches tool names and descriptions). Call this before craft_call for an app you have not used yet in this session.",
    inputSchema: {
      type: "object",
      required: ["app"],
      properties: {
        app: appEnum(),
        filter: { type: "string", description: "Only tools whose name or description contains this text" },
        schemas: { type: "boolean", description: "Include input schemas (default true)" },
      },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "craft_call",
    title: "Call an app tool",
    description:
      "Call one tool of a Craft app's MCP server (names and schemas from craft_tools) and return its result unchanged, images included. The app keeps its open document between calls. Most apps also have a generic command tool (run_command / execute / command_run) that reaches every menu command; find command ids with their list tool (list_commands / command_list) and a filter.",
    inputSchema: {
      type: "object",
      required: ["app", "tool"],
      properties: {
        app: appEnum(),
        tool: { type: "string", description: "Tool name exactly as craft_tools lists it" },
        arguments: { type: "object", description: "The tool's arguments", additionalProperties: true },
        timeoutSec: { type: "number", description: "Time limit for this call (default 600); raise it for long renders and exports" },
      },
    },
  },
  {
    name: "craft_resources",
    title: "List or read app resources",
    description:
      "Without uri: list an app's MCP resources (live document state, command catalogs, templates). With uri: read one, e.g. vectorcraft://document or figcraft://node/12.",
    inputSchema: { type: "object", required: ["app"], properties: { app: appEnum(), uri: { type: "string" } } },
    annotations: { readOnlyHint: true },
  },
  {
    name: "craft_prompt",
    title: "App workflow prompts",
    description:
      "Without name: list an app's ready-made workflow prompts (FigCraft, VectorCraft, SolidCraft and Craft Anything ship several, e.g. landing_page, poster, icon-set). With name: get the prompt's step-by-step instructions to follow.",
    inputSchema: {
      type: "object",
      required: ["app"],
      properties: { app: appEnum(), name: { type: "string" }, arguments: { type: "object", additionalProperties: true } },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "craft_live",
    title: "Work in the visible app window",
    description:
      "open: start the app's desktop window with a control port (or attach to one the person started with `<app> --control PORT`) and send this app's later craft_call requests to that window, so the person watches the work happen. close: go back to the headless engine (the window stays open). status: which mode the app is in. Anything unsaved in the headless session is lost when switching, so save first.",
    inputSchema: {
      type: "object",
      required: ["app", "action"],
      properties: {
        app: appEnum(),
        action: { type: "string", enum: ["open", "close", "status"] },
        port: { type: "number", description: "Control port (default: CraftKit's port for this app)" },
        attach: { type: "boolean", description: "Only attach to a window already listening on the port; never start one" },
      },
    },
  },
  {
    name: "craft_session",
    title: "Manage an app's server",
    description:
      "status: is the app's server running, in which mode, how many calls. stop: end it (frees memory; unsaved headless work is lost). restart: stop and start fresh (a clean empty session).",
    inputSchema: {
      type: "object",
      required: ["app", "action"],
      properties: { app: appEnum(), action: { type: "string", enum: ["status", "stop", "restart"] } },
    },
  },
  {
    name: "craft_cli",
    title: "Run an app's command-line tool",
    description:
      "Run one subcommand of an app's CLI and return its output: the fastest path for one-shot jobs such as `convert in.docx out.pdf`, `render`, `info`, `text`, `export`, `combine`, `probe`, `describe <command>`, `commands`. Relative paths resolve in the primary folder; paths outside the granted folders are refused. preview: also return the image files named in args. Server and setup subcommands (mcp, serve, setup, app, ui, plugin…) are not allowed here.",
    inputSchema: {
      type: "object",
      required: ["app", "args"],
      properties: {
        app: appEnum(),
        args: { type: "array", items: { type: "string" }, description: "Arguments after the CLI name, e.g. [\"convert\", \"report.docx\", \"report.pdf\"]" },
        timeoutSec: { type: "number", description: "Time limit (default 600)" },
        preview: { type: "boolean", description: "Return PNG/JPEG/WebP/GIF files named in args as images (after the run)" },
      },
    },
  },
  {
    name: "craft_view",
    title: "Look at an image file",
    description:
      "Return an image file (PNG, JPEG, WebP, GIF) from the granted folders so you can look at an export or render. SVG files come back as their source text.",
    inputSchema: { type: "object", required: ["path"], properties: { path: { type: "string" } } },
    annotations: { readOnlyHint: true },
  },
];

function instructions(roots, installed, { awaitingRoots = false } = {}) {
  const names = installed.map((d) => d.app.name).join(", ") || "none found";
  const where = awaitingRoots
    ? `the session's project folder (from your MCP roots) and ${roots.workspace}`
    : `${roots.primary}${roots.workspace !== roots.primary ? ` and ${roots.workspace}` : ""}`;
  return [
    `CraftKit drives the Craft creative apps installed here (${names}) through their own MCP servers.`,
    "Workflow: craft_apps (what is installed) → craft_tools {app} (that app's tools, schemas and usage notes) → craft_call {app, tool, arguments}.",
    "Each app keeps one open document per session; inspect it with the app's inspect/doc tool and look at the result with its render/screenshot tool before you call the work done.",
    "Commands that overwrite a file or discard work refuse until their params include confirm: true; ask the person before sending it.",
    "craft_cli runs one-shot CLI jobs (convert, render, info). craft_live opens the visible app window so the person can watch.",
    `Files: apps read and write inside ${where}; save outputs there (craft_apps lists the exact folders). Load the craftkit skill (and the app's own skill) for app choice, recipes and gotchas.`,
  ].join("\n");
}

export class Gateway {
  // rootsTimeoutMs: how long to wait for the client to answer roots/list before falling back.
  constructor({ cfg = loadConfig(), rootsTimeoutMs = 5000 } = {}) {
    this.cfg = cfg;
    this.client = null; // { info, capabilities } from initialize
    this.clientRoots = undefined; // the client's MCP roots once it has answered roots/list
    this.rootsFetch = null; // the roots/list request in flight
    this.rootsAsked = false;
    this.rootsError = null;
    this.rootsTimeoutMs = rootsTimeoutMs;
    this.out = null; // sends one JSON-RPC message to the client (set by serve)
    this.outPending = new Map(); // our requests to the client: id -> { resolve, reject, timer }
    this.outNextId = 1;
    this.roots = computeRoots(this.cfg);
    this.found = discoverAll(this.cfg);
    this.sessions = new Map(); // id -> { child, mode, port, startedAt, calls, starting, rootsKey }
    this.versions = new Map();
    this.journalPath = join(this.roots.workspace, ".craftkit", "journal.jsonl");
  }

  // ---- project folder from the client ---------------------------------------------------------

  clientSupportsRoots() {
    return !!this.client?.capabilities?.roots && this.cfg.useProjectDir && this.cfg.useClientRoots !== false;
  }

  recomputeRoots() {
    this.roots = computeRoots(this.cfg, { clientRoots: this.clientRoots });
  }

  rootsKey() {
    return JSON.stringify([this.roots.primary, this.roots.read, this.roots.write]);
  }

  // Ask the client for its roots (after initialize, and again on notifications/roots/list_changed).
  // Only the newest answer counts; the folders are recomputed when it arrives.
  refreshRoots() {
    if (!this.clientSupportsRoots() || !this.out) return null;
    this.rootsAsked = true;
    const p = this.requestClient("roots/list", {}, this.rootsTimeoutMs)
      .then(
        (res) => {
          if (this.rootsFetch !== p) return;
          this.clientRoots = Array.isArray(res?.roots) ? res.roots : [];
          this.rootsError = null;
        },
        (e) => {
          if (this.rootsFetch === p) this.rootsError = e.message;
        },
      )
      .finally(() => {
        if (this.rootsFetch !== p) return;
        this.rootsFetch = null;
        this.recomputeRoots();
      });
    this.rootsFetch = p;
    return p;
  }

  // Called before every tool call, so an app server starts with the session's folders.
  async ensureRoots() {
    if (!this.rootsAsked && this.clientSupportsRoots()) this.refreshRoots();
    while (this.rootsFetch) await this.rootsFetch;
  }

  requestClient(method, params, timeoutMs) {
    if (!this.out) return Promise.reject(new Error("not connected to a client"));
    const id = `craftkit-${this.outNextId++}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.outPending.delete(id);
        reject(new Error(`${method} got no answer within ${Math.round(timeoutMs / 100) / 10} s`));
      }, timeoutMs);
      this.outPending.set(id, { resolve, reject, timer });
      this.out({ jsonrpc: "2.0", id, method, params: params ?? {} });
    });
  }

  onClientResponse(msg) {
    const p = this.outPending.get(msg.id);
    if (!p) return;
    this.outPending.delete(msg.id);
    clearTimeout(p.timer);
    if (msg.error) p.reject(new Error(`${msg.error.message || "error"} (${msg.error.code})`));
    else p.resolve(msg.result);
  }

  installed() {
    return this.found.filter((d) => d.installed && d.enabled);
  }

  entry(id) {
    const app = getApp(id);
    if (!app) throw new Error(`unknown app "${id}". Known apps: ${APP_IDS.join(", ")}`);
    const d = this.found.find((x) => x.app.id === app.id);
    if (!d.enabled) throw new Error(`${app.name} is disabled in the CraftKit configuration (${this.cfg.path})`);
    if (!d.installed) {
      throw new Error(
        `${app.name} is not installed (looked for ${app.bin} in the usual folders and on PATH). Install it from https://getartcraft.com/apps or set CRAFTKIT_${app.id.toUpperCase().replace(/-/g, "_")}_CLI to its full path.`,
      );
    }
    return d;
  }

  async session(id) {
    const d = this.entry(id);
    const id2 = d.app.id;
    let s = this.sessions.get(id2);
    if (s?.child?.alive) return s;
    if (s?.starting) return s.starting;
    const mode = s?.mode === "live" ? "live" : "headless";
    const spec = mode === "live" ? bridgeCommand(d.app, d, this.roots, this.cfg, s.port) : headlessCommand(d.app, d, this.roots, this.cfg);
    const child = new ChildServer({ ...spec, name: d.app.name });
    const rootsKey = this.rootsKey();
    const starting = child
      .start()
      .then(() => {
        const ns = { child, mode, port: s?.port, startedAt: Date.now(), calls: 0, restartedAfterCrash: !!s?.crashed, rootsKey };
        this.sessions.set(id2, ns);
        child.on("exit", () => {
          const cur = this.sessions.get(id2);
          if (cur && cur.child === child) cur.crashed = true;
        });
        return ns;
      })
      .catch((e) => {
        this.sessions.delete(id2);
        throw new Error(`could not start ${d.app.name}'s MCP server: ${e.message}\nCommand: ${spec.command} ${spec.args.join(" ")}`);
      });
    this.sessions.set(id2, { ...(s || {}), mode, starting });
    return starting;
  }

  stopSession(id, purposely = true) {
    const s = this.sessions.get(id);
    if (!s) return false;
    if (s.child) {
      s.stoppedOnPurpose = purposely;
      s.child.removeAllListeners("exit");
      s.child.stop();
    }
    this.sessions.delete(id);
    return true;
  }

  stopAll() {
    for (const id of [...this.sessions.keys()]) this.stopSession(id);
  }

  journal(rec) {
    try {
      mkdirSync(join(this.roots.workspace, ".craftkit"), { recursive: true });
      appendFileSync(this.journalPath, JSON.stringify({ ts: new Date().toISOString(), ...rec }) + "\n");
    } catch {
      /* journaling is best effort */
    }
  }

  // ---- tools --------------------------------------------------------------------------------

  async craft_apps({ versions = true } = {}) {
    if (versions) {
      await Promise.all(
        this.installed().map(async (d) => {
          if (!this.versions.has(d.app.id)) this.versions.set(d.app.id, await cliVersion(d.cli));
        }),
      );
    }
    // The guard hook is a Claude Code hook: Claude Desktop's Chat and Cowork and other clients never run it.
    const clientName = this.client?.info?.name || "";
    const hookRuns = /^claude-code/i.test(clientName);
    const lines = ["| app | name | kind (mirrors) | version | server | live mode | sandbox |", "|---|---|---|---|---|---|---|"];
    for (const d of this.found) {
      const a = d.app;
      if (!d.installed) continue;
      const s = this.sessions.get(a.id);
      const state = !d.enabled ? "disabled" : s?.child?.alive ? `${s.mode}, ${s.calls} calls` : "idle (starts on first use)";
      const sand = a.roots === "none" ? (hookRuns ? "unconfined (guard hook checks paths)" : "unconfined (no guard hook in this client)") : "confined";
      lines.push(`| ${a.id} | ${a.name} | ${a.category} (${a.mirrors}) | ${this.versions.get(a.id) || "?"} | ${state} | ${a.live ? a.live : "no"} | ${sand} |`);
    }
    const missing = this.found.filter((d) => !d.installed).map((d) => d.app.name);
    const r = this.roots;
    const out = [
      `${this.installed().length} Craft apps ready.`,
      "",
      lines.join("\n"),
      "",
      `Primary folder (relative paths resolve here; single-folder apps read and write only here): ${r.primary}`,
      r.project
        ? `Project folder${r.projectDirs.length > 1 ? "s" : ""} (from ${r.projectSource}): ${r.projectDirs.join(" ; ")}`
        : this.cfg.useProjectDir
          ? `No project folder granted, so the apps work in the CraftKit workspace. ${this.clientSupportsRoots() ? "The client reported no usable MCP roots" : "The client does not report MCP roots"}; set CRAFTKIT_PROJECT_DIR in the MCP server's environment to grant one (Troubleshooting in docs/install.md).`
          : "Project folder: off (useProjectDir is false or CRAFTKIT_NO_PROJECT_DIR is set).",
      `MCP client: ${this.client?.info ? `${this.client.info.name || "?"} ${this.client.info.version || ""}`.trim() : "unknown"}, ${this.client?.capabilities?.roots ? "reports MCP roots" : "no MCP roots"}; CraftKit started in ${this.cfg.cwd}`,
      `Write folders: ${r.write.join(" ; ")}`,
      `Read folders: ${r.read.join(" ; ")}`,
    ];
    if (missing.length) out.push(`Not installed: ${missing.join(", ")} (https://getartcraft.com/apps)`);
    if (r.projectDirs.length > 1 && !hookRuns)
      out.push(
        `Several project folders came from one client (${r.projectDirs.length}). If this is the Claude desktop app's own copy, it serves every open Code session, so they share these folders: register it as craftkit-desktop (node bin/craftkit.mjs setup --desktop), which never takes a project folder (Troubleshooting in docs/install.md).`,
      );
    if (this.roots.notes.length) out.push(`Notes: ${this.roots.notes.join("; ")}`);
    if (this.rootsError) out.push(`Could not read the client's MCP roots: ${this.rootsError}`);
    const key = this.rootsKey();
    const stale = [...this.sessions.entries()].filter(([, s]) => s.child?.alive && s.rootsKey && s.rootsKey !== key).map(([id]) => id);
    if (stale.length) out.push(`Started before the folders changed, still on the old folders: ${stale.join(", ")}. craft_session {app, action: "restart"} gives an app the new ones (its unsaved document is lost).`);
    if (this.cfg.error) out.push(`Config problem: ${this.cfg.error}`);
    out.push("", "What each app is for:");
    for (const d of this.installed()) out.push(`- ${d.app.id}: ${d.app.summary}`);
    out.push("", "Next: craft_tools {app} for the app you need.");
    return { content: [text(out.join("\n"))] };
  }

  async craft_tools({ app, filter, schemas = true }) {
    const s = await this.session(app);
    const list = await s.child.request("tools/list", {}, 60000);
    let tools = list.tools || [];
    if (filter) {
      const f = filter.toLowerCase();
      tools = tools.filter((t) => t.name.toLowerCase().includes(f) || (t.description || "").toLowerCase().includes(f));
    }
    const info = s.child.initResult || {};
    const name = info.serverInfo?.title || info.serverInfo?.name || app;
    const out = [`# ${name} ${info.serverInfo?.version || ""} (${s.mode})`, "", "## Server instructions", info.instructions || "(none)", "", `## Tools (${tools.length}${filter ? ` matching "${filter}"` : ""})`];
    for (const t of tools) {
      out.push("", `### ${t.name}`, (t.description || "").trim());
      if (schemas && t.inputSchema) out.push("```json", JSON.stringify(t.inputSchema), "```");
    }
    const caps = info.capabilities || {};
    out.push("", `Resources: ${caps.resources ? "yes (craft_resources)" : "no"} · Prompts: ${caps.prompts ? "yes (craft_prompt)" : "no"}`);
    return { content: [text(truncate(out.join("\n"), 200000))] };
  }

  async craft_call({ app, tool, arguments: args = {}, timeoutSec }) {
    if (!tool) return fail("craft_call needs a tool name (see craft_tools)");
    const started = Date.now();
    const s = await this.session(app);
    const note = s.restartedAfterCrash ? `Note: ${app}'s server had stopped and was restarted; its previous unsaved document is gone.\n` : "";
    s.restartedAfterCrash = false;
    const timeoutMs = Math.max(5, Number(timeoutSec || this.cfg.callTimeoutSec)) * 1000;
    try {
      const res = await s.child.request("tools/call", { name: tool, arguments: args || {} }, timeoutMs);
      s.calls++;
      this.journal({ app, tool, ok: !res.isError, ms: Date.now() - started, args: summarizeArgs(args) });
      let content = Array.isArray(res.content) ? res.content : [];
      if (!content.length && res.structuredContent !== undefined) content = [text(JSON.stringify(res.structuredContent, null, 2))];
      if (!content.length) content = [text("(no output)")];
      if (note) content = [text(note), ...content];
      return { content, isError: !!res.isError };
    } catch (e) {
      this.journal({ app, tool, ok: false, ms: Date.now() - started, error: e.message, args: summarizeArgs(args) });
      const hint = e.code === -32602 || /unknown tool|not found/i.test(e.message) ? `\nHint: craft_tools {app: "${app}"} lists the exact tool names and schemas.` : "";
      return fail(`${note}${app}.${tool} failed: ${e.message}${hint}`);
    }
  }

  async craft_resources({ app, uri }) {
    const s = await this.session(app);
    if (!uri) {
      const out = [];
      try {
        const r = await s.child.request("resources/list", {}, 30000);
        for (const x of r.resources || []) out.push(`- ${x.uri}  ${x.name || ""}${x.description ? ` — ${x.description}` : ""}`);
      } catch (e) {
        out.push(`(resources/list: ${e.message})`);
      }
      try {
        const t = await s.child.request("resources/templates/list", {}, 30000);
        for (const x of t.resourceTemplates || []) out.push(`- ${x.uriTemplate}  (template) ${x.name || ""}${x.description ? ` — ${x.description}` : ""}`);
      } catch {
        /* templates are optional */
      }
      return { content: [text(out.length ? out.join("\n") : `${app} has no resources`)] };
    }
    const r = await s.child.request("resources/read", { uri }, 60000);
    const content = [];
    for (const c of r.contents || []) {
      if (typeof c.text === "string") content.push(text(truncate(c.text)));
      else if (c.blob && /^image\//.test(c.mimeType || "")) content.push({ type: "image", data: c.blob, mimeType: c.mimeType });
      else if (c.blob) content.push(text(`(${c.mimeType || "binary"} data, ${Math.round((c.blob.length * 3) / 4 / 1024)} KB, at ${c.uri})`));
    }
    return { content: content.length ? content : [text("(empty)")] };
  }

  async craft_prompt({ app, name, arguments: args }) {
    const s = await this.session(app);
    if (!name) {
      let r;
      try {
        r = await s.child.request("prompts/list", {}, 30000);
      } catch (e) {
        return { content: [text(`${app} has no prompts (${e.message})`)] };
      }
      const out = (r.prompts || []).map((p) => `- ${p.name}${p.description ? `: ${p.description}` : ""}${p.arguments?.length ? ` (arguments: ${p.arguments.map((a) => `${a.name}${a.required ? "*" : ""}`).join(", ")})` : ""}`);
      return { content: [text(out.length ? out.join("\n") : `${app} has no prompts`)] };
    }
    const r = await s.child.request("prompts/get", { name, arguments: stringifyValues(args) }, 30000);
    const out = [r.description ? `# ${r.description}` : `# ${name}`];
    for (const m of r.messages || []) {
      const c = m.content;
      const t = Array.isArray(c) ? c.map((x) => x.text || "").join("\n") : c?.text || "";
      out.push(`\n[${m.role}]\n${t}`);
    }
    return { content: [text(out.join("\n"))] };
  }

  async craft_live({ app, action, port, attach }) {
    const d = this.entry(app);
    const a = d.app;
    const cur = this.sessions.get(a.id);
    if (action === "status") {
      return { content: [text(cur?.child?.alive ? `${a.name}: ${cur.mode}${cur.mode === "live" ? ` on port ${cur.port}` : ""}` : `${a.name}: no server running (next call starts ${cur?.mode === "live" ? "live" : "headless"})`)] };
    }
    if (action === "close") {
      if (!cur || cur.mode !== "live") return { content: [text(`${a.name} is not in live mode.`)] };
      this.stopSession(a.id);
      return { content: [text(`${a.name} is back to headless mode for the next call. The window stays open; the person can save or close it.`)] };
    }
    if (!a.bridge) return fail(`${a.name}'s MCP server has no live mode; it works headless only.`);
    const p = Number(port) || defaultPort(a.id);
    const notes = [];
    let open = await portOpen(p);
    if (!open) {
      if (attach) return fail(`Nothing is listening on port ${p}. Ask the person to start ${a.name} with \`${a.gui} --control ${p}\`, or call craft_live without attach.`);
      const spec = guiCommand(a, d, this.roots, p);
      startDetached(spec);
      notes.push(`Started ${a.name} with --control ${p}.`);
      open = await waitForPort(p);
      if (!open) return fail(`${a.name} did not open its control port ${p} within 45 s. Command: ${spec.command} ${spec.args.join(" ")}`);
    } else {
      notes.push(`Attached to the ${a.name} window already listening on port ${p}.`);
    }
    if (cur?.child?.alive) {
      notes.push(cur.mode === "headless" ? "Stopped the headless session (anything unsaved there is gone)." : "Reconnected.");
      this.stopSession(a.id);
    }
    this.sessions.set(a.id, { mode: "live", port: p });
    try {
      await this.session(a.id);
    } catch (e) {
      this.sessions.delete(a.id);
      return fail(`${notes.join(" ")}\nCould not bridge to the window: ${e.message}`);
    }
    notes.push(`${a.name}'s craft_call requests now act on the visible window. craft_live {action: "close"} returns to headless.`);
    return { content: [text(notes.join("\n"))] };
  }

  async craft_session({ app, action }) {
    const d = this.entry(app);
    const id = d.app.id;
    const s = this.sessions.get(id);
    if (action === "status") {
      if (!s?.child?.alive) return { content: [text(`${d.app.name}: not running.`)] };
      return { content: [text(`${d.app.name}: ${s.mode}${s.port ? ` (port ${s.port})` : ""}, ${s.calls} calls, up ${Math.round((Date.now() - s.startedAt) / 1000)} s.`)] };
    }
    const wasLive = s?.mode === "live" ? s.port : null;
    this.stopSession(id);
    if (action === "stop") return { content: [text(`${d.app.name}'s server stopped.`)] };
    // A restart picks up edits to the CraftKit config file (extra flags, paths, roots).
    this.cfg = loadConfig({ reload: true });
    this.recomputeRoots();
    this.found = discoverAll(this.cfg);
    if (wasLive) this.sessions.set(id, { mode: "live", port: wasLive });
    await this.session(id);
    return { content: [text(`${d.app.name}'s server restarted (${wasLive ? "live" : "headless"}, fresh session).`)] };
  }

  async craft_cli({ app, args, timeoutSec, preview }) {
    const d = this.entry(app);
    if (!Array.isArray(args) || !args.length) return fail("craft_cli needs args, e.g. [\"info\", \"file.pdf\"]");
    const argv = args.map(String);
    const sub = argv.find((x) => !x.startsWith("-"));
    if (sub && BLOCKED_CLI.has(sub.toLowerCase())) return fail(`craft_cli does not run \`${sub}\`: server, bridge and setup subcommands belong to craft_call / craft_live / the craftkit installer.`);
    const allowed = [...this.roots.read, ...this.roots.write];
    for (const p of pathLikeArgs(argv)) {
      const abs = isAbsolute(p) ? p : resolve(this.roots.primary, p);
      if (!insideAny(abs, allowed)) return fail(`craft_cli refused: ${p} is outside the granted folders (${this.roots.write.join(" ; ")}). Copy the file into ${this.roots.primary} or add a root in the CraftKit config.`);
    }
    const timeout = Math.max(5, Number(timeoutSec || this.cfg.callTimeoutSec)) * 1000;
    const started = Date.now();
    const res = await new Promise((done) => {
      execFile(d.cli, argv, { cwd: this.roots.primary, timeout, maxBuffer: 64 * 1024 * 1024, windowsHide: true }, (err, stdout, stderr) => {
        done({ code: err ? (typeof err.code === "number" ? err.code : err.killed ? "timeout" : 1) : 0, stdout: String(stdout || ""), stderr: String(stderr || "") });
      });
    });
    this.journal({ app, cli: argv.slice(0, 6), ok: res.code === 0, ms: Date.now() - started });
    const out = [`$ ${d.app.bin} ${argv.join(" ")}`, `exit ${res.code} · ${Date.now() - started} ms`];
    if (res.stdout.trim()) out.push("", truncate(res.stdout.trim()));
    if (res.stderr.trim()) out.push("", "stderr:", truncate(res.stderr.trim(), 8000));
    const content = [text(out.join("\n"))];
    if (preview) {
      for (const p of pathLikeArgs(argv)) {
        const abs = isAbsolute(p) ? p : resolve(this.roots.primary, p);
        const img = readImage(abs);
        if (img) content.push(img);
        if (content.length > 4) break;
      }
    }
    return { content, isError: res.code !== 0 };
  }

  async craft_view({ path }) {
    if (!path) return fail("craft_view needs a path");
    const abs = isAbsolute(path) ? path : resolve(this.roots.primary, path);
    if (!insideAny(abs, [...this.roots.read, ...this.roots.write])) return fail(`${abs} is outside the granted folders.`);
    if (!existsSync(abs)) return fail(`${abs} does not exist.`);
    if (extname(abs).toLowerCase() === ".svg") return { content: [text(truncate(readFileSync(abs, "utf8")))] };
    const img = readImage(abs);
    if (!img) return fail(`${abs} is not a PNG, JPEG, WebP or GIF under 10 MB. Render it to PNG with the app first (craft_cli render / the app's render tool).`);
    return { content: [text(abs), img] };
  }

  // ---- MCP plumbing -------------------------------------------------------------------------

  async handle(msg) {
    const { id, method, params } = msg;
    switch (method) {
      case "initialize": {
        const asked = params?.protocolVersion;
        this.client = { info: params?.clientInfo || null, capabilities: params?.capabilities || {} };
        return {
          protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : DEFAULT_PROTOCOL,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "craftkit", title: "CraftKit", version: VERSION },
          instructions: instructions(this.roots, this.installed(), { awaitingRoots: this.clientSupportsRoots() && !this.roots.project }),
        };
      }
      case "notifications/initialized":
      case "notifications/roots/list_changed":
        this.refreshRoots();
        return undefined;
      case "ping":
        return {};
      case "tools/list":
        return { tools: TOOLS };
      case "tools/call": {
        const name = params?.name;
        const fn = TOOLS.find((t) => t.name === name) && this[name];
        if (!fn) return fail(`unknown tool ${name}`);
        try {
          await this.ensureRoots();
          return await fn.call(this, params?.arguments || {});
        } catch (e) {
          return fail(e.message);
        }
      }
      case "resources/list":
        return { resources: [] };
      case "resources/templates/list":
        return { resourceTemplates: [] };
      case "prompts/list":
        return { prompts: [] };
      default:
        if (id === undefined) return undefined; // notification
        throw Object.assign(new Error(`method not found: ${method}`), { code: -32601 });
    }
  }

  serve(input = process.stdin, output = process.stdout) {
    const send = (obj) => output.write(JSON.stringify(obj) + "\n");
    this.out = send;
    const reader = new LineReader(input);
    reader.on("message", async (msg) => {
      if (Array.isArray(msg)) return; // batches are not part of current MCP
      if (!msg.method && msg.id !== undefined && msg.id !== null) {
        this.onClientResponse(msg); // the answer to one of our requests (roots/list)
        return;
      }
      if (msg.id === undefined || msg.id === null) {
        if (msg.method) this.handle(msg).catch(() => {});
        return;
      }
      try {
        const result = await this.handle(msg);
        send({ jsonrpc: "2.0", id: msg.id, result: result ?? {} });
      } catch (e) {
        send({ jsonrpc: "2.0", id: msg.id, error: { code: e.code || -32603, message: e.message } });
      }
    });
    const bye = () => {
      this.stopAll();
      setTimeout(() => process.exit(0), 300).unref();
    };
    reader.on("end", bye);
    process.on("SIGINT", bye);
    process.on("SIGTERM", bye);
  }
}

// ---- helpers --------------------------------------------------------------------------------

function summarizeArgs(args) {
  try {
    const s = JSON.stringify(args);
    return s.length > 300 ? `${s.slice(0, 300)}…` : s;
  } catch {
    return "?";
  }
}

function stringifyValues(obj) {
  if (!obj || typeof obj !== "object") return undefined;
  const out = {};
  for (const [k, v] of Object.entries(obj)) out[k] = typeof v === "string" ? v : JSON.stringify(v);
  return out;
}

// Arguments that look like file paths: anything with a slash or backslash, a drive letter, or a
// file extension. Values of --flag=value are checked too. Flags themselves are skipped.
export function pathLikeArgs(argv) {
  const out = [];
  for (const raw of argv) {
    let v = raw;
    if (v.startsWith("-")) {
      const eq = v.indexOf("=");
      if (eq < 0) continue;
      v = v.slice(eq + 1);
    } else if (/^[\w.-]+=/.test(v) && !/^[a-zA-Z]:[\\/]/.test(v)) {
      v = v.slice(v.indexOf("=") + 1);
    }
    if (!v || v.startsWith("{") || v.startsWith("[")) continue;
    if (/^https?:\/\//i.test(v)) continue;
    if (/[\\/]/.test(v) || /^[a-zA-Z]:/.test(v) || /\.[a-zA-Z][a-zA-Z0-9]{1,5}$/.test(v)) out.push(v);
  }
  return out;
}

function readImage(abs) {
  const mime = IMAGE_TYPES[extname(abs).toLowerCase()];
  if (!mime) return null;
  try {
    const st = statSync(abs);
    if (!st.isFile() || st.size > 10 * 1024 * 1024) return null;
    return { type: "image", data: readFileSync(abs).toString("base64"), mimeType: mime };
  } catch {
    return null;
  }
}

export { APPS };
