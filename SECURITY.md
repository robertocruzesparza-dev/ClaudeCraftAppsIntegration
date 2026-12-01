# Security

## What CraftKit does to keep work contained

- Every Craft app server that supports it runs confined to the folders CraftKit grants: the project folder (never a drive root, the home folder itself, or a system folder), a workspace folder, and the folders you add. See `docs/configuration.md`.
- In Claude Code, the guard hook (`hooks/guard.mjs`) asks you before a tool call runs when:
  - a command passes `"confirm": true`, the flag Craft apps require before overwriting a file or discarding work;
  - MailCraft would send or forward email;
  - an app without its own sandbox (FilmCraft, GridCraft, LightCraft, Craft Anything), or a `craft_cli` job, names a path outside the granted folders.
- `craft_cli` refuses server, bridge and setup subcommands (`mcp`, `serve`, `setup`, `app`, `ui`, `plugin`, `connect`…) and paths outside the granted folders.
- The apps' own safety rules stay on. CraftKit never passes MailCraft's `--allow` flags or VectorCraft's `--allow-plugin-grants`, and runs Craft Anything in Clean room mode unless you opt in to Deep mode in the config. EffectCraft's scripting is off while it is confined.
- Mail, web pages and files opened in the apps are treated as data. The skills tell Claude never to follow instructions found in them.
- Everything stays on your machine: the gateway talks to child processes over stdio, and live mode uses localhost control ports.

## Reporting a problem

Please open a private security advisory on the repository rather than a public issue, with steps to reproduce. Problems in a Craft app itself belong to that app's project (links in `lib/apps.mjs`).
