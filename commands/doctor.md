---
description: Check CraftKit: which Craft apps are installed, their versions, the granted folders, and whether every app's MCP server starts.
allowed-tools: Bash(node:*)
---

Run CraftKit's doctor and report the result:

```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/craftkit.mjs" doctor --deep
```

Summarize it for the user in a few lines: how many apps are installed and answered, any app that failed (with the reason from the output), the primary folder where files go, and any config problem. If apps are missing, say they are free at https://getartcraft.com/apps. If the skills' reference files look older than the installed apps (versions differ from `catalog/index.json`), suggest `/craftkit:sync`.
