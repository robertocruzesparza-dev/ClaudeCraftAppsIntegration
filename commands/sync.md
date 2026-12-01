---
description: Regenerate the Craft app skills' reference files (tools, command catalogs, CLI help) from the apps installed on this computer. Run after updating the apps.
allowed-tools: Bash(node:*)
argument-hint: "[app ids, e.g. photocraft vectorcraft] (default: all)"
---

Regenerate CraftKit's references from the installed apps:

```bash
node "${CLAUDE_PLUGIN_ROOT}/bin/craftkit.mjs" sync $ARGUMENTS
```

It can take a minute or two. Then report which apps were synced, with their versions and tool and command counts, and any app that failed. Mention that the skills' own SKILL.md files are hand-written and were not changed. If an app's command count changed a lot, its recipes may need a look.
