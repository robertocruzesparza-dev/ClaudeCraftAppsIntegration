# Installing, updating and removing CraftKit

## Before you start

1. **Node.js 18 or newer.** Check with `node --version`. Install the LTS version from [nodejs.org](https://nodejs.org), or `winget install OpenJS.NodeJS.LTS` on Windows, or `brew install node` on macOS.
2. **A Claude client.** Claude Code (the `claude` command) or Claude Desktop. Any other MCP client works too, without the skills and hooks.
3. **Craft apps.** Install the ones you want from [getartcraft.com/apps](https://getartcraft.com/apps), or through the ArtCraft Launcher. CraftKit looks for them in the usual places:
   - Windows: `C:\Program Files\ArtCraft\<App>\`, `C:\Program Files\<App>\`, `%LOCALAPPDATA%\Programs\…`
   - macOS: `/Applications/<App>.app` and `~/Applications`, plus any `<app>-cli` on your PATH
   - Linux: `/opt/<app>`, `/usr/lib/<app>`, `~/.local/…`, plus any `<app>-cli` on your PATH

   An app somewhere else: set `CRAFTKIT_<APP>_CLI` to its CLI's full path (for example `CRAFTKIT_PHOTOCRAFT_CLI`), or add `"apps": {"photocraft": {"cli": "…"}}` to `~/.craftkit/config.json`.

## Install

### The installer (Windows, macOS, Linux)

Windows PowerShell:

```powershell
irm https://raw.githubusercontent.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration/main/install.ps1 | iex
```

macOS or Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration/main/install.sh | bash
```

What it does:

- **Claude Code** (when the `claude` command exists): adds this repository as a plugin marketplace named `craftkit` and installs the `craftkit@craftkit` plugin. If either is already there, it updates them instead.
- **Claude Desktop** (when its config folder exists): downloads CraftKit to `~/.craftkit/app` (with git when available, else a zip), registers the `craftkit` server in Claude Desktop's config with the full path to your Node (after backing the config up), and builds the skill zips in `~/.craftkit/app/dist/skills`.
- Lists the Craft apps it can find.

Options:

| Windows | macOS / Linux | Effect |
|---|---|---|
| `-Target ClaudeCode` | `--claude-code` | Claude Code only |
| `-Target Desktop` | `--desktop` | Claude Desktop only |
| `-Target Both` | `--both` | both, even if one was not detected |
| `-Dir <folder>` | `--dir <folder>` | where Claude Desktop's copy lives |
| `-Uninstall` | `--uninstall` | remove instead |

With `irm … | iex` you cannot pass options; use `& ([scriptblock]::Create((irm <url>))) -Target Desktop`, or set `CRAFTKIT_TARGET=Desktop` first. With curl: `curl -fsSL <url> | bash -s -- --desktop`.

### Claude Code by hand

```
/plugin marketplace add robertocruzesparza-dev/ClaudeCraftAppsIntegration
/plugin install craftkit@craftkit
```

Or from a terminal: `claude plugin marketplace add robertocruzesparza-dev/ClaudeCraftAppsIntegration` and `claude plugin install craftkit@craftkit`. Start a new session afterwards.

From a local clone (for development): `claude plugin marketplace add /path/to/clone`, or run one session with `claude --plugin-dir /path/to/clone`.

### Claude Desktop by hand

```sh
git clone https://github.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration
cd ClaudeCraftAppsIntegration
node bin/craftkit.mjs setup --desktop
node bin/craftkit.mjs pack-skills
```

Restart Claude Desktop. Upload `dist/skills/craftkit.zip` and the zips for the apps you use under Settings › Capabilities › Skills. Each [release](https://github.com/robertocruzesparza-dev/ClaudeCraftAppsIntegration/releases) has the same zips.

Skills in Claude Desktop work only with the local `craftkit` server registered above; claude.ai on the web cannot reach apps on your computer.

If you also use the Code tab of the Claude desktop app: the app passes the servers in its own config to Code sessions too, and its `craftkit` entry then answers in place of the one Claude Code starts for the session. The desktop app runs that copy itself, in `C:\Windows\System32` on Windows, and one copy serves every session, so it does not get the session's folder unless the app reports MCP roots. `craft_apps` shows which copy answered (the `MCP client` line). If it says `no MCP roots` and no project folder is granted, remove CraftKit from the desktop config (`node bin/craftkit.mjs setup --desktop --remove`) and restart the app. Code sessions then use Claude Code's copy, which gets the session's folder.

### Other MCP clients

`node bin/craftkit.mjs setup --print` prints a server entry. Paste it where your client keeps MCP servers. For Claude Code without the plugin: `node bin/craftkit.mjs setup --claude-code` (MCP server only; the plugin also gives you skills and hooks).

## Check it works

- Claude Code: `/craftkit:doctor`.
- Any clone: `node bin/craftkit.mjs doctor --deep` starts every installed app's server and reports which answered.
- Ask Claude: "Which Craft apps do you have?" It should call `craft_apps`.

## Update

- Installer users: run the installer again.
- Claude Code: `claude plugin marketplace update craftkit` then `claude plugin update craftkit@craftkit` (or `/plugin` → update).
- Claude Desktop: `git pull` in the clone (or rerun the installer), restart Claude Desktop, and upload new skill zips if the skills changed.
- After updating the Craft apps themselves: `/craftkit:sync` (or `node bin/craftkit.mjs sync`) regenerates the reference files from the new versions.

## Uninstall

- Installer: rerun it with `-Uninstall` / `--uninstall`.
- Claude Code: `claude plugin uninstall craftkit@craftkit` and `claude plugin marketplace remove craftkit`.
- Claude Desktop: `node bin/craftkit.mjs setup --desktop --remove` (backs up the config, then removes CraftKit's entries), restart Claude Desktop, and remove the uploaded skills in Settings.
- CraftKit's own data: delete `~/.craftkit` (config, live-mode tokens) and, if you like, the workspace `~/CraftKit` (your outputs are there unless you worked in a project folder).

Nothing in the Craft apps changes when you install or remove CraftKit.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `/craftkit:doctor` says an app is not installed | Check where its `<app>-cli` lives and set `CRAFTKIT_<APP>_CLI`, or add `installRoots` in `~/.craftkit/config.json`. |
| Claude Desktop shows the craftkit server as failed | Usually Node is missing from the GUI's PATH. Rerun `node bin/craftkit.mjs setup --desktop`: it writes the full path to the Node you ran it with. |
| Windows, Microsoft Store version of Claude Desktop: craftkit never shows up after `setup --desktop` | The Store app reads `%LOCALAPPDATA%\Claude-Data\claude_<id>\claude_desktop_config.json` (older Store builds: `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Roaming\Claude\`), not `%APPDATA%\Claude\`. CraftKit 0.2.0 and older wrote to `%APPDATA%\Claude` only. Update CraftKit and rerun `node bin/craftkit.mjs setup --desktop`. Add `--dry-run` first to see which file it will write. With more than one Store config, it uses the most recently modified one and prints which. |
| "path … is outside the granted folders" | Save or copy the file into the primary folder that `craft_apps` reports, or add a folder under `readRoots`/`writeRoots` in the config ([configuration](configuration.md)). |
| The project folder is not granted | CraftKit refuses drive roots, your home folder itself and system folders. Open Claude in a real project folder, or work in `~/CraftKit`. `craft_apps` says which folder it was offered and where it came from ([the project folder](configuration.md#the-project-folder)). |
| Code tab of the Claude desktop app: `craft_apps` shows `C:\Windows\System32` not granted and `no MCP roots` | The desktop app's own copy of CraftKit is answering, not the per-session copy Claude Code starts. See the note under [Claude Desktop by hand](#claude-desktop-by-hand). For a client that cannot report roots, set `CRAFTKIT_PROJECT_DIR` in the server's `env`. |
| `claude plugin marketplace add` fails | Check that `git` works and that you can reach github.com. Behind a proxy, clone the repository and add the local folder instead. |
| A tool call times out | Long renders need `timeoutSec` (the skills say where). Raise `callTimeoutSec` in the config for everything. |
| macOS refuses to run an app's CLI | Open the app once from Finder so macOS records it as trusted, then retry. |

Still stuck: open an issue with your `/craftkit:doctor` output (remove anything private).
