# Contributing

Thanks for helping. CraftKit is small on purpose: no dependencies, plain ES modules, Node 18 or newer.

## Setup

```sh
git clone https://github.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration
cd ClaudeCraftAppsIntegration
node bin/craftkit.mjs doctor --deep   # which Craft apps you have
npm test                              # unit and gateway tests
npm run test:e2e                      # one real recipe per installed app
```

Try CraftKit in Claude Code without installing it: `claude --plugin-dir .`

## What helps most

- Recipes you ran end to end in an app. Add them to that app's `SKILL.md` and to `test/e2e/recipes.json`.
- Gotchas. Anything that surprised you (a path an app refuses, a parameter that behaves differently from its docs) belongs in the app skill's Gotchas list, stated plainly.
- New apps: see `docs/adding-an-app.md`.
- macOS and Linux. Install paths there follow the apps' documented packages but nobody has confirmed them yet, so fixes to `lib/discover.mjs` are welcome.

## Rules

- Keep `skills/*/references/` generated: change `lib/sync.mjs` and run `node bin/craftkit.mjs sync`, never edit those files by hand.
- Every command id or parameter named in a skill must exist in that app's `references/commands.md`.
- Skills are instructions for Claude: short sentences, exact tool and command names, tested examples.
- Run `npm test` before opening a pull request, and `npm run test:e2e` if you touched an app's skill or adapter entry.
