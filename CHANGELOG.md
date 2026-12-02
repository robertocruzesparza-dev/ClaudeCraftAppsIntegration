# Changelog

## Unreleased

### Fixed
- Claude Desktop from the Microsoft Store on Windows: `setup --desktop`, `setup --desktop --remove` and `install.ps1` wrote to `%APPDATA%\Claude\claude_desktop_config.json`, a file that app never reads. They now use the config it does read: `%LOCALAPPDATA%\Claude-Data\claude_<id>\claude_desktop_config.json`, or `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Roaming\Claude\` on older Store builds, and fall back to `%APPDATA%\Claude` for the installer version. When several Store configs exist, setup uses the most recently modified one and prints its path. `install.ps1` also detects Claude Desktop when only the Store version is installed.
- The project folder now comes from the MCP roots the client reports. The gateway asks for `roots/list` after `initialize` and again on `notifications/roots/list_changed`, and works the folders out before each tool call, so an app's server starts with the session's folder. `CRAFTKIT_PROJECT_DIR` and `CLAUDE_PROJECT_DIR` come next, and the folder CraftKit was started in is used only when it is not a system folder. Before, a server started in `C:\Windows\System32` with no `CLAUDE_PROJECT_DIR` (as the Claude desktop app does on Windows) always fell back to `~/CraftKit`.
- An unsafe `CRAFTKIT_PROJECT_DIR` or `CLAUDE_PROJECT_DIR` now falls through to the next source instead of leaving no project folder.

### Added
- `useClientRoots` in the config and `CRAFTKIT_NO_CLIENT_ROOTS=1` turn the MCP roots source off.
- `craft_apps` reports where the project folder came from, which MCP client started CraftKit, whether that client reports roots, and app servers still running on folders from before the roots changed.
- `docs/install.md` explains how the Claude desktop app's own `craftkit` entry takes over in Code sessions, and how to tell from `craft_apps`.

## 0.2.0 (2026-12-01)

First public release, at github.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration.

### Added
- `install.ps1` (Windows) and `install.sh` (macOS, Linux): one command installs or updates the Claude Code plugin and sets up Claude Desktop, and `-Uninstall`/`--uninstall` removes both.
- `craftkit setup --remove` takes CraftKit out of Claude Desktop's config (with a backup) or Claude Code's MCP list.
- `docs/install.md`: requirements, every install route, updating, uninstalling, troubleshooting.
- CI on Windows, macOS and Linux with Node 18, 20 and 22; a release workflow that attaches one zip per skill, the toolkit zip and checksums to each tagged release.
- `evals/`: three scenarios and a 16-prompt trigger set for each of the 21 skills.
- `THIRD-PARTY-NOTICES.md` for the app documentation quoted in the generated references.
- Tables of contents in every generated reference file; `sync` and `pack-skills` take `--skills-dir`.

### Changed
- Skills follow the Master_Skills authoring standard: third-person descriptions with "Use when" and "Do NOT use for" lines that steer between overlapping apps, a `compatibility` field, versioned metadata, and linked reference files with load conditions.
- `setup --desktop` and `setup --claude-code` register the full path to Node, because desktop apps on macOS and Linux do not inherit the shell's PATH. `setup --claude-code` uses `claude mcp add … --` (no JSON through a shell).

### Fixed
- Project folders under macOS's `/private/var` and Linux's `/var` or `/opt` are no longer refused as system folders.

## 0.1.0 (2026-12-01)

First release.

- Gateway MCP server with nine tools fronting 19 Craft apps; each app's server starts on first use.
- Adapter table for AniCraft, CADCraft, DeckCraft, DesignCraft, EffectCraft, FigCraft, FilmCraft, GridCraft, LightCraft, PdfCraft, PhotoCraft, SoundCraft, VectorCraft, WordCraft, Craft Anything, MailCraft, MaterialCraft, SolidCraft and TextureCraft (discovery, sandbox flags, headless and compact flags, live-mode bridges).
- Skills: `craftkit` (routing and conventions), `craft-pipelines`, and one per app, with recipes tested against the apps' current versions.
- Generated references: tools, about 10,800 engine commands, CLI help, worksheet functions, develop controls, node library.
- Hooks: SessionStart announcement; PreToolUse guard for `confirm: true`, MailCraft sends and paths outside the sandbox.
- Live mode, tested with DeckCraft.
- `craftkit` CLI: `mcp`, `direct`, `doctor`, `apps`, `roots`, `sync`, `setup`, `pack-skills`, `cli`, `live`.
- Tests: unit, gateway protocol, and an end-to-end recipe per app.

Tested with: AniCraft 0.3.0, CADCraft 0.21.0, DeckCraft 0.20.0, DesignCraft 0.22.0, EffectCraft 0.26.0, FigCraft 0.19.0, FilmCraft 0.21.0, GridCraft 0.20.0, LightCraft 0.22.0, PdfCraft 0.23.1, PhotoCraft 0.23.1, SoundCraft 0.21.0, VectorCraft 0.25.1, WordCraft 0.19.1, Craft Anything 0.6.1, MailCraft 0.16.0, MaterialCraft 0.4.1, SolidCraft 0.53.0, TextureCraft 0.6.1, on Windows 11.
