#!/usr/bin/env node
// PreToolUse hook: CraftKit's guard (logic in lib/guard.mjs). Asks before overwrites ("confirm": true),
// MailCraft sends, and paths outside the granted folders for apps without their own sandbox.

import { loadConfig } from "../lib/config.mjs";
import { computeRoots } from "../lib/roots.mjs";
import { decide } from "../lib/guard.mjs";

function readStdin() {
  return new Promise((res) => {
    let s = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (d) => (s += d));
    process.stdin.on("end", () => res(s));
    setTimeout(() => res(s), 3000).unref();
  });
}

let reason = null;
try {
  const payload = JSON.parse((await readStdin()) || "{}");
  if (payload.cwd && !process.env.CRAFTKIT_PROJECT_DIR && !process.env.CLAUDE_PROJECT_DIR) process.env.CRAFTKIT_PROJECT_DIR = payload.cwd;
  reason = decide(payload.tool_name, payload.tool_input, computeRoots(loadConfig()));
} catch {
  reason = null; // the guard never breaks a session
}
if (reason) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: reason } }));
}
process.exit(0);
