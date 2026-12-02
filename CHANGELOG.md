# Changelog

## Unreleased

### Fixed
- `setup --desktop` no longer lets the Claude desktop app's copy of CraftKit answer in Code sessions. The app hands the servers in its config to every session in its Code tab as one shared copy that receives every open session's folder, and an entry named `craftkit` took the place of each session's own copy, so projects open at the same time could write into each other's folders. The desktop entry is now `craftkit-desktop` (`<app>-desktop` with `--direct`), runs with `CRAFTKIT_NO_PROJECT_DIR=1`, and is added to `permissions.deny` in `~/.claude/settings.json`. Running `setup --desktop` again replaces an older `craftkit` entry; `setup --desktop --remove` removes both names and the deny rules.
- `setup --desktop`, `setup --desktop --remove` and `install.ps1` find the Microsoft Store build's config (`%LOCALAPPDATA%\Claude-Data\claude_<id>\` or `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Roaming\Claude\`). Before, they wrote `%APPDATA%\Claude\claude_desktop_config.json`, which that build never reads, and `install.ps1` skipped Claude Desktop on a Store-only PC.
- The desktop app's Code tab gets CraftKit from the installer. It does not load plugins installed with the `claude` command, so when the installer finds the desktop app it also runs `setup --claude-code`, and `setup --claude-code` now adds the guard hook to `~/.claude/settings.json` (`--remove` takes it out). A second `setup --claude-code` replaces the server instead of failing on "already exists".
- `craft_apps` no longer says a guard hook checks the unconfined apps when the client is not Claude Code (Chat and Cowork run no hooks), and warns when one client reports several project folders, which is what the desktop app's shared copy gets.
- The project folder now comes from the MCP roots the client reports. The gateway asks for `roots/list` after `initialize` and again on `notifications/roots/list_changed`, and works the folders out before each tool call, so an app's server starts with the session's folder. `CRAFTKIT_PROJECT_DIR` and `CLAUDE_PROJECT_DIR` come next, and the folder CraftKit was started in is used only when it is not a system folder. Before, a server started in `C:\Windows\System32` with no `CLAUDE_PROJECT_DIR` (as the Claude desktop app does on Windows) always fell back to `~/CraftKit`.
- An unsafe `CRAFTKIT_PROJECT_DIR` or `CLAUDE_PROJECT_DIR` now falls through to the next source instead of leaving no project folder.
- Sessions opened inside the CraftKit repo get CraftKit again. The plugin's server definition moved from the root `.mcp.json` into `.claude-plugin/plugin.json`. The root file also loaded as a project server, where `${CLAUDE_PLUGIN_ROOT}` is unset, so it failed to start and took the place of the user's own `craftkit` server.

### Added
- `useClientRoots` in the config and `CRAFTKIT_NO_CLIENT_ROOTS=1` turn the MCP roots source off.
- `craft_apps` reports where the project folder came from, which MCP client started CraftKit, whether that client reports roots, and app servers still running on folders from before the roots changed.
- `docs/install.md` has a section on the Claude desktop app: which of Chat, Cowork and Code uses which registration, why the desktop entry has its own name, why the plugin does not load in the Code tab, restarting from the tray, auto mode and `craftkit-desktop`, and how to tell the copies apart in `craft_apps`.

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
