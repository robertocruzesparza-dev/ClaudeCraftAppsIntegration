// The guard's decisions, used by hooks/guard.mjs (a Claude Code PreToolUse hook) and by the tests.
// It never blocks on its own: when a call needs a person's judgment it returns a reason, and the hook
// turns that into permissionDecision "ask". Cases:
//   1. A command carries "confirm": true: the Craft apps use that to overwrite a file or discard work.
//   2. MailCraft would send or forward email.
//   3. An app without its own sandbox (FilmCraft, GridCraft, LightCraft, Craft Anything), or a
//      craft_cli job, names an absolute path outside the folders CraftKit granted.

import { isAbsolute, resolve } from "node:path";
import { APP_IDS, getApp } from "./apps.mjs";
import { expandHome } from "./config.mjs";
import { insideAny } from "./roots.mjs";

export const UNCONFINED = new Set(["filmcraft", "gridcraft", "lightcraft", "craft-anything"]);
const MAIL_SEND = /(^|\.)(send|sendlater|sendagain|forward|forwardasattachment|resend)$/i;

export function classify(toolName, input) {
  const m = /^mcp__(.+?)__(.+)$/.exec(toolName || "");
  if (!m) return null;
  const server = m[1];
  const tool = m[2];
  if (/craftkit/.test(server)) {
    if (tool === "craft_call") return { app: input?.app, tool: input?.tool, args: input?.arguments || {}, kind: "call" };
    if (tool === "craft_cli") return { app: input?.app, tool: "cli", args: input?.args || [], kind: "cli" };
    return null;
  }
  const direct = APP_IDS.find((id) => server === id || server.endsWith(`_${id}`));
  if (direct) return { app: direct, tool, args: input || {}, kind: "call" };
  return null;
}

export function hasConfirm(v, depth = 0) {
  if (!v || typeof v !== "object" || depth > 8) return false;
  if (Array.isArray(v)) return v.some((x) => hasConfirm(x, depth + 1));
  for (const [k, val] of Object.entries(v)) {
    if (k === "confirm" && val === true) return true;
    if (hasConfirm(val, depth + 1)) return true;
  }
  return false;
}

function commandsIn(v, out = [], depth = 0) {
  if (!v || typeof v !== "object" || depth > 6) return out;
  if (Array.isArray(v)) {
    v.forEach((x) => commandsIn(x, out, depth + 1));
    return out;
  }
  for (const k of ["command", "id", "cmd"]) if (typeof v[k] === "string") out.push(v[k]);
  for (const val of Object.values(v)) if (val && typeof val === "object") commandsIn(val, out, depth + 1);
  return out;
}

export function absolutePaths(v, out = [], depth = 0) {
  if (depth > 8 || v === null || v === undefined) return out;
  if (typeof v === "string") {
    const s = v.includes("=") && !/^[a-zA-Z]:[\\/]/.test(v) ? v.slice(v.indexOf("=") + 1) : v;
    if (/^[a-zA-Z]:[\\/]/.test(s) || s.startsWith("\\\\") || (s.startsWith("/") && !s.startsWith("//") && s.length > 1)) out.push(s);
    else if (s === "~" || s.startsWith("~/") || s.startsWith("~\\")) out.push(expandHome(s));
    return out;
  }
  if (Array.isArray(v)) v.forEach((x) => absolutePaths(x, out, depth + 1));
  else if (typeof v === "object") Object.values(v).forEach((x) => absolutePaths(x, out, depth + 1));
  return out;
}

export function decide(toolName, input, roots) {
  const c = classify(toolName, input);
  if (!c || !c.app) return null;
  const app = getApp(c.app);
  const name = app ? app.name : String(c.app);

  if (c.kind === "call" && hasConfirm(c.args)) {
    return `CraftKit: this ${name} call passes "confirm": true, which lets the command overwrite a file or discard unsaved work. Allow it only if that is what you want.`;
  }
  if (app?.id === "mailcraft") {
    const cmds = commandsIn(c.args);
    if (c.tool === "send_message" || cmds.some((x) => MAIL_SEND.test(x))) {
      return "CraftKit: this MailCraft call would send or forward email. Allow it only if you want this message to go out.";
    }
  }
  if (c.kind === "cli" || (app && UNCONFINED.has(app.id))) {
    const allowed = [...roots.read, ...roots.write];
    const outside = absolutePaths(c.args)
      .map((p) => resolve(p))
      .filter((p) => isAbsolute(p) && !insideAny(p, allowed));
    if (outside.length) {
      const subject = c.kind === "cli" ? `this ${name} CLI job` : `${name} has no sandbox of its own, and this call`;
      return `CraftKit: ${subject} names ${outside.slice(0, 3).join(", ")}, outside the folders CraftKit granted (${roots.write.join(" ; ")}). Allow it only if you want ${name} to touch that location.`;
    }
  }
  return null;
}
