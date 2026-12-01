#!/usr/bin/env node
// SessionStart hook: tell Claude which Craft apps are installed, so it reaches for CraftKit when a
// request is about making or editing creative files. Filesystem checks only: fast, no processes.

import { discoverAll } from "../lib/discover.mjs";

try {
  const found = discoverAll().filter((d) => d.installed && d.enabled);
  if (!found.length) process.exit(0);
  const names = found.map((d) => d.app.name).join(", ");
  const context =
    `CraftKit is connected: ${found.length} Craft creative apps are installed (${names}). ` +
    "For requests to create, edit or convert images, logos, vectors, slides, documents, spreadsheets, page layouts, UI designs, " +
    "animations, motion graphics, video, audio, photos, PDFs, CAD drawings, 3D parts, textures or materials, load the `craftkit` skill " +
    "and use the craft_* MCP tools (craft_apps → craft_tools → craft_call). Render and look at results before calling them done.";
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: context } }));
} catch {
  // A hook must never break the session.
}
process.exit(0);
