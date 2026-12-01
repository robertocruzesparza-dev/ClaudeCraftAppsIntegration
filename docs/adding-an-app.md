# Adding a Craft app

New Craft apps follow the same pattern: a `<app>-cli` binary with an `mcp` subcommand. Adding one takes four steps.

1. Read its CLI help (`<app>-cli --help`, `<app>-cli mcp --help`, and the desktop app's `--help`) and note:
   - how the MCP server takes folders (`--automation-read-root`/`--automation-write-root`, and whether each can repeat; try two of each and see which one errors),
   - flags it needs headless (`--headless`) or that make it lighter (`--compact`),
   - its bridge flag to a live window (`--connect`, `--bridge`, `--attach`) and whether that takes a port or `host:port`,
   - whether the window needs a control token,
   - how it lists its command catalog (`commands`, `commands --json`, `tools`).
2. Add an entry to `lib/apps.mjs` with those facts, and a matching entry in `SYNC` in `lib/sync.mjs`.
3. Run `node bin/craftkit.mjs doctor --deep` and then `node bin/craftkit.mjs sync <id>`. Read the generated `skills/<id>/references/tools.md`: the server instructions often say how the app wants to be driven.
4. Write `skills/<id>/SKILL.md`: what it is for, its model (units, coordinates, ids, selection), one recipe you ran end to end, the gotchas you hit, and how to look at results. Add the same recipe to `test/e2e/recipes.json` and run `npm run test:e2e`.

Then add the app to the routing table in `skills/craftkit/SKILL.md`, the guard hook's matcher in `hooks/hooks.json`, and, if it has no sandbox flags, `UNCONFINED` in `lib/guard.mjs`.
